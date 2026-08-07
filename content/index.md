---
title: Engineering taste
tags:
  - index
created: 2026-08-07
modified: 2026-08-07
---

> Taste is what you reach for when the rules run out.

This is my engineering philosophy, written down so I can argue with it later.

It is not a style guide. A style guide tells you where the brace goes. This tells you
which of two working designs I would ship, and why. The examples are C# and .NET, because
that is the code I write most.

## How to read this

Every note follows the same shape:

1. **Why** the rule exists.
2. **Do this**, as code.
3. **Not this**, as code.
4. **When this does not apply.**
5. **Where this came from.**

Section 4 is the important one. A rule with no stated limit is not taste, it is dogma.
If a note here has no honest limit, the note is wrong and needs rewriting.

Each note also carries a status:

| Status | Meaning |
|---|---|
| seedling | A first opinion. I have not tested it much. Argue with it. |
| growing | I have applied it more than once and it held. |
| evergreen | I would defend this in a design review. |

## The ten principles

1. **Optimise for deletion, not reuse.** If a feature cannot be removed in one commit, its boundaries are wrong. See [[vertical-slice]].
2. **Put what changes together in one folder.** Layers group by what code *is*. Features group by what code is *for*. See [[why-vertical-slice-over-layers]].
3. **A name that needs a comment is the wrong name.** See [[naming]].
4. **An abstraction that leaks its implementation is not an abstraction.** See [[repository-over-ef-core]].
5. **Make illegal states unrepresentable.** The compiler is the cheapest test you will ever write. See [[primitive-obsession]].
6. **Errors are values until the boundary.** Exceptions are for the surprising, not the expected. See [[good-rest-apis]].
7. **An event says what happened, never what to do next.** The moment it gives orders, it is a remote procedure call wearing a costume. See [[event-driven]].
8. **Prefer boring over clever.** Clever code is a loan against your future attention. See [[beautiful-csharp]].
9. **A dependency is permanent.** Adding one takes an afternoon. Removing one takes a quarter. See [[before-you-add-a-dependency]].
10. **Write the limit next to the rule.** Every rule on this list has a case where it is wrong. If I cannot name that case, I do not understand the rule yet.

## Sections

| Section | What is in it |
|---|---|
| [[architecture/index\|Architecture]] | How I arrange a system before any of it exists. |
| [[api/index\|API]] | The contract other people have to live with. |
| [[code/index\|Code]] | What good looks like at the level of a single file. |
| [[ai/index\|AI]] | Working with Claude and other models as a real part of the toolchain. |
| [[anti-patterns/index\|Anti-patterns]] | The negative space. Shapes I have learned to distrust. |
| [[decisions/index\|Decisions]] | Dated records of a real trade-off, with the losing option written down. |
| [[checklists/index\|Checklists]] | Taste made operational, for use during the work. |
| [[examples/index\|Examples]] | Longer worked code, where a snippet is not enough. |
| [[articles/index\|Articles]] | Things I learned, dated, one lesson per file. |
| [[reading/index\|Reading]] | Where these opinions came from, and where I disagree with the source. |
| [[glossary]] | One word per concept, so the notes do not drift. |

## The rule about this repo

An opinion with no date is a rumour. Every note carries the date I last reviewed it. If
a note is more than a year stale and I still believe it, I re-date it. If I no longer
believe it, I rewrite it and say what changed my mind in [[articles/index|Articles]].
