import "dotenv/config";
import {
  Client,
  DiscordAPIError,
  DiscordjsErrorCodes,
  Events,
  GatewayIntentBits,
  GuildChannel,
  Options,
  PermissionFlagsBits,
  PermissionsBitField,
  REST,
  RESTJSONErrorCodes,
  type ChannelFlagsBitField,
  type Collection,
  type Guild,
  type GuildTextBasedChannel,
  type Role,
  type ThreadChannel,
  type User,
} from "discord.js";
import { rejectOnBatchRateLimit } from "./batch.js";
import { commandLine } from "./cli.js";
import { SWEEP } from "./constants.js";

/**
 * Initializes the Discord.js client with the gateway intents (privileged ones
 * are opt-out via env) and exposes shared helpers used across all tool modules.
 */

// ─── Discord Client ────────────────────────────────────────────────────────────

const DISCORD_TOKEN = process.env.DISCORD_TOKEN;

/** Maximum time to wait for the gateway to reach READY before giving up. */
const LOGIN_TIMEOUT_MS = 30_000;
const loginTimeoutMessage = () =>
  `Discord did not reach READY within ${LOGIN_TIMEOUT_MS / 1000}s. Check the token and that the Server Members / Message Content privileged intents are enabled in the Developer Portal, or disable them via DISCORD_GUILD_MEMBERS=false (or --no-guild-members) / DISCORD_MESSAGE_CONTENT=false.`;

function loginFailedMessage(err: Error): string {
  const said = `Discord login failed: ${err.message.replace(/\.?$/, ".")}`;
  if ((err as { code?: unknown }).code === DiscordjsErrorCodes.TokenInvalid)
    return `${said} Set DISCORD_TOKEN to the bot token from the Bot page of the Discord Developer Portal, not the client secret or the public key. Resetting the token there makes the old one invalid.`;
  // Gateway close code 4014, which @discordjs/ws reports as a plain Error with this text.
  if (err.message === "Used disallowed intents")
    return `${said} Enable the Server Members and Message Content privileged intents on the Bot page of the Discord Developer Portal, or turn off the one you do not want with DISCORD_GUILD_MEMBERS=false (or --no-guild-members) or DISCORD_MESSAGE_CONTENT=false.`;
  return said;
}

/**
 * Reads a boolean env flag, defaulting to `true`. Set to false/0/no/off to disable.
 * Used to opt out of the two privileged intents when they are not enabled in the
 * Discord Developer Portal (otherwise the gateway closes with code 4014 on connect).
 */
function envEnabled(name: string): boolean {
  const value = process.env[name];
  return value === undefined || !/^(false|0|no|off)$/i.test(value.trim());
}

const REST_TIMEOUT_MS = 15_000;

const messageContentEnabled = envEnabled("DISCORD_MESSAGE_CONTENT");
const guildMembersEnabled = !commandLine().noGuildMembers && envEnabled("DISCORD_GUILD_MEMBERS");

export const discord = new Client({
  // No GuildMessages: nothing consumes MessageCreate, yet it caches every message plus
  // its author. GuildMembers must stay: GUILD_MEMBER_REMOVE is the only eviction event.
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildScheduledEvents,
    ...(messageContentEnabled ? [GatewayIntentBits.MessageContent] : []),
    ...(guildMembersEnabled ? [GatewayIntentBits.GuildMembers] : []),
  ],
  rest: { retries: 3, timeout: REST_TIMEOUT_MS, rejectOnRateLimit: rejectOnBatchRateLimit },
  sweepers: {
    ...Options.DefaultSweeperSettings,
    messages: SWEEP.messages,
    threads: SWEEP.threads,
    users: {
      interval: SWEEP.users.interval,
      filter: () => (user) => user.id !== user.client.user?.id,
    },
    guildMembers: {
      interval: SWEEP.guildMembers.interval,
      filter: () => (member) => member.id !== member.client.user?.id,
    },
    // Nothing reads guild.invites.cache back, and fetch() never clears stale entries.
    invites: { interval: SWEEP.invites.interval, filter: () => () => true },
  },
});

