import { test, mock, afterEach } from "node:test";
import assert from "node:assert/strict";
import { discord } from "../src/client.js";
import channels from "../src/tools/channels.js";

/** Real structures from raw gateway payloads, so the PATCH body is the one discord.js builds. */

type Adder = { _add: (...args: unknown[]) => unknown };

afterEach(() => mock.restoreAll());

let nextGuild = 600000000000000000n;

const TYPES = { text: 0, voice: 2, category: 4, news: 5, stage: 13, forum: 15, media: 16 };
type Kind = keyof typeof TYPES;

/** A fresh guild per call, since a PATCH updates the cached channel: one channel of each kind. */
function freshGuild() {
  nextGuild += 100n;
  const guildId = String(nextGuild);
  const channels = Object.entries(TYPES).map(([name, type]) => ({
    id: String(nextGuild + BigInt(type + 1)),
    type,
    name,
    position: type,
    permission_overwrites: [],
    ...(name === "forum" || name === "media" ? { available_tags: [] } : {}),
  }));
  const thread = {
    id: String(nextGuild + 50n),
    type: 11,
    name: "talk",
    parent_id: channels[0].id,
    owner_id: "1",
    thread_metadata: { archived: false, auto_archive_duration: 1440, locked: false },
  };
  (discord.guilds as unknown as Adder)._add({
    id: guildId,
    name: "guild",
    owner_id: "1",
    roles: [],
    emojis: [],
    features: [],
    channels,
    threads: [thread],
    stickers: [],
    guild_scheduled_events: [],
  });
  return { guildId, thread, channel: (kind: Kind) => channels.find((c) => c.name === kind)! };
}

async function editChannel(kind: Kind, fields: Record<string, unknown>) {
  const guild = freshGuild();
  const channel = guild.channel(kind);
  const bodies: Record<string, unknown>[] = [];
  mock.method(discord.rest, "patch", (async (
    _route: string,
    { body }: { body: Record<string, unknown> },
  ) => {
    const sent = JSON.parse(JSON.stringify(body)) as Record<string, unknown>;
    bodies.push(sent);
    return { ...channel, guild_id: guild.guildId, ...sent };
  }) as never);
  const result = await channels.handlers.get("discord_edit_channel")!({
    channel_id: channel.id,
    ...fields,
  });
  assert.ok(!result.isError);
  return { text: (result.content[0] as { text: string }).text, bodies };
}

const ALL = { topic: "rules", slowmode: 30, nsfw: true, user_limit: 5 };
const TOPIC = { topic: "rules" };
const SLOWMODE_NSFW = { nsfw: true, rate_limit_per_user: 30 };

for (const [kind, sent, text] of [
  [
    "text",
    { ...TOPIC, ...SLOWMODE_NSFW },
    "updated, but a GuildText channel does not take user_limit",
  ],
  [
    "news",
    { ...TOPIC, ...SLOWMODE_NSFW },
    "updated, but a GuildNews channel does not take user_limit",
  ],
  [
    "forum",
    { ...TOPIC, ...SLOWMODE_NSFW },
    "updated, but a GuildForum channel does not take user_limit",
  ],
  [
    "media",
    { ...TOPIC, ...SLOWMODE_NSFW },
    "updated, but a GuildMedia channel does not take user_limit",
  ],
  [
    "voice",
    { ...SLOWMODE_NSFW, user_limit: 5 },
    "updated, but a GuildVoice channel does not take topic",
  ],
  [
    "stage",
    { ...SLOWMODE_NSFW, user_limit: 5 },
    "updated, but a GuildStageVoice channel does not take topic",
  ],
] as [Kind, Record<string, unknown>, string][]) {
  test(`edit_channel sends a ${kind} channel the settings its type has and names the other`, async () => {
    const result = await editChannel(kind, ALL);
    assert.deepEqual(result.bodies, [sent]);
    assert.equal(result.text, `✅ Channel #${kind} ${text}.`);
  });
}

test("edit_channel sends a category its name only", async () => {
  const result = await editChannel("category", { name: "renamed", nsfw: true, slowmode: 30 });
  assert.deepEqual(result.bodies, [{ name: "renamed" }]);
  assert.equal(
    result.text,
    "✅ Channel #renamed updated, but a GuildCategory channel does not take slowmode and nsfw.",
  );
});

test("edit_channel says nothing more when every field was sent", async () => {
  const cleared = { name: "renamed", topic: "", slowmode: 0, nsfw: false };
  const result = await editChannel("news", cleared);
  assert.deepEqual(result.bodies, [
    { name: "renamed", topic: "", nsfw: false, rate_limit_per_user: 0 },
  ]);
  assert.equal(result.text, "✅ Channel #renamed updated.");
});

for (const [kind, fields, refused] of [
  ["voice", { topic: "rules" }, "a GuildVoice channel does not take topic"],
  ["text", { user_limit: 5 }, "a GuildText channel does not take user_limit"],
  ["category", ALL, "a GuildCategory channel does not take topic, slowmode, nsfw, and user_limit"],
] as [Kind, Record<string, unknown>, string][]) {
  test(`edit_channel sends nothing and says so when a ${kind} channel takes none of the fields`, async () => {
    const result = await editChannel(kind, fields);
    assert.equal(result.bodies.length, 0, "no PATCH may go out");
    assert.equal(
      result.text,
      `✅ Channel #${kind} unchanged: ${refused}, so nothing was sent to Discord.`,
    );
  });
}

test("edit_channel sends nothing and says so when no field is given", async () => {
  const result = await editChannel("text", {});
  assert.equal(result.bodies.length, 0, "no PATCH may go out");
  assert.equal(result.text, "✅ Channel #text unchanged: the call gave no field to change.");
});

test("edit_channel takes a user_limit up to Discord's 10000 for a stage channel", async () => {
  assert.deepEqual((await editChannel("stage", { user_limit: 10000 })).bodies, [
    { user_limit: 10000 },
  ]);
  for (const user_limit of [10001, -1])
    await assert.rejects(editChannel("stage", { user_limit }), /user_limit/);
});

test("edit_channel on a thread names the parent channel and the tool that edits threads", async () => {
  const { thread, channel } = freshGuild();
  const patch = mock.method(discord.rest, "patch", (async () => undefined) as never);
  await assert.rejects(
    channels.handlers.get("discord_edit_channel")!({ channel_id: thread.id, name: "renamed" }),
    (err: Error) => {
      assert.match(err.message, /is a thread, which this tool does not take\./);
      assert.ok(err.message.includes(`parent channel (${channel("text").id}).`));
      assert.match(
        err.message,
        /discord_update_forum_post renames, archives or locks any thread\.$/,
      );
      return true;
    },
  );
  assert.equal(patch.mock.callCount(), 0);
});
