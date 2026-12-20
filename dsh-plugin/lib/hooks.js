import { spawn } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

const LF = String.fromCharCode(10)

const TOOL_NAMES = new Map([
  ['read', 'Read'],
  ['write', 'Write'],
  ['edit', 'Edit'],
  ['win_bash', 'Bash'],
  ['bash', 'Bash'],
  ['pwsh', 'PowerShell'],
  ['powershell', 'PowerShell'],
])

export function mapToolName(name) {
  return TOOL_NAMES.get(String(name || '').toLowerCase()) || ''
}

export function hasGameStudiosHooks(projectRoot) {
  if (!projectRoot) return false
  const settingsFile = join(projectRoot, '.claude', 'settings.json')
  const hooksDir = join(projectRoot, '.claude', 'hooks')
  if (!existsSync(settingsFile) || !existsSync(hooksDir)) return false
  try {
    const settings = JSON.parse(readFileSync(settingsFile, 'utf8'))
    return Boolean(settings && typeof settings.hooks === 'object' && settings.hooks !== null && Object.keys(settings.hooks).length > 0)
  } catch {
    return false
  }
}

function hookPath(projectRoot, script) {
  return join(projectRoot, '.claude', 'hooks', script)
}

function relativePath(filePath, projectRoot) {
  if (typeof filePath !== 'string' || filePath.length === 0) return ''
  let normalized = filePath.replace(/\\/g, '/')
  const root = String(projectRoot || '').replace(/\\/g, '/').replace(/\/+$/, '')
  if (root && normalized.toLowerCase().startsWith(root.toLowerCase() + '/')) {
    normalized = normalized.slice(root.length + 1)
  }
  return normalized.replace(/^\.\//, '')
}

function isSubagent(agent) {
  try {
    return agent?.session?.header?.origin === 'subagent'
  } catch {
    return false
  }
}

function basePayload(eventName, projectRoot, agent) {
  const payload = {
    hook_event_name: eventName,
    cwd: projectRoot,
    session_id: String(agent?.session?.id || ''),
    transcript_path: '',
  }
  if (isSubagent(agent)) payload.agent_type = 'subagent'
  return payload
}

export function runHook(scriptPath, payload, cwd, options = {}) {
  const timeoutMs = options.timeoutMs ?? 15000
  const signal = options.signal
  return new Promise((resolve) => {
    if (!existsSync(scriptPath)) {
      resolve({ code: 0, stdout: '', stderr: '', missing: true })
      return
    }
    let child
    try {
      child = spawn('bash', [scriptPath], {
        cwd,
        env: { ...process.env, CLAUDE_PROJECT_DIR: cwd },
        stdio: ['pipe', 'pipe', 'pipe'],
        windowsHide: true,
      })
    } catch (error) {
      resolve({ code: -1, stdout: '', stderr: String(error?.message || error), spawnError: true })
      return
    }
    let stdout = ''
    let stderr = ''
    let settled = false
    const finish = (result) => {
      if (settled) return
      settled = true
      clearTimeout(timer)
      if (signal) signal.removeEventListener('abort', onAbort)
      resolve(result)
    }
    const timer = setTimeout(() => {
      try {
        child.kill()
      } catch {}
      finish({ code: -1, stdout, stderr: stderr + LF + '[hook timed out]', timedOut: true })
    }, timeoutMs)
    const onAbort = () => {
      try {
        child.kill()
      } catch {}
      finish({ code: -1, stdout, stderr: stderr + LF + '[hook aborted]', aborted: true })
    }
    if (signal) {
      if (signal.aborted) onAbort()
      else signal.addEventListener('abort', onAbort, { once: true })
    }
    child.stdout.on('data', (chunk) => {
      stdout = (stdout + chunk.toString()).slice(-200000)
    })
    child.stderr.on('data', (chunk) => {
      stderr = (stderr + chunk.toString()).slice(-200000)
    })
    child.on('error', (error) => {
      finish({ code: -1, stdout, stderr: stderr + String(error?.message || error), spawnError: true })
    })
    child.on('close', (code) => {
      finish({ code: code ?? -1, stdout, stderr })
    })
    try {
      child.stdin.on('error', () => {})
      child.stdin.end(JSON.stringify(payload))
    } catch {}
  })
}

export function runHookDetached(scriptPath, payload, cwd) {
  if (!existsSync(scriptPath)) return
  try {
    const child = spawn('bash', [scriptPath], {
      cwd,
      env: { ...process.env, CLAUDE_PROJECT_DIR: cwd },
      stdio: ['pipe', 'ignore', 'ignore'],
      detached: true,
      windowsHide: true,
    })
    child.stdin.on('error', () => {})
    child.stdin.end(JSON.stringify(payload))
    child.unref()
  } catch {}
}

export function parseHookOutput(stdout, options = {}) {
  const text = String(stdout || '').trim()
  if (!text) return { messages: [], contexts: [] }
  try {
    const value = JSON.parse(text)
    const messages = []
    const contexts = []
    if (typeof value.systemMessage === 'string' && value.systemMessage.trim()) messages.push(value.systemMessage.trim())
    const specific = value.hookSpecificOutput
    if (specific && typeof specific.additionalContext === 'string' && specific.additionalContext.trim()) {
      contexts.push(specific.additionalContext.trim())
    }
    return { messages, contexts }
  } catch {
    return options.plainAsContext ? { messages: [], contexts: [text] } : { messages: [], contexts: [] }
  }
}

export async function runPreToolHooks(projectRoot, exec) {
  const toolName = mapToolName(exec?.name)
  if (!toolName) return { denyReason: '', warnings: [] }
  const args = exec?.arguments && typeof exec.arguments === 'object' ? exec.arguments : {}
  const scripts = []
  if (toolName === 'Bash' || toolName === 'PowerShell') {
    const command = typeof args.command === 'string' ? args.command : ''
    if (!command) return { denyReason: '', warnings: [] }
    if (/\bgit\b[\s\S]*\bcommit\b/i.test(command)) scripts.push('validate-commit.sh')
    if (
      /\bgit\b[\s\S]*\b(push|tag|merge)\b/i.test(command) ||
      /(^|[\s;&|])(butler|steamcmd)([\s.]|$)/i.test(command) ||
      /\bgh\s+release\b/i.test(command)
    ) {
      scripts.push('validate-push.sh')
    }
  } else if (toolName === 'Write' || toolName === 'Edit') {
    const path = relativePath(args.file_path, projectRoot)
    if (!path) return { denyReason: '', warnings: [] }
    if (/(^|\/)design\/registry\/entities\.yaml$|(^|\/)docs\/architecture\/tr-registry\.yaml$/i.test(path)) {
      scripts.push('validate-registry.sh')
    }
    const payloadText = [args.content, args.old_string, args.new_string].filter((value) => typeof value === 'string').join(LF)
    const guardedPath = /(EPIC\.md|project\.godot|helpers|tech-debt-register|engine-reference|project\.yaml|project\.local\.yaml|review-mode\.txt|prototypes|strings|tests|\.github|production|Assets|Source)/i.test(path)
    if (isSubagent(exec?.agent) || guardedPath || /prototypes/i.test(payloadText)) {
      scripts.push('validate-write.sh')
    }
  } else if (toolName === 'Read') {
    const path = relativePath(args.file_path, projectRoot)
    if (/(design|architecture|session-state)/i.test(path)) scripts.push('validate-read.sh')
  }
  if (scripts.length === 0) return { denyReason: '', warnings: [] }
  const warnings = []
  for (const script of scripts) {
    const payload = {
      ...basePayload('PreToolUse', projectRoot, exec?.agent),
      tool_name: toolName,
      tool_input: args,
    }
    const result = await runHook(hookPath(projectRoot, script), payload, projectRoot, {
      timeoutMs: 15000,
      signal: exec?.signal,
    })
    const parsed = parseHookOutput(result.stdout)
    if (result.code === 2) {
      const reason = result.stderr.trim() || parsed.contexts.join(LF) || parsed.messages.join(LF) || `Blocked by Game Studios hook ${script}`
      return { denyReason: reason, warnings }
    }
    if (result.code !== 0 && !result.missing && !result.timedOut && !result.aborted) {
      warnings.push(`${script}: ${result.stderr.trim() || `hook exited with code ${result.code}`}`)
      continue
    }
    warnings.push(...parsed.messages, ...parsed.contexts)
  }
  return { denyReason: '', warnings }
}

export async function runPostToolHooks(projectRoot, exec, result) {
  const toolName = mapToolName(exec?.name)
  if (toolName !== 'Write' && toolName !== 'Edit') return []
  const args = exec?.arguments && typeof exec.arguments === 'object' ? exec.arguments : {}
  const path = relativePath(args.file_path, projectRoot)
  if (!path) return []
  const scripts = []
  if (/(^|\/)(assets|Assets|Content)\//.test(path)) scripts.push('validate-assets.sh')
  if (/(^|\/)\.claude\/skills\//.test(path)) scripts.push('validate-skill-change.sh')
  if (scripts.length === 0) return []
  const warnings = []
  for (const script of scripts) {
    const payload = {
      ...basePayload('PostToolUse', projectRoot, exec?.agent),
      tool_name: toolName,
      tool_input: args,
      tool_response: { content: result?.content ?? [] },
    }
    const outcome = await runHook(hookPath(projectRoot, script), payload, projectRoot, {
      timeoutMs: 15000,
      signal: exec?.signal,
    })
    const parsed = parseHookOutput(outcome.stdout)
    if (outcome.code === 2) {
      warnings.push(outcome.stderr.trim() || parsed.contexts.join(LF) || `PostToolUse hook ${script} reported a problem`)
      continue
    }
    if (outcome.code !== 0 && !outcome.missing && !outcome.timedOut && !outcome.aborted) {
      warnings.push(`${script}: ${outcome.stderr.trim() || `hook exited with code ${outcome.code}`}`)
      continue
    }
    warnings.push(...parsed.messages, ...parsed.contexts)
  }
  return warnings
}

export async function runSessionStartHooks(projectRoot, agent, source, signal) {
  const scripts = ['session-start.sh', 'detect-gaps.sh']
  const chunks = []
  for (const script of scripts) {
    const payload = {
      ...basePayload('SessionStart', projectRoot, agent),
      source: source || 'startup',
    }
    const outcome = await runHook(hookPath(projectRoot, script), payload, projectRoot, { timeoutMs: 10000, signal })
    const parsed = parseHookOutput(outcome.stdout, { plainAsContext: true })
    if (outcome.code === 0) chunks.push(...parsed.messages, ...parsed.contexts)
  }
  return chunks.join(LF + LF).trim()
}

export function runStopHook(projectRoot, agent) {
  const payload = {
    ...basePayload('Stop', projectRoot, agent),
    stop_hook_active: false,
    last_assistant_message: '',
  }
  runHookDetached(hookPath(projectRoot, 'session-stop.sh'), payload, projectRoot)
}

export function runPreCompactHook(projectRoot, session) {
  const payload = {
    hook_event_name: 'PreCompact',
    cwd: projectRoot,
    session_id: String(session?.id || ''),
    transcript_path: '',
    trigger: 'auto',
  }
  runHookDetached(hookPath(projectRoot, 'pre-compact.sh'), payload, projectRoot)
}

export function runSubagentHook(projectRoot, eventName, info) {
  const script = eventName === 'SubagentStart' ? 'log-agent.sh' : 'log-agent-stop.sh'
  const payload = {
    hook_event_name: eventName,
    cwd: projectRoot,
    session_id: String(info?.parentSessionId || ''),
    agent_id: String(info?.id || ''),
    agent_type: String(info?.provider || 'game-studio'),
  }
  runHookDetached(hookPath(projectRoot, script), payload, projectRoot)
}
