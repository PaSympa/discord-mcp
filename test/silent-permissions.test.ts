import { test, mock, afterEach } from "node:test";
import assert from "node:assert/strict";
import {
  ChannelFlagsBitField,
  Collection,
  PermissionFlagsBits,
  Routes,
  type GuildChannel,
} from "discord.js";
import { discord, isObfuscated } from "../src/client.js";
import messages from "../src/tools/messages.js";
import forums from "../src/tools/forums.js";
import permissions from "../src/tools/permissions.js";
import channels from "../src/tools/channels.js";
import discovery from "../src/tools/discovery.js";
import stats from "../src/tools/stats.js";

/**
 * Real structures from raw gateway payloads, as in embed-permissions.test.ts, so the
 * permission math, the thread-to-parent resolution and the channel flags are discord.js's own.
 */

type Adder = { _add: (...args: unknown[]) => unknown };
const asAdder = (manager: unknown) => manager as unknown as Adder;

const GUILD = "200000000000000001";
const BOT = "200000000000000002";
const CATEGORY = "200000000000000003";
const READABLE = "200000000000000004";
const NO_HISTORY = "200000000000000005";
const READABLE_THREAD = "200000000000000006";
const NO_HISTORY_THREAD = "200000000000000007";
const NO_HISTORY_FORUM = "200000000000000008";
const NO_HISTORY_POST = "200000000000000009";
const OBFUSCATED = "200000000000000010";
const OBFUSCATED_CATEGORY = "200000000000000011";
const UNDER_HIDDEN = "200000000000000012";
const UNVIEWABLE = "200000000000000013";
const TARGET = "200000000000000014";
const UNVIEWABLE_CATEGORY = "200000000000000015";
const UNDER_UNVIEWABLE = "200000000000000016";
const CLEAN_GUILD = "200000000000000020";
const CLEAN_CHANNEL = "200000000000000021";
const KEY_GUILD = "200000000000000030";
const KEY_CATEGORY = "200000000000000031";
const KEY_CHANNEL = "200000000000000032";
const KEY_HIDDEN = "200000000000000033";
const DUP_GUILD = "200000000000000040";
const EVENTS_A = "200000000000000041";
const EVENTS_B = "200000000000000042";
const NAMED_NO_CATEGORY = "200000000000000043";
const NAMED_HIDDEN_PARENT = "200000000000000044";
const SOLO = "200000000000000045";
const DUP_HIDDEN = "200000000000000046";
const TYPE20_GUILD = "200000000000000060";
const LOBBY = "200000000000000061";
const TYPE20_HIDDEN_CATEGORY = "200000000000000062";
const TYPE20_GENERAL = "200000000000000063";
const TYPE20_FREE = "200000000000000064";
const HUB = "200000000000000065";
const HUB_TOP = "200000000000000066";
const HUB_OBFUSCATED = "200000000000000067";
const HUB_UNDER_HIDDEN = "200000000000000068";

const OBFUSCATED_FLAG = 1 << 17;

const everyonePermissions =
  PermissionFlagsBits.ViewChannel |
  PermissionFlagsBits.SendMessages |
  PermissionFlagsBits.ReadMessageHistory |
  PermissionFlagsBits.ManageMessages |
  PermissionFlagsBits.ManageChannels |
  PermissionFlagsBits.ManageRoles;

const botUser = {
  id: BOT,
  username: "bot",
  discriminator: "0",
  global_name: null,
  avatar: null,
  bot: true,
};

const botDeny = (permission: bigint) => [
  { id: BOT, type: 1, allow: "0", deny: String(permission) },
];

/** Discord's placeholder for a channel the bot cannot view. */
const obfuscated = (id: string, type: number, position: number) => ({
  id,
  type,
  name: "___hidden___",
  position,
  flags: OBFUSCATED_FLAG,
  permission_overwrites: [
    { id: GUILD, type: 0, allow: "0", deny: String(PermissionFlagsBits.ViewChannel) },
  ],
});

