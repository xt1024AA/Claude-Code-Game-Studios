/**
 * dsh-game-studios — DeepSeek Harness host plugin entry.
 *
 * Converts Claude Code Game Studios into a DSH bundle:
 *   - 78 skills registered through ctx.skills as a bundled provider (rank 600)
 *   - 49 specialist agent personas exposed through game_studios_agents
 *   - a hook bridge that runs the workspace's .claude/hooks scripts on DSH events
 *
 * Assembly rules:
 *   - ctx.effect(callback) runs callback immediately and uses its return value as cleanup.
 *   - Every registration is guarded; one failing tool never drops the others.
 *   - The plugin declares inject ['tools']; skills, systemPrompt and hook events are optional.
 */
import { existsSync } from 'node:fs'
import {
  AGENTS_DIR,
  PLUGIN_NAME,
  PLUGIN_VERSION,
  SKILLS_DIR,
  findProjectRoot,
  listBundledAgents,
  listBundledSkills,
  readBundledAgent,
  readBundledSkill,
} from './lib/assets.js'
import {
  hasGameStudiosHooks,
  resolveBash,
  runPostToolHooks,
  runPreCompactHook,
  runPreToolHooks,
  runSessionStartHooks,
  runStopHook,
  runSubagentHook,
} from './lib/hooks.js'

export const name = PLUGIN_NAME
export const inject = ['tools']

const TAG = '[dsh-game-studios]'
const SKILL_PROVIDER = 'game-studios'
const SKILL_RANK = 600

const skillsMount = {
  attempted: false,
  ok: false,
  provider: SKILL_PROVIDER,
  detail: 'not attempted',
}

const toolRegistration = { names: [], registered: [], failures: [] }
const sessionContext = new WeakMap()
const agentCwdBySession = new Map()
const pendingWarnings = new Map()

function recordToolFailure(tool, stage, err) {
  toolRegistration.failures.push({
    tool,
    stage,
    message: err?.message ? String(err.message) : String(err),
  })
}

function resetToolRegistration() {
  toolRegistration.names = []
  toolRegistration.registered = []
  toolRegistration.failures = []
}

function toolSurfaceSnapshot(ctx) {
  const names = toolRegistration.names
  const get = ctx?.tools?.get
  if (typeof get !== 'function') return { apiAvailable: false, visible: -1, missing: [] }
  const missing = []
  for (const name of names) {
    let found
    try {
      found = get.call(ctx.tools, name)
    } catch {
      return { apiAvailable: false, visible: -1, missing: [] }
    }
    if (found === undefined || found === null) missing.push(name)
  }
  return { apiAvailable: true, visible: names.length - missing.length, missing }
}

function resolveCwd(ctx, agent) {
  if (agent) {
    try {
      const wd = typeof ctx.get === 'function' ? ctx.get('workingDirectory') : undefined
      if (wd && typeof wd.get === 'function') {
        const value = wd.get(agent.session)
        if (value) return value
      }
    } catch {}
    const headerCwd = agent.session?.header?.cwd
    if (headerCwd) return headerCwd
  }
  return process.cwd()
}

function projectRootForExec(ctx, exec) {
  if (!exec?.agent) return null
  return findProjectRoot(resolveCwd(ctx, exec.agent))
}

function projectRootForSessionId(sessionId) {
  if (!sessionId) return null
  const cwd = agentCwdBySession.get(sessionId)
  return cwd ? findProjectRoot(cwd) : null
}

function formatWarnings(warnings) {
  const unique = [...new Set(warnings.map((item) => String(item).trim()).filter(Boolean))]
  if (unique.length === 0) return ''
  return ['[Game Studios hooks]', ...unique.map((item) => `- ${item}`)].join('\n')
}

const skillsProvider = {
  name: SKILL_PROVIDER,
  async list() {
    return listBundledSkills().map((skill) => ({
      name: skill.name,
      description: skill.description,
      invocation: { modelInvocable: skill.modelInvocable, userInvocable: skill.userInvocable },
      source: 'bundled',
      provider: SKILL_PROVIDER,
      rank: SKILL_RANK,
      path: skill.path,
      locator: { path: skill.path },
      resourceBase: { kind: 'directory', path: skill.dir },
    }))
  },
  async get(candidate) {
    const path = candidate?.locator?.path || candidate?.path
    const skill = readBundledSkill(path)
    if (!skill) return undefined
    return {
      name: skill.name,
      description: skill.description,
      invocation: { modelInvocable: skill.modelInvocable, userInvocable: skill.userInvocable },
      source: 'bundled',
      provider: SKILL_PROVIDER,
      content: skill.body,
      path: skill.path,
      resourceBase: { kind: 'directory', path: skill.dir },
    }
  },
}