let restOnce: REST | undefined;

/**
 * A REST client that never sends a request twice. The client's REST re-sends a request that
 * timed out, upload included, and Discord does not deduplicate a forum post by the nonce of
 * its starter message: a slow upload could create the post up to four times.
 */
export function restWithoutRetry(): REST {
  restOnce ??= new REST({ timeout: REST_TIMEOUT_MS, retries: 0 });
  // login() strips a "Bot " or "Bearer " prefix into discord.token; every tool runs after it.
  return restOnce.setToken(discord.token ?? "");
}

let discordReady = false;
let loginPromise: Promise<void> | null = null;

// Without an 'error' listener, an emitted client error crashes the Node process.
discord.on(Events.Error, (err) => console.error("Discord client error:", err.message));
discord.on(Events.ShardError, (err) => console.error("Discord shard error:", err.message));
discord.on(Events.Invalidated, () => {
  console.error(
    "Discord session invalidated: the connection is dead and the next tool call will re-login.",
  );
  discordReady = false;
  loginPromise = null;
});

// ─── Helpers ───────────────────────────────────────────────────────────────────

/**
 * Lazily connects to Discord on first tool call.
 * Allows the MCP server to start and respond to ListTools without a connection.
 */
export async function ensureConnected(): Promise<void> {
  if (discordReady) return;
  // A late READY (after the 30s timeout cleared the listener) must not wedge the
  // server forever: trust the client state, not only our flag.
  if (discord.isReady()) {
    discordReady = true;
    return;
  }

  if (!DISCORD_TOKEN) {
    throw new Error("DISCORD_TOKEN is required. Set it in your MCP client config or a .env file.");
  }

  // Cleared only once the attempt settles: a second login replays every guild into the caches.
  if (!loginPromise) {
    loginPromise = (async () => {
      let timer: NodeJS.Timeout | undefined;
      let onReady!: () => void;
      const ready = new Promise<void>((resolve, reject) => {
        onReady = () => {
          clearTimeout(timer);
          resolve();
        };
        timer = setTimeout(() => {
          discord.off(Events.ClientReady, onReady);
          reject(new Error(loginTimeoutMessage()));
        }, LOGIN_TIMEOUT_MS);
        discord.once(Events.ClientReady, onReady);
      });
      ready.catch(() => {});

      try {
        await discord.login(DISCORD_TOKEN);
      } catch (err) {
        clearTimeout(timer);
        discord.off(Events.ClientReady, onReady);
        throw new Error(loginFailedMessage(err as Error), { cause: err });
      }
      await ready;
      discordReady = true;
      console.error(`✅  Discord bot connected as ${discord.user?.tag}`);
    })();
    loginPromise.catch(() => {
      loginPromise = null;
    });
  }

  // Each call gives up after the timeout, but a login still pending keeps running:
  // starting another one while it is in flight would replay every guild.
  let timer: NodeJS.Timeout | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error(loginTimeoutMessage())), LOGIN_TIMEOUT_MS);
  });
  try {
    await Promise.race([loginPromise, timeout]);
  } finally {
    clearTimeout(timer);
  }
}

/** Reads DISCORD_ALLOWED_GUILDS lazily so module import order cannot freeze an empty list. */
function allowedGuilds(): string[] {
  return (process.env.DISCORD_ALLOWED_GUILDS ?? "")
    .split(",")
    .map((id) => id.trim())
    .filter(Boolean);
}

/** True when DISCORD_ALLOWED_GUILDS contains at least one guild ID. */
export function allowListActive(): boolean {
  return allowedGuilds().length > 0;
}

/** True if the guild is in DISCORD_ALLOWED_GUILDS, or when no allow-list is configured (empty list allows all guilds). */
export function isGuildAllowed(guildId: string): boolean {
  const list = allowedGuilds();
  return list.length === 0 || list.includes(guildId);
}

