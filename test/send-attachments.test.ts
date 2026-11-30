import { test, mock, afterEach } from "node:test";
import assert from "node:assert/strict";
import { AttachmentBuilder, PermissionFlagsBits, WebhookClient } from "discord.js";
import { ZodError } from "zod";
import { discord } from "../src/client.js";
import { MAX_BASE64_LENGTH, toFiles } from "../src/attachments.js";
import messages from "../src/tools/messages.js";
import forums from "../src/tools/forums.js";
import webhooks from "../src/tools/webhooks.js";
import type { ToolModule } from "../src/tools/types.js";

/**
 * Real structures from raw gateway payloads, as in embed-permissions.test.ts, so the
 * Attach Files math and the thread-to-parent resolution are discord.js's own.
 */

type Adder = { _add: (...args: unknown[]) => unknown };
const asAdder = (manager: unknown) => manager as unknown as Adder;

const GUILD = "300000000000000001";
const BOT = "300000000000000002";
const TEXT = "300000000000000003";
const NO_ATTACH = "300000000000000004";
const FORUM = "300000000000000005";
const NO_ATTACH_FORUM = "300000000000000006";
const THREAD = "300000000000000007";
const NO_ATTACH_THREAD = "300000000000000008";
const MESSAGE = "300000000000000009";
const WEBHOOK = "300000000000000010";

const everyonePermissions =
  PermissionFlagsBits.ViewChannel |
  PermissionFlagsBits.SendMessages |
  PermissionFlagsBits.SendMessagesInThreads |
  PermissionFlagsBits.EmbedLinks |
  PermissionFlagsBits.AttachFiles |
  PermissionFlagsBits.ReadMessageHistory;

const botUser = {
  id: BOT,
  username: "bot",
  discriminator: "0",
  global_name: null,
  avatar: null,
  bot: true,
};

const denyAttach = [
  { id: BOT, type: 1, allow: "0", deny: String(PermissionFlagsBits.AttachFiles) },
];

const rawThread = (id: string, parentId: string, name: string) => ({
  id,
  type: 11,
  name,
  parent_id: parentId,
  owner_id: BOT,
  member_count: 1,
  message_count: 0,
  thread_metadata: {
    archived: false,
    auto_archive_duration: 60,
    archive_timestamp: new Date(0).toISOString(),
    locked: false,
  },
});