const rawThread = (id: string, parentId: string, name: string) => ({
  id,
  type: 11,
  name,
  parent_id: parentId,
  owner_id: BOT,
  member_count: 1,
  message_count: 3,
  thread_metadata: {
    archived: false,
    auto_archive_duration: 60,
    archive_timestamp: new Date(0).toISOString(),
    locked: false,
  },
});

const rawGuild = (id: string, rawChannels: unknown[], threads: unknown[]) => ({
  id,
  name: `guild-${id}`,
  description: null,
  premium_tier: 0,
  premium_subscription_count: 0,
  owner_id: "1",
  afk_timeout: 300,
  verification_level: 0,
  default_message_notifications: 0,
  explicit_content_filter: 0,
  roles: [
    {
      id,
      name: "@everyone",
      color: 0,
      hoist: false,
      position: 0,
      permissions: String(everyonePermissions),
      managed: false,
      mentionable: false,
      flags: 0,
    },
  ],
  emojis: [],
  features: [],
  mfa_level: 0,
  system_channel_flags: 0,
  joined_at: new Date(0).toISOString(),
  large: false,
  unavailable: false,
  member_count: 1,
  voice_states: [],
  members: [
    {
      user: botUser,
      roles: [],
      joined_at: new Date(0).toISOString(),
      deaf: false,
      mute: false,
      flags: 0,
    },
  ],
  channels: rawChannels,
  threads,
  presences: [],
  stage_instances: [],
  guild_scheduled_events: [],
  stickers: [],
  premium_tier: 0,
  preferred_locale: "en-US",
  nsfw_level: 0,
});

(discord as unknown as { user: unknown }).user = asAdder(discord.users)._add(botUser);
asAdder(discord.guilds)._add(
  rawGuild(
    GUILD,
    [
      { id: CATEGORY, type: 4, name: "General", position: 0, permission_overwrites: [] },
      {
        id: READABLE,
        type: 0,
        name: "readable",
        position: 0,
        parent_id: CATEGORY,
        permission_overwrites: [],
      },
      {
        id: NO_HISTORY,
        type: 0,
        name: "no-history",
        position: 1,
        parent_id: CATEGORY,
        permission_overwrites: botDeny(PermissionFlagsBits.ReadMessageHistory),
      },
      {
        id: NO_HISTORY_FORUM,
        type: 15,
        name: "no-history-forum",
        position: 2,
        parent_id: CATEGORY,
        available_tags: [],
        permission_overwrites: botDeny(PermissionFlagsBits.ReadMessageHistory),
      },
      {
        id: UNVIEWABLE,
        type: 0,
        name: "secret",
        position: 3,
        permission_overwrites: botDeny(PermissionFlagsBits.ViewChannel),
      },
      { id: TARGET, type: 0, name: "target", position: 4, permission_overwrites: [] },
      obfuscated(OBFUSCATED, 0, 5),
      obfuscated(OBFUSCATED_CATEGORY, 4, 1),
      {
        id: UNDER_HIDDEN,
        type: 0,
        name: "under-hidden",
        position: 6,
        parent_id: OBFUSCATED_CATEGORY,
        permission_overwrites: [],
      },
      {
        id: UNVIEWABLE_CATEGORY,
        type: 4,
        name: "staff",
        position: 2,
        permission_overwrites: botDeny(PermissionFlagsBits.ViewChannel),
      },
      {
        id: UNDER_UNVIEWABLE,
        type: 0,
        name: "staff-chat",
        position: 7,
        parent_id: UNVIEWABLE_CATEGORY,
        permission_overwrites: [],
      },
    ],
    [
      rawThread(READABLE_THREAD, READABLE, "readable-thread"),
      rawThread(NO_HISTORY_THREAD, NO_HISTORY, "no-history-thread"),
      rawThread(NO_HISTORY_POST, NO_HISTORY_FORUM, "no-history-post"),
    ],
  ),
);
asAdder(discord.guilds)._add(
  rawGuild(
    CLEAN_GUILD,
    [{ id: CLEAN_CHANNEL, type: 0, name: "clean", position: 0, permission_overwrites: [] }],
    [],
  ),
);
asAdder(discord.guilds)._add(
  rawGuild(
    KEY_GUILD,
    [
      { id: KEY_CATEGORY, type: 4, name: "hiddenChannels", position: 0, permission_overwrites: [] },
      {
        id: KEY_CHANNEL,
        type: 0,
        name: "inside",
        position: 0,
        parent_id: KEY_CATEGORY,
        permission_overwrites: [],
      },
      obfuscated(KEY_HIDDEN, 0, 1),
    ],
    [],
  ),
);

