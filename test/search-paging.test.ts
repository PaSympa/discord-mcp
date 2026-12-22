import { test, mock, afterEach } from "node:test";
import assert from "node:assert/strict";
import { ZodError } from "zod";
import { discord } from "../src/client.js";
import messages from "../src/tools/messages.js";

const GUILD = "111111111111111111";
const USER = "222222222222222222";
const CHANNEL = "333333333333333333";
const OLDER = "444444444444444444";
const NEWER = "555555555555555555";

afterEach(() => mock.restoreAll());

type Page = {
  matches: { id: string }[];
  total: number;
  hasMore: boolean;
  nextOffset: number | null;
};

/** Stubs Discord's search with `body` and records the query string of each request. */
function stubSearch(body: (query: URLSearchParams) => object): string[] {
  const queries: string[] = [];
  mock.method(discord.rest, "get", async (_route: string, options: { query: URLSearchParams }) => {
    queries.push(options.query.toString());
    return body(options.query);
  });
  mock.method(discord.guilds, "fetch", async () => ({ channels: { cache: new Map() } }) as never);
  return queries;
}

const hits = (ids: number[]) =>
  ids.map((id) => [
    {
      id: String(id),
      content: "x",
      timestamp: "2026-01-01T00:00:00.000Z",
      channel_id: CHANNEL,
      author: { id: USER, username: "someone", discriminator: "0" },
    },
  ]);

const search = async (args: object) => {
  const run = messages.handlers.get("discord_search_guild_messages")!;
  return ((await run({ guild_id: GUILD, ...args })) as { structuredContent: Page })
    .structuredContent;
};

const empty = () => ({ messages: [], total_results: 0 });

test("only guild_id is required", () => {
  const definition = messages.definitions.find((d) => d.name === "discord_search_guild_messages");
  assert.deepEqual((definition!.inputSchema as { required: string[] }).required, ["guild_id"]);
});

test("a call with the older arguments sends Discord nothing new", async () => {
  const queries = stubSearch(empty);
  await search({ query: "x", channel_id: CHANNEL, author_id: USER });
  assert.deepEqual([...new URLSearchParams(queries[0])].sort(), [
    ["author_id", USER],
    ["channel_id", CHANNEL],
    ["content", "x"],
    ["limit", "25"],
  ]);
});

test("each new argument maps to Discord's parameter", async () => {
  const cases: [object, string][] = [
    [{}, "limit=25"],
    [{ before: NEWER, after: OLDER }, `limit=25&max_id=${NEWER}&min_id=${OLDER}`],
    [{ mentions: USER }, `limit=25&mentions=${USER}`],
    [{ has: ["link", "-embed"] }, "limit=25&has=link&has=-embed"],
    [{ pinned: true }, "limit=25&pinned=true"],
    [{ pinned: false }, "limit=25"],
    [{ sort: "newest" }, "limit=25"],
    [{ sort: "oldest" }, "limit=25&sort_order=asc"],
    [{ sort: "relevance" }, "limit=25&sort_by=relevance"],
    [{ offset: 50, limit: 10 }, "limit=10&offset=50"],
  ];
  const queries = stubSearch(empty);
  for (const [args] of cases) await search(args);
  assert.deepEqual(
    queries,
    cases.map(([, query]) => query),
  );
});

test("paging over deleted messages returns every live one once and stops", async () => {
  const index = Array.from({ length: 31 }, (_, i) => i);
  const deleted = new Set([0, 2, 3, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19]);
  const queries = stubSearch((query) => {
    const offset = Number(query.get("offset") ?? 0);
    const window = index.slice(offset, offset + Number(query.get("limit")));
    return {
      messages: hits(window.filter((id) => !deleted.has(id))),
      total_results: index.length,
    };
  });

  const seen: string[] = [];
  const sizes: number[] = [];
  let offset: number | null = 0;
  while (offset !== null) {
    const page: Page = await search({ query: "x", limit: 10, offset });
    assert.equal(page.total, 31);
    assert.equal(page.hasMore, page.nextOffset !== null);
    seen.push(...page.matches.map((m) => m.id));
    sizes.push(page.matches.length);
    offset = page.nextOffset;
  }
  assert.deepEqual(sizes, [7, 0, 10, 1], "an empty page in the middle must not end the paging");
  assert.deepEqual(seen, index.filter((id) => !deleted.has(id)).map(String));
  assert.equal(queries.length, 4);
});

test("the last page and an offset past the end both close the paging", async () => {
  stubSearch(() => ({ messages: [], total_results: 50 }));
  for (const args of [{ offset: 25 }, { offset: 9975 }])
    assert.deepEqual(await search(args), {
      matches: [],
      total: 50,
      hasMore: false,
      nextOffset: null,
    });
});

test("Discord's offset cap ends the offsets but not hasMore", async () => {
  stubSearch(() => ({ messages: hits([1]), total_results: 619_438 }));
  const cursor = async (args: object) => {
    const { hasMore, nextOffset } = await search(args);
    return { hasMore, nextOffset };
  };
  assert.deepEqual(await cursor({ offset: 9950 }), { hasMore: true, nextOffset: 9975 });
  assert.deepEqual(await cursor({ offset: 9975 }), { hasMore: true, nextOffset: null });
  assert.deepEqual(await cursor({ offset: 9970, limit: 10 }), { hasMore: true, nextOffset: null });
});

test("a reply without a total keeps its matches and ends the paging", async () => {
  stubSearch(() => ({ messages: hits([1, 2]) }));
  const { matches, ...page } = await search({ offset: 25 });
  assert.equal(matches.length, 2);
  assert.deepEqual(page, { total: 27, hasMore: false, nextOffset: null });
});

test("an index still being built fails with Discord's delay", async () => {
  stubSearch(() => ({ message: "Index not yet available", code: 110000, retry_after: 1.4 }));
  await assert.rejects(search({ offset: 25 }), /search index\. Retry in 2s\./);
});

test("values Discord refuses are rejected before any request", async () => {
  const queries = stubSearch(empty);
  for (const args of [{ offset: 9976 }, { offset: -1 }, { has: ["nope"] }, { has: [] }])
    await assert.rejects(search(args), ZodError, JSON.stringify(args));
  assert.equal(queries.length, 0);
});