/**
 * Central allow-list gate for resources reached without a guild_id input
 * (channel/thread/webhook IDs resolve to a guild only after fetching).
 */
export function assertAllowedGuild(guildId: string | null | undefined): void {
  if (guildId && !isGuildAllowed(guildId))
    throw new Error(`Guild ${guildId} is not in the DISCORD_ALLOWED_GUILDS allow-list.`);
}

/**
 * Looks the user up in each allowed guild the bot is in. The lookup needs no intent, and
 * is forced past the member cache because nothing evicts a member who left while the
 * Server Members intent is off. Any other error is thrown only if no guild confirms the
 * user, so one failing guild neither blocks a member of another nor reads as a non-member.
 */
async function isAllowedGuildMember(userId: string): Promise<boolean> {
  let failure: unknown;
  for (const id of allowedGuilds()) {
    const guild = discord.guilds.cache.get(id);
    if (!guild) continue;
    try {
      await guild.members.fetch({ user: userId, force: true, cache: false });
      return true;
    } catch (err) {
      const notMember =
        err instanceof DiscordAPIError &&
        (err.code === RESTJSONErrorCodes.UnknownMember ||
          err.code === RESTJSONErrorCodes.UnknownUser);
      if (!notMember) failure ??= err;
    }
  }
  if (failure) throw failure;
  return false;
}

/** Refuses a DM recipient who is not a member of an allowed guild when the allow-list is set. */
export async function assertDmRecipientAllowed(userId: string): Promise<void> {
  if (allowListActive() && !(await isAllowedGuildMember(userId)))
    throw new Error(
      `User ${userId} is not a member of any guild in the DISCORD_ALLOWED_GUILDS allow-list.`,
    );
}

/** Fetches a DM recipient, who must be a member of an allowed guild when the allow-list is set. */
export async function fetchDmRecipient(userId: string): Promise<User> {
  await assertDmRecipientAllowed(userId);
  return discord.users.fetch(userId);
}

/** Fetches a channel and enforces the guild allow-list before returning it. */
export async function fetchChannelChecked(channelId: string, { force = false } = {}) {
  const channel = await discord.channels.fetch(channelId, { force });
  if (channel && "guildId" in channel) assertAllowedGuild(channel.guildId);
  return channel;
}

/**
 * Fetches a channel by ID and guarantees it is a guild channel that holds
 * messages: text, announcement, voice/stage text, or a thread of any kind.
 * @param channelId - Discord snowflake ID of the channel.
 * @throws {Error} If the channel does not exist or is not a message-capable guild channel.
 */
export async function getTextChannel(channelId: string): Promise<GuildTextBasedChannel> {
  const id = validateId(channelId, "channel_id");
  const channel = await fetchChannelChecked(id);
  if (!channel || channel.isDMBased() || !channel.isTextBased())
    throw new Error(`Channel ${id} is not a message-capable guild channel or doesn't exist.`);
  return channel;
}

/**
 * Fetches a channel by ID, fresh from Discord so its archived state is current, and
 * guarantees it is a thread of any kind: public, private, announcement or forum post.
 * @throws {Error} If the channel does not exist or is not a thread.
 */
export async function getThreadChannel(channelId: string): Promise<ThreadChannel> {
  const id = validateId(channelId, "thread_id");
  const channel = await fetchChannelChecked(id, { force: true });
  if (!channel || !channel.isThread())
    throw new Error(`Channel ${id} is not a thread or doesn't exist.`);
  return channel as ThreadChannel;
}

/** A thread resolves through its parent. Null when the bot's member is not cached. */
function botPermissions(channel: GuildChannel | ThreadChannel) {
  const me = channel.guild.members.me;
  return me ? channel.permissionsFor(me) : null;
}

