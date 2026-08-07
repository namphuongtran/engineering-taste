---
title: Anti-patterns
tags:
  - index
  - anti-patterns
created: 2026-08-07
modified: 2026-08-07
---

> You recognise a smell long before you can name the fix. This section is for the
> recognising.

Every note here describes a shape I have shipped myself. None of them are stupid. Each
one is a locally reasonable decision that becomes a problem at scale, which is exactly
why they survive code review.

The point of naming them is speed. Once a shape has a name, a reviewer can point at it in
one line instead of arguing from first principles every time.

## Notes

- [[anemic-domain-model]] — objects with data and no rules, and rules with no home.
- [[manager-and-helper-classes]] — the drawer where unnamed logic goes to hide.
- [[repository-over-ef-core]] — wrapping an abstraction in a thinner abstraction.
- [[primitive-obsession]] — every identifier is an `int`, so every identifier is
  interchangeable.

## The honest caveat

An anti-pattern is a default, not a law. Each note names the case where the shape is
correct. If a note here cannot name that case, distrust the note.
