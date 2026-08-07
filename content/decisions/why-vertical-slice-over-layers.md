---
title: Why vertical slice over layers
tags:
  - decisions
  - architecture
created: 2026-08-07
modified: 2026-08-07
---

> Decided 2026-08-07. I organise by feature, and I accept the duplication that causes.

## Context

Two defensible ways to lay out a .NET service. Layers group code by what it *is*
(`Controllers/`, `Services/`, `Repositories/`). Slices group code by what it is *for*
(`Features/Posts/Publish/`).

Both work. The industry default is layers, so choosing slices is the choice that needs
defending. That is why this note exists and the reverse one does not.

## Options

**Layers.** The honest case for them, stated properly:

- **They match how teams are often split.** If one team owns all data access, layers
  follow the org chart, and fighting the org chart with a folder structure loses.
- **They make technical sweeps easy.** "Add logging to every repository" is one folder.
- **Everyone already knows them.** A new hire finds `Controllers/` without asking.
- **They enforce a dependency direction.** Controller may call Service; Service must not
  call Controller. A slice tree does not enforce that by itself.

**Vertical slices.** The case for them:

- **A feature can be deleted.** Remove one folder and one registration line.
- **Coupling becomes deliberate.** Sharing requires moving something to a shared place on
  purpose, rather than by proximity.
- **A pull request touches one folder,** so a reviewer can hold it in their head.

## Decision

Vertical slices, with a small shared kernel for things that genuinely must not diverge:
authorisation, audit, tenancy, and the `DbContext`.

The deciding argument is deletion. Every other property I want (loose coupling, clear
boundaries, reviewable diffs) follows from "can I remove this in one commit?" Deletability
is a test I can actually run. "Loose coupling" is a feeling.

## Consequences

What I gave up, honestly:

- **Duplication.** Two slices will map the same entity to two similar DTOs. I pay this
  deliberately. Duplication is visible and cheap to fix; a premature shared abstraction is
  invisible and expensive to fix.
- **No enforced dependency direction.** Layers give you that for free. Slices need
  architecture tests, or discipline, or both.
- **Technical sweeps get harder.** "Change every query to use `AsNoTracking`" is now a
  grep across many folders instead of one.
- **Onboarding costs a paragraph.** New people expect `Controllers/`.

The first cost is the one that actually shows up. The others are theoretical for me so
far.

## Reversal

I would go back to layers if any of these became true:

1. **Team ownership stops matching features.** If a platform team owns all persistence
   across every feature, layers match reality and slices fight it.
2. **The duplication starts diverging in ways that cause bugs**, rather than just looking
   untidy. Two mappers that drift is a real defect; two mappers that are similar is not.
3. **Cross-cutting sweeps become the dominant kind of change.** If most work is "apply X
   everywhere" rather than "change feature Y", the layer axis is the right one.

Point 2 is the one I actually watch for.

## Related

- [[vertical-slice]] — the rule, with code.
- [[manager-and-helper-classes]] — the shape layers tend to produce.
