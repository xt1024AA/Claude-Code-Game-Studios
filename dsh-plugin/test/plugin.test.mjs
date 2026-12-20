import { test } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  AGENTS_DIR,
  SKILLS_DIR,
  findProjectRoot,
  listBundledAgents,
  listBundledSkills,
  readBundledAgent,
  readBundledSkill,
} from '../lib/assets.js'
import {
  hasGameStudiosHooks,
  mapToolName,
  parseHookOutput,
  resolveBash,
  runHook,
  runPreToolHooks,
} from '../lib/hooks.js'
import { apply } from '../index.js'

const PLUGIN_DIR = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const REPO_ROOT = resolve(PLUGIN_DIR, '..')
const SLASH_PROTOTYPE = /(^|[^A-Za-z0-9_./-])\/prototype(?![A-Za-z0-9_-])/
const SLASH_CODE_REVIEW = /(^|[^A-Za-z0-9_./-])\/code-review(?![A-Za-z0-9_-])/

function createFakeCtx() {
  const toolMap = new Map()
  let provider = null
  let systemPromptContext = null
  const listeners = new Map()
  const ctx = {
    logger: { info() {}, warn() {} },
    tools: {
      register(definition) {
        toolMap.set(definition.name, definition)
        return () => toolMap.delete(definition.name)
      },
      get(name) {
        return toolMap.get(name)
      },
    },
    skills: {
      registerProvider(create) {
        provider = create({ signal: new AbortController().signal, invalidate() {} })
        return () => {
          provider = null
        }
      },
    },
    systemPrompt: {
      context(entry) {
        systemPromptContext = entry
        return () => {
          systemPromptContext = null
        }
      },
    },
    on(event, listener) {
      if (!listeners.has(event)) listeners.set(event, [])
      listeners.get(event).push(listener)
      return () => {}
    },
    effect(callback) {
      const cleanup = callback()
      return () => {
        if (typeof cleanup === 'function') cleanup()
      }
    },
    inject(_deps, callback) {
      callback(ctx)
    },
    get(name) {
      if (name === 'workingDirectory') return { get: () => REPO_ROOT }
      if (name === 'skills') return ctx.skills
      if (name === 'systemPrompt') return ctx.systemPrompt
      return undefined
    },
  }
  return {
    ctx,
    toolMap,
    listeners,
    getProvider: () => provider,
    getSystemPromptContext: () => systemPromptContext,
  }
}

test('bundled assets are generated and free of Claude-only directives', () => {
  assert.equal(listBundledSkills().length, 78)
  assert.equal(listBundledAgents().length, 49)
  for (const summary of listBundledSkills()) {
    const skill = readBundledSkill(summary.path)
    assert.ok(skill, `missing skill ${summary.name}`)
    assert.ok(skill.description.length > 0)
    assert.ok(skill.body.length > 0)
    assert.doesNotMatch(skill.body, /CLAUDE_SKILL_DIR|\$ARGUMENTS|AskUserQuestion|CLAUDE_CODE_EFFORT_LEVEL/)
  }
  for (const summary of listBundledAgents()) {
    const agent = readBundledAgent(summary.name)
    assert.ok(agent, `missing agent ${summary.name}`)
    assert.ok(agent.description.length > 0)
    assert.ok(agent.content.length > 0)
    assert.doesNotMatch(agent.body, /CLAUDE_SKILL_DIR|\$ARGUMENTS|AskUserQuestion|CLAUDE_CODE_EFFORT_LEVEL/)
  }
})

