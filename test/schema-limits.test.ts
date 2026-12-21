import { test, mock, afterEach } from "node:test";
import assert from "node:assert/strict";
import { ZodError } from "zod";
import { discord } from "../src/client.js";
import { messageText, textUpTo } from "../src/tools/define.js";
import { buildEmbed, embedObjectSchema, type EmbedInput } from "../src/embeds.js";
import { formatToolError } from "../src/errors.js";
import { MAX_BASE64_LENGTH } from "../src/attachments.js";
import { selectModules } from "../src/tools/index.js";
import type { ToolModule } from "../src/tools/types.js";
import messages from "../src/tools/messages.js";
import channels from "../src/tools/channels.js";
import roles from "../src/tools/roles.js";
import forums from "../src/tools/forums.js";
import webhooks from "../src/tools/webhooks.js";
import scheduledEvents from "../src/tools/scheduledEvents.js";
import dm from "../src/tools/dm.js";
import moderation from "../src/tools/moderation.js";
import members from "../src/tools/members.js";
import polls from "../src/tools/polls.js";

afterEach(() => mock.restoreAll());

type Schema = Record<string, unknown> & {
  properties?: Record<string, Schema>;
  items?: Schema;
  anyOf?: Schema[];
};

function inputSchema(mod: ToolModule, tool: string): Schema {
  const def = mod.definitions.find((d) => d.name === tool);
  assert.ok(def, `${tool} not found`);
  return def.inputSchema as Schema;
}

/** A schema and, for a nullable or union field, each of its alternatives. */
const variants = (s: Schema) => [s, ...(s.anyOf ?? [])];

/** The schema at `path`, taking a property from the first union alternative that has it. */
function schemaAt(schema: Schema, path: (string | number)[]): Schema {
  return path.reduce<Schema>((node, key) => {
    const next =
      typeof key === "number"
        ? node.items
        : variants(node)
            .map((v) => v.properties?.[key])
            .find(Boolean);
    assert.ok(next, `no schema at ${path.join(".")}`);
    return next;
  }, schema);
}

/**
 * Builds args holding `value` at `path`, e.g. ["embeds", 0, "fields"] gives { embeds: [{ fields }] }.
 * `siblings` go next to it, for a union item that only reports its own issues once it is recognized.
 */
function argsWith(
  path: (string | number)[],
  value: unknown,
  siblings: object = {},
): Record<string, unknown> {
  return path.reduceRight<unknown>(
    (inner, key, i) =>
      typeof key === "number" ? [inner] : { ...(i === path.length - 1 && siblings), [key]: inner },
    value,
  ) as Record<string, unknown>;
}

/** A valid base64 file, so that an attachment item is read as one. */
const ATTACHMENT = { data: "aGk=", filename: "a.txt" };

/** Runs a handler on args that miss a required ID, so parsing always fails before any request. */
async function issuesFor(mod: ToolModule, tool: string, args: Record<string, unknown>) {
  try {
    await mod.handlers.get(tool)!(args);
  } catch (err) {
    assert.ok(err instanceof ZodError, `${tool} must fail at parse time, got ${String(err)}`);
    return err.issues;
  }
  assert.fail(`${tool} accepted args without its required ID`);
}

const FIELD = { name: "n", value: "v" };

