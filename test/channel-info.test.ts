import { test, mock, afterEach } from "node:test";
import assert from "node:assert/strict";
import { discord } from "../src/client.js";
import discovery from "../src/tools/discovery.js";

/** Real structures in the cache, and raw payloads as Discord's REST API returns them. */

type Adder = { _add: (...args: unknown[]) => unknown };

afterEach(() => {
  mock.restoreAll();
  delete process.env.DISCORD_ALLOWED_GUILDS;
});

const HIDDEN_FLAG = 1 << 17;
const id = (n: number) => String(700000000000000000n + BigInt(n));
const GUILD = id(0);
const CATEGORY = id(1);
const HIDDEN = id(2);
const HIDDEN_CATEGORY = id(3);
const CHAT = id(10);
const DM = id(90);

const raw = (n: number, type: number, position: number, extra: Record<string, unknown> = {}) => ({
  id: id(n),
  type,
  name: `c${n}`,
  position,
  parent_id: CATEGORY,
  nsfw: false,
  rate_limit_per_user: 0,
  permission_overwrites: [],
  ...(type === 15 || type === 16 ? { available_tags: [] } : {}),
  ...extra,
});

const text = raw(10, 0, 4, { topic: "rules", rate_limit_per_user: 30, nsfw: true });
const voice = raw(11, 2, 5, { user_limit: 4, bitrate: 64000, rate_limit_per_user: 5 });
const news = raw(12, 5, 6, { topic: null, default_auto_archive_duration: 60 });
const stage = raw(13, 13, 7, { user_limit: 0, bitrate: 40000, topic: null });
const forum = raw(14, 15, 8, { topic: "", parent_id: null });
const media = raw(15, 16, 9, { topic: "clips", parent_id: HIDDEN_CATEGORY });
const thread = {
  id: id(20),
  type: 11,
  name: "thread",
  parent_id: CHAT,
  rate_limit_per_user: 15,
  user_limit: 0,
  bitrate: 64000,
  thread_metadata: { archived: true, locked: true, auto_archive_duration: 60 },
};

(discord.guilds as unknown as Adder)._add({
  id: GUILD,
  name: "guild",
  owner_id: "1",
  roles: [],
  emojis: [],
  features: [],
  channels: [
    { ...raw(1, 4, 0), name: "Community", parent_id: null },
    { ...raw(2, 0, 1), name: "___hidden___", flags: HIDDEN_FLAG },
    { ...raw(3, 4, 2), name: "___hidden___", flags: HIDDEN_FLAG, parent_id: null },
    text,
    voice,
    news,
    stage,
    forum,
    media,
  ],
  threads: [],
  stickers: [],
  guild_scheduled_events: [],
});
(discord.channels as unknown as Adder)._add({
  id: DM,
  type: 1,
  recipients: [{ id: "1" }],
  last_message_id: null,
});

/** Serves `payload` for every channel read, and counts the reads. */
function serve(payload: Record<string, unknown>) {
  return mock.method(discord.rest, "get", (async () => ({ guild_id: GUILD, ...payload })) as never);
}

const info = (channel_id: string) =>
  discovery.handlers.get("discord_get_channel_info")!({ channel_id });

async function read(payload: { id: string }) {
  serve(payload);
  const result = await info(payload.id);
  assert.ok(!result.isError, "the output must match the declared outputSchema");
  return JSON.parse((result.content[0] as { text: string }).text);
}

const inCommunity = { category_id: CATEGORY, category_name: "Community" };

for (const [payload, expected] of [
  [
    text,
    {
      type: "GuildText",
      ...inCommunity,
      position: 1,
      topic: "rules",
      slowmode: 30,
      nsfw: true,
      default_auto_archive_duration: null,
    },
  ],
  [
    voice,
    {
      type: "GuildVoice",
      ...inCommunity,
      position: 0,
      slowmode: 5,
      nsfw: false,
      user_limit: 4,
      bitrate: 64000,
    },
  ],
  [
    news,
    {
      type: "GuildNews",
      ...inCommunity,
      position: 2,
      topic: null,
      slowmode: 0,
      nsfw: false,
      default_auto_archive_duration: 60,
    },
  ],
  [
    stage,
    {
      type: "GuildStageVoice",
      ...inCommunity,
      position: 1,
      slowmode: 0,
      nsfw: false,
      user_limit: 0,
      bitrate: 40000,
    },
  ],
  [
    forum,
    {
      type: "GuildForum",
      category_id: null,
      position: 0,
      topic: null,
      slowmode: 0,
      nsfw: false,
      default_auto_archive_duration: null,
    },
  ],
  [
    media,
    {
      type: "GuildMedia",
      category_id: HIDDEN_CATEGORY,
      position: 0,
      topic: "clips",
      slowmode: 0,
      nsfw: false,
      default_auto_archive_duration: null,
    },
  ],
  [
    { ...raw(1, 4, 0), name: "Community", parent_id: null },
    { type: "GuildCategory", position: 0 },
  ],
] as [{ id: string; name: string }, Record<string, unknown>][]) {
  test(`get_channel_info gives a ${expected.type} channel the fields its type has`, async () => {
    assert.deepEqual(await read(payload), { id: payload.id, name: payload.name, ...expected });
  });
}

