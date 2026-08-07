---
title: Glossary
tags:
  - glossary
created: 2026-08-07
modified: 2026-08-07
---

> One word per concept. A second word for the same thing makes every reader stop and check
> whether you meant something different.

*Last reviewed: 2026-08-07*

This exists to keep the notes from drifting. If a note uses a word that is not here and
the word carries weight, either add it here or use the word that is.

## Words I use

| Word | What I mean | Not |
|---|---|---|
| **Aggregate** | A cluster of objects with one entry point that enforces the rules for all of them. | Any entity. Most tables are not aggregates. |
| **Anemic** | Holding data with the rules that protect it living somewhere else. A defect in a write model, correct in a read model. | "Simple". |
| **Boundary** | A place where you stop trusting the input: user input, an external API, a queue. | A namespace or an assembly. |
| **Command** | A request to change state. May be refused. | An event. An event already happened. |
| **Contract** | What a caller may rely on: the signature, the status codes, the limits, and what is *not* returned. | The implementation. |
| **Deletability** | Whether a feature can be removed in one commit. My main test for whether a boundary is real. | "Modularity". |
| **DTO** | A shape that exists to cross a wire. No rules, no behaviour. Anemic on purpose. | A domain model. |
| **Event** | A statement that something already happened. Past tense, always. | An instruction. See [[event-driven]]. |
| **Feature** | A unit of user-visible behaviour that owns a folder. The unit of slicing. | A user story or a ticket. |
| **Handler** | The single class that performs one operation. | A generic dispatch mechanism. |
| **Invariant** | Something that must be true of an object at every moment a caller can observe it. | A validation rule you run on save. |
| **Read model** | A shape built to answer a query. Flat, wide, no rules. | A projection of the write model that must stay in sync by hand. |
| **Seam** | A place where you can substitute an implementation without editing the caller. | Any interface. See [[dependency-injection]]. |
| **Slice** | A folder holding everything one feature needs. | A layer. |
| **Write model** | A shape that protects invariants. Private setters, methods that check. | A DTO. |

## Words I do not use, and what I say instead

| Not this | Use this | Because |
|---|---|---|
| Manager, Helper, Util, Processor | The operation: `PostPublisher`, `PublishPostHandler` | The word fits anywhere, so it excludes nothing. See [[manager-and-helper-classes]]. |
| Service | Handler, or the domain noun | It means four different things and the reader has to guess which. |
| Business logic | Rules, or the specific rule | Vague enough to justify putting anything anywhere. |
| Utils, Common, Shared, Core | A name for what is in it | These are drawers. Things go in and never come out. |
| Save | `Create` or `Update` | Two operations with different rules and different authorisation. |
| Data, Info, Item, Object | The actual noun | Says only that it is a thing. |
| Clean, elegant, best practice | The property you mean: deletable, testable, one caller | Praise words end arguments instead of settling them. |
| Simply, just, obviously | Nothing. Delete the word. | If it were obvious the sentence would not need writing. |

## The three-name rule

If a concept has three names in one codebase (`user`, `account`, `customer`), every reader
has to work out whether they are three things or one before they can read anything else.

Fix it here first, then in the code. Deciding the word is the cheap half.