const LIMITS: [ToolModule, string, (string | number)[], number][] = [
  [messages, "discord_send_message", ["content"], 2000],
  [messages, "discord_reply_message", ["content"], 2000],
  [messages, "discord_edit_message", ["content"], 2000],
  [messages, "discord_create_thread", ["name"], 100],
  [messages, "discord_send_embed", ["content"], 2000],
  [messages, "discord_send_embed", ["fields"], 25],
  [messages, "discord_edit_embed", ["fields"], 25],
  [messages, "discord_send_multiple_embeds", ["content"], 2000],
  [messages, "discord_send_multiple_embeds", ["embeds", 0, "fields"], 25],
  [channels, "discord_create_channel", ["name"], 100],
  [channels, "discord_edit_channel", ["name"], 100],
  [channels, "discord_edit_channel", ["topic"], 4096],
  [roles, "discord_create_role", ["name"], 100],
  [roles, "discord_edit_role", ["name"], 100],
  [forums, "discord_create_forum_channel", ["name"], 100],
  [forums, "discord_create_forum_post", ["title"], 100],
  [forums, "discord_create_forum_post", ["content"], 2000],
  [forums, "discord_reply_to_forum", ["content"], 2000],
  [forums, "discord_set_forum_tags", ["tags", 0, "name"], 50],
  [polls, "discord_create_poll", ["question"], 300],
  [polls, "discord_create_poll", ["answers", 0, "text"], 55],
  [forums, "discord_update_forum_post", ["title"], 100],
  [webhooks, "discord_create_webhook", ["name"], 80],
  [webhooks, "discord_send_webhook_message", ["content"], 2000],
  [webhooks, "discord_send_webhook_message", ["embeds", 0, "fields"], 25],
  [webhooks, "discord_edit_webhook", ["name"], 80],
  [webhooks, "discord_edit_webhook_message", ["content"], 2000],
  [webhooks, "discord_edit_webhook_message", ["embeds", 0, "fields"], 25],
  [scheduledEvents, "discord_create_scheduled_event", ["name"], 100],
  [scheduledEvents, "discord_create_scheduled_event", ["description"], 1000],
  [scheduledEvents, "discord_edit_scheduled_event", ["name"], 100],
  [scheduledEvents, "discord_edit_scheduled_event", ["description"], 1000],
  [dm, "discord_send_dm", ["content"], 2000],
  [dm, "discord_send_dm_embed", ["content"], 2000],
  [dm, "discord_send_dm_embed", ["fields"], 25],
  [dm, "discord_edit_dm", ["content"], 2000],
  [dm, "discord_edit_dm_embed", ["content"], 2000],
  [dm, "discord_edit_dm_embed", ["fields"], 25],
  [dm, "discord_reply_dm", ["content"], 2000],
  [members, "discord_set_nickname", ["nickname"], 32],
  ...(
    [
      [messages, "discord_send_message"],
      [messages, "discord_reply_message"],
      [messages, "discord_send_embed"],
      [messages, "discord_send_multiple_embeds"],
      [forums, "discord_create_forum_post"],
      [forums, "discord_reply_to_forum"],
      [webhooks, "discord_send_webhook_message"],
    ] as const
  ).flatMap(([mod, tool]): [ToolModule, string, (string | number)[], number][] => [
    [mod, tool, ["attachments", 0, "data"], MAX_BASE64_LENGTH],
    [mod, tool, ["attachments", 0, "filename"], 255],
    [mod, tool, ["attachments", 0, "description"], 1024],
  ]),
];

for (const [mod, tool, path, max] of LIMITS) {
  const where = `${tool}.${path.join(".")}`;
  const isList = path.at(-1) === "fields";
  const sized = (n: number) => (isList ? Array.from({ length: n }, () => FIELD) : "x".repeat(n));
  const siblings = path[0] === "attachments" ? ATTACHMENT : {};

  test(`${where} advertises and enforces its limit of ${max}`, async () => {
    const node = schemaAt(inputSchema(mod, tool), path);
    assert.ok(variants(node).some((v) => v[isList ? "maxItems" : "maxLength"] === max));
    assert.match(String(node.description), new RegExp(`(max|up to) ${max}\\b`, "i"));

    const over = await issuesFor(mod, tool, argsWith(path, sized(max + 1), siblings));
    assert.ok(
      over.some((i) => JSON.stringify(i.path) === JSON.stringify(path)),
      `${max + 1} must be refused at ${where}`,
    );
    const at = await issuesFor(mod, tool, argsWith(path, sized(max), siblings));
    assert.ok(
      !at.some((i) => JSON.stringify(i.path) === JSON.stringify(path)),
      `${max} must be accepted at ${where}`,
    );
  });
}

