import {
  ButtonStyle,
  ComponentType,
  Constants,
  MessageReferenceType,
  MessageType,
  Poll,
  Routes,
  SnowflakeUtil,
  makeURLSearchParams,
  type APIButtonComponentWithURL,
  type APIMessage,
  type APIMessageComponent,
  type APIMessageSnapshotFields,
  type GuildTextBasedChannel,
  type RESTGetAPIChannelMessagesQuery,
  type ThreadChannel,
} from "discord.js";
import { z } from "zod";
import { assertCanReadHistory, discord } from "./client.js";
import { embedField, embedSummary } from "./embeds.js";
import { messageAuthor, messageAuthorShape } from "./tools/define.js";
import { summarizePoll } from "./tools/polls.js";

/** An object another output schema already describes: five tools list this one, so it is not repeated. */
const describedElsewhere = z.looseObject({});

/** A message as every read tool reports it. An optional key is left out when it does not apply. */
export const messageSummary = z.object({
  id: z.string(),
  author: z.string(),
  ...messageAuthorShape,
  bot: z.literal(true).optional(),
  type: z.string().optional().describe("System messages only."),
  content: z.string(),
  timestamp: z.string(),
  edited_at: z.string().optional(),
  reply_to: z.string().optional().describe("ID of the message replied to, even if deleted."),
  embeds: z.array(embedSummary).optional(),
  stickers: z.array(z.string()).optional(),
  components: z
    .string()
    .optional()
    .describe("Components V2 text, and link buttons as [label](url)."),
  forwarded: z
    .object({
      channel_id: z.string().optional(),
      message_id: z.string().optional(),
      content: z.string(),
      embeds: z.array(describedElsewhere).optional(),
      stickers: z.array(z.string()).optional(),
      components: z.string().optional(),
      attachments: z.number(),
    })
    .optional()
    .describe("The original of a forward, whose own content is empty."),
  poll: describedElsewhere.optional().describe("Same object as discord_get_poll_results."),
  reactions: z.array(z.object({ emoji: z.string(), count: z.number() })).optional(),
});

/** Mirrors discord.js `User#tag`, which raw API users lack. Both "0" and "0000" mean migrated. */
function userTag(user: { username: string; discriminator: string }): string {
  return user.discriminator === "0" || user.discriminator === "0000"
    ? user.username
    : `${user.username}#${user.discriminator}`;
}

type Components = readonly APIMessageComponent[] | null | undefined;

function* walkComponents(components: Components): Generator<APIMessageComponent> {
  for (const component of components ?? []) {
    yield component;
    if ("components" in component) yield* walkComponents(component.components);
    if ("accessory" in component && component.accessory)
      yield* walkComponents([component.accessory]);
  }
}

/**
 * A link button as a Markdown link, or its address alone when nothing in it is visible.
 * Brackets, and parentheses in the address, are escaped: neither part can close the link
 * early and show another address.
 */
function linkText({ label, emoji, url }: APIButtonComponentWithURL): string {
  const text = [label, emoji?.name].find((name) => name && /[^\s\p{Cc}\p{Cf}]/u.test(name));
  if (!text) return url;
  const address = url
    .replace(/[()]/g, (c) => (c === "(" ? "%28" : "%29"))
    .replace(/\s/g, encodeURIComponent);
  return `[${text.replace(/[\\[\]]/g, "\\$&")}](${address})`;
}

/** The text a reader sees in the components, in order, with link buttons written as Markdown links. */
function componentsText(components: Components): string {
  const lines: string[] = [];
  for (const c of walkComponents(components)) {
    if (c.type === ComponentType.TextDisplay) lines.push(c.content);
    if (c.type === ComponentType.Button && c.style === ButtonStyle.Link) lines.push(linkText(c));
  }
  return lines.join("\n");
}

function bodyFields(m: Pick<APIMessageSnapshotFields, "embeds" | "sticker_items" | "components">) {
  const components = componentsText(m.components);
  return {
    ...embedField(m.embeds ?? []),
    ...(m.sticker_items?.length ? { stickers: m.sticker_items.map((s) => s.name) } : {}),
    ...(components ? { components } : {}),
  };
}

/** Pins, crossposts and forwards carry a reference too, so only the message type tells a reply. */
function referenceFields(m: APIMessage) {
  const ref = m.message_reference;
  if (m.type === MessageType.Reply && ref?.message_id) return { reply_to: ref.message_id };
  if (ref?.type !== MessageReferenceType.Forward) return {};
  const original = m.message_snapshots?.[0]?.message;
  return {
    forwarded: {
      ...(ref.channel_id ? { channel_id: ref.channel_id } : {}),
      ...(ref.message_id ? { message_id: ref.message_id } : {}),
      content: original?.content ?? "",
      ...(original ? bodyFields(original) : {}),
      attachments: original?.attachments?.length ?? 0,
    },
  };
}

function pollField(m: APIMessage) {
  if (!m.poll) return {};
  const poll: Poll = Reflect.construct(Poll, [discord, m.poll, { id: m.id }, { id: m.channel_id }]);
  return { poll: summarizePoll(poll) };
}

const sentAt = (m: APIMessage) => SnowflakeUtil.timestampFrom(m.id);

/** Sums up a message as the Discord API returns it, from a channel, its pins or a search. */
export function summarizeMessage(m: APIMessage): z.infer<typeof messageSummary> {
  const system = !Constants.NonSystemMessageTypes.some((type) => type === m.type);
  return {
    id: m.id,
    author: userTag(m.author),
    ...messageAuthor(m.author.id, m.webhook_id),
    ...(m.author.bot && !m.webhook_id ? { bot: true } : {}),
    ...(system ? { type: MessageType[m.type] ?? String(m.type) } : {}),
    content: m.content,
    timestamp: new Date(sentAt(m)).toISOString(),
    ...(m.edited_timestamp ? { edited_at: new Date(m.edited_timestamp).toISOString() } : {}),
    ...referenceFields(m),
    ...bodyFields(m),
    ...pollField(m),
    ...(m.reactions?.length
      ? {
          reactions: m.reactions.map(({ emoji, count }) => ({
            emoji: emoji.id ? `${emoji.name ?? "_"}:${emoji.id}` : (emoji.name ?? ""),
            count,
          })),
        }
      : {}),
  };
}

/**
 * One page of a channel's history, oldest first, straight from the API. `messages.fetch`
 * merges each message into its cached copy, even with `cache: false`. A message this
 * process sent then keeps reactions that were removed since, and two forwards of one
 * message share a single snapshot.
 */
export async function fetchMessages(
  channel: GuildTextBasedChannel | ThreadChannel,
  query: RESTGetAPIChannelMessagesQuery,
): Promise<APIMessage[]> {
  const page = (await discord.rest.get(Routes.channelMessages(channel.id), {
    query: makeURLSearchParams(query),
  })) as APIMessage[];
  if (page.length === 0) assertCanReadHistory(channel);
  return page.sort((a, b) => sentAt(a) - sentAt(b));
}
