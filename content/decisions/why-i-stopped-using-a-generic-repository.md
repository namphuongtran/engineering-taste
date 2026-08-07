---
title: Why I stopped using a generic repository
tags:
  - decisions
  - data
  - dotnet
created: 2026-08-07
modified: 2026-08-07
---

> Decided 2026-08-07. `IRepository<T>` over EF Core comes out. Aggregate-scoped
> repositories stay.

## Context

`ICommonRepository<T>` was in every project I inherited. It was never questioned, and
nobody could say what it bought. The version that finally made me look properly:

```csharp
public interface ICommonRepository<T> where T : IEntity
{
    IQueryable<T> AsQuery();
    void Add(T item);
    void Remove(T item);
}
```

## Options

**Keep the generic repository.** The stated reasons, taken seriously:

- "We can swap the database." True in principle.
- "We can mock it in unit tests." Also true, and this is the stronger argument. Mocking
  `IQueryable<T>` is easier than standing up a database.
- "It is consistent with the rest of the codebase." The strongest argument of the three,
  and the one people say least often.

**Use `DbContext` directly in the feature.** The reasons:

- `Include`, `AsNoTracking`, split queries, and projection are visible at the call site.
- N+1 queries become visible, because the loop and the query are in the same file.
- One `SaveChanges` per unit of work, because there is one unit of work.

**Aggregate-scoped repositories** with named methods, one per aggregate rather than one
per table.

## Decision

`DbContext` directly, inside the feature that needs it. Integration tests against a real
database in a container, not mocks.

The argument that decided it is not "you will never swap the database". It is that
`AsQuery()` returns `IQueryable<T>`, so the abstraction does not abstract anything. Every
caller writes LINQ that EF translates at runtime. Swap the provider and those call sites
break anyway. The interface is a rename with extra files.

The mocking argument is the one I took longest to let go of. What settled it: mocked query
tests pass while production fails, because the mock has no constraints, no translation,
and no transaction semantics. A test that can only fail for reasons I invented is not a
test.

## Consequences

- **Features now depend on EF Core directly.** If I ever move off EF, that is a wide
  change. I accept it, because the repository would not have prevented it.
- **Tests are slower.** A container is slower than a mock. It is also the only version
  that tells me the truth.
- **Consistency cost.** In a codebase with 200 existing repositories, being the one file
  that is different is worse than being wrong in the same way as everything else. This is
  a real cost and I have chosen to pay it only on new work.

## Reversal

I would bring a repository back if:

1. **There are genuinely two stores.** A `IPriceFeed` with a SQL and a vendor-API
   implementation is a real abstraction. That is not this pattern.
2. **The persistence library is hostile to testing.** Raw Dapper SQL strings, or a vendor
   SDK with sealed types, is worth wrapping. The wrapper earns its place by hiding
   something I cannot otherwise fake.
3. **A rich domain model must not know about EF.** Then a repository at the *aggregate*
   boundary is standard and correct. Note the shape: one per aggregate, with named
   methods. Not `IRepository<T>` per table.

Point 3 is the one I expect to hit. It is a different pattern that shares a name, which is
most of why this argument is confusing.

## Related

- [[repository-over-ef-core]] — the anti-pattern note.
- [[elegant-repository-pattern]] — the version I do defend.