const EMBED_TOOLS: [ToolModule, string, (string | number)[]][] = [
  [messages, "discord_send_embed", []],
  [messages, "discord_edit_embed", []],
  [messages, "discord_send_multiple_embeds", ["embeds", 0]],
  [webhooks, "discord_send_webhook_message", ["embeds", 0]],
  [webhooks, "discord_edit_webhook_message", ["embeds", 0]],
  [dm, "discord_send_dm_embed", []],
  [dm, "discord_edit_dm_embed", []],
];

/** The limits EmbedBuilder checks, by path inside one embed. */
const EMBED_LIMITS: [(string | number)[], number][] = [
  [["title"], 256],
  [["description"], 4096],
  [["fields", 0, "name"], 256],
  [["fields", 0, "value"], 1024],
  [["author", "name"], 256],
  [["footer"], 2048],
];

/** `value` at `path`, with the siblings a field or an author needs to parse. */
function embedWith(path: (string | number)[], value: string): Record<string, unknown> {
  if (path[0] === "fields") return { fields: [{ ...FIELD, [path[2]]: value }] };
  if (path[0] === "author") return { author: { name: value } };
  return { [path[0]]: value };
}

for (const [field, max] of EMBED_LIMITS) {
  const name = field.join(".");
  test(`embed ${name} advertises and enforces its limit of ${max} on every embed tool`, async () => {
    for (const [mod, tool, prefix] of EMBED_TOOLS) {
      const path = [...prefix, ...field];
      const where = `${tool}.${path.join(".")}`;
      const node = schemaAt(inputSchema(mod, tool), path);
      assert.ok(
        variants(node).some((v) => v.maxLength === max),
        `${where} must advertise maxLength ${max}`,
      );
      const args = (text: string) =>
        prefix.length ? argsWith(prefix, embedWith(field, text)) : embedWith(field, text);

      const over = await issuesFor(mod, tool, args("x".repeat(max + 1)));
      const issue = over.find((i) => JSON.stringify(i.path) === JSON.stringify(path));
      assert.ok(issue, `${max + 1} must be refused at ${where}`);
      assert.equal(
        formatToolError(new ZodError([issue])),
        `Invalid arguments. ${path.join(".")}: Must be at most ${max} characters, most emoji counting as 2.`,
      );
      const at = await issuesFor(mod, tool, args("x".repeat(max)));
      assert.ok(
        !at.some((i) => JSON.stringify(i.path) === JSON.stringify(path)),
        `${max} must be accepted at ${where}`,
      );
    }
  });
}

test("an embed the schema accepts is one EmbedBuilder accepts, emoji included", () => {
  const emoji = "\u{1F600}";
  for (const [field, max] of EMBED_LIMITS) {
    for (const text of [emoji.repeat(max / 2), emoji.repeat(max / 2 + 1), emoji.repeat(max)]) {
      const embed = embedWith(field, text);
      const parsed = embedObjectSchema.safeParse(embed);
      assert.equal(
        parsed.success,
        text.length <= max,
        `${field.join(".")}: ${[...text].length} emoji are ${text.length} UTF-16 units`,
      );
      if (parsed.success) assert.doesNotThrow(() => buildEmbed(parsed.data));
      else assert.throws(() => buildEmbed(embed as EmbedInput));
    }
  }
});

test("clone_channel bounds new_name to 100 characters, like create_channel and edit_channel", async () => {
  const node = schemaAt(inputSchema(channels, "discord_clone_channel"), ["new_name"]);
  assert.equal(node.maxLength, 100);
  assert.equal(
    node.description,
    "Optional name for the clone. Defaults to the source channel's name.",
  );
  const over = await issuesFor(channels, "discord_clone_channel", { new_name: "x".repeat(101) });
  assert.deepEqual(
    over.find((i) => i.path[0] === "new_name")?.message,
    "Must be at most 100 characters.",
  );
  const at = await issuesFor(channels, "discord_clone_channel", { new_name: "x".repeat(100) });
  assert.ok(!at.some((i) => i.path[0] === "new_name"));
});

