import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const PLUGIN_DIR = resolve(dirname(fileURLToPath(import.meta.url)), '..');
export const SKILLS_DIR = join(PLUGIN_DIR, 'skills');
export const AGENTS_DIR = join(PLUGIN_DIR, 'agents');
export const PLUGIN_NAME = 'dsh-game-studios';
export const PLUGIN_VERSION = '1.3.0-dsh.1';

const LF = String.fromCharCode(10);
const DQUOTE = String.fromCharCode(34);
const SQUOTE = String.fromCharCode(39);

function parseScalar(raw) {
  const value = raw.trim();
  if (value.startsWith(DQUOTE) && value.endsWith(DQUOTE)) {
    try {
      return JSON.parse(value);
    } catch {
      return value.slice(1, -1);
    }
  }
  if (value.startsWith(SQUOTE) && value.endsWith(SQUOTE)) {
    return value.slice(1, -1).split(SQUOTE + SQUOTE).join(SQUOTE);
  }
  return value;
}

export function splitFrontmatter(text) {
  const normalized = text.split(String.fromCharCode(13)).join('');
  if (!normalized.startsWith('---' + LF)) return { data: {}, body: normalized };
  const end = normalized.indexOf(LF + '---', 4);
  if (end < 0) return { data: {}, body: normalized };
  const raw = normalized.slice(4, end);
  const data = {};
  for (const line of raw.split(LF)) {
    const index = line.indexOf(':');
    if (index <= 0) continue;
    const key = line.slice(0, index).trim();
    if (!/^[A-Za-z0-9_-]+$/.test(key)) continue;
    data[key] = parseScalar(line.slice(index + 1));
  }
  let bodyStart = end + 4;
  if (normalized[bodyStart] === LF) bodyStart += 1;
  return { data, body: normalized.slice(bodyStart) };
}

export function parseBoolean(value) {
  if (typeof value === 'boolean') return value;
  if (value === undefined || value === null) return undefined;
  const text = String(value).trim().toLowerCase();
  if (['true', 'yes', 'on', '1'].includes(text)) return true;
  if (['false', 'no', 'off', '0'].includes(text)) return false;
  return undefined;
}

export function listBundledSkills(root = SKILLS_DIR) {
  if (!existsSync(root)) return [];
  const skills = [];
  for (const entry of readdirSync(root, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const file = join(root, entry.name, 'SKILL.md');
    if (!existsSync(file)) continue;
    const { data } = splitFrontmatter(readFileSync(file, 'utf8'));
    const name = String(data.name || entry.name);
    const description = String(data.description || '').trim();
    if (!description) continue;
    const modelInvocable = parseBoolean(data['disable-model-invocation']) !== true;
    const userInvocable = parseBoolean(data['user-invocable']) !== false;
    skills.push({ name, description, path: file, dir: join(root, entry.name), modelInvocable, userInvocable });
  }
  return skills.sort((a, b) => a.name.localeCompare(b.name));
}

export function readBundledSkill(file) {
  if (!file || !existsSync(file)) return undefined;
  const raw = readFileSync(file, 'utf8');
  const { data, body } = splitFrontmatter(raw);
  const name = String(data.name || basename(dirname(file)));
  const description = String(data.description || '').trim();
  if (!description) return undefined;
  return {
    name,
    description,
    path: file,
    dir: dirname(file),
    modelInvocable: parseBoolean(data['disable-model-invocation']) !== true,
    userInvocable: parseBoolean(data['user-invocable']) !== false,
    body,
  };
}

export function listBundledAgents(root = AGENTS_DIR) {
  if (!existsSync(root)) return [];
  const agents = [];
  for (const entry of readdirSync(root, { withFileTypes: true })) {
    if (!entry.isFile() || !entry.name.endsWith('.md')) continue;
    const file = join(root, entry.name);
    const { data } = splitFrontmatter(readFileSync(file, 'utf8'));
    const name = String(data.name || entry.name.slice(0, -3));
    const description = String(data.description || '').trim();
    if (!description) continue;
    agents.push({
      name,
      description,
      path: file,
      tools: data.tools ? String(data.tools) : '',
      model: data.model ? String(data.model) : '',
      maxTurns: data.maxTurns ? String(data.maxTurns) : '',
    });
  }
  return agents.sort((a, b) => a.name.localeCompare(b.name));
}

export function readBundledAgent(name, root = AGENTS_DIR) {
  if (!name || !/^[a-z0-9-]+$/.test(name)) return undefined;
  const file = join(root, name + '.md');
  if (!existsSync(file)) return undefined;
  const raw = readFileSync(file, 'utf8');
  const { data, body } = splitFrontmatter(raw);
  return {
    name: String(data.name || name),
    description: String(data.description || '').trim(),
    path: file,
    content: raw,
    body,
    tools: data.tools ? String(data.tools) : '',
    model: data.model ? String(data.model) : '',
    maxTurns: data.maxTurns ? String(data.maxTurns) : '',
    skills: data.skills ? String(data.skills) : '',
  };
}

export function findProjectRoot(startDir = process.cwd()) {
  let dir = resolve(startDir || process.cwd());
  while (true) {
    if (
      existsSync(join(dir, 'project.yaml')) ||
      existsSync(join(dir, '.claude', 'settings.json')) ||
      existsSync(join(dir, '.claude', 'hooks'))
    ) return dir;
    const parent = dirname(dir);
    if (parent === dir) return null;
    dir = parent;
  }
}
