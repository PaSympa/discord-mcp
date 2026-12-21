import { ChannelType } from "discord.js";

/** The channels Discord sorts together: those that hold messages or posts, and the voice ones. */
export const TEXT_TYPES: readonly ChannelType[] = [
  ChannelType.GuildText,
  ChannelType.GuildAnnouncement,
  ChannelType.GuildForum,
  ChannelType.GuildMedia,
];
export const VOICE_TYPES: readonly ChannelType[] = [
  ChannelType.GuildVoice,
  ChannelType.GuildStageVoice,
];

const SETTING_TYPES = {
  topic: TEXT_TYPES,
  slowmode: [...TEXT_TYPES, ...VOICE_TYPES],
  nsfw: [...TEXT_TYPES, ...VOICE_TYPES],
  user_limit: VOICE_TYPES,
};

export type ChannelSetting = keyof typeof SETTING_TYPES;

/**
 * Whether Discord stores this setting on a channel of this type. On another type it answers
 * a slowmode, nsfw or user_limit edit with success and changes nothing, and refuses a topic.
 */
export const hasSetting = (type: ChannelType, setting: ChannelSetting): boolean =>
  SETTING_TYPES[setting].includes(type);
