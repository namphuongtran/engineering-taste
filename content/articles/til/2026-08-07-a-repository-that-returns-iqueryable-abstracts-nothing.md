---
title: A repository that returns IQueryable abstracts nothing
tags:
  - til
  - data
  - dotnet
created: 2026-08-07
modified: 2026-08-07
---

## What happened

I was reading a `ICommonRepository<T>` interface I had written versions of many times, and
noticed the signature properly for the first time:

```csharp
IQueryable<T> AsQuery();
```

## What I thought was true

That the repository decoupled my code from Entity Framework, so that swapping the data
access layer would be a contained change.

## What is actually true

`IQueryable<T>` is the EF surface. Handing it out means every caller writes LINQ that EF
will translate, or fail to translate, at runtime. Change the provider and every one of
those call sites is at risk. The interface renamed the dependency without removing it.

The tell I had been ignoring: I could not name a single method on the interface that made
a decision. `AsQuery`, `Add`, `Remove`. Three passthroughs. An abstraction that decides
nothing is not abstracting.

There is a second cost I had also missed. Because the caller could not see the query, the
caller could not see the loop running it four hundred times.

## What I do differently now

I ask one question of any interface: **what does this decide?** If the answer is nothing,
it is a rename. `FindForPublishing(PostId)` decides what to include and whether to track.
`AsQuery()` decides nothing.

Promoted to [[repository-over-ef-core]] and [[elegant-repository-pattern]].
