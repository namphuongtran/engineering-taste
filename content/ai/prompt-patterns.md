---
title: Prompt patterns
tags:
  - ai
  - claude
  - patterns
created: 2026-08-07
modified: 2026-08-07
---

> A prompt is a per-model artifact. The line that was load-bearing on one generation is
> dead weight on the next, and you will not be told when it flips.

*Status: seedling · Last reviewed: 2026-08-07*

## Why

Prompts accumulate. Each line was added to fix one real failure, on one model, on one
day. Nobody owns removal, so the file ends up holding the union of every generation's
workarounds. The model then navigates a maze of special cases instead of a coherent brief.

Two things make this worse than ordinary code rot:

1. **There is no compiler.** A dead instruction does not error. It just quietly changes
   behaviour in a direction nobody chose.
2. **The direction of the fix reverses.** Guidance written to make a weaker model do more
   now makes a stronger model do too much.

So the discipline is provenance. For every emphatic line, ask: **which failure, on which
model, did this prevent, and does that failure still reproduce?** A line nobody can
justify is a removal candidate by default.

## Do this

**Give the goal and the reason, not the steps.**

```markdown
I need a migration script for the `invoices` table. It runs during a 20-minute
maintenance window against a 40-million-row table, and there is no rollback.
Correctness matters more than speed.
```

The reason ("no rollback") does work that ten instructions cannot: it lets the model
apply judgment to cases you did not anticipate.

**Be prescriptive about when to call a tool, not just what it does.**

```json
{
  "name": "search_invoices",
  "description": "Search invoices by customer, date range, or status. Call this whenever the answer depends on invoice data that is not already in the conversation. Returns at most 50 rows; use the date range to narrow, do not paginate. Does not return line items."
}
```

Trigger conditions in the description measurably raise the should-call rate on current
models, which reach for tools conservatively. Note what it also says: the limit, and what
it does **not** return. That is contract, and contract is never cruft.

**Vary your examples, or expect the model to copy them exactly.**

Concrete examples are the strongest signal in a prompt. The model matches their length,
tone, and structure. One "gold" example freezes that shape into every output. Give
several, deliberately different, and label them illustrative.

**State the scope when a rule should generalise.**

Current models read instructions literally and do not silently generalise from one item to
another. Write "apply this to every section", not "apply this to the section".

**Say what success looks like, not what failure looks like.**

A prohibition against a mistake the model was not going to make can anchor it toward that
mistake. Keep prohibitions whose failure still reproduces; rewrite the rest as positive
statements.

## Not this

These are patterns that were once good advice and now are not. Checked 2026-08-07.

| Retired pattern | What replaced it |
|---|---|
| "Think step by step", `<scratchpad>` tag instructions | Native reasoning. Control depth with configuration, not prose. |
| "Show your reasoning" in the output | Read the reasoning through the API instead of prompting for it. |
| Assistant-turn prefill to force JSON, plus the stop-sequence and retry-parse scaffolding around it | Structured outputs. Prefill returns a 400 on current models, and the surrounding code is dead too. |
| "Double-check your answer" / "add a verification step" | Delete it. Current models verify unprompted; instructing it produces over-verification. |
| "Summarise progress every 3 tool calls" | Delete it. The default narration is better than the choreography. |
| "At most 120 words" | Qualitative guidance. Numeric caps tuned against an older model's verbosity now starve reasoning. |
| `CRITICAL: You MUST use this tool when...` | `Use this tool when...` |
| "If in doubt, use [tool]" / "Default to [tool]" | Delete. |
| "You have a tendency to over-explain, so..." | State the behaviour you want, positively. |
| "Try to include a summary if possible" (when it is required) | "Include a summary." Hedges are now read literally as permission to skip. |

Three more shapes to distrust:

```markdown
<!-- Emphasis inflation. When everything is critical, nothing is. -->
**CRITICAL**: ...
**IMPORTANT**: ...
**CRITICAL**: ...

<!-- Migration-relative phrasing. The model never saw the previous version,
     so "now" and "no longer" imply alternatives that do not exist. -->
Note that tags now also count toward the limit.

<!-- Grader vocabulary. Describes the scoring apparatus instead of the requirement,
     and pushes effort toward being watched. -->
You will be graded on this. There are hidden tests.
```

## When this does not apply

- **Trigger text may shout.** A skill's routing description or a trigger block is doing a
  different job from a behavioural instruction. Calibrated urgency there is legitimate,
  because routing text currently under-triggers. Dial back shouting in bodies, not in
  triggers.
- **Fragile operations keep their exact script.** Where one sequence is safe and the rest
  are not, prescriptiveness is correct.
- **Format-pinning examples stay** where the output shape is genuinely sensitive.
- **Re-baselining sometimes means adding.** Matching a prompt to a new model can mean
  writing new guidance for that model's failure modes, not only deleting old guidance. The
  goal is fit, in both directions.
- **Working redundancy is not cruft.** Two files stating the same contract, where both are
  correct and nothing breaks, is a refactoring preference. Leave it.

## Where this came from

- Anthropic's prompt-audit and model-migration guidance, which is the source of the
  retired-pattern table, the emphasis-dialback rule, the trigger-versus-behaviour split,
  and the over-verification warning. Checked 2026-08-07.
- The provenance question ("which failure, on which model?") comes from the same guidance
  and is the single most useful thing in this note.
- Related: [[good-claude-instructions]].
