import { AttachmentBuilder, SnowflakeUtil } from "discord.js";
import { z } from "zod";
import { plural, textUpTo } from "./tools/define.js";

/**
 * File data one call may upload, all files together: one upload has to finish inside the
 * 15 s REST timeout set in client.ts.
 */
export const MAX_ATTACHMENT_BYTES = 1024 * 1024;

/** The longest base64 that decodes to at most {@link MAX_ATTACHMENT_BYTES}, padded or not. */
export const MAX_BASE64_LENGTH = Math.floor(MAX_ATTACHMENT_BYTES / 3) * 4;

/** Padded base64, without line breaks: the form `Buffer.from(data, "base64")` decodes exactly. */
const BASE64 = /^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/;

const attachmentInput = z.strictObject({
  data: z
    .string()
    .min(1)
    .max(
      MAX_BASE64_LENGTH,
      `Must be at most ${MAX_BASE64_LENGTH} base64 characters, just under 1 MiB.`,
    )
    .regex(BASE64, "Must be padded base64.")
    .describe(
      `File content, base64-encoded (max ${MAX_BASE64_LENGTH} characters, just under 1 MiB).`,
    ),
  filename: textUpTo(255)
    .min(1)
    .regex(/^[^\\/]+$/, "A file name has no directory.")
    .refine((name) => !/\p{Cc}/u.test(name), "A file name has no control character.")
    .describe("File name with its extension, such as report.pdf (max 255 characters)."),
  description: textUpTo(1024).optional().describe("Alt text (max 1024 characters)."),
  spoiler: z
    .boolean()
    .optional()
    .describe("true adds the SPOILER_ name prefix that hides the file, false removes it."),
});

/**
 * The `attachments` field of the send tools: spread into a tool's `z.object({...})` schema.
 * The total is checked on the base64 length, at parse time, before anything is decoded.
 */
export const attachmentsShape = {
  attachments: z
    .array(attachmentInput)
    .min(1)
    .max(10, "Discord allows a maximum of 10 attachments per message.")
    .refine(
      (files) => files.reduce((sum, file) => sum + file.data.length, 0) <= MAX_BASE64_LENGTH,
      `The files must total at most ${MAX_BASE64_LENGTH} base64 characters, just under 1 MiB.`,
    )
    .optional()
    .describe(
      `Files to attach, up to 10, each as base64 data and a file name. All files together: at most ${MAX_BASE64_LENGTH} base64 characters, just under 1 MiB. Needs the Attach Files permission, except through a webhook.`,
    ),
} as const;

export type AttachmentInput = z.infer<typeof attachmentInput>;

/** A message needs text, an embed or a file: Discord refuses an empty one. */
export function hasMessageBody(args: {
  content?: string;
  embeds?: readonly unknown[];
  attachments?: readonly unknown[];
}): boolean {
  return Boolean(args.content || args.embeds?.length || args.attachments?.length);
}

/** The discord.js files for validated attachments, or `undefined` when there are none. */
export function toFiles(
  attachments: readonly AttachmentInput[] | undefined,
): AttachmentBuilder[] | undefined {
  return attachments?.map(({ data, filename, description, spoiler }) => {
    const file = new AttachmentBuilder(Buffer.from(data, "base64"), { name: filename });
    if (description) file.setDescription(description);
    if (spoiler !== undefined) file.setSpoiler(spoiler);
    return file;
  });
}

/**
 * The send options for validated attachments, or nothing without them. discord.js re-sends a
 * request that timed out, upload included; with a nonce it enforces, Discord answers the
 * repeat with the message already posted instead of posting it again.
 */
export function uploadOptions(attachments: readonly AttachmentInput[] | undefined) {
  const files = toFiles(attachments);
  return files && { files, nonce: SnowflakeUtil.generate().toString(), enforceNonce: true };
}

/** The end of a confirmation naming how many files went with the message, or nothing. */
export function filesNote(files: readonly unknown[] | undefined): string {
  return files?.length ? ` ${plural(files.length, "file")} attached.` : "";
}