test("text limits count code points, as JSON Schema's maxLength does", () => {
  const emoji = "\u{1F600}";
  assert.ok(messageText.safeParse(emoji.repeat(2000)).success, "2000 emoji are 2000 characters");
  assert.ok(!messageText.safeParse(emoji.repeat(2001)).success);
  assert.ok(textUpTo(20).safeParse(emoji.repeat(20)).success);
  assert.ok(!textUpTo(20).safeParse("x".repeat(21)).success);
  assert.equal(
    textUpTo(20).safeParse("x".repeat(21)).error?.issues[0].message,
    "Must be at most 20 characters.",
  );
});

function describedProperties(schema: Schema, path: string, out: [string, Schema, string][]) {
  if (typeof schema.description === "string") out.push([path, schema, schema.description]);
  for (const [key, child] of Object.entries(schema.properties ?? {}))
    describedProperties(child, `${path}.${key}`, out);
  if (schema.items) describedProperties(schema.items, `${path}[]`, out);
  for (const [i, alternative] of (schema.anyOf ?? []).entries())
    describedProperties(alternative, `${path}|${i}`, out);
}

test("every limit a parameter's text announces is carried by its schema", () => {
  delete process.env.DISCORD_MCP_TOOLSETS;
  const props: [string, Schema, string][] = [];
  for (const mod of selectModules())
    for (const def of mod.definitions)
      describedProperties(def.inputSchema as Schema, def.name, props);

  let checked = 0;
  for (const [path, schema, text] of props) {
    const chars = /\bmax (\d+) characters\b/i.exec(text);
    if (chars) {
      checked++;
      const n = Number(chars[1]);
      assert.ok(
        variants(schema).some((v) => v.maxLength === n),
        `${path} says max ${n} characters`,
      );
    }
    const items = /\b(?:up to|max) (\d+)\b/i.exec(text);
    if (items && !chars && variants(schema).some((v) => v.type === "array")) {
      checked++;
      const n = Number(items[1]);
      assert.ok(
        variants(schema).some((v) => v.maxItems === n),
        `${path} says up to ${n} items`,
      );
    }
    const range = /\((\d+)\s*[–-]\s*(\d+)[),]/.exec(text);
    if (range && schema.type === "integer") {
      checked++;
      assert.equal(schema.minimum, Number(range[1]), `${path} minimum`);
      assert.equal(schema.maximum, Number(range[2]), `${path} maximum`);
    }
  }
  assert.ok(checked >= LIMITS.length, `only ${checked} announced limits found`);
});

test("get_audit_log advertises action_type as a plain integer, with no enum from discord.js", async () => {
  const actionType = inputSchema(moderation, "discord_get_audit_log").properties!.action_type;
  assert.equal(actionType.type, "integer");
  assert.equal(actionType.minimum, 1);
  assert.equal(actionType.anyOf, undefined);
  assert.equal(actionType.enum, undefined);

  const fetchAuditLogs = mock.fn(async () => ({ entries: [] }));
  mock.method(discord.guilds, "fetch", async () => ({ fetchAuditLogs }));
  const run = moderation.handlers.get("discord_get_audit_log")!;
  // 16 and 33 are the IDs newer discord-api-types releases added to the enum.
  for (const type of [22, 16, 33, 999]) {
    const result = await run({ guild_id: "100000000000000001", action_type: type });
    assert.ok(!result.isError);
  }
  assert.deepEqual(
    fetchAuditLogs.mock.calls.map((c) => (c.arguments as unknown as [{ type: number }])[0].type),
    [22, 16, 33, 999],
  );
  for (const bad of [0, -1, 2.5, "22"])
    await assert.rejects(run({ guild_id: "100000000000000001", action_type: bad }), ZodError);
  assert.equal(fetchAuditLogs.mock.callCount(), 4);
});
