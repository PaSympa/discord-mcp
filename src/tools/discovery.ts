import {
  ChannelFlagsBitField,
  ChannelType,
  Collection,
  Routes,
  type CategoryChannel,
  type Guild,
  type GuildBasedChannel,
  type GuildChannel,
} from "discord.js";
import { z } from "zod";
import { TEXT_TYPES, VOICE_TYPES, hasSetting } from "../channelTypes.js";
import {
  assertAllowedGuild,
  discord,
  fetchChannelChecked,
  isGuildAllowed,
  isObfuscated,
  splitObfuscated,
} from "../client.js";
import { defineTool, defineModule, guildId, snowflake, structured } from "./define.js";

const guildSummary = z.object({
  id: z.string(),
  name: z.string(),
  memberCount: z.number(),
  icon: z.string().nullable(),
});

const channelSummary = z.object({
  id: z.string(),
  name: z.string(),
  type: z.string(),
});

const NO_CATEGORY = "No Category";
const HIDDEN_PARENT = "Hidden parent";

/**
 * Keys list_channels by category name, adding the ID to a name that another category or
 * a pseudo key also uses, so two categories never merge under one key.
 */
function categoryKey(categories: Iterable<{ name: string }>) {
  const uses = new Map([
    [NO_CATEGORY, 1],
    [HIDDEN_PARENT, 1],
  ]);
  for (const { name } of categories) uses.set(name, (uses.get(name) ?? 0) + 1);
  return ({ id, name }: { id: string; name: string }) =>
    (uses.get(name) ?? 0) > 1 ? `${name} (${id})` : name;
}

/** A channel whose type discord.js does not know, read from Discord's raw channel list. */
interface UnknownTypeChannel {
  id: string;
  name: string;
  type: string;
  position: number;
  parentId: string | null;
  flags: ChannelFlagsBitField;
}

/**
 * Refreshes the guild's channel cache and returns the channels discord.js leaves out of it,
 * those of a type it does not know, which its fetch maps to null. Only when there are some
 * is the channel list read a second time, raw, for their names and parents.
 */
async function fetchUnknownTypeChannels(guild: Guild): Promise<UnknownTypeChannel[]> {
  const fetched = await guild.channels.fetch();
  if (!fetched.some((c) => c === null)) return [];
  const raw = (await discord.rest.get(Routes.guildChannels(guild.id))) as {
    id: string;
    type: number;
    name?: string | null;
    position?: number;
    parent_id?: string | null;
    flags?: number;
  }[];
  return raw
    .filter((c) => fetched.get(c.id) === null)
    .map((c) => ({
      id: c.id,
      name: c.name ?? "",
      type: `Unknown(${c.type})`,
      position: c.position ?? 0,
      parentId: c.parent_id ?? null,
      flags: new ChannelFlagsBitField(c.flags ?? 0),
    }))
    .sort((a, b) => a.position - b.position || Number(BigInt(a.id) - BigInt(b.id)));
}

/** What get_channel_info reads in Discord's raw channel object. */
interface RawChannel {
  id: string;
  name?: string | null;
  type: ChannelType;
  guild_id?: string;
  flags?: number;
  parent_id?: string | null;
  topic?: string | null;
  nsfw?: boolean;
  rate_limit_per_user?: number;
  user_limit?: number;
  bitrate?: number;
  default_auto_archive_duration?: number;
  thread_metadata?: { archived: boolean; locked?: boolean };
}

function assertCanSee(channel: { id: string } & Parameters<typeof isObfuscated>[0]): void {
  if (isObfuscated(channel))
    throw new Error(
      `The bot cannot view channel ${channel.id}. Discord hides its name and settings from the bot. Grant the bot View Channel on this channel, then retry.`,
    );
}

