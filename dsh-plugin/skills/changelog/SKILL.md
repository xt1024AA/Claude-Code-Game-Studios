---
name: "changelog"
description: "Old name of /write-changelog. Prints one line, then runs /write-changelog."
disable-model-invocation: true
---
> DSH note: paths starting with `.claude/` are relative to the repository root; other relative paths resolve against this skill's base directory reported by the `skill` tool.

# /changelog — old name of /write-changelog

Several AI tools keep `/changelog` for a command of their own, so this skill is now
`/write-changelog`.

1. Print this line exactly, as the first line of your reply:

   /changelog is now /write-changelog. Running /write-changelog.

2. Run the `write-changelog` skill with the skill tool, passing these arguments unchanged
   (none, if this is empty): the arguments passed after the skill name (may be empty)

Do nothing else here: `/write-changelog` does the work.
