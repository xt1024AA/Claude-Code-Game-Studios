#!/usr/bin/env node
/**
 * Regenerate the DSH-compatible bundled assets from the Claude Code sources.
 *
 *   .claude/skills/<name>/**       ->  dsh-plugin/skills/<name>/**
 *   .claude/agents/<name>.md       ->  dsh-plugin/agents/<name>.md
 *
 * The Claude Code originals stay untouched so the repository still works with
 * Claude Code; this script only rewrites the copies the DSH plugin ships.
 * Every markdown file inside a skill directory (SKILL.md and its references)
 * gets the Claude-Code-isms rewritten to their DeepSeek Harness equivalents.
 */
import {
  cpSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const PLUGIN_DIR = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const REPO_ROOT = resolve(PLUGIN_DIR, "..");
const SKILLS_SRC = join(REPO_ROOT, ".claude", "skills");
const AGENTS_SRC = join(REPO_ROOT, ".claude", "agents");
const SKILLS_OUT = join(PLUGIN_DIR, "skills");
const AGENTS_OUT = join(PLUGIN_DIR, "agents");

function parseScalar(raw) {
  const value = raw.trim();
  if (value.startsWith('"') && value.endsWith('"')) {
    try {
      return JSON.parse(value);
    } catch {
      return value.slice(1, -1);
    }
  }
  if (value.startsWith("'") && value.endsWith("'")) {
    return value.slice(1, -1).split("''").join("'");
  }
  return value;
}

function parseFrontmatter(raw) {
  const data = {};
  for (const line of raw.split("\n")) {
    const index = line.indexOf(":");
    if (index <= 0) continue;
    const key = line.slice(0, index).trim();
    if (!/^[A-Za-z0-9_-]+$/.test(key)) continue;
    data[key] = parseScalar(line.slice(index + 1));
  }
  return data;
}

function splitFrontmatter(text) {
  const normalized = text.split("\r\n").join("\n");
  if (!normalized.startsWith("---\n")) return { data: {}, body: normalized };
  const end = normalized.indexOf("\n---", 4);
  if (end < 0) return { data: {}, body: normalized };
  const raw = normalized.slice(4, end);
  let bodyStart = end + 4;
  if (normalized[bodyStart] === "\n") bodyStart += 1;
  return { data: parseFrontmatter(raw), body: normalized.slice(bodyStart) };
}

const BACKTICK_TOOL_MAP = new Map([
  ["Read", "read"],
  ["Glob", "glob"],
  ["Grep", "grep"],
  ["Write", "write"],
  ["Edit", "edit"],
  ["Bash", "win_bash"],
  ["PowerShell", "win_bash"],
  ["Agent", "subagent"],
  ["Skill", "skill"],
  ["AskUserQuestion", "ask_user_question"],
  ["TodoWrite", "todo_write"],
  ["WebSearch", "web_search"],
  ["WebFetch", "web_fetch"],
]);

const BARE_TOOL_MAP = new Map([
  ["AskUserQuestion", "`ask_user_question`"],
  ["TodoWrite", "`todo_write`"],
  ["WebSearch", "`web_search`"],
  ["WebFetch", "`web_fetch`"],
]);

// Skills whose upstream names collide with skills already installed in the
// target DSH profile. They are renamed only inside this plugin; the Claude
// Code originals under .claude/skills keep their original names.
const SKILL_RENAME = new Map([
  ["code-review", "game-studios-code-review"],
  ["prototype", "game-studios-prototype"],
]);

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function applySkillRenames(text) {
  let out = text;
  for (const [from, to] of SKILL_RENAME) {
    const pattern = new RegExp("(^|[^A-Za-z0-9_./-])/" + escapeRegExp(from) + "(?![A-Za-z0-9_-])", "g");
    out = out.replace(pattern, (_match, prefix) => prefix + "/" + to);
  }
  return out;
}

function rewriteShellPreprocessing(command) {
  const cleaned = command.split("${CLAUDE_SKILL_DIR}/../../").join(".claude/");
  return [
    "> **Run this before proceeding** (from the repository root):",
    "> `" + cleaned + "`",
    ">",
    "> Use the printed values as-is. If it prints nothing, fall back to the defaults in `.claude/docs/config-resolution.md`.",
  ].join("\n");
}

function replaceAll(text, search, replacement) {
  return text.split(search).join(replacement);
}

function transformBody(body) {
  let out = body.split("\r\n").join("\n");
  out = out
    .split("\n")
    .map((line) => {
      const trimmed = line.trim();
      if (trimmed.startsWith("!`") && trimmed.endsWith("`") && trimmed.length > 3) {
        const command = trimmed.slice(2, -1);
        if (!command.includes("`")) return rewriteShellPreprocessing(command);
      }
      return line;
    })
    .join("\n");
  out = replaceAll(out, "${CLAUDE_SKILL_DIR}/../../", ".claude/");
  out = replaceAll(out, "${CLAUDE_SKILL_DIR}/", "");
  out = replaceAll(out, "${CLAUDE_SKILL_DIR}", ".");
  out = replaceAll(out, "$ARGUMENTS", "the arguments passed after the skill name (may be empty)");
  out = replaceAll(out, "CLAUDE_CODE_EFFORT_LEVEL", "the session's reasoning effort");
  out = replaceAll(out, "`Skill` tool", "`skill` tool");
  out = replaceAll(out, "Skill tool", "skill tool");
  out = replaceAll(out, "`Agent` tool", "`subagent` tool");
  out = replaceAll(out, "Agent tool", "subagent tool");
  out = replaceAll(out, "Write/Edit", "write/edit");
  // Backticked tool names first, so the bare-token pass below cannot produce ``name``.
  for (const [from, to] of BACKTICK_TOOL_MAP) {
    out = replaceAll(out, "`" + from + "`", "`" + to + "`");
  }
  for (const [from, to] of BARE_TOOL_MAP) {
    out = replaceAll(out, from, to);
  }
  return out;
}

function boolValue(raw, fallback) {
  if (raw === undefined) return fallback;
  const value = String(raw).trim().toLowerCase();
  if (["true", "yes", "on", "1"].includes(value)) return true;
  if (["false", "no", "off", "0"].includes(value)) return false;
  return fallback;
}

const SKILL_NOTE =
  "> DSH note: paths starting with `.claude/` are relative to the repository root; other relative paths resolve against this skill's base directory reported by the `skill` tool.";

function walkMarkdown(dir) {
  const out = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walkMarkdown(full));
    else if (entry.isFile() && entry.name.toLowerCase().endsWith(".md")) out.push(full);
  }
  return out;
}

