---
title: Reading
tags:
  - index
  - reading
created: 2026-08-07
modified: 2026-08-07
---

> A link list is a list of things you have not read. This is a list of things that changed
> my mind, and where I think each one is wrong.

*Last reviewed: 2026-08-07*

House rule: no entry without a take. If I cannot say what I took from it and where I
disagree, I have not finished reading it and it does not go here yet.

## Books

**Domain Modeling Made Functional** — Scott Wlaschin
The single most useful book on this list, and it is about F#. The transferable idea is
making illegal states unrepresentable: if the type cannot hold a bad value, you stop
writing the check and you stop forgetting it. Most of [[primitive-obsession]] and
[[beautiful-csharp]] are C# translations of this.
*Where I depart:* the book assumes you control the whole model. In a system with EF and a
legacy schema, you do not, and the constructive purity has to stop at the persistence
boundary.

**A Philosophy of Software Design** — John Ousterhout
The deep-module idea: a good interface is simple and hides a lot. This is the sharpest
argument I know against the single-method interfaces in [[dependency-injection]], because
it gives you a positive criterion rather than just "too many files".
*Where I depart:* the book is dismissive of small classes in a way I do not follow.
Ousterhout is arguing against fragmentation, but the argument reads as a defence of large
classes, and that gets cited to justify the 900-line service.

**Domain-Driven Design** — Eric Evans
The source of the aggregate-scoped repository in [[elegant-repository-pattern]]. Worth
reading precisely because so much of what is done in its name is not in it.
*Where I depart:* the book is long and its tactical patterns are more quoted than its
strategic ones. Most teams need the bounded-context material and take the entity and
repository chapters instead.

**Refactoring** — Martin Fowler
The origin of "primitive obsession" and most of the smell vocabulary. Its real value is
giving shapes a name, which turns a two-hour review argument into a one-line comment.
*Where I depart:* the mechanical step-by-step refactorings are less useful than they were,
because the tooling does them. Read it for the catalogue, not the procedures.

**Clean Code** — Robert C. Martin
Genuinely good on naming and on function length as a signal.
*Where I depart:* more than any book here. The comment advice is close to dogma, the
three-line-function target produces call chains you cannot follow, and the later chapters
argue for exactly the kind of ceremony this repo argues against. I keep it because
disagreeing with it precisely taught me more than agreeing with it vaguely.

## Articles and talks

**Anemic Domain Model** — Martin Fowler, 2003
Where the term comes from. Short, and still correct.
*Where I depart:* it is routinely applied to things with no domain rules at all. A
settings table is not an anemic domain model, it is a table. See [[anemic-domain-model]].

**Jimmy Bogard, on vertical slices and on generic repositories**
Named both patterns for me: the slice in [[vertical-slice]] and the leak in
[[repository-over-ef-core]]. He is also the author of MediatR and argues more strongly for
it than I do. See [[when-to-reach-for-mediatr]].

**RFC 9457, Problem Details for HTTP APIs**
Not a fun read, but it is the format `Results.Problem` emits in .NET, so knowing it means
you stop inventing an error envelope per project. See [[good-rest-apis]].

**Stripe's API documentation**
The clearest worked example of idempotency keys I know. Read it as a design artifact, not
as reference material.

## Documentation I treat as primary

**Anthropic's prompt-audit and model-migration guidance**
The source of most of [[good-claude-instructions]] and [[prompt-patterns]]: the
"could the model already know this?" deletion rule, the emphasis-dialback table, and the
counterintuitive finding that instructing self-verification now causes over-verification.
*Where I depart:* nowhere yet. Checked 2026-08-07, and this is the entry most likely to be
out of date first.

## What is deliberately not here

Anything I have only skimmed. Anything I added because it seemed like it should be on the
list. A reading list that is partly aspirational tells the reader nothing about which
entries are real.
