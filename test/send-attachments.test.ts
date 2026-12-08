import { test, mock, afterEach, after } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { AttachmentBuilder, PermissionFlagsBits, WebhookClient } from "discord.js";
import { ZodError } from "zod";
import { discord, restWithoutRetry } from "../src/client.js";
import { MAX_ATTACHMENT_BYTES, MAX_BASE64_LENGTH, toFiles } from "../src/attachments.js";
import { formatToolError } from "../src/errors.js";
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

type Payload = {
  content?: string;
  files?: { name: string | null; description: string | null; attachment?: unknown }[];
  embeds?: unknown[];
  nonce?: string;
  enforceNonce?: boolean;
  retries?: number;
  route?: string;
  appliedTags?: string[];
};

type ForumPost = {
  body: {
    name: string;
    applied_tags: string[];
    message: { content?: string; attachments?: { description?: string }[] };
  };
  files?: { name: string; data: Buffer }[];
};

/**
 * Stubs every request the seven tools can make and records each payload: the send options
 * handed to discord.js, or for a forum post with files, the REST request in the same shape.
 */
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
  const once = restWithoutRetry();
  stubs.push(
    mock.method(once, "post", async (route: string, { body, files }: ForumPost) => {
      payloads.push({
        route,
        appliedTags: body.applied_tags,
        content: body.message.content,
        files: files?.map((f, i) => ({
          name: f.name,
          description: body.message.attachments?.[i]?.description ?? null,
          attachment: f.data,
        })),
        retries: once.options.retries,
      });
      return { id: THREAD, name: body.name };
    }) as never,
  );
  stubs.push(
    mock.method(WebhookClient.prototype, "send", async function (
      this: WebhookClient,
      payload: Payload,
    ) {
      return record({ ...payload, retries: this.rest.options.retries });
    } as never) as never,
  );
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
      items: { anyOf: { required: string[]; additionalProperties: boolean }[] };
    };
    assert.ok(!schema.required.includes("attachments"), tool);
    assert.equal(JSON.stringify(attachments), shared, `${tool} spreads the shared field`);
    assert.equal(attachments.minItems, 1);
    assert.equal(attachments.maxItems, 10);
    assert.deepEqual(
      attachments.items.anyOf.map((item) => item.required),
      [["data", "filename"], ["path"]],
    );
    assert.ok(attachments.items.anyOf.every((item) => item.additionalProperties === false));
    assert.ok(!schema.required.includes("content"), `${tool}: content is optional`);
  }
});

test("toFiles decodes base64 into named files, with alt text and the spoiler prefix", async () => {
  const files = (await toFiles([
    ...FILES,
    { data: HELLO, filename: "SPOILER_kept.png" },
    { data: HELLO, filename: "SPOILER_shown.png", spoiler: false },
  ]))!;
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
  assert.equal(await toFiles(undefined), undefined);
});

