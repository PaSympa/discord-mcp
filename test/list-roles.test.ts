import { test, mock, afterEach } from "node:test";
import assert from "node:assert/strict";
import { performance } from "node:perf_hooks";
import { Collection, PermissionsBitField, REST } from "discord.js";
import { discord } from "../src/client.js";
import { rejectOnBatchRateLimit } from "../src/batch.js";
import roles from "../src/tools/roles.js";
import members from "../src/tools/members.js";

afterEach(() => {
  mock.restoreAll();
  mock.timers.reset();
});

const HIGH = "410000000000000001";
const LOW = "410000000000000002";
let nextGuild = 420000000000000001n;
const newGuild = () => String(nextGuild++);

const role = (id: string, name: string, position: number) => ({
  id,
  name,
  hexColor: "#000000",
  position,
  permissions: new PermissionsBitField(),
  hoist: false,
  mentionable: false,
});

const USER = "410000000000000003";

function stubGuilds({ failWrites = false } = {}) {
  const write = async () => {
    if (failWrites) throw new Error("The request timed out");
  };
  mock.method(discord.guilds, "fetch", (async (id: string) => ({
    id,
    name: "Guild",
    roles: {
      fetch: async (roleId?: string) =>
        roleId
          ? { ...role(roleId, "Low", 1), delete: write }
          : new Collection([
              [LOW, role(LOW, "Low", 1)],
              [HIGH, role(HIGH, "High", 2)],
            ]),
      create: async () => {
        await write();
        return role("410000000000000004", "Temp", 1);
      },
    },
    members: {
      fetch: async () => ({
        user: { tag: "user" },
        roles: { add: write, remove: write },
        kick: write,
      }),
      ban: write,
      bulkBan: async () => {
        await write();
        return { bannedUsers: [USER], failedUsers: [] };
      },
      prune: async () => {
        await write();
        return 1;
      },
    },
  })) as never);
}

/** The counts route on a mock that answers at once, as a resolved REST call. */
function stubCounts(answer: () => Promise<unknown> = async () => ({ [HIGH]: 3, [LOW]: 7 })) {
  const sent: string[] = [];
  mock.method(discord.rest, "get", async (route: string) => {
    sent.push(route);
    return answer();
  });
  return sent;
}

const json = (body: unknown, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), {
    status: 200,
    headers: { "content-type": "application/json", ...headers },
  });

/** The counts route through a real REST client, on a fake network that serves `responses` in turn. */
function fakeDiscord(responses: (() => Response)[]) {
  const sent: string[] = [];
  const rest = new REST({
    retries: 3,
    rejectOnRateLimit: rejectOnBatchRateLimit,
    makeRequest: async (url) => {
      sent.push(url);
      return responses[sent.length - 1]() as never;
    },
  }).setToken("test-token");
  mock.method(discord.rest, "get", (route: `/${string}`, options: object) =>
    rest.get(route, options),
  );
  return sent;
}

const tooManyRequests = () =>
  new Response(JSON.stringify({ message: "You are being rate limited.", retry_after: 120 }), {
    status: 429,
    headers: { "content-type": "application/json", "retry-after": "120" },
  });

type Listed = {
  roles: Record<string, unknown>[];
  member_counts?: { status: string; age_seconds?: number; retry_after_seconds?: number };
  note?: string;
};

async function listRoles(guild_id: string) {
  const started = performance.now();
  const result = await roles.handlers.get("discord_list_roles")!({ guild_id });
  assert.equal(result.isError, undefined, JSON.stringify(result.content));
  return { ...(result.structuredContent as Listed), ms: performance.now() - started };
}

test("a call that fetches the counts returns the same output as before", async () => {
  stubGuilds();
  stubCounts();
  const result = await roles.handlers.get("discord_list_roles")!({ guild_id: newGuild() });
  const base = { color: "#000000", position: 0, permissions: [], hoist: false, mentionable: false };
  const expected = {
    roles: [
      { id: HIGH, name: "High", ...base, position: 2, memberCount: 3 },
      { id: LOW, name: "Low", ...base, position: 1, memberCount: 7 },
    ],
  };
  assert.deepEqual(result.structuredContent, expected);
  assert.deepEqual(JSON.parse((result.content[0] as { text: string }).text), expected);
});

test("calls within 2 minutes reuse one request and say how old the counts are", async () => {
  mock.timers.enable({ apis: ["Date"], now: 1_000_000 });
  stubGuilds();
  const sent = stubCounts();
  const guild = newGuild();
  await listRoles(guild);
  mock.timers.tick(30_000);
  const second = await listRoles(guild);
  mock.timers.tick(89_999);
  const third = await listRoles(guild);
  assert.equal(sent.length, 1);
  assert.deepEqual(second.member_counts, { status: "cached", age_seconds: 30 });
  assert.deepEqual(third.member_counts, { status: "cached", age_seconds: 119 });
  assert.equal(third.note, undefined);
  assert.deepEqual(
    third.roles.map((r) => r.memberCount),
    [3, 7],
  );
});

