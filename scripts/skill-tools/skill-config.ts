/**
 * Resolve a skill's config from its agents-config.yaml and the config_override
 * string its caller passed down. The result is itself a config_override string.
 *
 * agents-config.yaml:
 *   config:
 *     <key>:
 *       value: <value>
 *       precedence: absolute | flexible   # can a caller change this value?
 *       enforce_lower: true | false       # does this skill force its value on skills it calls?
 *
 * config_override string: comma-separated <key>=<value>:<mode>
 *   mode enforce  - replaces the lower skill's value, unless its precedence is absolute
 *   mode default  - used only when the lower skill has no value for the key
 * An empty string means nothing was passed down.
 *
 * Only values pass down; a skill's precedence and enforce_lower never change. The mode in
 * the string is the passing skill's own enforce_lower (default for keys it doesn't set).
 * Rules in README.md.
 */

import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { parseArgs } from "node:util";
import { parse } from "yaml";

const CONFIG_FILE = "agents-config.yaml";
// Keys and values travel through skill arguments and shell commands, so keep them to safe characters.
const TOKEN = /^[A-Za-z0-9_.-]+$/;
const OVERRIDE_ENTRY = /^([A-Za-z0-9_.-]+)=([A-Za-z0-9_.-]+):(enforce|default)$/;

export const SELECT_USAGE = "skill-tools select-skill-config <skill-dir> [config_override] [--key <key>]";

type Precedence = "absolute" | "flexible";
type Mode = "enforce" | "default";

type Setting = { value: string; precedence: Precedence; enforceLower: boolean };
type Override = { value: string; mode: Mode };
// mode is how this skill passes the value further down.
type Effective = { value: string; mode: Mode };

function loadConfig(skillDir: string): Map<string, Setting> {
  const path = join(skillDir, CONFIG_FILE);
  if (!existsSync(path)) throw new Error(`${path} not found`);

  const data = parse(readFileSync(path, "utf8")) ?? {};
  const config: unknown = data.config ?? {};
  if (typeof config !== "object" || config === null) throw new Error(`'config' in ${path} must be a map`);

  const settings = new Map<string, Setting>();
  for (const [key, raw] of Object.entries(config)) {
    const where = `'config.${key}' in ${path}`;
    if (!TOKEN.test(key)) throw new Error(`${where}: key may only use letters, digits, _ . -`);
    if (typeof raw !== "object" || raw === null) throw new Error(`${where} must be a map`);

    const { value, precedence, enforce_lower: enforceLower } = raw as Record<string, unknown>;
    if (value === undefined || value === null) throw new Error(`${where} has no 'value'`);
    if (!TOKEN.test(String(value))) throw new Error(`${where}: value may only use letters, digits, _ . -`);
    if (precedence !== "absolute" && precedence !== "flexible") {
      throw new Error(`${where}: 'precedence' must be absolute or flexible`);
    }
    if (typeof enforceLower !== "boolean") throw new Error(`${where}: 'enforce_lower' must be true or false`);

    settings.set(key, { value: String(value), precedence, enforceLower });
  }
  return settings;
}

function parseOverrides(text: string): Map<string, Override> {
  const overrides = new Map<string, Override>();
  if (text === "") return overrides;
  for (const entry of text.split(",")) {
    const match = OVERRIDE_ENTRY.exec(entry);
    if (!match) throw new Error(`bad config_override entry '${entry}', expected <key>=<value>:enforce|default`);
    const [, key, value, mode] = match as unknown as [string, string, string, Mode];
    overrides.set(key, { value, mode });
  }
  return overrides;
}

function resolve(own: Map<string, Setting>, overrides: Map<string, Override>): Map<string, Effective> {
  const effective = new Map<string, Effective>();
  for (const [key, setting] of own) {
    const override = overrides.get(key);
    const takeCaller = override?.mode === "enforce" && setting.precedence === "flexible";
    effective.set(key, {
      value: takeCaller ? override.value : setting.value,
      mode: setting.enforceLower ? "enforce" : "default",
    });
  }
  // Keys this skill doesn't set take the caller's value. This skill has no enforce_lower
  // for them, so they pass on as default.
  for (const [key, override] of overrides) {
    if (!own.has(key)) effective.set(key, { value: override.value, mode: "default" });
  }
  return effective;
}

/**
 * Print this skill's config as a config_override string (key=value:mode,...).
 * The skill reads its values from it and passes the same string to skills it calls.
 * With --key, print just that key's value.
 */
export function selectSkillConfig(args: string[]): string {
  const { values, positionals } = parseArgs({
    args,
    allowPositionals: true,
    options: { key: { type: "string" } },
  });
  const [skillDir, configOverride = "", ...extra] = positionals;
  if (!skillDir || extra.length > 0) throw new Error(`usage: ${SELECT_USAGE}`);

  const effective = resolve(loadConfig(skillDir), parseOverrides(configOverride));
  if (values.key === undefined) {
    return [...effective].map(([k, { value, mode }]) => `${k}=${value}:${mode}`).join(",");
  }
  const setting = effective.get(values.key);
  if (!setting) throw new Error(`key '${values.key}' not found in ${join(skillDir, CONFIG_FILE)} or the config_override`);
  return setting.value;
}