/** Tool definitions for server/guild discovery and channel navigation. */
const tools = [
  defineTool({
    name: "discord_list_guilds",
    description:
      "List the Discord servers (guilds) the bot is a member of (id, name, member count, icon). When DISCORD_ALLOWED_GUILDS is set, only those servers are listed. With DISCORD_GUILD_MEMBERS=false, the member count is not updated after the bot connects. Takes no arguments. Read-only. Start here to discover the guild_id needed by most other tools.",
    annotations: { title: "List servers", readOnlyHint: true, openWorldHint: true },
    schema: z.object({}),
    outputSchema: z.object({ guilds: z.array(guildSummary) }),
    handle: async () => {
      const guilds = discord.guilds.cache
        .filter((g) => isGuildAllowed(g.id))
        .map((g) => ({
          id: g.id,
          name: g.name,
          memberCount: g.memberCount,
          icon: g.iconURL(),
        }));
      return structured({ guilds });
    },
  }),
  defineTool({
    name: "discord_get_guild_info",
    description:
      "Get details about one server: name, description, member/channel/role counts, boost tier, owner, and creation date. The owner field is a user ID. roleCount includes the @everyone role. channelCount also counts the threads in the bot's cache. With DISCORD_GUILD_MEMBERS=false, memberCount is not updated after the bot connects. Use discord_get_server_stats for a finer breakdown (humans vs bots, channel types).",
    annotations: { title: "Get server info", readOnlyHint: true, openWorldHint: true },
    schema: z.object({
      guild_id: guildId,
    }),
    outputSchema: z.object({
      id: z.string(),
      name: z.string(),
      description: z.string().nullable(),
      memberCount: z.number(),
      channelCount: z
        .number()
        .describe(
          "Channels in the bot's cache, threads included. channels.total of discord_get_server_stats also counts the channel types discord.js does not model, such as a server hub, so it can be higher.",
        ),
      roleCount: z.number(),
      boostLevel: z.number(),
      boostCount: z.number().nullable(),
      createdAt: z.string(),
      owner: z.string(),
    }),
    handle: async ({ guild_id }) => {
      const guild = await discord.guilds.fetch(guild_id);
      return structured({
        id: guild.id,
        name: guild.name,
        description: guild.description,
        memberCount: guild.memberCount,
        channelCount: guild.channels.cache.size,
        roleCount: guild.roles.cache.size,
        boostLevel: guild.premiumTier,
        boostCount: guild.premiumSubscriptionCount,
        createdAt: guild.createdAt.toISOString(),
        owner: guild.ownerId,
      });
    },
  }),
  defineTool({
    name: "discord_list_channels",
    description:
      'List all channels in a server, grouped by their parent category and ordered by position. Returns a JSON object keyed by category name; categories that share a name are keyed "Name (id)". Channels that Discord hides from the bot behind the placeholder name ___hidden___ are left out, and discord_find_channel_by_name reports how many; a visible channel whose category is hidden is listed under "Hidden parent". Read-only. Use discord_find_channel_by_name to locate a specific channel, or discord_get_channel_info for the topic, slowmode and other settings of one channel. Use discord_get_forum_channels for forums only.',
    annotations: { title: "List channels", readOnlyHint: true, openWorldHint: true },
    schema: z.object({
      guild_id: guildId,
    }),
    outputSchema: z.object({}).catchall(z.array(channelSummary)),
    handle: async ({ guild_id }) => {
      const guild = await discord.guilds.fetch(guild_id);
      const unknownTypes = await fetchUnknownTypeChannels(guild);
      const { visible } = splitObfuscated(guild.channels.cache);
      const categories = visible
        .filter((c) => c.type === ChannelType.GuildCategory)
        .sort((a, b) => (a as CategoryChannel).position - (b as CategoryChannel).position);

      const keyOf = categoryKey(categories.values());
      const result: Record<string, unknown[]> = { [NO_CATEGORY]: [] };
      categories.forEach((cat) => {
        result[keyOf(cat)] = [];
      });

      const add = (entry: z.infer<typeof channelSummary>, parent?: GuildBasedChannel | null) => {
        const parentName = !parent
          ? NO_CATEGORY
          : isObfuscated(parent)
            ? HIDDEN_PARENT
            : keyOf(parent);
        if (!result[parentName]) result[parentName] = [];
        result[parentName].push(entry);
      };
      visible
        .filter((c) => c.type !== ChannelType.GuildCategory && !c.isThread())
        .sort((a, b) => (a as GuildChannel).position - (b as GuildChannel).position)
        .forEach((ch) => {
          add(
            { id: ch.id, name: ch.name, type: ChannelType[ch.type] },
            (ch as GuildChannel).parent,
          );
        });
      for (const ch of unknownTypes) {
        if (isObfuscated(ch)) continue;
        const parent = ch.parentId ? guild.channels.cache.get(ch.parentId) : undefined;
        add({ id: ch.id, name: ch.name, type: ch.type }, parent);
      }

      return structured(result);
    },
  }),
  defineTool({
    name: "discord_find_channel_by_name",
    description:
      "Find channels whose name contains a substring (case-insensitive). Returns { matches: [...], hiddenChannels } with the id, name and type of every match, active threads included. Channels that Discord hides from the bot behind the placeholder name ___hidden___ are left out of matches and counted in hiddenChannels; when it is above 0, a note field says a channel missing from matches may still exist. The list is empty when nothing matches. Useful for resolving a channel_id when you only know the channel's name. Use discord_list_channels to see every channel grouped by category.",
    annotations: { title: "Find channel by name", readOnlyHint: true, openWorldHint: true },
    schema: z.object({
      guild_id: guildId,
      name: z.string().describe("Case-insensitive substring to match against channel names."),
    }),
    outputSchema: z.object({
      matches: z.array(channelSummary),
      hiddenChannels: z.number().int(),
      note: z.string().optional(),
    }),
    handle: async ({ guild_id, name }) => {
      const guild = await discord.guilds.fetch(guild_id);
      const unknownTypes = await fetchUnknownTypeChannels(guild);
      const keyword = name.toLowerCase();
      const known = splitObfuscated(guild.channels.cache);
      const unknown = splitObfuscated(new Collection(unknownTypes.map((c) => [c.id, c])));
      const hiddenChannels = known.hidden + unknown.hidden;
      const matches = [
        ...known.visible
          .filter((c) => c.name.toLowerCase().includes(keyword))
          .map((c) => ({ id: c.id, name: c.name, type: ChannelType[c.type] })),
        ...unknown.visible
          .filter((c) => c.name.toLowerCase().includes(keyword))
          .map((c) => ({ id: c.id, name: c.name, type: c.type })),
      ];
      return structured({
        matches,
        hiddenChannels,
        ...(hiddenChannels > 0 && {
          note: `${hiddenChannels} channel(s) are hidden from the bot and left out of matches, so a channel missing here may still exist. Grant the bot View Channel on it to find it.`,
        }),
      });
    },
  }),
  defineTool({
    name: "discord_get_channel_info",
    description:
      "Get the current settings of one channel, category or thread. Read-only. Returns its name and type, its category and position (for a thread, its parent channel and its archived and locked state), then those its type has among topic, slowmode, NSFW flag, user limit, bitrate and default archive duration. Call it before discord_edit_channel, which overwrites these settings, to be able to set them back. Requires the View Channel permission. Use discord_list_channels to see every channel of a server, or discord_get_channel_permissions for the permission overwrites.",
    annotations: { title: "Get channel info", readOnlyHint: true, openWorldHint: true },
    schema: z.object({
      channel_id: snowflake.describe("ID (snowflake) of the channel, category or thread."),
    }),
    outputSchema: channelSummary.extend({
      category_id: z.string().nullable().optional(),
      category_name: z.string().optional().describe("Left out when the bot cannot view it."),
      parent_id: z.string().optional().describe("The channel a thread belongs to."),
      parent_name: z.string().optional(),
      position: z
        .number()
        .int()
        .optional()
        .describe(
          "Zero-based, among the channels of its kind in its category, as discord_set_channel_position takes it.",
        ),
      topic: z.string().nullable().optional(),
      slowmode: z.number().int().optional().describe("Seconds, 0 when off."),
      nsfw: z.boolean().optional(),
      user_limit: z.number().int().optional().describe("0 when there is no limit."),
      bitrate: z.number().int().optional().describe("Bits per second."),
      default_auto_archive_duration: z
        .number()
        .int()
        .nullable()
        .optional()
        .describe("Minutes before a new thread is archived, null when the channel sets none."),
      archived: z.boolean().optional(),
      locked: z.boolean().optional(),
    }),
    handle: async ({ channel_id }) => {
      // Null for a type discord.js does not know: the raw channel then carries the checks.
      const known = await fetchChannelChecked(channel_id);
      if (known && !known.isDMBased()) assertCanSee(known);
      // Raw: discord.js keeps the last value of a field Discord leaves out once it is unset.
      const raw = (await discord.rest.get(Routes.channel(channel_id))) as RawChannel;
      if (!raw.guild_id) throw new Error(`Channel ${channel_id} is a DM, not a server channel.`);
      assertAllowedGuild(raw.guild_id);
      assertCanSee({
        ...raw,
        name: raw.name ?? "",
        flags: new ChannelFlagsBitField(raw.flags ?? 0),
      });
      const { type, thread_metadata: thread } = raw;
      const channels = discord.guilds.cache.get(raw.guild_id)?.channels.cache;
      const parent = raw.parent_id && channels?.get(raw.parent_id);
      const parentName = parent && !isObfuscated(parent) ? parent.name : undefined;
      return structured({
        id: raw.id,
        name: raw.name ?? "",
        type: ChannelType[type] ?? `Unknown(${type})`,
        ...(thread
          ? {
              parent_id: raw.parent_id ?? undefined,
              parent_name: parentName,
              archived: thread.archived,
              locked: thread.locked ?? false,
            }
          : {
              ...(type !== ChannelType.GuildCategory && {
                category_id: raw.parent_id ?? null,
                category_name: parentName,
              }),
              position: (known as GuildChannel | null)?.position,
            }),
        ...(hasSetting(type, "topic") && { topic: raw.topic || null }),
        ...((thread || hasSetting(type, "slowmode")) && {
          slowmode: raw.rate_limit_per_user ?? 0,
        }),
        ...(hasSetting(type, "nsfw") && { nsfw: raw.nsfw ?? false }),
        ...(hasSetting(type, "user_limit") && { user_limit: raw.user_limit ?? 0 }),
        ...(VOICE_TYPES.includes(type) && { bitrate: raw.bitrate }),
        ...(TEXT_TYPES.includes(type) && {
          default_auto_archive_duration: raw.default_auto_archive_duration ?? null,
        }),
      });
    },
  }),
];

export default defineModule(tools);
