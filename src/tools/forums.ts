import {
  ChannelType,
  ForumChannel,
  MessagePayload,
  Routes,
  ThreadChannel,
  type APIThreadChannel,
  type GuildForumTag,
  type GuildForumTagEmoji,
  type MessageTarget,
} from "discord.js";
import { z } from "zod";
import {
  attachmentsShape,
  filesNote,
  hasMessageBody,
  toFiles,
  uploadOptions,
  type AttachmentInput,
} from "../attachments.js";
import {
  discord,
  fetchChannelChecked,
  getThreadChannel,
  assertCanAttach,
  assertCanReadHistory,
  restWithoutRetry,
} from "../client.js";
import { MAX_FETCH_LIMIT, MIN_ARCHIVED_THREAD_LIMIT } from "../constants.js";
import { embedSummary, embedField } from "../embeds.js";
import {
  defineTool,
  defineModule,
  snowflake,
  guildId,
  intIn,
  messageText,
  textUpTo,
  structured,
  messageAuthor,
  messageAuthorShape,
} from "./define.js";

const threadId = snowflake.describe("ID (snowflake) of the forum post (thread).");

/** Shape of a forum post (thread) summary, shared by the post getter and thread lister. */
const threadSummary = z.object({
  id: z.string(),
  name: z.string(),
  archived: z.boolean().nullable(),
  locked: z.boolean().nullable(),
  messageCount: z.number().nullable(),
  appliedTags: z.array(z.string()),
  createdAt: z.string().nullable(),
});

/**
 * Fetches a channel by ID and guarantees it is a forum channel.
 */
async function getForumChannel(channelId: string, { force = false } = {}): Promise<ForumChannel> {
  const channel = await fetchChannelChecked(channelId, { force });
  if (!channel || channel.type !== ChannelType.GuildForum)
    throw new Error(`Channel ${channelId} is not a forum channel or doesn't exist.`);
  return channel as ForumChannel;
}

/**
 * Creates a forum post with files as forum.threads.create would, through a REST client that
 * never re-sends: Discord ignores the starter message's nonce, so a retry would post twice.
 */
async function createPostWithFiles(
  forum: ForumChannel,
  post: { name: string; content?: string; appliedTags: string[] },
  attachments: readonly AttachmentInput[],
): Promise<APIThreadChannel> {
  const { body, files } = await MessagePayload.create(forum.threads as unknown as MessageTarget, {
    content: post.content || undefined,
    files: await toFiles(attachments),
  })
    .resolveBody()
    .resolveFiles();
  return (await restWithoutRetry().post(Routes.threads(forum.id), {
    body: {
      name: post.name,
      auto_archive_duration: forum.defaultAutoArchiveDuration ?? undefined,
      applied_tags: post.appliedTags,
      message: body,
    },
    files: files ?? undefined,
  })) as APIThreadChannel;
}

const tagInput = z.strictObject({
  name: textUpTo(50).describe("Tag label (max 50 characters)."),
  emoji_name: z
    .string()
    .min(1)
    .nullable()
    .optional()
    .describe(
      "Unicode emoji shown on the tag. On an existing tag, omit to keep its emoji; null removes it.",
    ),
  emoji_id: snowflake
    .nullable()
    .optional()
    .describe(
      "ID (snowflake) of a custom server emoji shown on the tag, instead of emoji_name. On an existing tag, omit to keep its emoji; null removes it.",
    ),
  moderated: z
    .boolean()
    .optional()
    .describe(
      "If true, only members with Manage Threads can apply this tag. On an existing tag, omit to keep its value; a new tag defaults to false.",
    ),
});

type TagInput = z.infer<typeof tagInput>;

/** Discord rejects a tag emoji with both fields set, and discord.js writes back both as read. */
function oneEmojiField(emoji: GuildForumTagEmoji | null | undefined): GuildForumTagEmoji | null {
  if (emoji?.id) return { id: emoji.id, name: null };
  return emoji?.name ? { id: null, name: emoji.name } : null;
}

/** A string sets the emoji, null removes it, and omitting both keeps the existing tag's emoji. */
function tagEmoji(input: TagInput, existing?: GuildForumTag): GuildForumTagEmoji | null {
  if (input.emoji_id) return { id: input.emoji_id, name: null };
  if (input.emoji_name) return { id: null, name: input.emoji_name };
  if (input.emoji_id === null || input.emoji_name === null) return null;
  return oneEmojiField(existing?.emoji);
}