(discord as unknown as { user: unknown }).user = asAdder(discord.users)._add(botUser);
asAdder(discord.guilds)._add({
  id: GUILD,
  name: "test-guild",
  owner_id: "1",
  afk_timeout: 300,
  verification_level: 0,
  default_message_notifications: 0,
  explicit_content_filter: 0,
  roles: [
    {
      id: GUILD,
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
  channels: [
    { id: TEXT, type: 0, name: "text", position: 0, permission_overwrites: [] },
    { id: NO_ATTACH, type: 0, name: "no-attach", position: 1, permission_overwrites: denyAttach },
    {
      id: FORUM,
      type: 15,
      name: "forum",
      position: 2,
      available_tags: [],
      permission_overwrites: [],
    },
    {
      id: NO_ATTACH_FORUM,
      type: 15,
      name: "no-attach-forum",
      position: 3,
      available_tags: [],
      permission_overwrites: denyAttach,
    },
  ],
  threads: [
    rawThread(THREAD, TEXT, "thread"),
    rawThread(NO_ATTACH_THREAD, NO_ATTACH, "no-attach-thread"),
  ],
  presences: [],
  stage_instances: [],
  guild_scheduled_events: [],
  stickers: [],
  premium_tier: 0,
  preferred_locale: "en-US",
  nsfw_level: 0,
});

afterEach(() => mock.restoreAll());

const HELLO = Buffer.from("hello").toString("base64");
const FILES = [
  { data: HELLO, filename: "report.txt" },
  { data: HELLO, filename: "chart.png", description: "Weekly chart", spoiler: true },
];
const EMBED = { title: "title", description: "body" };

type Payload = { content?: string; files?: AttachmentBuilder[]; embeds?: unknown[] };

/** Stubs every request the seven tools can make and records each payload handed to discord.js. */
function stubDiscord() {
  const payloads: Payload[] = [];
  const record = async (payload: Payload) => {
    payloads.push(payload);
    return { id: MESSAGE };
  };
  const fetch = mock.method(
    discord.channels,
    "fetch",
    async (id: string) => discord.channels.cache.get(id) ?? null,
  );
  const stubs = [fetch];
  for (const id of [TEXT, NO_ATTACH, THREAD, NO_ATTACH_THREAD]) {
    const channel = discord.channels.cache.get(id) as unknown as {
      send: typeof record;
      messages: { fetch: () => Promise<unknown> };
    };
    stubs.push(mock.method(channel, "send", record) as never);
    stubs.push(
      mock.method(channel.messages, "fetch", async () => ({
        id: MESSAGE,
        reply: record,
      })) as never,
    );
  }
  for (const id of [FORUM, NO_ATTACH_FORUM]) {
    const forum = discord.channels.cache.get(id) as unknown as {
      threads: { create: (options: { message: Payload }) => Promise<unknown> };
    };
    stubs.push(
      mock.method(forum.threads, "create", async (options: { message: Payload }) => {
        payloads.push(options.message);
        return { id: THREAD, name: "post" };
      }) as never,
    );
  }
  stubs.push(mock.method(WebhookClient.prototype, "send", record as never) as never);
  const calls = () => stubs.reduce((sum, stub) => sum + stub.mock.callCount(), 0);
  return { payloads, calls };
}

/** Each tool with the module that holds it and its arguments for a given channel or thread. */
const TOOLS: Record<
  string,
  [ToolModule, (target: { text: string; forum: string; thread: string }) => object]
> = {
  discord_send_message: [messages, ({ text }) => ({ channel_id: text, content: "hi" })],
  discord_reply_message: [
    messages,
    ({ text }) => ({ channel_id: text, message_id: MESSAGE, content: "hi" }),
  ],
  discord_send_embed: [messages, ({ text }) => ({ channel_id: text, ...EMBED })],
  discord_send_multiple_embeds: [
    messages,
    ({ text }) => ({ channel_id: text, embeds: [EMBED, EMBED] }),
  ],
  discord_create_forum_post: [
    forums,
    ({ forum }) => ({ forum_channel_id: forum, title: "Post", content: "hi" }),
  ],
  discord_reply_to_forum: [forums, ({ thread }) => ({ thread_id: thread, content: "hi" })],
  discord_send_webhook_message: [
    webhooks,
    () => ({ webhook_id: WEBHOOK, webhook_token: "token", content: "hi" }),
  ],
};

const ALLOWED = { text: TEXT, forum: FORUM, thread: THREAD };
const DENIED = { text: NO_ATTACH, forum: NO_ATTACH_FORUM, thread: NO_ATTACH_THREAD };

const run = (tool: string, extra: object = {}, target = ALLOWED) => {
  const [mod, args] = TOOLS[tool];
  return mod.handlers.get(tool)!({ ...args(target), ...extra });
};

const textOf = (result: { content: { type: string; text?: string }[] }) =>
  result.content.map((c) => c.text).join("");

const definition = (tool: string) => {
  const def = TOOLS[tool][0].definitions.find((d) => d.name === tool);
  assert.ok(def, tool);
  return def.inputSchema as {
    required: string[];
    properties: Record<string, Record<string, unknown>>;
  };
};

test("the seven send tools share one optional attachments list of up to 10 strict items", () => {
  const shared = JSON.stringify(definition("discord_send_message").properties.attachments);
  for (const tool of Object.keys(TOOLS)) {
    const schema = definition(tool);
    const attachments = schema.properties.attachments as {
      minItems: number;
      maxItems: number;
      items: { required: string[]; additionalProperties: boolean };
    };
    assert.ok(!schema.required.includes("attachments"), tool);
    assert.equal(JSON.stringify(attachments), shared, `${tool} spreads the shared field`);
    assert.equal(attachments.minItems, 1);
    assert.equal(attachments.maxItems, 10);
    assert.deepEqual(attachments.items.required, ["data", "filename"]);
    assert.equal(attachments.items.additionalProperties, false);
    assert.ok(!schema.required.includes("content"), `${tool}: content is optional`);
  }
});

test("toFiles decodes base64 into named files, with alt text and the spoiler prefix", () => {
  const files = toFiles([
    ...FILES,
    { data: HELLO, filename: "SPOILER_kept.png" },
    { data: HELLO, filename: "SPOILER_shown.png", spoiler: false },
  ])!;
  assert.ok(files.every((f) => f instanceof AttachmentBuilder));
  assert.deepEqual(
    files.map((f) => [f.name, f.description, f.spoiler]),
    [
      ["report.txt", null, false],
      ["SPOILER_chart.png", "Weekly chart", true],
      ["SPOILER_kept.png", null, true],
      ["shown.png", null, false],
    ],
  );
  assert.equal(Buffer.from(files[0].attachment as Buffer).toString(), "hello");
  assert.equal(toFiles(undefined), undefined);
});

test("a bad attachment is refused at parse time, before any Discord call", async () => {
  const { calls } = stubDiscord();
  for (const attachments of [
    [{ data: HELLO, filename: "dir/name.txt" }],
    [{ data: HELLO, filename: "dir\\name.txt" }],
    [{ data: HELLO, filename: "" }],
    [{ data: "", filename: "empty.txt" }],
    [{ data: "not base64!", filename: "bad.txt" }],
    [{ data: HELLO.replace("=", ""), filename: "unpadded.txt" }],
    [{ data: `${HELLO}\n`, filename: "wrapped.txt" }],
    [{ data: HELLO }],
    [{ filename: "no-data.txt" }],
    [{ path: "/etc/passwd", filename: "passwd" }],
    [{ url: "https://example.com/a.png", filename: "a.png" }],
    [{ data: HELLO, filename: "a.txt", path: "/etc/passwd" }],
    [{ data: HELLO, filename: "a.txt", url: "https://example.com/a.png" }],
    [{ data: HELLO, filename: "a.txt", bogus: 1 }],
    [{ data: HELLO, filename: "a.txt", description: "x".repeat(1025) }],
    [{ data: HELLO, filename: "a.txt", spoiler: "yes" }],
    Array.from({ length: 11 }, () => FILES[0]),
    [],
  ])
    await assert.rejects(
      run("discord_send_message", { attachments }),
      ZodError,
      JSON.stringify(attachments).slice(0, 80),
    );
  assert.equal(calls(), 0);
});

test("files over 1 MiB in total are refused on every tool, before any Discord call", async () => {
  const { calls, payloads } = stubDiscord();
  const atCap = `${"A".repeat(MAX_BASE64_LENGTH - 2)}==`;
  const half = "A".repeat((MAX_BASE64_LENGTH / 2 + 4) & ~3);
  for (const tool of Object.keys(TOOLS)) {
    await assert.rejects(
      run(tool, {
        attachments: [{ data: "A".repeat(MAX_BASE64_LENGTH + 4), filename: "big.bin" }],
      }),
      (err: unknown) => err instanceof ZodError && /at most 1 MiB of file data/.test(err.message),
      tool,
    );
    await assert.rejects(
      run(tool, {
        attachments: [
          { data: half, filename: "a.bin" },
          { data: half, filename: "b.bin" },
        ],
      }),
      (err: unknown) =>
        err instanceof ZodError && /The files must total at most 1 MiB of data/.test(err.message),
      tool,
    );
  }
  assert.equal(calls(), 0, "nothing may be fetched or sent");

  await run("discord_send_message", { attachments: [{ data: atCap, filename: "big.bin" }] });
  assert.equal(payloads[0].files?.[0].name, "big.bin");
  assert.equal((payloads[0].files?.[0].attachment as Buffer).length, 1024 * 1024);
});

test("a call with no content, embed or file is refused before any Discord call", async () => {
  const { calls } = stubDiscord();
  for (const tool of [
    "discord_send_message",
    "discord_reply_message",
    "discord_create_forum_post",
    "discord_reply_to_forum",
    "discord_send_webhook_message",
  ]) {
    const expected =
      tool === "discord_send_webhook_message"
        ? /At least one of content, embeds or attachments is required/
        : /At least one of content or attachments is required/;
    for (const content of [undefined, ""])
      await assert.rejects(run(tool, { content }), (err: unknown) => {
        assert.ok(err instanceof ZodError, tool);
        assert.match(err.message, expected, tool);
        return true;
      });
  }
  await assert.rejects(
    run("discord_send_webhook_message", { content: undefined, embeds: [] }),
    ZodError,
  );
  assert.equal(calls(), 0);
});

test("a message can be files only, with no content", async () => {
  const { payloads } = stubDiscord();
  for (const tool of [
    "discord_send_message",
    "discord_reply_message",
    "discord_create_forum_post",
    "discord_reply_to_forum",
    "discord_send_webhook_message",
  ]) {
    const result = await run(tool, { content: undefined, attachments: [FILES[0]] });
    assert.ok(!result.isError, tool);
    const payload = payloads.at(-1)!;
    assert.equal(payload.content, undefined, tool);
    assert.deepEqual(
      payload.files?.map((f) => f.name),
      ["report.txt"],
      tool,
    );
    assert.match(textOf(result), / 1 file attached\.$/, tool);
  }
});

for (const tool of Object.keys(TOOLS)) {
  test(`${tool} hands the files to discord.js and says how many it attached`, async () => {
    const { payloads } = stubDiscord();
    const result = await run(tool, { attachments: FILES });
    assert.equal(payloads.length, 1);
    const files = payloads[0].files!;
    assert.ok(files.every((f) => f instanceof AttachmentBuilder));
    assert.deepEqual(
      files.map((f) => [f.name, f.description]),
      [
        ["report.txt", null],
        ["SPOILER_chart.png", "Weekly chart"],
      ],
    );
    if (tool !== "discord_send_embed" && tool !== "discord_send_multiple_embeds")
      assert.equal(payloads[0].content, "hi");
    assert.match(textOf(result), /^✅ .*\. 2 files attached\.$/);
  });

  test(`${tool} without attachments sends no files and keeps its confirmation`, async () => {
    const { payloads } = stubDiscord();
    const text = textOf(await run(tool));
    assert.equal(payloads[0].files, undefined);
    assert.doesNotMatch(text, /attached/);
    assert.match(text, /^✅ .*\.$/);
  });
}

test("the confirmations without files read as before", async () => {
  stubDiscord();
  const texts = [];
  for (const tool of Object.keys(TOOLS)) texts.push(textOf(await run(tool)));
  assert.deepEqual(texts, [
    `✅ Message sent (id: ${MESSAGE}) in #text.`,
    `✅ Reply sent (id: ${MESSAGE}) to message ${MESSAGE} in #text.`,
    `✅ Embed sent (id: ${MESSAGE}) in #text.`,
    `✅ 2 embeds sent (id: ${MESSAGE}) in #text.`,
    `✅ Forum post "post" created (id: ${THREAD}) in #forum.`,
    `✅ Reply sent (id: ${MESSAGE}) in thread "thread".`,
    `✅ Webhook message sent (id: ${MESSAGE}).`,
  ]);
});

for (const tool of Object.keys(TOOLS).filter((t) => t !== "discord_send_webhook_message")) {
  test(`${tool} names Attach Files where the bot lacks it, before any upload`, async () => {
    const { payloads } = stubDiscord();
    await assert.rejects(run(tool, { attachments: FILES }, DENIED), (err: Error) => {
      assert.match(err.message, /lacks the Attach Files permission in #no-attach/);
      assert.match(err.message, /50013 Missing Permissions/);
      assert.match(err.message, /The call stopped before reaching Discord/);
      return true;
    });
    assert.equal(payloads.length, 0, "nothing may be sent");

    await run(tool, {}, DENIED);
    assert.equal(payloads.length, 1, "a send without files does not need Attach Files");
  });
}

test("a webhook sends files with no Attach Files check on the bot", async () => {
  const { payloads } = stubDiscord();
  const result = await run("discord_send_webhook_message", { attachments: FILES }, DENIED);
  assert.ok(!result.isError);
  assert.equal(payloads[0].files?.length, 2);
});
