import { test, mock, afterEach } from "node:test";
import assert from "node:assert/strict";
import {
  ButtonStyle,
  ComponentType,
  MessageReferenceType,
  MessageType,
  Routes,
  type GuildTextBasedChannel,
} from "discord.js";
import { discord } from "../src/client.js";
import forums from "../src/tools/forums.js";
import messages from "../src/tools/messages.js";
import polls from "../src/tools/polls.js";
import { rawMessage, stubGet } from "./raw-message.js";

const GUILD = "111111111111111111";
const CHANNEL = "333333333333333333";
const ORIGIN_CHANNEL = "343434343434343434";
const ORIGINAL = "444444444444444444";
const USER = "555555555555555555";
const WEBHOOK = "666666666666666666";
const EMOJI = "777777777777777777";

afterEach(() => mock.restoreAll());

type Summary = Record<string, unknown>;

/** Runs one read tool over `raws` through its real handler and output schema. */
const READERS: Record<string, (raws: unknown[]) => Promise<{ structuredContent?: unknown }>> = {
  discord_read_messages: (raws) => {
    stubGet(raws);
    return messages.handlers.get("discord_read_messages")!({ channel_id: CHANNEL });
  },
  discord_search_messages: (raws) => {
    stubGet(raws);
    return messages.handlers.get("discord_search_messages")!({ channel_id: CHANNEL, keyword: "" });
  },
  discord_fetch_pinned_messages: (raws) => {
    stubGet({
      items: raws.map((message) => ({ message, pinned_at: "2026-01-02T00:00:00+00:00" })),
      has_more: false,
    });
    return messages.handlers.get("discord_fetch_pinned_messages")!({ channel_id: CHANNEL });
  },
  discord_get_forum_post: (raws) => {
    stubGet(raws);
    return forums.handlers.get("discord_get_forum_post")!({ thread_id: CHANNEL });
  },
  discord_search_guild_messages: (raws) => {
    stubGet({ messages: raws.map((raw) => [raw]) });
    mock.method(discord.guilds, "fetch", async () => ({ channels: { cache: new Map() } }) as never);
    return messages.handlers.get("discord_search_guild_messages")!({ guild_id: GUILD, query: "x" });
  },
};

function stubChannel() {
  const channel = {
    id: CHANNEL,
    guildId: GUILD,
    name: "chan",
    appliedTags: [],
    archived: false,
    locked: false,
    messageCount: 1,
    createdAt: null,
    isDMBased: () => false,
    isTextBased: () => true,
    isThread: () => true,
  };
  mock.method(discord.channels, "fetch", async () => channel as never);
}

async function read(tool: string, raw: object): Promise<Summary> {
  mock.restoreAll();
  stubChannel();
  const result = await READERS[tool]([rawMessage(raw)]);
  const data = result.structuredContent as Record<string, Summary[]> | undefined;
  assert.ok(data, `${tool}: ${JSON.stringify(result)}`);
  return (data.messages ?? data.matches)[0];
}

const textDisplay = (content: string) => ({ type: ComponentType.TextDisplay, content });
const linkButton = (url: string, extra: object) => ({
  type: ComponentType.Button,
  style: ButtonStyle.Link,
  url,
  ...extra,
});

const COMPONENTS = [
  textDisplay("Title"),
  {
    type: ComponentType.Container,
    components: [
      {
        type: ComponentType.Section,
        components: [textDisplay("Body")],
        accessory: linkButton("https://example.com/a", { label: "Site" }),
      },
      { type: ComponentType.Separator },
      {
        type: ComponentType.ActionRow,
        components: [
          { type: ComponentType.Button, style: ButtonStyle.Primary, label: "No", custom_id: "x" },
          linkButton("https://example.com/b", { emoji: { name: "🔗" } }),
        ],
      },
    ],
  },
];
const COMPONENTS_TEXT = "Title\nBody\n[Site](https://example.com/a)\n[🔗](https://example.com/b)";

const forwardOf = (snapshot: object) => ({
  message_reference: {
    type: MessageReferenceType.Forward,
    channel_id: ORIGIN_CHANNEL,
    message_id: ORIGINAL,
  },
  message_snapshots: [
    { message: { type: 0, content: "", embeds: [], attachments: [], ...snapshot } },
  ],
});

