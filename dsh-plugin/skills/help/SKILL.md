---
name: "help"
description: "Old name of /next-step. Prints one line, then runs /next-step."
disable-model-invocation: true
---
> DSH note: paths starting with `.claude/` are relative to the repository root; other relative paths resolve against this skill's base directory reported by the `skill` tool.

# /help — old name of /next-step

Most AI tools keep `/help` for a command of their own, so this skill is now
`/next-step`.

1. Print this line exactly, as the first line of your reply:

   /help is now /next-step. Running /next-step.

2. Run the `next-step` skill with the skill tool, passing these arguments unchanged
   (none, if this is empty): the arguments passed after the skill name (may be empty)

Do nothing else here: `/next-step` does the work.