function mountSkills(ctx) {
  skillsMount.attempted = true
  if (!existsSync(SKILLS_DIR)) {
    skillsMount.ok = false
    skillsMount.detail = `missing bundled skills directory ${SKILLS_DIR}`
    ctx.logger?.warn?.(`${TAG} skills not mounted: ${skillsMount.detail}`)
    return
  }
  if (typeof ctx.inject !== 'function') {
    skillsMount.ok = false
    skillsMount.detail = 'host context lacks ctx.inject; skills were not registered'
    ctx.logger?.warn?.(`${TAG} ${skillsMount.detail}`)
    return
  }
  ctx.inject(['skills'], (scope) => {
    try {
      scope.skills.registerProvider(() => skillsProvider)
      skillsMount.ok = true
      skillsMount.detail = `registered provider "${SKILL_PROVIDER}" over ${SKILLS_DIR} (rank ${SKILL_RANK})`
      ctx.logger?.info?.(`${TAG} bundled skills mounted: ${SKILLS_DIR}`)
    } catch (err) {
      skillsMount.ok = false
      skillsMount.detail = `registerProvider failed — ${err?.message ?? err}`
      ctx.logger?.warn?.(`${TAG} bundled skills not mounted: ${skillsMount.detail}`)
    }
  })
}

const TOOL_FAILURE_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  properties: {
    tool: { type: 'string' },
    stage: { type: 'string' },
    message: { type: 'string' },
  },
  required: ['tool', 'stage', 'message'],
}

const PROBE_OUTPUT_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  properties: {
    ok: { type: 'boolean' },
    plugin: { type: 'string' },
    version: { type: 'string' },
    bundledSkillsDir: { type: 'string' },
    bundledSkillsDirExists: { type: 'boolean' },
    bundledAgentsDir: { type: 'string' },
    bundledAgentsDirExists: { type: 'boolean' },
    skillsCount: { type: 'integer' },
    agentsCount: { type: 'integer' },
    skillsProvider: { type: 'string' },
    skillsMountAttempted: { type: 'boolean' },
    skillsMounted: { type: 'boolean' },
    skillsMountDetail: { type: 'string' },
    workspaceRoot: { type: 'string' },
    hooksAvailable: { type: 'boolean' },
    bashPath: { type: 'string' },
    bashAvailable: { type: 'boolean' },
    toolSurface: {
      type: 'object',
      additionalProperties: false,
      properties: {
        attempted: { type: 'integer' },
        registered: { type: 'integer' },
        visibleAtCall: { type: 'integer' },
        registryReadable: { type: 'boolean' },
        missing: { type: 'array', items: { type: 'string' } },
        failures: { type: 'array', items: TOOL_FAILURE_SCHEMA },
      },
      required: ['attempted', 'registered', 'visibleAtCall', 'registryReadable', 'missing', 'failures'],
    },
    echo: { type: 'string' },
  },
  required: [
    'ok',
    'plugin',
    'version',
    'bundledSkillsDir',
    'bundledSkillsDirExists',
    'bundledAgentsDir',
    'bundledAgentsDirExists',
    'skillsCount',
    'agentsCount',
    'skillsProvider',
    'skillsMountAttempted',
    'skillsMounted',
    'skillsMountDetail',
    'workspaceRoot',
    'hooksAvailable',
    'bashPath',
    'bashAvailable',
    'toolSurface',
  ],
}