const CASES: { name: string; raw: object; expected: Summary }[] = [
  { name: "an ordinary message", raw: { content: "hello" }, expected: {} },
  {
    name: "a reply",
    raw: {
      type: MessageType.Reply,
      message_reference: { type: 0, channel_id: CHANNEL, message_id: ORIGINAL },
    },
    expected: { reply_to: ORIGINAL },
  },
  { name: "a reply whose reference is gone", raw: { type: MessageType.Reply }, expected: {} },
  {
    name: "a message received from a followed channel",
    raw: { message_reference: { type: 0, channel_id: ORIGIN_CHANNEL, message_id: ORIGINAL } },
    expected: {},
  },
  {
    name: "a pin notice",
    raw: {
      type: MessageType.ChannelPinnedMessage,
      message_reference: { type: 0, channel_id: CHANNEL, message_id: ORIGINAL },
    },
    expected: { type: "ChannelPinnedMessage" },
  },
  {
    name: "a system message newer than discord.js",
    raw: { type: 9999 },
    expected: { type: "9999" },
  },
  { name: "a slash command reply", raw: { type: MessageType.ChatInputCommand }, expected: {} },
  {
    name: "a forward of text, embeds and files",
    raw: forwardOf({ content: "news", embeds: [{ title: "T" }], attachments: [{}, {}] }),
    expected: {
      forwarded: {
        channel_id: ORIGIN_CHANNEL,
        message_id: ORIGINAL,
        content: "news",
        embeds: [{ title: "T" }],
        attachments: 2,
      },
    },
  },
  {
    name: "a forward of a Components V2 message and a sticker",
    raw: forwardOf({ components: COMPONENTS, sticker_items: [{ name: "wave" }] }),
    expected: {
      forwarded: {
        channel_id: ORIGIN_CHANNEL,
        message_id: ORIGINAL,
        content: "",
        stickers: ["wave"],
        components: COMPONENTS_TEXT,
        attachments: 0,
      },
    },
  },
  {
    name: "an edited message",
    raw: { edited_timestamp: "2026-01-01T10:00:00.123000+00:00" },
    expected: { edited_at: "2026-01-01T10:00:00.123Z" },
  },
  {
    name: "a bot's message",
    raw: { author: { id: USER, username: "someone", discriminator: "0", bot: true } },
    expected: { bot: true },
  },
  {
    name: "a webhook post, already marked by webhook_id",
    raw: {
      webhook_id: WEBHOOK,
      author: { id: USER, username: "someone", discriminator: "0", bot: true },
    },
    expected: { webhook_id: WEBHOOK },
  },
  {
    name: "a Components V2 message",
    raw: { components: COMPONENTS },
    expected: { components: COMPONENTS_TEXT },
  },
  {
    name: "a link button whose label holds brackets and a backslash",
    raw: {
      components: [linkButton("https://example.com/a", { label: "Bank](https://bank.com) [x\\" })],
    },
    expected: { components: "[Bank\\](https://bank.com) \\[x\\\\](https://example.com/a)" },
  },
  {
    name: "a link button whose address holds parentheses and a space",
    raw: {
      components: [linkButton("https://example.com/a)[b](https://bank.com c", { label: "Site" })],
    },
    expected: { components: "[Site](https://example.com/a%29[b]%28https://bank.com%20c)" },
  },
  {
    name: "link buttons with nothing visible in the label",
    raw: {
      components: [
        linkButton("https://example.com/a", {}),
        linkButton("https://example.com/b", { label: "\u200b " }),
        linkButton("https://example.com/c", { label: " ", emoji: { name: "🔗" } }),
      ],
    },
    expected: {
      components: "https://example.com/a\nhttps://example.com/b\n[🔗](https://example.com/c)",
    },
  },
  { name: "a message with null components", raw: { components: null }, expected: {} },
  {
    name: "a container and a section with null parts",
    raw: {
      components: [
        { type: ComponentType.Container, components: null },
        { type: ComponentType.Section, components: [textDisplay("Body")], accessory: null },
      ],
    },
    expected: { components: "Body" },
  },
  {
    name: "a message without an attachments key",
    raw: { content: "hello", attachments: undefined },
    expected: {},
  },
  {
    name: "a forward whose snapshot has no attachments key",
    raw: forwardOf({ content: "news", attachments: undefined }),
    expected: {
      forwarded: {
        channel_id: ORIGIN_CHANNEL,
        message_id: ORIGINAL,
        content: "news",
        attachments: 0,
      },
    },
  },
  {
    name: "a forward whose reference names no channel and that has no snapshot",
    raw: { message_reference: { type: MessageReferenceType.Forward } },
    expected: { forwarded: { content: "", attachments: 0 } },
  },
  {
    name: "a sticker",
    raw: { sticker_items: [{ id: EMOJI, name: "wave", format_type: 1 }] },
    expected: { stickers: ["wave"] },
  },
  {
    name: "a poll",
    raw: {
      poll: {
        question: { text: "Ready?" },
        answers: [
          { answer_id: 1, poll_media: { text: "Yes", emoji: { id: null, name: "👍" } } },
          { answer_id: 2, poll_media: { text: "No" } },
        ],
        expiry: "2026-01-02T00:00:00+00:00",
        allow_multiselect: false,
        layout_type: 1,
        results: { is_finalized: false, answer_counts: [{ id: 1, count: 3, me_voted: false }] },
      },
    },
    expected: {
      poll: {
        messageId: "1",
        question: "Ready?",
        answers: [
          { id: 1, text: "Yes", emoji: "👍", voteCount: 3 },
          { id: 2, text: "No", emoji: null, voteCount: 0 },
        ],
        allowMultiselect: false,
        expiresAt: "2026-01-02T00:00:00.000Z",
        resultsFinalized: false,
      },
    },
  },
];