function sameEmoji(a: GuildForumTagEmoji | null, b: GuildForumTagEmoji | null): boolean {
  const [x, y] = [oneEmojiField(a), oneEmojiField(b)];
  return x?.id === y?.id && x?.name === y?.name;
}

/** Tool definitions for managing forum channels, posts, tags, and threads. */
const tools = [
  defineTool({
    name: "discord_get_forum_channels",
    description:
      "List the forum channels in a server (id, name, topic, parent category). From November 16, 2026, Discord leaves out forums the bot cannot view. Read-only. Use discord_get_forum_tags to see a forum's available tags, or discord_list_forum_threads for its posts. discord_list_channels lists forums too, along with every other channel.",
    annotations: { title: "List forum channels", readOnlyHint: true, openWorldHint: true },
    schema: z.object({
      guild_id: guildId,
    }),
    outputSchema: z.object({
      channels: z.array(
        z.object({
          id: z.string(),
          name: z.string(),
          topic: z.string().nullable(),
          parentId: z.string().nullable(),
        }),
      ),
    }),
    handle: async ({ guild_id }) => {
      const guild = await discord.guilds.fetch(guild_id);
      const channels = await guild.channels.fetch();
      const forums = [...channels.values()]
        .filter((c) => c && c.type === ChannelType.GuildForum)
        .map((c) => ({
          id: c!.id,
          name: c!.name,
          topic: (c as ForumChannel).topic,
          parentId: c!.parentId,
        }));
      return structured({ channels: forums });
    },
  }),
  defineTool({
    name: "discord_create_forum_channel",
    description:
      "Create a new forum channel in a server. A forum holds posts (threads) rather than a linear message feed. Requires the Manage Channels permission. Use discord_create_channel for text/voice channels instead. Returns the new channel's name and ID.",
    annotations: {
      title: "Create forum channel",
      readOnlyHint: false,
      destructiveHint: false,
      idempotentHint: false,
      openWorldHint: true,
    },
    schema: z.object({
      guild_id: guildId,
      name: textUpTo(100).describe("Name of the new forum channel (max 100 characters)."),
      topic: z.string().optional().describe("Guidelines/topic text shown at the top of the forum."),
      category_id: snowflake
        .optional()
        .describe("Optional category (snowflake) to nest the forum under."),
    }),
    handle: async ({ guild_id, name, topic, category_id }) => {
      const guild = await discord.guilds.fetch(guild_id);
      const created = await guild.channels.create({
        name,
        type: ChannelType.GuildForum,
        topic,
        parent: category_id,
      });
      return {
        content: [
          { type: "text", text: `✅ Forum channel #${created.name} created (id: ${created.id}).` },
        ],
      };
    },
  }),
  defineTool({
    name: "discord_create_forum_post",
    description:
      "Create a new post (a thread with a starter message) in a forum channel. Requires the Send Messages permission (Discord ignores Create Public Threads for forum posts), plus Attach Files for attachments. Use discord_reply_to_forum to add follow-up messages. Returns the new post's name and thread ID. Find tag IDs with discord_get_forum_tags; for a thread in a text channel, use discord_create_thread.",
    annotations: {
      title: "Create forum post",
      readOnlyHint: false,
      destructiveHint: false,
      idempotentHint: false,
      openWorldHint: true,
    },
    schema: z
      .object({
        forum_channel_id: snowflake.describe("ID (snowflake) of the forum channel to post in."),
        title: textUpTo(100).describe(
          "Title of the post, used as the thread name (max 100 characters).",
        ),
        content: messageText
          .optional()
          .describe(
            "Body of the post's starter message (max 2000 characters). Optional with attachments.",
          ),
        applied_tags: z
          .array(z.string())
          .optional()
          .describe("Optional tag IDs to apply. Get valid IDs from discord_get_forum_tags."),
        ...attachmentsShape,
      })
      .refine(hasMessageBody, "At least one of content or attachments is required."),
    handle: async ({ forum_channel_id, title, content, applied_tags, attachments }) => {
      const forum = await getForumChannel(forum_channel_id);
      if (attachments) assertCanAttach(forum);
      const appliedTags = applied_tags ?? [];
      const thread = attachments
        ? await createPostWithFiles(forum, { name: title, content, appliedTags }, attachments)
        : await forum.threads.create({ name: title, message: { content }, appliedTags });
      return {
        content: [
          {
            type: "text",
            text: `✅ Forum post "${thread.name}" created (id: ${thread.id}) in #${forum.name}.${filesNote(attachments)}`,
          },
        ],
      };
    },
  }),
  defineTool({
    name: "discord_get_forum_post",
    description:
      "Get a forum post's details (title, archived/locked state, applied tags, message count) plus its recent messages, oldest-to-newest. Read-only. Pass the post's thread_id. Requires the View Channel and Read Message History permissions on the forum; without Read Message History an empty message list fails with an error naming the permission. Returns a JSON object. Find posts with discord_list_forum_threads; to page through a long post, use discord_read_messages with its thread ID.",
    annotations: { title: "Get forum post", readOnlyHint: true, openWorldHint: true },
    longResult: true,
    schema: z.object({
      thread_id: threadId,
      limit: intIn(1, 100)
        .default(20)
        .describe("How many recent messages to include (1–100). Default 20."),
    }),
    outputSchema: threadSummary.extend({
      messages: z.array(
        z.object({
          id: z.string(),
          author: z.string(),
          ...messageAuthorShape,
          content: z.string(),
          timestamp: z.string(),
          embeds: z.array(embedSummary).optional(),
        }),
      ),
    }),
    handle: async ({ thread_id, limit }) => {
      const thread = await getThreadChannel(thread_id);
      const messages = await thread.messages.fetch({ limit, cache: false });
      if (messages.size === 0) assertCanReadHistory(thread);
      const result = {
        id: thread.id,
        name: thread.name,
        archived: thread.archived,
        locked: thread.locked,
        messageCount: thread.messageCount,
        appliedTags: thread.appliedTags,
        createdAt: thread.createdAt?.toISOString() ?? null,
        messages: [...messages.values()]
          .sort((a, b) => a.createdTimestamp - b.createdTimestamp)
          .map((m) => ({
            id: m.id,
            author: m.author.tag,
            ...messageAuthor(m.author.id, m.webhookId),
            content: m.content,
            timestamp: m.createdAt.toISOString(),
            ...embedField(m.embeds),
          })),
      };
      return structured(result);
    },
  }),
  defineTool({
    name: "discord_list_forum_threads",
    description:
      "List posts in a forum channel. Returns { threads: [...], hasMore, nextBefore }. The first call (no `before`) includes all active posts plus the first page of archived posts; archived posts are paginated, so if hasMore is true pass nextBefore back as `before` to fetch older archived posts. messageCount excludes the starter message and deleted messages, and is inaccurate above 50 for threads created before July 1, 2022. Use discord_get_forum_post to read one post's messages. For threads in a text or announcement channel, use discord_list_channel_threads. Find forum IDs with discord_get_forum_channels. Requires the View Channel and Read Message History permissions.",
    annotations: { title: "List forum threads", readOnlyHint: true, openWorldHint: true },
    schema: z.object({
      forum_channel_id: snowflake.describe(
        "ID (snowflake) of the forum channel to list posts from.",
      ),
      limit: intIn(MIN_ARCHIVED_THREAD_LIMIT, MAX_FETCH_LIMIT)
        .default(MAX_FETCH_LIMIT)
        .describe("Max archived posts per page (2–100). Default 100."),
      before: z.iso
        .datetime({ offset: true })
        .optional()
        .describe(
          "Pagination cursor: an ISO timestamp. Pass the previous response's nextBefore to fetch older archived posts. When set, active posts are omitted.",
        ),
    }),
    outputSchema: z.object({
      threads: z.array(threadSummary),
      hasMore: z.boolean(),
      nextBefore: z.string().nullable(),
    }),
    handle: async ({ forum_channel_id, limit, before }) => {
      const forum = await getForumChannel(forum_channel_id);
      const beforeDate = before !== undefined ? new Date(before) : undefined;
      const collected: ThreadChannel[] = [];
      if (beforeDate === undefined) {
        const active = await forum.threads.fetchActive();
        collected.push(...active.threads.values());
      }
      const archived = await forum.threads.fetchArchived({ limit, before: beforeDate });
      collected.push(...archived.threads.values());
      const threads = collected.map((t) => ({
        id: t.id,
        name: t.name,
        archived: t.archived,
        locked: t.locked,
        messageCount: t.messageCount,
        appliedTags: t.appliedTags,
        createdAt: t.createdAt?.toISOString() ?? null,
      }));
      const lastArchived = archived.threads.last();
      const nextBefore = archived.hasMore
        ? (lastArchived?.archivedAt?.toISOString() ?? null)
        : null;
      return structured({ threads, hasMore: archived.hasMore, nextBefore });
    },
  }),
  defineTool({
    name: "discord_reply_to_forum",
    description:
      "Post a follow-up message inside an existing forum post (thread). Requires the Send Messages in Threads permission (shown as 'Send Messages in Posts' for forums), plus Attach Files for attachments. Use discord_create_forum_post to start a new post instead. Returns the new message ID. Works on any thread, not only forum posts, and adds no reply reference: discord_send_message with the thread ID does the same. To quote a message, use discord_reply_message.",
    annotations: {
      title: "Reply to forum post",
      readOnlyHint: false,
      destructiveHint: false,
      idempotentHint: false,
      openWorldHint: true,
    },
    schema: z
      .object({
        thread_id: snowflake.describe("ID (snowflake) of the forum post (thread) to reply in."),
        content: messageText
          .optional()
          .describe(
            "Plain-text body of the reply (max 2000 characters). Optional with attachments.",
          ),
        ...attachmentsShape,
      })
      .refine(hasMessageBody, "At least one of content or attachments is required."),
    handle: async ({ thread_id, content, attachments }) => {
      const thread = await getThreadChannel(thread_id);
      if (attachments) assertCanAttach(thread);
      const upload = await uploadOptions(attachments);
      const sent = await thread.send({ content: content || undefined, ...upload });
      return {
        content: [
          {
            type: "text",
            text: `✅ Reply sent (id: ${sent.id}) in thread "${thread.name}".${filesNote(upload?.files)}`,
          },
        ],
      };
    },
  }),
  defineTool({
    name: "discord_delete_forum_post",
    description:
      "Permanently delete a forum post (thread) and all its messages. IRREVERSIBLE. To merely close it without deleting, use discord_update_forum_post with archived:true. Requires the Manage Threads permission. It accepts any thread and deletes it at once, with no dry run; discord_delete_channel deletes a thread too, with a dry run by default.",
    annotations: {
      title: "Delete forum post",
      readOnlyHint: false,
      destructiveHint: true,
      idempotentHint: true,
      openWorldHint: true,
    },
    schema: z.object({
      thread_id: snowflake.describe("ID (snowflake) of the forum post (thread) to delete."),
    }),
    handle: async ({ thread_id }) => {
      const thread = await getThreadChannel(thread_id);
      const threadName = thread.name;
      await thread.delete();
      return { content: [{ type: "text", text: `✅ Forum post "${threadName}" deleted.` }] };
    },
  }),
  defineTool({
    name: "discord_get_forum_tags",
    description:
      "List the tags available on a forum channel (id, name, emoji, emoji_id, moderated flag). Use these IDs with discord_create_forum_post or discord_update_forum_post; manage the tag set with discord_set_forum_tags. The emoji field holds a unicode emoji, or null when the tag has none or uses a custom server emoji. Fails when the channel is not a forum. Find forum IDs with discord_get_forum_channels.",
    annotations: { title: "Get forum tags", readOnlyHint: true, openWorldHint: true },
    schema: z.object({
      forum_channel_id: snowflake.describe(
        "ID (snowflake) of the forum channel to read tags from.",
      ),
    }),
    outputSchema: z.object({
      tags: z.array(
        z.object({
          id: z.string(),
          name: z.string(),
          emoji: z.string().nullable(),
          emoji_id: z
            .string()
            .nullable()
            .describe("ID of the tag's custom server emoji, or null when it has none."),
          moderated: z.boolean(),
        }),
      ),
    }),
    handle: async ({ forum_channel_id }) => {
      const forum = await getForumChannel(forum_channel_id);
      const tags = forum.availableTags.map((t) => {
        const emoji = oneEmojiField(t.emoji);
        return {
          id: t.id,
          name: t.name,
          emoji: emoji?.name ?? null,
          emoji_id: emoji?.id ?? null,
          moderated: t.moderated,
        };
      });
      return structured({ tags });
    },
  }),
  defineTool({
    name: "discord_set_forum_tags",
    description:
      "Replace the full set of available tags on a forum channel with the provided list. Include every tag you want to keep: a listed tag whose name matches an existing tag (case-insensitive) keeps its ID and stays on posts, and keeps its emoji and moderated flag unless the input sets them. A tag left out is deleted from the forum, and posts that carried it keep its ID in applied_tags. Requires the Manage Channels permission. Returns a confirmation naming the tags created, deleted and changed, with the fields that changed. Read the current tags with discord_get_forum_tags first, and apply tags to a post with discord_update_forum_post.",
    annotations: {
      title: "Set forum tags",
      readOnlyHint: false,
      destructiveHint: true,
      idempotentHint: false,
      openWorldHint: true,
    },
    schema: z.object({
      forum_channel_id: snowflake.describe("ID (snowflake) of the forum channel to set tags on."),
      tags: z
        .array(
          tagInput.refine(
            (t) => !(t.emoji_name && t.emoji_id),
            "Pass emoji_name or emoji_id, not both: a tag shows one emoji.",
          ),
        )
        .describe("Complete list of tags to set (replaces all existing tags)."),
    }),
    handle: async ({ forum_channel_id, tags }) => {
      // Fresh copy: omitted fields are written back from the existing tags.
      const forum = await getForumChannel(forum_channel_id, { force: true });
      // A tag sent without its ID is recreated under a new one and drops off every post.
      // Discord rejects names that differ only by case (40061), so this key is
      // unambiguous; a repeated name goes without an ID and Discord rejects it.
      const unclaimed = new Map(forum.availableTags.map((t) => [t.name.toLowerCase(), t]));
      const created: string[] = [];
      const changed: string[] = [];
      const mapped = tags.map((t) => {
        const key = t.name.toLowerCase();
        const existing = unclaimed.get(key);
        unclaimed.delete(key);
        const tag = {
          id: existing?.id,
          name: t.name,
          emoji: tagEmoji(t, existing),
          moderated: t.moderated ?? existing?.moderated ?? false,
        };
        if (!existing) {
          created.push(tag.name);
        } else {
          const fields = [
            existing.name !== tag.name && "name",
            !sameEmoji(existing.emoji, tag.emoji) && "emoji",
            existing.moderated !== tag.moderated && "moderated",
          ].filter(Boolean);
          if (fields.length) changed.push(`${tag.name} (${fields.join(", ")})`);
        }
        return tag;
      });
      await forum.setAvailableTags(mapped);
      const deleted = [...unclaimed.values()].map((t) => t.name);
      const lines = [
        `✅ Forum tags updated on #${forum.name} (${mapped.length} tags set).`,
        created.length && `Created: ${created.join(", ")}`,
        deleted.length && `Deleted: ${deleted.join(", ")}`,
        changed.length && `Changed: ${changed.join("; ")}`,
        !created.length && !deleted.length && !changed.length && "No tag changed.",
      ].filter(Boolean);
      return { content: [{ type: "text", text: lines.join("\n") }] };
    },
  }),
  defineTool({
    name: "discord_update_forum_post",
    description:
      "Update a forum post's title, archived/locked state, or applied tags. Only provided fields change; passing applied_tags replaces the post's tags. Set archived:true to close a post without deleting it; archiving a pinned post unpins it. Requires the Manage Threads permission. To change which tags the forum offers, use discord_set_forum_tags; this tool picks among the forum's existing tags for one post. Find tag IDs with discord_get_forum_tags; to remove a post for good, use discord_delete_forum_post.",
    annotations: {
      title: "Update forum post",
      readOnlyHint: false,
      destructiveHint: true,
      idempotentHint: true,
      openWorldHint: true,
    },
    schema: z.object({
      thread_id: snowflake.describe("ID (snowflake) of the forum post (thread) to update."),
      title: textUpTo(100).optional().describe("New title/thread name (max 100 characters)."),
      archived: z
        .boolean()
        .optional()
        .describe("true to archive (close) the post, false to reopen it."),
      locked: z
        .boolean()
        .optional()
        .describe("true to lock the post so only moderators can reply."),
      applied_tags: z
        .array(z.string())
        .optional()
        .describe(
          "Tag IDs to apply; replaces the post's current tags. Get valid IDs from discord_get_forum_tags.",
        ),
    }),
    handle: async ({ thread_id, title, archived, locked, applied_tags }) => {
      const thread = await getThreadChannel(thread_id);
      const editOptions: Record<string, unknown> = {};
      if (title !== undefined) editOptions.name = title;
      if (archived !== undefined) editOptions.archived = archived;
      if (locked !== undefined) editOptions.locked = locked;
      if (applied_tags !== undefined) editOptions.appliedTags = applied_tags;
      await thread.edit(editOptions);
      return { content: [{ type: "text", text: `✅ Forum post "${thread.name}" updated.` }] };
    },
  }),
];

export default defineModule(tools);
