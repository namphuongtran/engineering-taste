---
title: Prompt instructions are per-model artifacts
tags:
  - til
  - ai
  - claude
created: 2026-08-07
modified: 2026-08-07
---

## What happened

I had a `CLAUDE.md` with a line I had added months earlier, after a model kept skipping
verification:

```markdown
**CRITICAL**: Always double-check your work before responding.
```

It had stopped helping and started producing long, redundant verification passes on
trivial edits.

## What I thought was true

That prompt instructions accumulate harmlessly. A line that no longer helps is at worst
wasted tokens. So the safe move is to leave everything in and only add.

## What is actually true

Instructions do not decay to neutral. They invert.

That line was written to push a model that under-verified. Current models verify their own
work unprompted, so the same sentence now pushes a model that already verifies into
verifying more. Anthropic's own guidance says this directly: the fix for
over-verification is to **delete** the instruction, not to reword it. Removing it reduces
the behaviour with no loss of capability.

The same reversal applies across the board. `CRITICAL: You MUST use this tool` was written
against under-triggering and now causes over-triggering. "Try to include a summary if
possible" was a polite hedge and is now read literally as permission to skip. A hedge and a
shout have both flipped sign.

## What I do differently now

For every emphatic line in a prompt, I ask: **which failure, on which model, did this
prevent, and does that failure still happen?** A line nobody can answer that for is a
removal candidate, not a keeper.

I also date the file. This is the only kind of document I own where a two-year-old line is
presumed wrong rather than presumed load-bearing.

The part I have to keep reminding myself: this is not an argument for shorter prompts.
Context, constraints, and the reasons behind them are never cruft. It is an argument
against leftover *instructions*, which is a different thing.

Promoted to [[good-claude-instructions]] and [[prompt-patterns]].