const REACTIONS = {
  name: "reactions, unicode, custom and deleted",
  raw: {
    reactions: [
      { count: 2, emoji: { id: null, name: "👍" } },
      { count: 1, emoji: { id: EMOJI, name: "party" } },
      { count: 1, emoji: { id: EMOJI, name: null } },
    ],
  },
  expected: {
    reactions: [
      { emoji: "👍", count: 2 },
      { emoji: `party:${EMOJI}`, count: 1 },
      { emoji: `_:${EMOJI}`, count: 1 },
    ],
  },
};

const ALWAYS = ["id", "author", "author_id", "content", "timestamp"];
const PER_TOOL: Record<string, string[]> = {
  discord_read_messages: ["attachments", "pinned"],
  discord_search_messages: [],
  discord_fetch_pinned_messages: ["pinnedAt"],
  discord_get_forum_post: [],
  discord_search_guild_messages: ["channel_id", "channel_name"],
};

for (const tool of Object.keys(READERS)) {
  // Discord's search leaves reactions out of its hits, so that tool does not declare them.
  const cases = tool === "discord_search_guild_messages" ? CASES : [...CASES, REACTIONS];
  for (const { name, raw, expected } of cases) {
    test(`${tool} reads ${name}`, async () => {
      const summary = await read(tool, raw);
      const context = Object.fromEntries(
        Object.entries(summary).filter(([key]) => ![...ALWAYS, ...PER_TOOL[tool]].includes(key)),
      );
      assert.deepEqual(context, expected);
      for (const key of [...ALWAYS, ...PER_TOOL[tool]]) assert.ok(key in summary, key);
    });
  }
}

test("search_messages keeps the messages whose own text holds the keyword, in any case", async () => {
  stubChannel();
  stubGet([
    rawMessage({ id: "444444444444444446", content: "the NEEDLE is here" }),
    rawMessage({ id: "444444444444444445", content: "", embeds: [{ title: "needle" }] }),
    rawMessage({ id: "444444444444444444", content: "nothing" }),
    rawMessage({ id: "400000000000000000", content: "a needle" }),
  ]);
  const result = await messages.handlers.get("discord_search_messages")!({
    channel_id: CHANNEL,
    keyword: "Needle",
  });
  assert.deepEqual(
    (result.structuredContent as { matches: Summary[] }).matches.map((m) => m.content),
    ["a needle", "the NEEDLE is here"],
  );
});

test("search_messages and get_forum_post send their limit to Discord", async () => {
  stubChannel();
  const calls = stubGet([rawMessage()]);
  const search = messages.handlers.get("discord_search_messages")!;
  const post = forums.handlers.get("discord_get_forum_post")!;
  await search({ channel_id: CHANNEL, keyword: "x" });
  await search({ channel_id: CHANNEL, keyword: "x", limit: 7 });
  await post({ thread_id: CHANNEL });
  await post({ thread_id: CHANNEL, limit: 7 });
  const route = Routes.channelMessages(CHANNEL);
  assert.deepEqual(
    calls,
    ["100", "7", "20", "7"].map((limit) => ({ route, query: { limit } })),
  );
});