test('hook helpers map tools and parse hook JSON', () => {
  assert.equal(mapToolName('read'), 'Read')
  assert.equal(mapToolName('write'), 'Write')
  assert.equal(mapToolName('edit'), 'Edit')
  assert.equal(mapToolName('win_bash'), 'Bash')
  assert.equal(mapToolName('subagent'), '')
  const parsed = parseHookOutput(
    JSON.stringify({
      systemMessage: 'Shown to the user',
      hookSpecificOutput: { hookEventName: 'PreToolUse', additionalContext: 'Given to the model' },
    }),
  )
  assert.deepEqual(parsed, { messages: ['Shown to the user'], contexts: ['Given to the model'] })
  assert.deepEqual(parseHookOutput('plain output', { plainAsContext: true }), {
    messages: [],
    contexts: ['plain output'],
  })
  assert.equal(hasGameStudiosHooks(REPO_ROOT), true)
  assert.equal(hasGameStudiosHooks(PLUGIN_DIR), false)
  assert.equal(findProjectRoot(join(REPO_ROOT, '.claude')), REPO_ROOT)
  assert.equal(findProjectRoot(PLUGIN_DIR), REPO_ROOT)
})

test('plugin apply registers tools, skills provider and session context', async () => {
  const fake = createFakeCtx()
  apply(fake.ctx, {})
  assert.ok(fake.toolMap.has('game_studios_probe'))
  assert.ok(fake.toolMap.has('game_studios_agents'))
  assert.equal(fake.getSystemPromptContext()?.name, 'game-studios:session-context')

  const provider = fake.getProvider()
  assert.ok(provider)
  assert.equal(provider.name, 'game-studios')
  const candidates = await provider.list({})
  assert.equal(candidates.length, 78)
  assert.equal(new Set(candidates.map((candidate) => candidate.name)).size, 78)
  assert.ok(candidates.every((candidate) => candidate.provider === 'game-studios'))
  assert.ok(candidates.every((candidate) => typeof candidate.invocation.modelInvocable === 'boolean'))
  const bundledNames = new Set(candidates.map((candidate) => candidate.name))
  assert.ok(bundledNames.has('game-studios-code-review'))
  assert.ok(bundledNames.has('game-studios-prototype'))
  assert.ok(!bundledNames.has('code-review'))
  assert.ok(!bundledNames.has('prototype'))
  const first = candidates.find((candidate) => candidate.name === 'next-step')
  const definition = await provider.get(first, {})
  assert.ok(definition.content.includes('Next Step'))
  assert.equal(definition.resourceBase.kind, 'directory')
  const protoCandidate = candidates.find((candidate) => candidate.name === 'game-studios-prototype')
  const protoDefinition = await provider.get(protoCandidate, {})
  assert.ok(protoDefinition.content.includes('game-studios-prototype'))
  assert.ok(protoDefinition.content.includes('renamed from `prototype`'))

  const probe = await fake.toolMap.get('game_studios_probe').execute({ echo: 'hello' }, {})
  assert.equal(probe.ok, true)
  assert.equal(probe.plugin, 'dsh-game-studios')
  assert.equal(probe.skillsCount, 78)
  assert.equal(probe.agentsCount, 49)
  assert.equal(probe.skillsMounted, true)
  assert.equal(probe.hooksAvailable, true)
  assert.equal(probe.echo, 'hello')
  assert.equal(probe.bashAvailable, Boolean(resolveBash()))
  assert.equal(typeof probe.bashPath, 'string')
  assert.equal(probe.toolSurface.visibleAtCall, 2)
  assert.equal(probe.toolSurface.missing.length, 0)

  const agentsTool = fake.toolMap.get('game_studios_agents')
  const listed = await agentsTool.execute({ action: 'list' }, {})
  assert.equal(listed.action, 'list')
  assert.equal(listed.count, 49)
  assert.equal(listed.agents.length, 49)
  const read = await agentsTool.execute({ action: 'read', name: 'game-designer' }, {})
  assert.equal(read.agent.name, 'game-designer')
  assert.ok(read.agent.content.includes('Game Designer'))
  await assert.rejects(() => agentsTool.execute({ action: 'read', name: 'no-such-agent' }, {}), /unknown persona/)
  await assert.rejects(() => agentsTool.execute({ action: 'read' }, {}), /"name" is required/)
})

