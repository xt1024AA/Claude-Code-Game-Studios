---
name: "settings"
description: "Old name of /project-settings. Prints one line, then runs /project-settings."
disable-model-invocation: true
---
> DSH note: paths starting with `.claude/` are relative to the repository root; other relative paths resolve against this skill's base directory reported by the `skill` tool.

# /settings — old name of /project-settings

Several AI tools keep `/settings` for a command of their own, so this skill is now
`/project-settings`.

1. Print this line exactly, as the first line of your reply:

   /settings is now /project-settings. Running /project-settings.

2. Run the `project-settings` skill with the skill tool, passing these arguments unchanged
   (none, if this is empty): the arguments passed after the skill name (may be empty)

Do nothing else here: `/project-settings` does the work.