function renderProbe(value) {
  const lines = [
    `Plugin ${value.plugin} v${value.version} is loaded.`,
    `Bundled skills: ${value.skillsCount} in ${value.bundledSkillsDir} (${value.bundledSkillsDirExists ? 'present' : 'missing'})`,
    `Bundled agent personas: ${value.agentsCount} in ${value.bundledAgentsDir} (${value.bundledAgentsDirExists ? 'present' : 'missing'})`,
    `Skills provider: ${value.skillsProvider} — ${value.skillsMounted ? 'registered' : 'not registered'} (${value.skillsMountDetail})`,
    `Workspace root: ${value.workspaceRoot || '(none detected)'}; studio hooks: ${value.hooksAvailable ? 'available' : 'not found'}`,
    `Bash for hooks: ${value.bashAvailable ? value.bashPath : 'not found'}`,
    `Tool surface: attempted ${value.toolSurface.attempted}, registered ${value.toolSurface.registered}, visible now ${value.toolSurface.registryReadable ? value.toolSurface.visibleAtCall : 'unknown'}`,
  ]
  if (value.toolSurface.missing.length > 0) lines.push(`Missing tools: ${value.toolSurface.missing.join(', ')}`)
  for (const failure of value.toolSurface.failures) {
    lines.push(`Tool failure [${failure.stage}] ${failure.tool}: ${failure.message}`)
  }
  if (value.echo !== undefined) lines.push(`Echo: ${value.echo}`)
  return lines.join('\n')
}

function createProbeTool(ctx) {
  return {
    name: 'game_studios_probe',
    description:
      'Report the mounted state of the Game Studios DSH plugin: bundled skill and agent persona counts, the skills provider registration, the current tool surface, and whether the workspace carries the studio .claude/ hooks. Read-only.',
    parameters: {
      type: 'object',
      additionalProperties: false,
      properties: {
        echo: {
          type: 'string',
          description: 'Optional text echoed back verbatim to confirm argument passthrough.',
        },
      },
    },
    output: {
      schema: PROBE_OUTPUT_SCHEMA,
      render: (_args, value) => [{ type: 'text', text: renderProbe(value) }],
    },
    async execute(args, exec) {
      const snapshot = toolSurfaceSnapshot(ctx)
      const cwd = resolveCwd(ctx, exec?.agent)
      const root = findProjectRoot(cwd)
      const bash = resolveBash()
      const value = {
        ok: true,
        plugin: PLUGIN_NAME,
        version: PLUGIN_VERSION,
        bundledSkillsDir: SKILLS_DIR,
        bundledSkillsDirExists: existsSync(SKILLS_DIR),
        bundledAgentsDir: AGENTS_DIR,
        bundledAgentsDirExists: existsSync(AGENTS_DIR),
        skillsCount: listBundledSkills().length,
        agentsCount: listBundledAgents().length,
        skillsProvider: SKILL_PROVIDER,
        skillsMountAttempted: skillsMount.attempted,
        skillsMounted: skillsMount.ok,
        skillsMountDetail: skillsMount.detail,
        workspaceRoot: root ?? '',
        hooksAvailable: root ? hasGameStudiosHooks(root) : false,
        bashPath: bash ?? '',
        bashAvailable: Boolean(bash),
        toolSurface: {
          attempted: toolRegistration.names.length,
          registered: toolRegistration.registered.length,
          visibleAtCall: snapshot.visible,
          registryReadable: snapshot.apiAvailable,
          missing: snapshot.missing,
          failures: toolRegistration.failures,
        },
      }
      if (args?.echo !== undefined) value.echo = String(args.echo)
      return value
    },
  }
}

const AGENT_SUMMARY_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  properties: {
    name: { type: 'string' },
    description: { type: 'string' },
    model: { type: 'string' },
    maxTurns: { type: 'string' },
    tools: { type: 'string' },
  },
  required: ['name', 'description', 'model', 'maxTurns', 'tools'],
}

const AGENT_DETAIL_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  properties: {
    name: { type: 'string' },
    description: { type: 'string' },
    path: { type: 'string' },
    model: { type: 'string' },
    maxTurns: { type: 'string' },
    tools: { type: 'string' },
    skills: { type: 'string' },
    content: { type: 'string' },
  },
  required: ['name', 'description', 'path', 'model', 'maxTurns', 'tools', 'skills', 'content'],
}

const AGENTS_OUTPUT_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  properties: {
    action: { type: 'string' },
    count: { type: 'integer' },
    agents: { type: 'array', items: AGENT_SUMMARY_SCHEMA },
    agent: AGENT_DETAIL_SCHEMA,
  },
  required: ['action', 'count', 'agents'],
}