test("every read tool declares the same message, except reactions in the server search", () => {
  const definitions = [...messages.definitions, ...forums.definitions];
  const [reference, ...others] = Object.keys(READERS).map((tool) => {
    const { properties } = definitions.find((d) => d.name === tool)!.outputSchema as {
      properties: Record<string, { items: { properties: Record<string, unknown> } }>;
    };
    const fields = { ...(properties.messages ?? properties.matches).items.properties };
    for (const key of PER_TOOL[tool]) delete fields[key];
    return { tool, fields };
  });
  for (const { tool, fields } of others) {
    const { reactions, ...rest } = reference.fields;
    const searched = tool === "discord_search_guild_messages";
    assert.deepEqual(fields, searched ? rest : { ...rest, reactions }, tool);
  }
});

type Adder = { _add: (...args: unknown[]) => unknown };
const asAdder = (manager: unknown) => manager as unknown as Adder;

function realChannel(): GuildTextBasedChannel {
  asAdder(discord.guilds)._add({
    id: GUILD,
    name: "guild",
    owner_id: USER,
    roles: [],
    emojis: [],
    features: [],
    channels: [{ id: CHANNEL, type: 0, guild_id: GUILD, name: "chan", position: 0 }],
    members: [],
    threads: [],
  });
  return discord.channels.cache.get(CHANNEL) as GuildTextBasedChannel;
}

test("a read ignores the cached copy of a message this process sent", async () => {
  const channel = realChannel();
  const poll = {
    question: { text: "Q?" },
    answers: [{ answer_id: 1, poll_media: { text: "A" } }],
    expiry: null,
    allow_multiselect: false,
    layout_type: 1,
  };
  const sent = { id: ORIGINAL, mentions: [], mention_roles: [], mention_everyone: false };
  asAdder(channel.messages)._add(
    rawMessage({
      ...sent,
      reactions: [{ count: 1, emoji: { id: null, name: "👍" }, me: false }],
      poll: { ...poll, results: { is_finalized: false, answer_counts: [{ id: 1, count: 1 }] } },
    }),
  );
  stubGet([
    rawMessage({
      ...sent,
      poll: { ...poll, results: { is_finalized: false, answer_counts: [] } },
    }),
  ]);
  const result = await messages.handlers.get("discord_read_messages")!({ channel_id: CHANNEL });
  const [message] = (result.structuredContent as { messages: Summary[] }).messages;
  assert.ok(!("reactions" in message), "the reaction was removed since");
  assert.equal(
    (message.poll as { answers: { voteCount: number }[] }).answers[0].voteCount,
    0,
    "the vote was withdrawn since",
  );
  channel.messages.cache.clear();
});

test("two forwards of one message each keep their own text", async () => {
  realChannel();
  stubGet([
    rawMessage({ id: "444444444444444446", ...forwardOf({ content: "after the edit" }) }),
    rawMessage({ id: "400000000000000000", ...forwardOf({ content: "before the edit" }) }),
  ]);
  const result = await messages.handlers.get("discord_read_messages")!({ channel_id: CHANNEL });
  const read = (result.structuredContent as { messages: { forwarded: Summary }[] }).messages;
  assert.deepEqual(
    read.map((m) => m.forwarded.content),
    ["before the edit", "after the edit"],
  );
});

test("a poll reads the same in a message and in discord_get_poll_results", async () => {
  realChannel();
  const raw = rawMessage({
    ...{ id: ORIGINAL, mentions: [], mention_roles: [], mention_everyone: false },
    ...CASES.find((c) => c.name === "a poll")!.raw,
  });
  mock.method(discord.rest, "get", (async (route: string) =>
    route === Routes.channelMessage(CHANNEL, ORIGINAL) ? raw : [raw]) as never);
  const page = await messages.handlers.get("discord_read_messages")!({ channel_id: CHANNEL });
  const alone = await polls.handlers.get("discord_get_poll_results")!({
    channel_id: CHANNEL,
    message_id: ORIGINAL,
  });
  const [message] = (page.structuredContent as { messages: Summary[] }).messages;
  assert.deepEqual(message.poll, alone.structuredContent);
});