test("after 2 minutes, a call requests the counts again", async () => {
  mock.timers.enable({ apis: ["Date"], now: 1_000_000 });
  stubGuilds();
  let members = 3;
  const sent = stubCounts(async () => ({ [HIGH]: members++ }));
  const guild = newGuild();
  await listRoles(guild);
  mock.timers.tick(120_000);
  const again = await listRoles(guild);
  assert.equal(sent.length, 2);
  assert.equal(again.member_counts, undefined);
  assert.deepEqual(
    again.roles.map((r) => r.memberCount),
    [4, 0],
  );
});

test("concurrent calls share one request", async () => {
  stubGuilds();
  const sent = stubCounts();
  const guild = newGuild();
  const [a, b] = await Promise.all([listRoles(guild), listRoles(guild)]);
  assert.equal(sent.length, 1);
  assert.equal(a.roles[0].memberCount, 3);
  assert.equal(b.roles[0].memberCount, 3);
});

test("a 429 returns the last counts as stale, with their age, without waiting", async () => {
  mock.timers.enable({ apis: ["Date"], now: 1_000_000 });
  stubGuilds();
  const sent = fakeDiscord([() => json({ [HIGH]: 3, [LOW]: 7 }), tooManyRequests]);
  const guild = newGuild();
  await listRoles(guild);
  mock.timers.tick(150_000);
  const stale = await listRoles(guild);
  assert.ok(stale.ms < 1_000, `took ${stale.ms} ms`);
  assert.equal(sent.length, 2);
  assert.deepEqual(stale.member_counts, {
    status: "stale",
    age_seconds: 150,
    retry_after_seconds: 120,
  });
  assert.equal(
    stale.note,
    "Discord rate limited the member counts; it serves them again in about 120 s. memberCount comes from counts 150 s old.",
  );
  assert.deepEqual(
    stale.roles.map((r) => r.memberCount),
    [3, 7],
  );

  mock.timers.tick(60_000);
  const later = await listRoles(guild);
  assert.equal(sent.length, 2, "no request before Discord's wait is over");
  assert.deepEqual(later.member_counts, {
    status: "stale",
    age_seconds: 210,
    retry_after_seconds: 60,
  });
});

test("a 429 with no earlier counts leaves memberCount out and says when to call again", async () => {
  stubGuilds();
  fakeDiscord([tooManyRequests]);
  const listed = await listRoles(newGuild());
  assert.ok(listed.ms < 1_000, `took ${listed.ms} ms`);
  assert.deepEqual(listed.member_counts, { status: "unavailable", retry_after_seconds: 120 });
  assert.equal(
    listed.note,
    "Discord rate limited the member counts; it serves them again in about 120 s. memberCount is left out.",
  );
  assert.deepEqual(
    listed.roles.map((r) => [r.id, "memberCount" in r]),
    [
      [HIGH, false],
      [LOW, false],
    ],
  );
});

test("a bucket Discord reported empty is refused before any request, without waiting", async () => {
  mock.timers.enable({ apis: ["Date"], now: 1_000_000 });
  stubGuilds();
  // discord.js arms its sleep before the hook rejects, so a long reset keeps the process alive.
  const emptied = () =>
    json(
      { [HIGH]: 3 },
      {
        "x-ratelimit-limit": "3",
        "x-ratelimit-remaining": "0",
        "x-ratelimit-reset-after": "121",
      },
    );
  const sent = fakeDiscord([emptied]);
  const guild = newGuild();
  await listRoles(guild);
  mock.timers.tick(120_000);
  const stale = await listRoles(guild);
  assert.ok(stale.ms < 1_000, `took ${stale.ms} ms`);
  assert.equal(sent.length, 1, "the second request is never sent");
  assert.deepEqual(stale.member_counts, {
    status: "stale",
    age_seconds: 120,
    retry_after_seconds: 1,
  });
});

test("counts Discord does not send within 5 s are left out, without retrying", async () => {
  stubGuilds();
  const budget = new AbortController();
  const budgets: number[] = [];
  mock.method(AbortSignal, "timeout", (ms: number) => {
    budgets.push(ms);
    return budget.signal;
  });
  const sent: string[] = [];
  const rest = new REST({
    retries: 3,
    makeRequest: (url, init) =>
      new Promise((_, reject) => {
        const abort = () => reject(new DOMException("This operation was aborted", "AbortError"));
        if (init.signal?.aborted) return abort();
        init.signal?.addEventListener("abort", abort);
        sent.push(url);
        budget.abort();
      }),
  }).setToken("test-token");
  mock.method(discord.rest, "get", (route: `/${string}`, options: object) =>
    rest.get(route, options),
  );
  const listed = await listRoles(newGuild());
  assert.deepEqual(budgets, [5_000]);
  assert.equal(sent.length, 1);
  assert.deepEqual(listed.member_counts, { status: "unavailable" });
  assert.equal(
    listed.note,
    "Discord did not send the member counts within 5 s. memberCount is left out.",
  );
});