const textIn = (id: string, name: string, position: number, parent_id?: string) => ({
  id,
  type: 0,
  name,
  position,
  ...(parent_id ? { parent_id } : {}),
  permission_overwrites: [],
});
const category = (id: string, name: string, position: number) => ({
  id,
  type: 4,
  name,
  position,
  permission_overwrites: [],
});
asAdder(discord.guilds)._add(
  rawGuild(
    DUP_GUILD,
    [
      category(EVENTS_A, "Events", 0),
      category(EVENTS_B, "Events", 1),
      category(NAMED_NO_CATEGORY, "No Category", 2),
      category(NAMED_HIDDEN_PARENT, "Hidden parent", 3),
      category(SOLO, "Solo", 4),
      obfuscated(DUP_HIDDEN, 4, 5),
      textIn("200000000000000047", "first-events", 0, EVENTS_A),
      textIn("200000000000000048", "second-events", 1, EVENTS_B),
      textIn("200000000000000049", "in-named-no-category", 2, NAMED_NO_CATEGORY),
      textIn("200000000000000050", "in-named-hidden-parent", 3, NAMED_HIDDEN_PARENT),
      textIn("200000000000000051", "solo-chat", 4, SOLO),
      textIn("200000000000000052", "under-hidden", 5, DUP_HIDDEN),
      textIn("200000000000000053", "lobby", 6),
    ],
    [],
  ),
);

/** Type 20 is newer than discord.js, which builds no structure for it and leaves it out of the cache. */
const TYPE20_CHANNELS = [
  category(LOBBY, "Lobby", 0),
  obfuscated(TYPE20_HIDDEN_CATEGORY, 4, 1),
  textIn(TYPE20_GENERAL, "general", 0, LOBBY),
  textIn(TYPE20_FREE, "free", 1),
  { ...textIn(HUB_TOP, "hub-top", 2), type: 20 },
  { ...textIn(HUB, "server-hub", 1, LOBBY), type: 20 },
  { ...obfuscated(HUB_OBFUSCATED, 20, 3) },
  { ...textIn(HUB_UNDER_HIDDEN, "hub-under-hidden", 4, TYPE20_HIDDEN_CATEGORY), type: 20 },
];
asAdder(discord.guilds)._add(rawGuild(TYPE20_GUILD, TYPE20_CHANNELS, []));

afterEach(() => mock.restoreAll());

test("isObfuscated is true on the hidden flag alone and on the placeholder name alone", () => {
  const flags = (bits: number) => new ChannelFlagsBitField(bits);
  assert.equal(isObfuscated({ flags: flags(OBFUSCATED_FLAG), name: "general" }), true);
  assert.equal(isObfuscated({ flags: flags(0), name: "___hidden___" }), true);
  assert.equal(isObfuscated({ flags: null, name: "___hidden___" }), true);
  assert.equal(isObfuscated({ flags: flags(0), name: "general" }), false);
  assert.equal(isObfuscated({ flags: null, name: "general" }), false);
});

const cached = <T>(id: string) => discord.channels.cache.get(id) as unknown as T;

type MessageReader = {
  messages: {
    fetch: (...args: unknown[]) => Promise<unknown>;
    fetchPins: (...args: unknown[]) => Promise<unknown>;
  };
};

