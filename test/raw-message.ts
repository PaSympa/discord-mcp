import { mock } from "node:test";
import { MessageType, type APIMessage } from "discord.js";
import { discord } from "../src/client.js";

/** A message as Discord's API returns it, with the keys it always sends. */
export function rawMessage(overrides: object = {}): APIMessage {
  return {
    id: "1",
    channel_id: "333333333333333333",
    type: MessageType.Default,
    author: { id: "555555555555555555", username: "someone", discriminator: "0" },
    content: "",
    timestamp: "2026-01-01T00:00:00.000000+00:00",
    edited_timestamp: null,
    embeds: [],
    attachments: [],
    components: [],
    pinned: false,
    ...overrides,
  } as unknown as APIMessage;
}

/** Answers every GET with `body` and records its route and query. */
export function stubGet(body: unknown): { route: string; query: Record<string, string> }[] {
  const calls: { route: string; query: Record<string, string> }[] = [];
  mock.method(discord.rest, "get", (async (
    route: string,
    options?: { query?: URLSearchParams },
  ) => {
    calls.push({ route, query: Object.fromEntries(options?.query ?? []) });
    return body;
  }) as never);
  return calls;
}