test("other errors from the counts request still fail the call", async () => {
  stubGuilds();
  stubCounts(async () => {
    throw new Error("Missing Access");
  });
  await assert.rejects(
    () => roles.handlers.get("discord_list_roles")!({ guild_id: newGuild() }),
    /Missing Access/,
  );
});

test("the counts of a guild the bot is not in are dropped when another guild is cached", async () => {
  stubGuilds();
  const sent = stubCounts();
  const left = newGuild();
  await listRoles(left);
  await listRoles(newGuild());
  await listRoles(left);
  assert.equal(sent.length, 3);
});

const WRITES = [
  [roles, "discord_add_role", { user_id: USER, role_id: LOW }],
  [roles, "discord_remove_role", { user_id: USER, role_id: LOW }],
  [roles, "discord_create_role", { name: "Temp" }],
  [roles, "discord_delete_role", { role_id: LOW }],
  [members, "discord_kick_member", { user_id: USER }],
  [members, "discord_ban_member", { user_id: USER }],
  [members, "discord_bulk_ban", { user_ids: [USER], dry_run: false }],
  [members, "discord_prune_members", { days: 7, dry_run: false }],
] as const;

for (const [mod, tool, args] of WRITES) {
  for (const failWrites of [false, true]) {
    test(`${tool}${failWrites ? ", even failing," : ""} marks the counts stale: the next call fetches them`, async () => {
      stubGuilds({ failWrites });
      const sent = stubCounts();
      const guild = newGuild();
      await listRoles(guild);
      await listRoles(guild);
      assert.equal(sent.length, 1);
      const write = mod.handlers.get(tool)!({ guild_id: guild, ...args });
      if (failWrites) await assert.rejects(write, /timed out/);
      else await write;
      const after = await listRoles(guild);
      assert.equal(sent.length, 2);
      assert.equal(after.member_counts, undefined);
    });
  }
}

test("dry runs leave the counts cached", async () => {
  stubGuilds();
  const sent = stubCounts();
  const guild = newGuild();
  await listRoles(guild);
  await members.handlers.get("discord_bulk_ban")!({ guild_id: guild, user_ids: [USER] });
  await members.handlers.get("discord_prune_members")!({ guild_id: guild, days: 7 });
  const after = await listRoles(guild);
  assert.equal(sent.length, 1);
  assert.equal(after.member_counts?.status, "cached");
});

test("a 429 after a write returns the earlier counts marked stale", async () => {
  mock.timers.enable({ apis: ["Date"], now: 1_000_000 });
  stubGuilds();
  const sent = fakeDiscord([() => json({ [HIGH]: 3, [LOW]: 7 }), tooManyRequests]);
  const guild = newGuild();
  await listRoles(guild);
  mock.timers.tick(10_000);
  await roles.handlers.get("discord_add_role")!({ guild_id: guild, user_id: USER, role_id: LOW });
  const stale = await listRoles(guild);
  assert.ok(stale.ms < 1_000, `took ${stale.ms} ms`);
  assert.equal(sent.length, 2);
  assert.deepEqual(stale.member_counts, {
    status: "stale",
    age_seconds: 10,
    retry_after_seconds: 120,
  });
  assert.equal(
    stale.note,
    "Discord rate limited the member counts; it serves them again in about 120 s. memberCount comes from counts 10 s old.",
  );
  assert.deepEqual(
    stale.roles.map((r) => r.memberCount),
    [3, 7],
  );
});

test("a write while the counts are in flight leaves them stale for the next call", async () => {
  stubGuilds();
  const guild = newGuild();
  const addRole = () =>
    roles.handlers.get("discord_add_role")!({ guild_id: guild, user_id: USER, role_id: LOW });
  let first = true;
  const sent = stubCounts(async () => {
    if (first) await addRole();
    first = false;
    return { [HIGH]: 3 };
  });
  await listRoles(guild);
  await listRoles(guild);
  assert.equal(sent.length, 2);
});

test("a call that joins a request sent before a write returns its counts as stale", async () => {
  stubGuilds();
  const guild = newGuild();
  let release = () => {};
  const held = new Promise<void>((resolve) => (release = resolve));
  const sent = stubCounts(async () => {
    await held;
    return { [HIGH]: 3, [LOW]: 7 };
  });
  const flush = () => new Promise((resolve) => setImmediate(resolve));
  const first = listRoles(guild);
  while (!sent.length) await flush();
  await roles.handlers.get("discord_add_role")!({ guild_id: guild, user_id: USER, role_id: LOW });
  const joined = listRoles(guild);
  await flush();
  release();
  const [a, b] = await Promise.all([first, joined]);
  assert.equal(sent.length, 1, "the second call joins the request in flight");
  assert.equal(a.member_counts, undefined, "the first call started before the write");
  assert.deepEqual(b.member_counts, { status: "stale", age_seconds: 0 });
  assert.equal(
    b.note,
    "These member counts were requested before a role change made through this server; call again for fresh ones. memberCount comes from counts 0 s old.",
  );
  const next = await listRoles(guild);
  assert.equal(sent.length, 2);
  assert.equal(next.member_counts, undefined);
});