test("a bad attachment is refused at parse time, before any Discord call", async () => {
  const { calls } = stubDiscord();
  for (const attachments of [
    [{ data: HELLO, filename: "dir/name.txt" }],
    [{ data: HELLO, filename: "dir\\name.txt" }],
    [{ data: HELLO, filename: "" }],
    [{ data: HELLO, filename: "two\nlines.txt" }],
    [{ data: HELLO, filename: "tab\t.txt" }],
    [{ data: HELLO, filename: "next\u0085line.txt" }],
    [{ data: "", filename: "empty.txt" }],
    [{ data: "not base64!", filename: "bad.txt" }],
    [{ data: HELLO.replace("=", ""), filename: "unpadded.txt" }],
    [{ data: `${HELLO}\n`, filename: "wrapped.txt" }],
    [{ data: HELLO }],
    [{ filename: "no-data.txt" }],
    [{ path: "relative/report.txt" }],
    [{ path: "" }],
    [{ path: resolve("report.txt"), filename: "dir/name.txt" }],
    [{ path: resolve("report.txt"), bogus: 1 }],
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

test("a refused item names the field at fault, or the two kinds of file when neither fits", async () => {
  const cases: [object, string][] = [
    [{ data: "not base64!", filename: "bad.txt" }, "attachments.0.data: Must be padded base64."],
    [{ data: HELLO }, "attachments.0.filename: Invalid input: expected string, received undefined"],
    [
      { data: 5, filename: "a.txt" },
      "attachments.0.data: Invalid input: expected string, received number",
    ],
    [
      { data: HELLO, filename: "a.txt", spoiler: "yes" },
      "attachments.0.spoiler: Invalid input: expected boolean, received string",
    ],
    [{ data: HELLO, filename: "a.txt", bogus: 1 }, 'attachments.0: Unrecognized key: "bogus"'],
    [{ path: "relative/report.txt" }, "attachments.0.path: Must be an absolute path."],
    [{ path: "/up/a\0b.txt" }, "attachments.0.path: A path has no NUL character."],
    [{ path: `/${"a".repeat(4096)}` }, "attachments.0.path: Must be at most 4096 characters."],
    [
      { path: "/up/back\\slash.txt" },
      "attachments.0.filename: The file's own name is not a valid file name: give a filename.",
    ],
    [
      { path: "/up/line\nbreak.txt" },
      "attachments.0.filename: The file's own name is not a valid file name: give a filename.",
    ],
    [
      { path: "/up/.." },
      "attachments.0.filename: The file's own name is not a valid file name: give a filename.",
    ],
    [
      { path: "/up/a.txt", spoiler: "yes" },
      "attachments.0.spoiler: Invalid input: expected boolean, received string",
    ],
    [
      { filename: "no-data.txt" },
      "attachments.0: Give base64 data and a filename, or the path of a local file.",
    ],
    [
      { data: HELLO, filename: "a.txt", path: "/etc/passwd" },
      "attachments.0: Give base64 data and a filename, or the path of a local file.",
    ],
  ];
  for (const [item, said] of cases)
    await assert.rejects(run("discord_send_message", { attachments: [item] }), (err: unknown) => {
      assert.equal(formatToolError(err), `Invalid arguments. ${said}`);
      return true;
    });
});

test("files over the base64 cap are refused on every tool, before any Discord call", async () => {
  const { calls, payloads } = stubDiscord();
  const atCap = `${"A".repeat(MAX_BASE64_LENGTH - 2)}==`;
  const half = "A".repeat((MAX_BASE64_LENGTH / 2 + 4) & ~3);
  for (const tool of Object.keys(TOOLS)) {
    await assert.rejects(
      run(tool, {
        attachments: [{ data: "A".repeat(MAX_BASE64_LENGTH + 4), filename: "big.bin" }],
      }),
      (err: unknown) =>
        err instanceof ZodError &&
        err.message.includes(
          `Must be at most ${MAX_BASE64_LENGTH} base64 characters, just under 1 MiB.`,
        ),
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
        err instanceof ZodError &&
        err.message.includes(`The files must total at most ${MAX_BASE64_LENGTH} base64 characters`),
      tool,
    );
  }
  assert.equal(calls(), 0, "nothing may be fetched or sent");

  await run("discord_send_message", { attachments: [{ data: atCap, filename: "big.bin" }] });
  assert.equal(payloads[0].files?.[0].name, "big.bin");
  assert.ok((payloads[0].files?.[0].attachment as Buffer).length <= MAX_ATTACHMENT_BYTES);
});

test("the base64 cap decodes to under 1 MiB, padded or not: 1 MiB less a byte fits, 1 MiB does not", () => {
  assert.ok(Buffer.from("A".repeat(MAX_BASE64_LENGTH), "base64").length <= MAX_ATTACHMENT_BYTES);
  assert.ok(Buffer.from("A".repeat(MAX_BASE64_LENGTH + 4), "base64").length > MAX_ATTACHMENT_BYTES);
  assert.equal(Buffer.alloc(MAX_ATTACHMENT_BYTES - 1).toString("base64").length, MAX_BASE64_LENGTH);
  assert.ok(Buffer.alloc(MAX_ATTACHMENT_BYTES).toString("base64").length > MAX_BASE64_LENGTH);
});

test("ten small files go through in one message", async () => {
  const { payloads } = stubDiscord();
  const attachments = Array.from({ length: 10 }, (_, i) => ({ data: HELLO, filename: `${i}.txt` }));
  const result = await run("discord_send_message", { attachments });
  assert.equal(payloads[0].files?.length, 10);
  assert.match(textOf(result), / 10 files attached\.$/);
});

test("a send with files carries a nonce Discord enforces, and one without files does not", async () => {
  const { payloads } = stubDiscord();
  const nonceTools = [
    "discord_send_message",
    "discord_reply_message",
    "discord_send_embed",
    "discord_send_multiple_embeds",
    "discord_reply_to_forum",
  ];
  for (const tool of nonceTools) await run(tool, { attachments: FILES });
  const nonces = payloads.map((p) => p.nonce);
  assert.ok(
    nonces.every((n) => /^\d{17,20}$/.test(n ?? "")),
    JSON.stringify(nonces),
  );
  assert.equal(new Set(nonces).size, nonceTools.length, "one nonce per call");
  assert.ok(payloads.every((p) => p.enforceNonce === true));

  payloads.length = 0;
  for (const tool of nonceTools) await run(tool);
  assert.ok(payloads.every((p) => !("nonce" in p) && !("enforceNonce" in p)));
});

test("a forum post or webhook message with files is never sent twice", async () => {
  const { payloads } = stubDiscord();
  const TAG = "300000000000000011";
  await run("discord_create_forum_post", { attachments: FILES, applied_tags: [TAG] });
  await run("discord_send_webhook_message", { attachments: FILES });
  assert.deepEqual(
    payloads.map((p) => p.retries),
    [0, 0],
  );
  assert.equal(payloads[0].route, `/channels/${FORUM}/threads`);
  assert.deepEqual(payloads[0].appliedTags, [TAG]);

  payloads.length = 0;
  await run("discord_send_webhook_message");
  assert.equal(payloads[0].retries, 3, "a webhook message without files keeps the default retries");
});

test("a request that timed out says the message may have been posted", () => {
  const message = formatToolError(new DOMException("This operation was aborted", "AbortError"));
  assert.match(message, /timed out/);
  assert.match(message, /may or may not have taken effect/);
  assert.match(message, /Check the channel before retrying/);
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
  test(`${tool} sends the files and says how many it attached`, async () => {
    const { payloads } = stubDiscord();
    const result = await run(tool, { attachments: FILES });
    assert.equal(payloads.length, 1);
    const files = payloads[0].files!;
    if (tool !== "discord_create_forum_post")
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

const uploadDir = mkdtempSync(join(tmpdir(), "discord-mcp-send-"));
writeFileSync(join(uploadDir, "notes.txt"), "local notes");
after(() => rmSync(uploadDir, { recursive: true, force: true }));

/** Runs fn with DISCORD_UPLOAD_DIRS set to the test directory, then restores it. */
async function withUploadDir<T>(fn: () => Promise<T>): Promise<T> {
  const saved = process.env.DISCORD_UPLOAD_DIRS;
  process.env.DISCORD_UPLOAD_DIRS = uploadDir;
  try {
    return await fn();
  } finally {
    if (saved === undefined) delete process.env.DISCORD_UPLOAD_DIRS;
    else process.env.DISCORD_UPLOAD_DIRS = saved;
  }
}

for (const tool of Object.keys(TOOLS)) {
  test(`${tool} hands discord.js a local file's bytes, next to base64 data`, async () => {
    const { payloads } = stubDiscord();
    const attachments = [{ path: join(uploadDir, "notes.txt"), description: "Notes" }, FILES[0]];
    const result = await withUploadDir(() => run(tool, { attachments }));
    assert.match(textOf(result), /\. 2 files attached\.$/);
    const files = payloads[0].files!;
    assert.deepEqual(
      files.map((f) => [f.name, f.description]),
      [
        ["notes.txt", "Notes"],
        ["report.txt", null],
      ],
    );
    const content = files[0].attachment;
    assert.ok(Buffer.isBuffer(content), "the bytes, not the path");
    assert.equal(content.toString(), "local notes");
  });
}

test("a refused path posts nothing, with the same answer on every tool", async () => {
  const { payloads } = stubDiscord();
  const paths = [
    join(tmpdir(), "discord-mcp-not-there", "a.txt"),
    resolve("package.json"),
    join(uploadDir, "missing.txt"),
    uploadDir,
  ];
  await withUploadDir(async () => {
    for (const tool of Object.keys(TOOLS))
      for (const path of paths)
        await assert.rejects(run(tool, { attachments: [{ path }] }), (err: Error) => {
          assert.equal(err.message, `"${path}" is not a file inside DISCORD_UPLOAD_DIRS.`, tool);
          return true;
        });
  });
  assert.equal(payloads.length, 0, "nothing may be sent");
});