/** Stubs every message request on a channel, as Discord answers them without Read Message History. */
function stubEmptyHistory(channelId: string) {
  const channel = cached<MessageReader>(channelId);
  const fetch = mock.method(channel.messages, "fetch", async () => new Collection());
  const fetchPins = mock.method(channel.messages, "fetchPins", async () => ({
    items: [],
    hasMore: false,
  }));
  const post = mock.method(discord.rest, "post", async () => undefined);
  const remove = mock.method(discord.rest, "delete", async () => undefined);
  // get_forum_post force-fetches the thread; hand back the cached structure.
  mock.method(discord.channels, "fetch", async (id: string) => discord.channels.cache.get(id));
  return () =>
    fetch.mock.callCount() +
    fetchPins.mock.callCount() +
    post.mock.callCount() +
    remove.mock.callCount();
}

const READERS: Record<string, (id: string) => Promise<{ isError?: boolean }>> = {
  discord_read_messages: (channel_id) =>
    messages.handlers.get("discord_read_messages")!({ channel_id }),
  discord_search_messages: (channel_id) =>
    messages.handlers.get("discord_search_messages")!({ channel_id, keyword: "anything" }),
  discord_fetch_pinned_messages: (channel_id) =>
    messages.handlers.get("discord_fetch_pinned_messages")!({ channel_id }),
  discord_get_forum_post: (thread_id) =>
    forums.handlers.get("discord_get_forum_post")!({ thread_id }),
};

const missingHistory = (name: string, id: string) =>
  new RegExp(`lacks the Read Message History permission in #${name} \\(${id}\\)`);

for (const [tool, run] of Object.entries(READERS)) {
  const denied =
    tool === "discord_get_forum_post"
      ? { id: NO_HISTORY_POST, name: "no-history-post" }
      : { id: NO_HISTORY, name: "no-history" };

  test(`${tool} turns an empty result into an error where the bot lacks Read Message History`, async () => {
    stubEmptyHistory(denied.id);
    await assert.rejects(run(denied.id), missingHistory(denied.name, denied.id));
  });

  test(`${tool} still reports an empty result where the bot has Read Message History`, async () => {
    const id = tool === "discord_get_forum_post" ? READABLE_THREAD : READABLE;
    stubEmptyHistory(id);
    const result = await run(id);
    assert.ok(!result.isError);
  });
}

for (const tool of ["discord_read_messages", "discord_search_messages"]) {
  test(`${tool} in a thread follows its parent channel's Read Message History`, async () => {
    stubEmptyHistory(NO_HISTORY_THREAD);
    await assert.rejects(
      READERS[tool](NO_HISTORY_THREAD),
      missingHistory("no-history-thread", NO_HISTORY_THREAD),
    );
  });
}

test("read_messages does not second-guess a non-empty result", async () => {
  const channel = cached<MessageReader>(NO_HISTORY);
  mock.method(
    channel.messages,
    "fetch",
    async () =>
      new Collection([
        [
          "1",
          {
            id: "1",
            author: { id: BOT, tag: "bot" },
            webhookId: null,
            content: "hi",
            createdAt: new Date(0),
            createdTimestamp: 0,
            embeds: [],
            attachments: new Collection(),
            pinned: false,
          },
        ],
      ]),
  );
  const result = await READERS.discord_read_messages(NO_HISTORY);
  assert.ok(!result.isError);
});

const bulkDelete = (channel_id: string, dry_run: boolean) =>
  messages.handlers.get("discord_bulk_delete_messages")!({
    channel_id,
    ...(dry_run ? { count: 5 } : { message_ids: [TARGET, UNVIEWABLE] }),
    dry_run,
  });

for (const dryRun of [true, false]) {
  const mode = dryRun ? "dry run" : "real run";

  test(`bulk_delete_messages ${mode} refuses without Read Message History, before any request`, async () => {
    const requests = stubEmptyHistory(NO_HISTORY);
    await assert.rejects(bulkDelete(NO_HISTORY, dryRun), missingHistory("no-history", NO_HISTORY));
    assert.equal(requests(), 0, "nothing may be fetched or deleted");

    const threadRequests = stubEmptyHistory(NO_HISTORY_THREAD);
    await assert.rejects(
      bulkDelete(NO_HISTORY_THREAD, dryRun),
      missingHistory("no-history-thread", NO_HISTORY_THREAD),
    );
    assert.equal(threadRequests(), 0);
  });

  test(`bulk_delete_messages ${mode} goes through with Read Message History`, async () => {
    const requests = stubEmptyHistory(READABLE);
    assert.ok(!(await bulkDelete(READABLE, dryRun)).isError);
    assert.equal(requests(), 1);
  });
}