test("get_channel_info gives an archived thread its parent and state, not the voice fields Discord adds", async () => {
  assert.deepEqual(await read(thread), {
    id: thread.id,
    name: "thread",
    type: "GuildPublicThread",
    parent_id: CHAT,
    parent_name: "c10",
    slowmode: 15,
    archived: true,
    locked: true,
  });
});

test("get_channel_info reads Discord, not the cache, which keeps an archive duration once unset", async () => {
  assert.equal((await read(news)).default_auto_archive_duration, 60);
  const unset: Record<string, unknown> = { ...news };
  delete unset.default_auto_archive_duration;
  assert.equal((await read(unset as typeof news)).default_auto_archive_duration, null);
  const cached = discord.channels.cache.get(news.id) as { defaultAutoArchiveDuration?: number };
  assert.equal(cached.defaultAutoArchiveDuration, 60);
});

test("get_channel_info reads a field Discord leaves out as off", async () => {
  const bare = (channel: Record<string, unknown>, ...left: string[]) =>
    Object.fromEntries(Object.entries(channel).filter(([key]) => !left.includes(key)));
  const settings = ["rate_limit_per_user", "nsfw", "user_limit"];
  const lobby = await read(bare(voice, ...settings) as typeof voice);
  assert.deepEqual([lobby.slowmode, lobby.nsfw, lobby.user_limit], [0, false, 0]);
  const post = await read({
    ...bare(thread, "rate_limit_per_user"),
    id: thread.id,
    thread_metadata: { archived: false },
  } as { id: string });
  assert.deepEqual([post.slowmode, post.locked], [0, false]);
});

const UNKNOWN = { ...raw(30, 99, 0), name: "future" };

test("get_channel_info names a type discord.js does not know as list_channels does", async () => {
  assert.deepEqual(await read(UNKNOWN), {
    id: UNKNOWN.id,
    name: "future",
    type: "Unknown(99)",
    ...inCommunity,
  });
});

test("get_channel_info answers for an unknown type without a name or a parent", async () => {
  const bare = { ...UNKNOWN, name: null, parent_id: null, thread_metadata: { archived: false } };
  const { name, parent_id } = await read(bare as unknown as typeof UNKNOWN);
  assert.deepEqual([name, parent_id], ["", undefined]);
});

test("get_channel_info keeps the allow-list on a type discord.js does not know", async () => {
  process.env.DISCORD_ALLOWED_GUILDS = id(500);
  serve(UNKNOWN);
  await assert.rejects(info(UNKNOWN.id), /is not in the DISCORD_ALLOWED_GUILDS allow-list/);
});

test("get_channel_info refuses a hidden channel or a server outside the allow-list before it reads", async () => {
  const get = serve(text);
  await assert.rejects(info(HIDDEN), /cannot view channel 700000000000000002.*Grant the bot View/);
  process.env.DISCORD_ALLOWED_GUILDS = id(500);
  await assert.rejects(info(CHAT), /is not in the DISCORD_ALLOWED_GUILDS allow-list/);
  assert.equal(get.mock.callCount(), 0);
});

for (const [label, hidden] of [
  ["flag", { flags: HIDDEN_FLAG }],
  ["placeholder name", { name: "___hidden___" }],
] as const) {
  test(`get_channel_info refuses a channel whose raw answer has the hidden ${label}`, async () => {
    serve({ ...text, ...hidden });
    await assert.rejects(info(CHAT), /cannot view channel 700000000000000010.*Grant the bot View/);
  });
}

test("get_channel_info refuses a DM", async () => {
  serve({ id: DM, type: 1, guild_id: undefined });
  await assert.rejects(info(DM), /is a DM, not a server channel/);
});