function renderAgents(value) {
  if (value.action === 'read' && value.agent) {
    const lines = [
      `Agent persona: ${value.agent.name}`,
      `Description: ${value.agent.description}`,
      `File: ${value.agent.path}`,
    ]
    if (value.agent.model) lines.push(`Model tier: ${value.agent.model}`)
    if (value.agent.maxTurns) lines.push(`Max turns: ${value.agent.maxTurns}`)
    if (value.agent.tools) lines.push(`Tools: ${value.agent.tools}`)
    if (value.agent.skills) lines.push(`Skills: ${value.agent.skills}`)
    lines.push('', `<agent_persona name="${value.agent.name}">`, value.agent.content.trim(), '</agent_persona>')
    return lines.join('\n')
  }
  const lines = [`Bundled agent personas (${value.count}):`, '']
  for (const agent of value.agents) {
    const meta = [agent.model && `model: ${agent.model}`, agent.maxTurns && `maxTurns: ${agent.maxTurns}`].filter(Boolean).join(', ')
    lines.push(`- ${agent.name}${meta ? ` (${meta})` : ''}: ${agent.description}`)
  }
  return lines.join('\n')
}

function createAgentsTool() {
  return {
    name: 'game_studios_agents',
    description:
      'List the Game Studios specialist agent personas bundled with this plugin, or read one persona by name (its full instructions, model tier, tool grants and skills). Use action "read" with a name from the list before delegating a subagent as that specialist: pass the returned instructions as the subagent prompt.',
    parameters: {
      type: 'object',
      additionalProperties: false,
      properties: {
        action: {
          type: 'string',
          enum: ['list', 'read'],
          description: 'list (default) returns every persona summary; read returns one persona by name.',
        },
        name: {
          type: 'string',
          description: 'Persona name to read, for example "game-designer" or "producer". Required when action is "read".',
        },
      },
    },
    output: {
      schema: AGENTS_OUTPUT_SCHEMA,
      render: (_args, value) => [{ type: 'text', text: renderAgents(value) }],
    },
    async execute(args) {
      const action = args?.action === 'read' ? 'read' : 'list'
      const all = listBundledAgents()
      if (action === 'list') {
        return {
          action: 'list',
          count: all.length,
          agents: all.map((agent) => ({
            name: agent.name,
            description: agent.description,
            model: agent.model,
            maxTurns: agent.maxTurns,
            tools: agent.tools,
          })),
        }
      }
      const wanted = typeof args?.name === 'string' ? args.name.trim() : ''
      if (!wanted) throw new Error('game_studios_agents: "name" is required when action is "read"')
      const agent = readBundledAgent(wanted)
      if (!agent) {
        throw new Error(`game_studios_agents: unknown persona "${wanted}". Call with action "list" to see available names.`)
      }
      return {
        action: 'read',
        count: all.length,
        agents: [],
        agent: {
          name: agent.name,
          description: agent.description,
          path: agent.path,
          model: agent.model,
          maxTurns: agent.maxTurns,
          tools: agent.tools,
          skills: agent.skills,
          content: agent.content,
        },
      }
    },
  }
}

function registerTools(ctx) {
  const factories = [
    ['game_studios_probe', createProbeTool],
    ['game_studios_agents', createAgentsTool],
  ]
  const disposers = []
  let count = 0
  for (const [label, factory] of factories) {
    toolRegistration.names.push(label)
    if (typeof ctx.tools?.register !== 'function') {
      recordToolFailure(label, 'register', new Error('ctx.tools.register is unavailable (host version mismatch?)'))
      continue
    }
    let definition
    try {
      definition = factory(ctx)
    } catch (err) {
      recordToolFailure(label, 'factory', err)
      ctx.logger?.warn?.(`${TAG} tool ${label} factory failed: ${err?.message ?? err}`)
      continue
    }
    try {
      const off = ctx.tools.register({
        name: definition.name,
        description: definition.description,
        parameters: structuredClone(definition.parameters),
        output: definition.output,
        execute: (args, exec) => definition.execute(args ?? {}, exec),
      })
      if (typeof off === 'function') disposers.push(off)
      toolRegistration.registered.push(definition.name)
      count += 1
      ctx.logger?.info?.(`${TAG} registered tool ${definition.name}`)
    } catch (err) {
      recordToolFailure(definition.name, 'register', err)
      ctx.logger?.warn?.(`${TAG} tool ${definition.name} registration failed: ${err?.message ?? err}`)
    }
  }
  if (disposers.length > 0 && typeof ctx.effect === 'function') {
    ctx.effect(() => () => {
      for (const off of [...disposers].reverse()) {
        try {
          off()
        } catch {}
      }
    })
  }
  ctx.logger?.info?.(`${TAG} tool registration complete: ${count}/${factories.length}`)
  return count
}