type OverwriteSetter = { permissionOverwrites: { set: (...args: unknown[]) => Promise<unknown> } };

const copyPermissions = (source_channel_id: string) =>
  permissions.handlers.get("discord_copy_permissions")!({
    source_channel_id,
    target_channel_id: TARGET,
  });

const cannotView = (id: string) =>
  new RegExp(`cannot view the source channel ${id}\\..*The call stopped before reaching Discord`);

for (const [label, source] of [
  ["an obfuscated", OBFUSCATED],
  ["an unviewable", UNVIEWABLE],
] as const) {
  test(`copy_permissions refuses ${label} source and leaves the target untouched`, async () => {
    const set = mock.method(
      cached<OverwriteSetter>(TARGET).permissionOverwrites,
      "set",
      async () => {},
    );
    await assert.rejects(copyPermissions(source), cannotView(source));
    assert.equal(set.mock.callCount(), 0);
  });

  test(`clone_channel refuses ${label} source before creating anything`, async () => {
    const guild = discord.guilds.cache.get(GUILD)!;
    const create = mock.method(guild.channels, "create", async () => ({ id: "1", name: "x" }));
    await assert.rejects(
      channels.handlers.get("discord_clone_channel")!({ channel_id: source }),
      cannotView(source),
    );
    assert.equal(create.mock.callCount(), 0);
  });
}

test("copy_permissions copies from a source the bot can view", async () => {
  const set = mock.method(
    cached<OverwriteSetter>(TARGET).permissionOverwrites,
    "set",
    async () => {},
  );
  assert.ok(!(await copyPermissions(NO_HISTORY)).isError);
  assert.equal(set.mock.callCount(), 1);
  const [overwrites] = set.mock.calls[0].arguments as [{ id: string }[]];
  assert.deepEqual(
    overwrites.map((o) => o.id),
    [BOT],
  );
});

test("clone_channel clones a source the bot can view", async () => {
  const guild = discord.guilds.cache.get(GUILD)!;
  const create = mock.method(guild.channels, "create", async () => ({ id: "1", name: "readable" }));
  assert.ok(
    !(await channels.handlers.get("discord_clone_channel")!({ channel_id: READABLE })).isError,
  );
  assert.equal(create.mock.callCount(), 1);
});

for (const [label, args, expected] of [
  ["without new_name, under the source's name", {}, "readable"],
  ["with new_name, under that name", { new_name: "copy" }, "copy"],
] as const) {
  test(`clone_channel creates the clone ${label}`, async () => {
    const guild = discord.guilds.cache.get(GUILD)!;
    const create = mock.method(guild.channels, "create", async () => ({ id: "1", name: expected }));
    await channels.handlers.get("discord_clone_channel")!({ channel_id: READABLE, ...args });
    const [options] = create.mock.calls[0].arguments as unknown as [{ name?: string }];
    assert.equal(options.name, expected);
  });
}

const channelPermissions = (channel_id: string) =>
  permissions.handlers.get("discord_get_channel_permissions")!({ channel_id });

test("get_channel_permissions refuses an obfuscated channel instead of returning its placeholder overwrite", async () => {
  await assert.rejects(
    channelPermissions(OBFUSCATED),
    new RegExp(
      `cannot view channel ${OBFUSCATED}\\..*real overwrites.*placeholder.*Grant the bot View Channel`,
    ),
  );
});

for (const [label, id, denied] of [
  ["a viewable", NO_HISTORY, "ReadMessageHistory"],
  ["an unviewable but not obfuscated", UNVIEWABLE, "ViewChannel"],
] as const) {
  test(`get_channel_permissions returns the real overwrites of ${label} channel`, async () => {
    const result = await channelPermissions(id);
    assert.ok(!result.isError, "the output must match the declared outputSchema");
    assert.deepEqual(result.structuredContent, {
      overwrites: [{ id: BOT, type: "member", allow: [], deny: [denied] }],
    });
  });
}

