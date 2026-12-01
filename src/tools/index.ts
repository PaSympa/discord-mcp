/**
 * Tool registry: aggregates all tool modules and provides a unified interface
 * for listing definitions and routing tool calls to the correct handler.
 *
 * To add a new tool module:
 * 1. Create a new file in this folder (e.g. `onboarding.ts`)
 * 2. Build it with `defineModule([...])` and default-export the result
 * 3. Import and add it to `allToolsets` below (the key is its `DISCORD_MCP_TOOLSETS` name)
 */

import { SettingError, commandLine } from "../cli.js";
import type { ToolModule, ToolDefinition, ToolHandler, ToolResult, ToolContext } from "./types.js";

import discovery from "./discovery.js";
import messages from "./messages.js";
import channels from "./channels.js";
import permissions from "./permissions.js";
import members from "./members.js";
import roles from "./roles.js";
import moderation from "./moderation.js";
import screening from "./screening.js";
import stats from "./stats.js";
import forums from "./forums.js";
import webhooks from "./webhooks.js";
import scheduledEvents from "./scheduledEvents.js";
import invites from "./invites.js";
import dm from "./dm.js";
import polls from "./polls.js";

/** Every toolset, keyed by the name used in the `DISCORD_MCP_TOOLSETS` env var. */
const allToolsets: Record<string, ToolModule> = {
  discovery,
  messages,
  channels,
  permissions,
  members,
  roles,
  moderation,
  screening,
  stats,
  forums,
  webhooks,
  scheduled_events: scheduledEvents,
  invites,
  dm,
  polls,
};

/**
 * The toolset list and the name its startup errors give: `--toolsets` when the command line
 * has it, else `DISCORD_MCP_TOOLSETS`. Only the variable treats empty as unset: the bundle
 * and the plugin pass "" for a blank setting, while an empty `--toolsets` is a mistake.
 */
function toolsetsSetting(): { name: string; value: string | undefined } {
  const option = commandLine().toolsets;
  if (option !== undefined) return { name: "--toolsets", value: option.trim() };
  const value = process.env.DISCORD_MCP_TOOLSETS?.trim() || undefined;
  return { name: "DISCORD_MCP_TOOLSETS", value };
}

/**
 * Selects which toolsets to expose from `--toolsets` or `DISCORD_MCP_TOOLSETS`
 * (comma-separated, case-insensitive). Unset or `all` exposes everything; unknown names
 * throw at startup: a typo must not silently expose the full destructive surface.
 */
export function selectModules(): ToolModule[] {
  const { name, value } = toolsetsSetting();
  if (value === undefined) return Object.values(allToolsets);
  const names = [
    ...new Set(
      value
        .split(",")
        .map((n) => n.trim().toLowerCase())
        .filter(Boolean),
    ),
  ];
  if (names.includes("all")) return Object.values(allToolsets);
  const unknown = names.filter((n) => !(n in allToolsets));
  if (unknown.length > 0 || names.length === 0) {
    throw new SettingError(
      `Invalid ${name}: unknown toolset(s) ${unknown.map((n) => `"${n}"`).join(", ") || "(none selected)"}. ` +
        `Known: all, ${Object.keys(allToolsets).join(", ")}.`,
    );
  }
  return names.map((n) => allToolsets[n]);
}

const SWITCH_ON = ["true", "1", "yes", "on"];
const SWITCH_OFF = ["false", "0", "no", "off"];

/**
 * Parses the value of the on/off variable `name` (trimmed, case-insensitive). Unset or
 * empty gives `unset`. Unlike the lenient intent flags in client.ts, any other value
 * throws at startup: a typo must not silently pick the less safe setting.
 */
export function parseSwitch(name: string, value: string | undefined, unset: boolean): boolean {
  const raw = value?.trim() ?? "";
  const normalized = raw.toLowerCase();
  if (normalized === "") return unset;
  if (SWITCH_ON.includes(normalized)) return true;
  if (SWITCH_OFF.includes(normalized)) return false;
  throw new SettingError(
    `Invalid ${name}: "${raw}". ` +
      `Accepted: ${SWITCH_ON.join(", ")} to enable it; ${SWITCH_OFF.join(", ")} to disable it.`,
  );
}

/**
 * On with `--read-only`, which leaves `DISCORD_MCP_READ_ONLY` unread. Otherwise that
 * variable decides, off when unset.
 */
export function readOnlyMode(): boolean {
  if (commandLine().readOnly) return true;
  return parseSwitch("DISCORD_MCP_READ_ONLY", process.env.DISCORD_MCP_READ_ONLY, false);
}

/**
 * The exposed tools: the selected toolsets, narrowed by read-only mode to
 * the tools annotated `readOnlyHint: true`. Handlers are looked up from the kept
 * definitions, so a tool is callable exactly when it is listed.
 * @throws {Error} If either setting is invalid, or if read-only mode leaves no tool.
 */
export function selectTools(): {
  definitions: ToolDefinition[];
  handlers: ReadonlyMap<string, ToolHandler>;
} {
  const modules = selectModules();
  const readOnly = readOnlyMode();
  const definitions: ToolDefinition[] = [];
  const handlers = new Map<string, ToolHandler>();
  for (const mod of modules) {
    for (const def of mod.definitions) {
      if (readOnly && def.annotations?.readOnlyHint !== true) continue;
      const handler = mod.handlers.get(def.name);
      if (!handler) throw new Error(`Tool ${def.name} has no handler.`);
      if (handlers.has(def.name))
        throw new Error(`Duplicate tool name across modules: ${def.name}`);
      definitions.push(def);
      handlers.set(def.name, handler);
    }
  }
  if (definitions.length === 0) {
    const readOnlyName = commandLine().readOnly ? "--read-only" : "DISCORD_MCP_READ_ONLY";
    const toolsets = toolsetsSetting();
    throw new SettingError(
      `${readOnlyName} leaves no tool to expose: the toolsets in ${toolsets.name} ` +
        `("${toolsets.value}") have no read-only tool. ` +
        `Add a toolset with read tools, such as discovery, or turn read-only mode off.`,
    );
  }
  return { definitions, handlers };
}

const { definitions, handlers: registry } = selectTools();

/**
 * Returns every exposed tool definition.
 * Called on each tools/list request from the MCP client.
 */
export function getAllDefinitions(): ToolDefinition[] {
  return definitions;
}

/** True if a tool with this name is registered (and not gated off). */
export function hasTool(name: string): boolean {
  return registry.has(name);
}

/**
 * Routes a tool call to its handler via the merged registry.
 * @throws {Error} If no tool owns the given name.
 */
export async function handleTool(
  name: string,
  args: Record<string, unknown>,
  ctx?: ToolContext,
): Promise<ToolResult> {
  const handler = registry.get(name);
  if (!handler) throw new Error(`Unknown tool: ${name}`);
  return handler(args, ctx);
}
