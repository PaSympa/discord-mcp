import { basename, isAbsolute, resolve } from "node:path";
import { AttachmentBuilder, SnowflakeUtil } from "discord.js";
import { z } from "zod";
import { plural, textUpTo } from "./tools/define.js";
import { readUploadFile } from "./uploads.js";

/**
 * File data one call may upload, all files together: one upload has to finish inside the
 * 15 s REST timeout set in client.ts.
 */
export const MAX_ATTACHMENT_BYTES = 1024 * 1024;

/** The longest base64 that decodes to at most {@link MAX_ATTACHMENT_BYTES}, padded or not. */
export const MAX_BASE64_LENGTH = Math.floor(MAX_ATTACHMENT_BYTES / 3) * 4;

/** What {@link MAX_BASE64_LENGTH} decodes to: the bytes the files of one call hold together. */
export const MAX_UPLOAD_BYTES = (MAX_BASE64_LENGTH / 4) * 3;

/** Padded base64, without line breaks: the form `Buffer.from(data, "base64")` decodes exactly. */
const BASE64 = /^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/;

const fileName = textUpTo(255)
  .min(1)
  .regex(/^[^\\/]+$/, "A file name has no directory.")
  .refine((name) => !/\p{Cc}/u.test(name), "A file name has no control character.");

const fileOptions = {
  description: textUpTo(1024).optional().describe("Alt text (max 1024 characters)."),
  spoiler: z
    .boolean()
    .optional()
    .describe("true adds the SPOILER_ name prefix that hides the file, false removes it."),
};

const dataItem = z.strictObject({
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
  filename: fileName.describe(
    "File name with its extension, such as report.pdf (max 255 characters).",
  ),
  ...fileOptions,
});

/** A local file's own name, from the resolved path: `/up/f.txt/.` names `f.txt`, not `.`. */
const ownName = (path: string) => basename(resolve(path));

const pathItem = z
  .strictObject({
    path: z
      .string()
      .max(4096, "Must be at most 4096 characters.")
      .refine((path) => !path.includes("\0"), "A path has no NUL character.")
      .refine((path) => isAbsolute(path), "Must be an absolute path.")
      .describe("Absolute path of a file inside DISCORD_UPLOAD_DIRS."),
    filename: fileName.optional().describe("Default: the file's own name."),
    ...fileOptions,
  })
  .refine((item) => item.filename !== undefined || fileName.safeParse(ownName(item.path)).success, {
    path: ["filename"],
    message: "The file's own name is not a valid file name: give a filename.",
    when: ({ issues }) => issues.length === 0,
  });

/**
 * An item with `data` or with `path`, but not both, is parsed as that kind alone: a plain
 * union would answer a bad base64 item with "Invalid input" instead of naming the field.
 */
const attachmentInput = z.preprocess(
  (item, ctx) => {
    if (typeof item !== "object" || item === null || "data" in item === "path" in item) return item;
    const parsed = ("data" in item ? dataItem : pathItem).safeParse(item);
    for (const issue of parsed.error?.issues ?? []) ctx.addIssue({ ...issue });
    return item;
  },
  z.union([dataItem, pathItem], {
    error: "Give base64 data and a filename, or the path of a local file.",
  }),
);

/**
 * The `attachments` field of the send tools: spread into a tool's `z.object({...})` schema.
 * The base64 total is checked on its length, at parse time, before anything is decoded.
 */
export const attachmentsShape = {
  attachments: z
    .array(attachmentInput)
    .min(1)
    .max(10, "Discord allows a maximum of 10 attachments per message.")
    .refine(
      (files) =>
        files.reduce((sum, file) => sum + ("data" in file ? file.data.length : 0), 0) <=
        MAX_BASE64_LENGTH,
      `The files must total at most ${MAX_BASE64_LENGTH} base64 characters, just under 1 MiB.`,
    )
    .optional()
    .describe(
      `Files to attach, up to 10, each as base64 data and a file name, or as a local file path. All files together: just under 1 MiB, at most ${MAX_BASE64_LENGTH} base64 characters. Needs the Attach Files permission, except through a webhook.`,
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

/**
 * The discord.js files for validated attachments, or `undefined` when there are none. Local
 * files are read in order, each within what the base64 files and the files before it left
 * of {@link MAX_UPLOAD_BYTES}.
 */
export async function toFiles(
  attachments: readonly AttachmentInput[] | undefined,
): Promise<AttachmentBuilder[] | undefined> {
  if (!attachments) return undefined;
  let left = attachments.reduce(
    (sum, item) => sum - ("data" in item ? Buffer.byteLength(item.data, "base64") : 0),
    MAX_UPLOAD_BYTES,
  );
  const files: AttachmentBuilder[] = [];
  for (const item of attachments) {
    let file: AttachmentBuilder;
    if ("data" in item) {
      file = new AttachmentBuilder(Buffer.from(item.data, "base64"), { name: item.filename });
    } else {
      const content = await readUploadFile(item.path, left);
      left -= content.length;
      file = new AttachmentBuilder(content, { name: item.filename ?? ownName(item.path) });
    }
    if (item.description) file.setDescription(item.description);
    if (item.spoiler !== undefined) file.setSpoiler(item.spoiler);
    files.push(file);
  }
  return files;
}

/**
 * The send options for validated attachments, or nothing without them. discord.js re-sends a
 * request that timed out, upload included; with a nonce it enforces, Discord answers the
 * repeat with the message already posted instead of posting it again.
 */
export async function uploadOptions(attachments: readonly AttachmentInput[] | undefined) {
  const files = await toFiles(attachments);
  return files && { files, nonce: SnowflakeUtil.generate().toString(), enforceNonce: true };
}

/** The end of a confirmation naming how many files went with the message, or nothing. */
export function filesNote(files: readonly unknown[] | undefined): string {
  return files?.length ? ` ${plural(files.length, "file")} attached.` : "";
}
