---
title: Architecture
tags:
  - index
  - architecture
created: 2026-08-07
modified: 2026-12-25
---

> Architecture is the set of decisions that are expensive to reverse. Everything else is
> just code.

The test I apply: if I got this wrong, how long would it take to undo? A bad method name
costs a rename. A bad module boundary costs a quarter. Spend your thinking where the
undo is expensive.

## Notes

- [[vertical-slice]] — organise by feature, not by technical layer.
- [[event-driven]] — when to let services talk through facts instead of calls.
- [[design-from-the-failure]]: availability starts with what breaks, not with replicas.

## Related

- [[why-vertical-slice-over-layers]] — the dated decision behind the first note.
- [[manager-and-helper-classes]] — the shape layers tend to produce.