/** Stubs the REST channel refresh both discovery tools run first. */
function stubChannelRefresh(guildId: string) {
  const guild = discord.guilds.cache.get(guildId)!;
  mock.method(guild.channels, "fetch", async () => guild.channels.cache);
}

const find = async (guild_id: string, name: string) =>
  (await discovery.handlers.get("discord_find_channel_by_name")!({ guild_id, name }))
    .structuredContent as {
    matches: { id: string; name: string }[];
    hiddenChannels: number;
    note?: string;
  };

test("find_channel_by_name leaves obfuscated placeholders out and counts them", async () => {
  stubChannelRefresh(GUILD);
  const hidden = await find(GUILD, "hidden");
  assert.deepEqual(
    hidden.matches.map((m) => m.id),
    [UNDER_HIDDEN],
    "a placeholder must not read as a real channel",
  );
  assert.equal(hidden.hiddenChannels, 2);
  assert.match(hidden.note ?? "", /2 channel\(s\) are hidden from the bot/);
  assert.match(hidden.note ?? "", /may still exist/);

  const none = await find(GUILD, "does-not-exist");
  assert.deepEqual(none.matches, []);
  assert.equal(none.hiddenChannels, 2);
});

test("find_channel_by_name reports zero hidden channels and no note when none are hidden", async () => {
  stubChannelRefresh(CLEAN_GUILD);
  const result = await find(CLEAN_GUILD, "clean");
  assert.deepEqual(
    result.matches.map((m) => m.id),
    [CLEAN_CHANNEL],
  );
  assert.equal(result.hiddenChannels, 0);
  assert.equal(result.note, undefined);
});

const list = async (guild_id: string) => {
  const result = await discovery.handlers.get("discord_list_channels")!({ guild_id });
  assert.ok(!result.isError, "the output must match the declared outputSchema");
  return result.structuredContent as Record<string, unknown>;
};

test("list_channels leaves active threads out of the category grouping", async () => {
  stubChannelRefresh(GUILD);
  assert.deepEqual(await list(GUILD), {
    "No Category": [
      { id: UNVIEWABLE, name: "secret", type: "GuildText" },
      { id: TARGET, name: "target", type: "GuildText" },
    ],
    General: [
      { id: READABLE, name: "readable", type: "GuildText" },
      { id: NO_HISTORY, name: "no-history", type: "GuildText" },
      { id: NO_HISTORY_FORUM, name: "no-history-forum", type: "GuildForum" },
    ],
    staff: [{ id: UNDER_UNVIEWABLE, name: "staff-chat", type: "GuildText" }],
    "Hidden parent": [{ id: UNDER_HIDDEN, name: "under-hidden", type: "GuildText" }],
  });
});

test("list_channels leaves obfuscated placeholders out", async () => {
  stubChannelRefresh(GUILD);
  const result = await list(GUILD);
  assert.ok(!("hiddenChannels" in result));
  assert.ok(!("___hidden___" in result), "a hidden category must not become a key");
  const names = Object.values(result)
    .filter(Array.isArray)
    .flat()
    .map((c) => (c as { name: string }).name);
  assert.ok(!names.includes("___hidden___"), "a placeholder must not read as a real channel");
  assert.deepEqual(
    (result["Hidden parent"] as { id: string }[]).map((c) => c.id),
    [UNDER_HIDDEN],
  );
  assert.deepEqual(
    (result.General as { id: string }[]).map((c) => c.id),
    [READABLE, NO_HISTORY, NO_HISTORY_FORUM],
  );
});

test("list_channels lists a clean guild unchanged", async () => {
  stubChannelRefresh(CLEAN_GUILD);
  const result = await list(CLEAN_GUILD);
  assert.deepEqual(result, {
    "No Category": [{ id: CLEAN_CHANNEL, name: "clean", type: "GuildText" }],
  });
});

test("list_channels lists a real category named hiddenChannels and validates", async () => {
  stubChannelRefresh(KEY_GUILD);
  const result = await list(KEY_GUILD);
  assert.deepEqual(result, {
    "No Category": [],
    hiddenChannels: [{ id: KEY_CHANNEL, name: "inside", type: "GuildText" }],
  });
});