test('generated skill directories keep their reference files', () => {
  const prototype = readFileSync(join(SKILLS_DIR, 'game-studios-prototype', 'SKILL.md'), 'utf8')
  assert.ok(prototype.includes('references/one-shot-1-card.md'))
  const card = readFileSync(join(SKILLS_DIR, 'game-studios-prototype', 'references', 'one-shot-1-card.md'), 'utf8')
  assert.ok(card.length > 0)
  assert.ok(AGENTS_DIR.endsWith('agents'))
})

test('colliding skills are renamed inside the plugin and references follow', () => {
  const names = new Set(listBundledSkills().map((skill) => skill.name))
  assert.ok(names.has('game-studios-code-review'))
  assert.ok(names.has('game-studios-prototype'))
  assert.ok(!names.has('code-review'))
  assert.ok(!names.has('prototype'))
  const prototype = readBundledSkill(join(SKILLS_DIR, 'game-studios-prototype', 'SKILL.md'))
  assert.ok(prototype)
  assert.equal(prototype.name, 'game-studios-prototype')
  assert.match(prototype.body, /renamed from `prototype`/)
  assert.doesNotMatch(prototype.body, SLASH_PROTOTYPE)
  const start = readBundledSkill(join(SKILLS_DIR, 'start', 'SKILL.md'))
  assert.ok(start)
  assert.match(start.description, /\/game-studios-prototype/)
  assert.doesNotMatch(start.description, SLASH_PROTOTYPE)
  const brainstorm = readBundledSkill(join(SKILLS_DIR, 'brainstorm', 'SKILL.md'))
  assert.match(brainstorm.body, /\/game-studios-prototype/)
  assert.doesNotMatch(brainstorm.body, SLASH_PROTOTYPE)
  const devStory = readBundledSkill(join(SKILLS_DIR, 'dev-story', 'SKILL.md'))
  assert.match(devStory.body, /\/game-studios-code-review/)
  assert.doesNotMatch(devStory.body, SLASH_CODE_REVIEW)
  const prototyper = readBundledAgent('prototyper')
  assert.match(prototyper.body, /\/game-studios-prototype/)
  assert.doesNotMatch(prototyper.body, SLASH_PROTOTYPE)
  const lead = readBundledAgent('lead-programmer')
  assert.match(lead.body, /\/game-studios-code-review/)
})

test('bash resolution finds an executable on this host', () => {
  const bash = resolveBash()
  assert.ok(bash === null || existsSync(bash))
  if (process.platform === 'win32') {
    assert.ok(bash, 'expected a bash executable (Git for Windows or the DSH win-bash runtime)')
  }
})

test('hook bridge runs studio scripts with the resolved bash', { skip: !resolveBash() }, async () => {
  const result = await runHook(
    join(REPO_ROOT, '.claude', 'hooks', 'validate-push.sh'),
    {
      hook_event_name: 'PreToolUse',
      cwd: REPO_ROOT,
      session_id: 'test-session',
      transcript_path: '',
      tool_name: 'Bash',
      tool_input: { command: 'git push origin main' },
    },
    REPO_ROOT,
    { timeoutMs: 20000 },
  )
  assert.equal(result.code, 0)
  assert.match(result.stdout, /protected branch/)
  const parsed = parseHookOutput(result.stdout)
  assert.ok(parsed.messages.some((message) => message.includes('protected branch')))
})

test('pre-tool bridge surfaces studio warnings without spawn errors', { skip: !resolveBash() }, async () => {
  const outcome = await runPreToolHooks(REPO_ROOT, {
    name: 'win_bash',
    arguments: { command: 'git push origin main' },
    signal: new AbortController().signal,
  })
  assert.equal(outcome.denyReason, '')
  assert.ok(outcome.warnings.some((line) => line.includes('protected branch')))
})
