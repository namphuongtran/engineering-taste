---
title: Pull request review
tags:
  - checklists
  - review
created: 2026-08-07
modified: 2026-08-07
---

> Review the change, not the author. Ask questions when you are unsure and make statements
> when you are not. Do not reverse those.

*Status: growing · Last reviewed: 2026-08-07*

## Before you read a single line

- [ ] **Do you know what this is for?** If the description does not say, ask. Do not infer
      intent from a diff. That is the most common way a review goes wrong.
- [ ] **Is it small enough to review?** Above roughly 400 lines, review quality collapses.
      Say so and ask for a split. Approving what you did not read is worse than delaying.

## Correctness

- [ ] What happens on the empty case, the single case, and the concurrent case?
- [ ] Is every new error path reachable, and does it say what a caller can act on?
- [ ] Is "not found" distinguishable from "found but empty"? See [[good-rest-apis]].
- [ ] Is anything mutable shared across threads?
- [ ] Does a retry of this operation do the right thing twice? See [[event-driven]].
- [ ] Is there a query inside a loop?

## Design

- [ ] Could you delete this feature in one commit? If not, why not?
- [ ] Does a new interface have more than one implementation, or more than one caller? If
      neither, it is indirection. See [[dependency-injection]].
- [ ] Is there a new `Manager`, `Helper`, `Util`, or `Processor`? See
      [[manager-and-helper-classes]].
- [ ] Is a new identifier or quantity typed as `int`, `string`, or `decimal`? See
      [[primitive-obsession]].
- [ ] Does a method name hide two operations behind one word (`Save`, `Handle`, `Process`)?

## Tests

- [ ] Does a test fail if you break the behaviour it claims to cover? If you cannot tell,
      ask the author to show you.
- [ ] Does the test name state the behaviour, or just the method name?
- [ ] Is anything mocked that could be run for real? A mocked query tests your mock.

## Names and readability

- [ ] Does any name need its comment? Fix the name. See [[naming]].
- [ ] Does any comment explain *what* the next line does? Delete it. Keep comments that
      state a constraint the code cannot show.
- [ ] Does the new code read like the code around it, in comment density, naming, and
      idiom?

## Before you submit the review

- [ ] **Separate what blocks from what does not.** Prefix anything optional with `nit:`
      and mean it. A review where everything reads as mandatory gets everything applied,
      including the parts you did not care about.
- [ ] **Say why, not just what.** "Rename this" is a chore. "Rename this: `data` does not
      say which data, and there are three in this method" is teaching.
- [ ] **Name one thing that is good.** Not politeness. It tells the author which of their
      instincts to keep.

## When this does not apply

- **Hotfixes during an incident.** Correctness and rollback only. Design comes later, in a
  follow-up you actually file.
- **Generated code and mechanical renames.** Review the generator or the intent, not the
  10,000 lines.
- **Someone else's codebase conventions.** Consistency with the surrounding code beats
  this list. Do not import your house style into a repo you are visiting.
