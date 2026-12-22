import { ChannelType, NewsChannel, type GuildChannel } from "discord.js";
import { z } from "zod";
import {
  discord,
  getGuildChannel,
  fetchChannelChecked,
  assertCanCopyFrom,
  allowListActive,
  assertDmRecipientAllowed,
} from "../client.js";
import { TEXT_TYPES, VOICE_TYPES, hasSetting, type ChannelSetting } from "../channelTypes.js";
import {
  defineTool,
  defineModule,
  quoted,
  snowflake,
  guildId,
  intIn,
  plural,
  reasonLine,
  textUpTo,
} from "./define.js";

const SORT_GROUPS = [TEXT_TYPES, VOICE_TYPES];

/** The discord.js edit option behind each setting. */
const EDIT_OPTIONS: Record<ChannelSetting, string> = {
  topic: "topic",
  slowmode: "rateLimitPerUser",
  nsfw: "nsfw",
  user_limit: "userLimit",
};

/**
 * How many channels setPosition orders this one among, grouped as discord.js groups them:
 * the same sorting group, and the same parent unless it is a category. Past the last of
 * them, discord.js leaves the order as it is.
 */
function positionGroupSize(channel: GuildChannel): number {
  const types = SORT_GROUPS.find((group) => group.includes(channel.type)) ?? [channel.type];
  const isCategory = channel.type === ChannelType.GuildCategory;
  return channel.guild.channels.cache.filter(
    (c) => types.includes(c.type) && (isCategory || c.parentId === channel.parentId),
  ).size;
}