/**
 * Refuses an embed send or edit where the bot lacks Embed Links: Discord can answer
 * it with success while it drops the new embeds, or keeps the old embed on an edit.
 * Unresolvable permissions let the call through.
 */
export function assertCanEmbed(channel: GuildTextBasedChannel): void {
  const permissions = botPermissions(channel);
  if (permissions && !permissions.has(PermissionFlagsBits.EmbedLinks))
    throw new Error(
      `The bot lacks the Embed Links permission in #${channel.name} (${channel.id}). Without it, Discord drops the embeds from a message that has text and keeps the old embed on an edit, with no error. The call stopped before reaching Discord. Grant the bot Embed Links in this channel, or in the parent channel of a thread, then retry.`,
    );
}

/**
 * Refuses a send with files where the bot lacks Attach Files, before the upload: Discord
 * would answer 50013 Missing Permissions without naming it. Unresolvable permissions let
 * the call through.
 */
export function assertCanAttach(channel: GuildChannel | ThreadChannel): void {
  const permissions = botPermissions(channel);
  if (permissions && !permissions.has(PermissionFlagsBits.AttachFiles))
    throw new Error(
      `The bot lacks the Attach Files permission in #${channel.name} (${channel.id}). Discord refuses a message with files without it (50013 Missing Permissions). The call stopped before reaching Discord. Grant the bot Attach Files in this channel, or in the parent channel of a thread, then retry.`,
    );
}

/**
 * Without Read Message History, Discord answers a message or pin read with an empty
 * list instead of an error. Readers call this on an empty result only, so a channel
 * that is really empty still reads as empty. Unresolvable permissions let it through.
 */
export function assertCanReadHistory(channel: GuildTextBasedChannel | ThreadChannel): void {
  const permissions = botPermissions(channel);
  if (permissions && !permissions.has(PermissionFlagsBits.ReadMessageHistory))
    throw new Error(
      `The bot lacks the Read Message History permission in #${channel.name} (${channel.id}). Without it, Discord returns no messages instead of an error, so the tool cannot see what the channel holds. Grant the bot Read Message History in this channel, or in the parent channel of a thread, then retry.`,
    );
}

const OBFUSCATED_CHANNEL_FLAG = 1 << 17;

/**
 * Discord obfuscates a channel the bot cannot view: flag 1 << 17, the name
 * `___hidden___`, and one fake @everyone View Channel deny as its only overwrite.
 */
export function isObfuscated(channel: {
  flags: Readonly<ChannelFlagsBitField> | null;
  name: string;
}): boolean {
  return (
    ((channel.flags?.bitfield ?? 0) & OBFUSCATED_CHANNEL_FLAG) !== 0 ||
    channel.name === "___hidden___"
  );
}

export function splitObfuscated<C extends Parameters<typeof isObfuscated>[0]>(
  channels: Collection<string, C>,
): { visible: Collection<string, C>; hidden: number } {
  const visible = channels.filter((c) => !isObfuscated(c));
  return { visible, hidden: channels.size - visible.size };
}

/**
 * Refuses to copy overwrites from a channel the bot cannot view: they would be the
 * fake @everyone View Channel deny, which locks a non-admin bot out of the copy.
 */
export function assertCanCopyFrom(channel: GuildChannel): void {
  const permissions = botPermissions(channel);
  if (isObfuscated(channel) || (permissions && !permissions.has(PermissionFlagsBits.ViewChannel)))
    throw new Error(
      `The bot cannot view the source channel ${channel.id}. Discord can show such a channel with a placeholder name and a single @everyone View Channel deny in place of its real overwrites, and copying overwrites that hide a channel from the bot locks the bot out of the result. The call stopped before reaching Discord. Grant the bot View Channel on the source channel, then retry.`,
    );
}

/**
 * Fetches a channel by ID and guarantees it is a non-thread guild channel
 * (text, voice, category, announcement, stage, forum…).
 * @param channelId - Discord snowflake ID of the channel.
 * @throws {Error} If the channel does not exist or is not a guild channel.
 */
