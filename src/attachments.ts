import { AttachmentBuilder } from "discord.js";
import { z } from "zod";
import { plural, textUpTo } from "./tools/define.js";

/**
 * File data one call may upload, all files together. discord.js aborts a request after
 * 15 s and retries it 3 times, upload included: a 10 MiB file took 55 to 70 s on a
 * measured link, so 1 MiB keeps one attempt well inside the timeout.
 */
export const MAX_ATTACHMENT_BYTES = 1024 * 1024;

/** Base64 characters that encode {@link MAX_ATTACHMENT_BYTES}. */
export const MAX_BASE64_LENGTH = Math.ceil(MAX_ATTACHMENT_BYTES / 3) * 4;

/** Padded base64, without line breaks: the form `Buffer.from(data, "base64")` decodes exactly. */
const BASE64 = /^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/;

const attachmentInput = z.strictObject({
  data: z
    .string()
    .min(1)
    .max(MAX_BASE64_LENGTH, "Must be at most 1 MiB of file data.")
    .regex(BASE64, "Must be padded base64.")
    .describe(`File content, base64-encoded (max ${MAX_BASE64_LENGTH} characters, 1 MiB).`),
  filename: textUpTo(255)
    .min(1)
    .regex(/^[^\\/]+$/, "A file name has no directory.")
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
      "The files must total at most 1 MiB of data.",
    )
    .optional()
    .describe(
      "Files to attach, up to 10, each as base64 data and a file name. All files together hold at most 1 MiB. Needs the Attach Files permission, except through a webhook.",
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

/** The end of a confirmation naming how many files went with the message, or nothing. */
export function filesNote(files: readonly unknown[] | undefined): string {
  return files?.length ? ` ${plural(files.length, "file")} attached.` : "";
}