test("list_channels gives each category its own key when names repeat or match a pseudo key", async () => {
  stubChannelRefresh(DUP_GUILD);
  const entry = (id: string, name: string) => [{ id, name, type: "GuildText" }];
  assert.deepEqual(Object.entries(await list(DUP_GUILD)), [
    ["No Category", entry("200000000000000053", "lobby")],
    [`Events (${EVENTS_A})`, entry("200000000000000047", "first-events")],
    [`Events (${EVENTS_B})`, entry("200000000000000048", "second-events")],
    [`No Category (${NAMED_NO_CATEGORY})`, entry("200000000000000049", "in-named-no-category")],
    [
      `Hidden parent (${NAMED_HIDDEN_PARENT})`,
      entry("200000000000000050", "in-named-hidden-parent"),
    ],
    ["Solo", entry("200000000000000051", "solo-chat")],
    ["Hidden parent", entry("200000000000000052", "under-hidden")],
  ]);
});

/** Answers discord.js's channel list request, and any raw read of it, with `raw`. */
function stubChannelList(guildId: string, raw: unknown[]) {
  const gets: string[] = [];
  mock.method(discord.rest, "get", (async (route: string) => {
    gets.push(route);
    assert.equal(route, Routes.guildChannels(guildId));
    return raw;
  }) as never);
  return gets;
}

const serverStats = async (guild_id: string) =>
  (await stats.handlers.get("discord_get_server_stats")!({ guild_id })).structuredContent as {
    channels: { total: number };
  };

test("with no channel of an unknown type, the channel reads make one REST call and list the same", async () => {
  const raw = [
    { id: CLEAN_CHANNEL, type: 0, name: "clean", position: 0, permission_overwrites: [] },
  ];
  const gets = stubChannelList(CLEAN_GUILD, raw);
  assert.deepEqual(await list(CLEAN_GUILD), {
    "No Category": [{ id: CLEAN_CHANNEL, name: "clean", type: "GuildText" }],
  });
  assert.deepEqual(await find(CLEAN_GUILD, "clean"), {
    matches: [{ id: CLEAN_CHANNEL, name: "clean", type: "GuildText" }],
    hiddenChannels: 0,
  });
  assert.equal((await serverStats(CLEAN_GUILD)).channels.total, 1);
  assert.equal(gets.length, 3, "one channel list request per call");
});

test("list_channels lists a channel of an unknown type under its category, after the known ones", async () => {
  const gets = stubChannelList(TYPE20_GUILD, TYPE20_CHANNELS);
  assert.deepEqual(await list(TYPE20_GUILD), {
    "No Category": [
      { id: TYPE20_FREE, name: "free", type: "GuildText" },
      { id: HUB_TOP, name: "hub-top", type: "Unknown(20)" },
    ],
    Lobby: [
      { id: TYPE20_GENERAL, name: "general", type: "GuildText" },
      { id: HUB, name: "server-hub", type: "Unknown(20)" },
    ],
    "Hidden parent": [{ id: HUB_UNDER_HIDDEN, name: "hub-under-hidden", type: "Unknown(20)" }],
  });
  assert.equal(gets.length, 2, "the raw list is read again only for the unknown types");
});

test("find_channel_by_name matches a channel of an unknown type and counts a hidden one", async () => {
  stubChannelList(TYPE20_GUILD, TYPE20_CHANNELS);
  const result = await find(TYPE20_GUILD, "hub");
  assert.deepEqual(result.matches, [
    { id: HUB, name: "server-hub", type: "Unknown(20)" },
    { id: HUB_TOP, name: "hub-top", type: "Unknown(20)" },
    { id: HUB_UNDER_HIDDEN, name: "hub-under-hidden", type: "Unknown(20)" },
  ]);
  assert.equal(result.hiddenChannels, 2, "the hidden category and the hidden type-20 channel");
});

