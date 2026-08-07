---
title: When to reach for MediatR
tags:
  - decisions
  - dotnet
  - architecture
created: 2026-08-07
modified: 2026-08-07
---

> Decided 2026-08-07. Not by default. Only when I actually need the pipeline.

## Context

MediatR is close to standard in .NET vertical-slice codebases. The usual pairing is
"slices plus MediatR", and the two are often treated as one decision. They are not.

The question is narrow: given that a handler class already exists, what does routing to it
through `IMediator` add?

## Options

**Use MediatR everywhere.** What it actually gives you:

- **Pipeline behaviours.** Validation, logging, transactions, and metrics applied to every
  handler in one place, without touching any handler. This is the real feature.
- **Notifications.** One event, several handlers, without the publisher knowing them.
- **A uniform call shape.** Every endpoint reads the same way.
- **A convention the team already knows.**

**Call the handler directly.** Register the handler, inject it, call it.

- One less indirection between the endpoint and the code.
- "Go to definition" lands on the handler instead of on `IMediator.Send`.
- The compiler tells you when a handler is unused. `Send(new Foo())` does not.
- One less dependency. See [[before-you-add-a-dependency]].

## Decision

Direct handler calls by default. Introduce MediatR at the point where I need pipeline
behaviours across many handlers, and not before.

The reasoning: MediatR's genuine value is the pipeline. Everything else it is praised for
(decoupling, testability, the slice shape) I already have from the slice structure itself.
If I am not using behaviours, I have paid an indirection and a dependency for a naming
convention.

The cost is not theoretical. `_mediator.Send(new PublishPost(id))` breaks navigation: the
reader cannot jump to the code that runs. In a codebase with 80 handlers, that is a real
tax on every reading session.

## Consequences

- **Cross-cutting concerns need somewhere else to live.** Validation goes in the handler
  or in endpoint filters. Transactions go in the handler. That is more explicit and more
  repetitive.
- **Retrofitting is real work.** If behaviours become necessary at handler 60, adding
  MediatR then touches every call site. I have accepted that bet. So far it has not cost
  me, but I would not pretend the bet is free.
- **I am arguing against a convention.** In a team that already uses MediatR, being
  different is worse than being slightly indirect. Consistency wins that one.

## Reversal

I would adopt MediatR when any of these is true:

1. **Three or more genuinely cross-cutting concerns** need to apply across most handlers.
   Pipeline behaviours are the clean answer and I do not have a better one.
2. **In-process notifications with multiple consumers** appear. Hand-rolling that is worse
   than taking the dependency. See [[event-driven]] for when it should be a real message
   bus instead.
3. **The team already uses it.** This overrides everything above. A codebase with one file
   that is different is worse than a codebase that is uniformly slightly indirect.

Point 3 is the most likely trigger and the least interesting.

## Related

- [[vertical-slice]] — the structure that already gives most of MediatR's benefits.
- [[dependency-injection]] — the same argument, applied to interfaces.
- [[before-you-add-a-dependency]] — the checklist version.