function syncSkills() {
  if (!existsSync(SKILLS_SRC)) throw new Error(`missing skills source: ${SKILLS_SRC}`);
  rmSync(SKILLS_OUT, { recursive: true, force: true });
  mkdirSync(SKILLS_OUT, { recursive: true });
  let count = 0;
  for (const entry of readdirSync(SKILLS_SRC, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const sourceDir = join(SKILLS_SRC, entry.name);
    const sourceFile = join(sourceDir, "SKILL.md");
    if (!existsSync(sourceFile)) continue;
    const { data, body } = splitFrontmatter(readFileSync(sourceFile, "utf8"));
    const sourceName = String(data.name || entry.name);
    const name = SKILL_RENAME.get(sourceName) || sourceName;
    const description = applySkillRenames(String(data.description || "").trim());
    if (!description) throw new Error(`skill ${entry.name} has no description`);
    const userInvocable = boolValue(data["user-invocable"], true);
    const modelInvocable = !boolValue(data["disable-model-invocation"], false);
    const outputDir = join(SKILLS_OUT, SKILL_RENAME.get(entry.name) || entry.name);
    cpSync(sourceDir, outputDir, { recursive: true });
    for (const mdFile of walkMarkdown(outputDir)) {
      const rel = mdFile.slice(outputDir.length + 1).split("\\").join("/");
      if (rel === "SKILL.md") continue;
      const transformed = applySkillRenames(transformBody(readFileSync(mdFile, "utf8")));
      writeFileSync(mdFile, transformed, "utf8");
    }
    const frontmatter = [
      "---",
      `name: ${JSON.stringify(name)}`,
      `description: ${JSON.stringify(description)}`,
      ...(userInvocable ? [] : ["user-invocable: false"]),
      ...(modelInvocable ? [] : ["disable-model-invocation: true"]),
      "---",
      "",
    ].join("\n");
    const renameNote = SKILL_RENAME.has(sourceName)
      ? `> DSH note: this skill is bundled as \`${name}\` (renamed from \`${sourceName}\` so it does not collide with another installed skill of that name).`
      : "";
    const note = renameNote ? `${SKILL_NOTE}\n${renameNote}` : SKILL_NOTE;
    const content = `${frontmatter}${note}\n\n${applySkillRenames(transformBody(body)).trimStart()}`;
    writeFileSync(join(outputDir, "SKILL.md"), content, "utf8");
    count += 1;
  }
  return count;
}

function syncAgents() {
  if (!existsSync(AGENTS_SRC)) throw new Error(`missing agents source: ${AGENTS_SRC}`);
  rmSync(AGENTS_OUT, { recursive: true, force: true });
  mkdirSync(AGENTS_OUT, { recursive: true });
  let count = 0;
  for (const entry of readdirSync(AGENTS_SRC, { withFileTypes: true })) {
    if (!entry.isFile() || !entry.name.endsWith(".md")) continue;
    const { data, body } = splitFrontmatter(readFileSync(join(AGENTS_SRC, entry.name), "utf8"));
    const name = String(data.name || entry.name.slice(0, -3));
    const description = applySkillRenames(String(data.description || "").trim());
    if (!description) throw new Error(`agent ${entry.name} has no description`);
    const frontmatter = ["---", `name: ${JSON.stringify(name)}`, `description: ${JSON.stringify(description)}`];
    for (const key of ["tools", "model", "maxTurns", "disallowedTools", "skills", "memory", "isolation"]) {
      if (data[key] !== undefined && data[key] !== "") {
        const raw = String(data[key]);
        const value = key === "tools" || key === "disallowedTools"
          ? raw.split(",").map((part) => BACKTICK_TOOL_MAP.get(part.trim()) || part.trim()).join(", ")
          : key === "skills"
            ? raw.replace(/[a-z0-9-]+/g, (token) => SKILL_RENAME.get(token) || token)
            : raw;
        frontmatter.push(`${key}: ${JSON.stringify(value)}`);
      }
    }
    frontmatter.push("---", "");
    const content = `${frontmatter.join("\n")}\n${applySkillRenames(transformBody(body)).trimStart()}`;
    writeFileSync(join(AGENTS_OUT, `${name}.md`), content, "utf8");
    count += 1;
  }
  return count;
}

const skills = syncSkills();
const agents = syncAgents();
console.log(`[dsh-game-studios] synced ${skills} skills and ${agents} agents into ${PLUGIN_DIR}`);