function registerSessionContext(ctx) {
  if (typeof ctx.inject !== 'function') return
  ctx.inject(['systemPrompt'], (scope) => {
    try {
      scope.systemPrompt.context({
        name: 'game-studios:session-context',
        order: 130,
        required: false,
        interpolate: false,
        text: ({ agent }) => (agent === undefined ? '' : sessionContext.get(agent) ?? ''),
      })
    } catch (err) {
      ctx.logger?.warn?.(`${TAG} session context registration failed: ${err?.message ?? err}`)
    }
  })
}

function wireHooks(ctx, config) {
  if (config?.hooks === false) {
    ctx.logger?.info?.(`${TAG} hook bridge disabled by config`)
    return
  }
  ctx.on('agent/created', async ({ agent, source, signal }) => {
    try {
      const cwd = resolveCwd(ctx, agent)
      const sessionId = agent?.session?.id
      if (sessionId) agentCwdBySession.set(sessionId, cwd)
      const root = findProjectRoot(cwd)
      if (!root || !hasGameStudiosHooks(root)) return
      const text = await runSessionStartHooks(root, agent, source, signal)
      if (text) sessionContext.set(agent, text)
    } catch (err) {
      ctx.logger?.warn?.(`${TAG} session-start hooks failed: ${err?.message ?? err}`)
    }
  })
  ctx.on('agent/disposed', ({ agent }) => {
    const sessionId = agent?.session?.id
    if (sessionId) agentCwdBySession.delete(sessionId)
    sessionContext.delete(agent)
  })
  ctx.on('tools/pre-execute', async (exec, next) => {
    const root = projectRootForExec(ctx, exec)
    if (!root || !hasGameStudiosHooks(root)) return next()
    try {
      const outcome = await runPreToolHooks(root, exec)
      if (outcome.denyReason) {
        pendingWarnings.delete(exec.token)
        return { kind: 'deny', reason: outcome.denyReason }
      }
      if (outcome.warnings.length > 0) pendingWarnings.set(exec.token, outcome.warnings)
    } catch (err) {
      ctx.logger?.warn?.(`${TAG} pre-tool hooks failed: ${err?.message ?? err}`)
    }
    return next()
  })
  ctx.on('tools/post-execute', async (exec, result, next) => {
    const warnings = pendingWarnings.get(exec.token) ?? []
    pendingWarnings.delete(exec.token)
    const root = projectRootForExec(ctx, exec)
    if (root && hasGameStudiosHooks(root)) {
      try {
        warnings.push(...(await runPostToolHooks(root, exec, result)))
      } catch (err) {
        warnings.push(`post-tool hook failed: ${err?.message ?? err}`)
      }
    }
    const decision = await next()
    if (warnings.length === 0 || decision.kind !== 'accept') return decision
    const base = decision.content ?? result.content ?? []
    const note = formatWarnings(warnings)
    if (!note) return decision
    return { ...decision, content: [...base, { type: 'text', text: note }] }
  })
  ctx.on('agent/turn-stopping', ({ agent }) => {
    try {
      const root = projectRootForExec(ctx, { agent })
      if (root && hasGameStudiosHooks(root)) runStopHook(root, agent)
    } catch {}
  })
  ctx.on('subagent/start', (info) => {
    try {
      const root = projectRootForSessionId(info?.parentSessionId)
      if (root && hasGameStudiosHooks(root)) runSubagentHook(root, 'SubagentStart', info)
    } catch {}
  })
  ctx.on('subagent/end', (info) => {
    try {
      const root = projectRootForSessionId(info?.parentSessionId)
      if (root && hasGameStudiosHooks(root)) runSubagentHook(root, 'SubagentStop', info)
    } catch {}
  })
  ctx.on('session/event', (session, event) => {
    if (event?.type !== 'compaction/start') return
    try {
      const root = findProjectRoot(session?.header?.cwd || process.cwd())
      if (root && hasGameStudiosHooks(root)) runPreCompactHook(root, session)
    } catch {}
  })
}

export function apply(ctx, config = {}) {
  ctx.logger?.info?.(`${TAG} loaded v${PLUGIN_VERSION}`)
  resetToolRegistration()
  pendingWarnings.clear()
  registerTools(ctx)
  registerSessionContext(ctx)
  mountSkills(ctx)
  wireHooks(ctx, config)
}