/** Tool definitions for guild channels: lifecycle, layout, and following. */
const tools = [
  defineTool({
    name: "discord_create_channel",
    description:
      "Create a text channel, voice channel, or category in a server. Requires the Manage Channels permission. For forum channels use discord_create_forum_channel instead. Returns the new channel's name and ID.",
    annotations: {
      title: "Create channel",
      readOnlyHint: false,
      destructiveHint: false,
      idempotentHint: false,
      openWorldHint: true,
    },
    schema: z.object({
      guild_id: guildId.describe("Discord server (guild) ID (snowflake) to create the channel in."),
      name: textUpTo(100).describe("Name of the new channel (max 100 characters)."),
      type: z
        .enum(["text", "voice", "category"])
        .optional()
        .describe("Channel type to create. Defaults to 'text'."),
      topic: z
        .string()
        .optional()
        .describe("Optional channel topic/description. Applies to text channels only."),
      category_id: snowflake
        .optional()
        .describe("Optional category (snowflake) to nest the new channel under."),
    }),
    handle: async ({ guild_id, name, type, topic, category_id }) => {
      const guild = await discord.guilds.fetch(guild_id);
      const typeMap: Record<string, ChannelType> = {
        text: ChannelType.GuildText,
        voice: ChannelType.GuildVoice,
        category: ChannelType.GuildCategory,
      };
      const channelType = typeMap[type ?? "text"];
      const created = await guild.channels.create({
        name,
        type: channelType as
          ChannelType.GuildText | ChannelType.GuildVoice | ChannelType.GuildCategory,
        topic: channelType === ChannelType.GuildText ? topic : undefined,
        parent: category_id,
      });
      return {
        content: [
          { type: "text", text: `✅ Channel #${created.name} created (id: ${created.id}).` },
        ],
      };
    },
  }),
  defineTool({
    name: "discord_delete_channel",
    description:
      "Permanently delete a channel and all of its messages. IRREVERSIBLE. SAFE BY DEFAULT: dry_run is true unless explicitly set to false, so call it first to preview, then re-call with dry_run:false to actually delete. A real call can first ask the user to confirm; without a yes it changes nothing, says so, and should not be repeated unless the user asks. Deleting a category keeps its channels, which leave the category. A DM channel ID only closes the DM, which is reversible. Requires the Manage Channels permission (or Manage Threads for a thread). An optional reason is recorded in the audit log. discord_delete_forum_post also deletes a thread, but at once: use this tool to keep the dry run.",
    annotations: {
      title: "Delete channel",
      readOnlyHint: false,
      destructiveHint: true,
      idempotentHint: true,
      openWorldHint: true,
    },
    schema: z.object({
      channel_id: snowflake.describe("ID (snowflake) of the channel to delete."),
      reason: z.string().optional().describe("Optional reason recorded in the server audit log."),
      dry_run: z
        .boolean()
        .default(true)
        .describe(
          "If true (default), only reports which channel would be deleted without deleting it. Set false to actually delete.",
        ),
    }),
    handle: async ({ channel_id, reason, dry_run }, { confirm }) => {
      const channel = await fetchChannelChecked(channel_id);
      if (!channel) throw new Error("Channel not found.");
      if (allowListActive() && channel.isDMBased()) {
        if (channel.type !== ChannelType.DM)
          throw new Error(
            `Channel ${channel.id} is a group DM, which the DISCORD_ALLOWED_GUILDS allow-list cannot check.`,
          );
        await assertDmRecipientAllowed(channel.recipientId);
      }
      const channelName = "name" in channel ? channel.name : channel.id;
      if (dry_run) {
        return {
          content: [
            {
              type: "text",
              text: `🔍 Dry run: channel #${channelName} would be deleted. Re-call with dry_run:false to delete.`,
            },
          ],
        };
      }
      await confirm?.(() => {
        const server = "guild" in channel ? ` in ${quoted(channel.guild.name)}` : "";
        return `Delete the channel ${quoted(`#${channelName ?? channel.id}`)} (${channel.id})${server}?${reasonLine(reason)}`;
      });
      await channel.delete(reason);
      return { content: [{ type: "text", text: `✅ Channel #${channelName} deleted.` }] };
    },
  }),
  defineTool({
    name: "discord_edit_channel",
    description:
      "Update a channel's name, topic, slowmode, NSFW flag, or user limit. Only provided fields change, and each one replaces the old value: read it first with discord_get_channel_info to be able to set it back. Text, announcement, forum and media channels take topic, slowmode and NSFW; voice and stage channels take slowmode, NSFW and user limit; a category takes only the name. A field the channel's type does not take is not sent, and the reply names it. Requires the Manage Channels permission. Use discord_move_channel to change its category, or discord_set_channel_position to reorder it. Returns a confirmation.",
    annotations: {
      title: "Edit channel",
      readOnlyHint: false,
      destructiveHint: true,
      idempotentHint: true,
      openWorldHint: true,
    },
    schema: z.object({
      channel_id: snowflake.describe("ID (snowflake) of the channel to edit."),
      name: textUpTo(100).optional().describe("New channel name (max 100 characters)."),
      topic: textUpTo(4096)
        .optional()
        .describe(
          "New topic/description (max 4096 characters on a forum or media channel, 1024 on a text or announcement one). An empty string removes it.",
        ),
      slowmode: intIn(0, 21600)
        .optional()
        .describe("Per-user message cooldown in seconds, 0–21600. 0 disables slowmode."),
      nsfw: z
        .boolean()
        .optional()
        .describe("Mark (true) or unmark (false) the channel as age-restricted (NSFW)."),
      user_limit: intIn(0, 10000)
        .optional()
        .describe(
          "How many users can connect at once: 0–99 on a voice channel, 0–10000 on a stage channel. 0 removes the limit.",
        ),
    }),
    handle: async ({ channel_id, name, ...settings }) => {
      const channel = await getGuildChannel(channel_id);
      const editOptions: Record<string, unknown> = {};
      const ignored: string[] = [];
      if (name !== undefined) editOptions.name = name;
      for (const setting of Object.keys(EDIT_OPTIONS) as ChannelSetting[]) {
        if (settings[setting] === undefined) continue;
        if (hasSetting(channel.type, setting))
          editOptions[EDIT_OPTIONS[setting]] = settings[setting];
        else ignored.push(setting);
      }
      const refused = `a ${ChannelType[channel.type]} channel does not take ${new Intl.ListFormat("en").format(ignored)}`;
      if (Object.keys(editOptions).length === 0) {
        const why = ignored.length
          ? `${refused}, so nothing was sent to Discord`
          : "the call gave no field to change";
        return {
          content: [{ type: "text", text: `✅ Channel #${channel.name} unchanged: ${why}.` }],
        };
      }
      await channel.edit(editOptions);
      const note = ignored.length ? `, but ${refused}` : "";
      return {
        content: [{ type: "text", text: `✅ Channel #${channel.name} updated${note}.` }],
      };
    },
  }),
  defineTool({
    name: "discord_move_channel",
    description:
      "Move a channel into a category, or remove it from its category when category_id is omitted. Requires the Manage Channels permission. Use discord_set_channel_position to reorder within a category, or discord_edit_channel to rename it or change its topic. Returns a confirmation.",
    annotations: {
      title: "Move channel",
      readOnlyHint: false,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: true,
    },
    schema: z.object({
      channel_id: snowflake.describe("ID (snowflake) of the channel to move."),
      category_id: snowflake
        .optional()
        .describe("Target category (snowflake). Omit to move the channel out of any category."),
    }),
    handle: async ({ channel_id, category_id }) => {
      const channel = await getGuildChannel(channel_id);
      await channel.edit({ parent: category_id ?? null });
      return { content: [{ type: "text", text: `✅ Channel #${channel.name} moved.` }] };
    },
  }),
  defineTool({
    name: "discord_clone_channel",
    description:
      "Create a copy of a channel, including its name, topic, and permission overwrites (but not its messages). Requires the Manage Channels permission (and View Channel on the source): the tool refuses a source the bot cannot view, whose overwrites Discord may replace with a single @everyone View Channel deny. Returns the cloned channel's name and ID. To give an existing channel the same overwrites, use discord_copy_permissions.",
    annotations: {
      title: "Clone channel",
      readOnlyHint: false,
      destructiveHint: false,
      idempotentHint: false,
      openWorldHint: true,
    },
    schema: z.object({
      channel_id: snowflake.describe("ID (snowflake) of the channel to clone."),
      new_name: textUpTo(100)
        .optional()
        .describe("Optional name for the clone. Defaults to the source channel's name."),
    }),
    handle: async ({ channel_id, new_name }) => {
      const channel = await getGuildChannel(channel_id);
      assertCanCopyFrom(channel);
      // clone() spreads its options last: a name key set to undefined erases the source name.
      const cloned = await channel.clone(new_name === undefined ? {} : { name: new_name });
      return {
        content: [
          { type: "text", text: `✅ Channel cloned as #${cloned.name} (id: ${cloned.id}).` },
        ],
      };
    },
  }),
  defineTool({
    name: "discord_set_channel_position",
    description:
      "Set a channel's display order among the channels of its kind in its category. Text, announcement, forum and media channels sort together, voice and stage channels together, and categories among categories. A position equal to or above the number of channels in that group leaves the order unchanged. Use discord_move_channel to change which category it belongs to, or discord_edit_channel to rename it or change its topic. Requires the Manage Channels permission. Returns a confirmation.",
    annotations: {
      title: "Set channel position",
      readOnlyHint: false,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: true,
    },
    schema: z.object({
      channel_id: snowflake.describe("ID (snowflake) of the channel to reposition."),
      position: z
        .int()
        .min(0)
        .describe("Zero-based position among the channels of its kind in the category (0 = top)."),
    }),
    handle: async ({ channel_id, position }) => {
      const channel = await getGuildChannel(channel_id);
      const groupSize = positionGroupSize(channel);
      await channel.setPosition(position);
      const text =
        position < groupSize
          ? `✅ Channel #${channel.name} moved to position ${position}.`
          : `✅ Channel #${channel.name} kept its place: its group has ${plural(groupSize, "channel")} (positions 0 to ${groupSize - 1}), so position ${position} leaves the order unchanged.`;
      return { content: [{ type: "text", text }] };
    },
  }),
  defineTool({
    name: "discord_follow_announcement_channel",
    description:
      "Subscribe a target channel to an announcement (news) channel, so the source's published messages are reposted into the target. The source must be an announcement channel. Requires the Manage Webhooks permission in the target. Returns a confirmation. Use discord_crosspost_message to publish one message to followers, or discord_forward_message to copy a single message once.",
    annotations: {
      title: "Follow announcement channel",
      readOnlyHint: false,
      destructiveHint: false,
      idempotentHint: false,
      openWorldHint: true,
    },
    schema: z.object({
      source_channel_id: snowflake.describe(
        "ID (snowflake) of the announcement channel to follow.",
      ),
      target_channel_id: snowflake.describe(
        "ID (snowflake) of the channel that will receive published messages.",
      ),
    }),
    handle: async ({ source_channel_id, target_channel_id }) => {
      const source = await fetchChannelChecked(source_channel_id);
      if (!source || !(source instanceof NewsChannel))
        throw new Error("Source channel is not an announcement channel.");
      await fetchChannelChecked(target_channel_id);
      await source.addFollower(target_channel_id);
      return {
        content: [
          { type: "text", text: `✅ Now following announcement channel in target channel.` },
        ],
      };
    },
  }),
];

export default defineModule(tools);