export async function getGuildChannel(channelId: string): Promise<GuildChannel> {
  const id = validateId(channelId, "channel_id");
  const channel = await fetchChannelChecked(id);
  if (channel?.isThread())
    throw new Error(
      `Channel ${id} is a thread, which this tool does not take. A thread takes its permissions from its parent channel (${channel.parentId}). discord_update_forum_post renames, archives or locks any thread.`,
    );
  if (!channel || !(channel instanceof GuildChannel))
    throw new Error(`Channel ${id} is not a guild channel or doesn't exist.`);
  return channel;
}

/** Fetches a channel that accepts invites (text, announcement, voice, stage, forum, media). */
export async function getInvitableChannel(channelId: string) {
  const channel = await fetchChannelChecked(channelId);
  if (!channel || !("createInvite" in channel))
    throw new Error(`Channel ${channelId} does not support invites.`);
  return channel;
}

/** Fetches a role by ID, throwing a clear error if it does not exist in the guild. */
export async function fetchRole(guild: Guild, rawId: string): Promise<Role> {
  const role = await guild.roles.fetch(rawId);
  if (!role) throw new Error(`Role ${rawId} not found in this server.`);
  return role;
}

/**
 * Parses permission flag names from an array or a JSON-encoded array string
 * (some MCP clients serialize arrays), validating every name against
 * PermissionsBitField.Flags so unknown flags fail with the culprit named.
 */
export function parsePermissionNames(value: string[] | string | undefined): string[] {
  if (value === undefined) return [];
  let names: unknown = value;
  if (typeof value === "string") {
    try {
      names = JSON.parse(value);
    } catch {
      throw new Error(
        `Invalid permission list: "${value}" is not a JSON array. Pass an array like ["SendMessages"].`,
      );
    }
  }
  if (!Array.isArray(names) || !names.every((n) => typeof n === "string"))
    throw new Error("Invalid permission list: expected an array of permission flag names.");
  for (const name of names) {
    if (!Object.hasOwn(PermissionsBitField.Flags, name))
      throw new Error(
        `Unknown permission flag: "${name}". Use Discord PermissionsBitField flag names like "SendMessages".`,
      );
  }
  return names;
}

/**
 * Validates that a value is a proper Discord snowflake ID (17-20 digit number).
 * @param value - The raw value to validate.
 * @param label - A human-readable label used in the error message (e.g. "guild_id").
 * @returns The validated ID as a string.
 * @throws {Error} If the value is not a valid snowflake.
 */
export function validateId(value: unknown, label: string): string {
  const id = String(value ?? "");
  if (!/^\d{17,20}$/.test(id))
    throw new Error(`Invalid ${label}: "${id}". Must be a Discord snowflake ID (17-20 digits).`);
  return id;
}

/**
 * Converts a PermissionsBitField into a human-readable array of permission names.
 * @param perms - The bitfield to serialize.
 * @param checkAdmin - If true (default), Administrator implies every flag; false lists only the flags set.
 * @returns Array of permission flag names (e.g. ["SendMessages", "ViewChannel"]).
 */
export function serializePermissions(
  perms: Readonly<PermissionsBitField>,
  { checkAdmin = true } = {},
): string[] {
  return Object.keys(PermissionsBitField.Flags).filter((flag) =>
    perms.has(flag as keyof typeof PermissionsBitField.Flags, checkAdmin),
  );
}

/**
 * Builds a PermissionsBitField from an array of permission flag names.
 * Inverse of {@link serializePermissions}.
 * @param names - Permission flag names (e.g. ["SendMessages", "ViewChannel"]).
 * @returns A PermissionsBitField with those flags set.
 */
export function deserializePermissions(names: string[]): PermissionsBitField {
  return new PermissionsBitField(
    names.map((p) => PermissionsBitField.Flags[p as keyof typeof PermissionsBitField.Flags]),
  );
}