test("get_server_stats counts the channels of an unknown type in total", async () => {
  const gets = stubChannelList(TYPE20_GUILD, TYPE20_CHANNELS);
  assert.equal((await serverStats(TYPE20_GUILD)).channels.total, TYPE20_CHANNELS.length);
  assert.equal(gets.length, 1);
});

test("get_guild_info counts the cached channels without a request, below the stats total by the unknown types", async () => {
  const gets = stubChannelList(TYPE20_GUILD, TYPE20_CHANNELS);
  const result = await discovery.handlers.get("discord_get_guild_info")!({
    guild_id: TYPE20_GUILD,
  });
  assert.ok(!result.isError, "the output must match the declared outputSchema");
  assert.equal(gets.length, 0, "get_guild_info reads the cache only");
  const { channelCount } = result.structuredContent as { channelCount: number };
  const unknownTypes = TYPE20_CHANNELS.filter((c) => c.type === 20).length;
  assert.equal(unknownTypes, 4);
  assert.equal(channelCount, TYPE20_CHANNELS.length - unknownTypes);
  assert.equal(
    (await serverStats(TYPE20_GUILD)).channels.total - channelCount,
    unknownTypes,
    "the gap the channelCount field describes",
  );
});

type AuditReport = {
  channels: { channelId: string; overwrites: unknown[] }[];
  hiddenChannels: number;
};

const audit = async (guild_id: string) => {
  stubChannelRefresh(guild_id);
  const guild = discord.guilds.cache.get(guild_id)!;
  mock.method(guild.roles, "fetch", async () => guild.roles.cache);
  const result = await permissions.handlers.get("discord_audit_permissions")!({ guild_id });
  assert.ok(!result.isError, "the output must match the declared outputSchema");
  return result.structuredContent as AuditReport;
};

test("audit_permissions leaves obfuscated placeholders out and counts them", async () => {
  const report = await audit(GUILD);
  assert.deepEqual(
    report.channels.map((c) => c.channelId),
    [NO_HISTORY, NO_HISTORY_FORUM, UNVIEWABLE, UNVIEWABLE_CATEGORY],
    "a placeholder overwrite must not read as a real one",
  );
  assert.equal(report.hiddenChannels, 2);
  assert.deepEqual(report.channels.find((c) => c.channelId === UNVIEWABLE)?.overwrites, [
    { entity: "bot", type: "member", allow: [], deny: ["ViewChannel"] },
  ]);
});

test("audit_permissions reports zero hidden channels in a clean guild", async () => {
  assert.deepEqual(await audit(CLEAN_GUILD), { channels: [], hiddenChannels: 0 });
});

type Lockable = { edit: (...args: unknown[]) => Promise<unknown> };

const lockPermissions = (channel_id: string) =>
  permissions.handlers.get("discord_lock_channel_permissions")!({ channel_id });

test("lock_channel_permissions refuses a channel under an obfuscated category, with zero writes", async () => {
  const edit = mock.method(cached<Lockable>(UNDER_HIDDEN), "edit", async () => ({}));
  await assert.rejects(lockPermissions(UNDER_HIDDEN), cannotView(OBFUSCATED_CATEGORY));
  assert.equal(edit.mock.callCount(), 0);
});

test("lock_channel_permissions refuses a channel under an unviewable category that is not obfuscated, with zero writes", async () => {
  assert.equal(
    isObfuscated(cached<GuildChannel>(UNVIEWABLE_CATEGORY)),
    false,
    "the parent is not obfuscated, as after a REST listing",
  );
  const edit = mock.method(cached<Lockable>(UNDER_UNVIEWABLE), "edit", async () => ({}));
  await assert.rejects(lockPermissions(UNDER_UNVIEWABLE), cannotView(UNVIEWABLE_CATEGORY));
  assert.equal(edit.mock.callCount(), 0);
});

test("lock_channel_permissions syncs a channel under a category the bot can view", async () => {
  const edit = mock.method(cached<Lockable>(READABLE), "edit", async () => ({}));
  assert.ok(!(await lockPermissions(READABLE)).isError);
  assert.equal(edit.mock.callCount(), 1);
  assert.deepEqual(edit.mock.calls[0].arguments, [{ permissionOverwrites: [] }]);
});
