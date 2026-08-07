---
title: Repository over EF Core
tags:
  - anti-patterns
  - csharp
  - dotnet
  - data
created: 2026-08-07
modified: 2026-08-07
---

> `DbContext` is already a unit of work and `DbSet<T>` is already a repository. Wrapping
> them in `IRepository<T>` produces a thinner abstraction over a better one.

*Status: growing · Last reviewed: 2026-08-07*

## Why

The stated reason for a generic repository is "so we can swap the database". Two things
are true about that reason:

1. Almost nobody swaps the database.
2. The generic repository would not help if you did, because it leaks.

Point two is the real argument. Look at the interface that always gets written:

```csharp
public interface ICommonRepository<T> where T : IEntity
{
    IQueryable<T> AsQuery();
    void Add(T item);
    void Remove(T item);
}
```

`AsQuery()` returns `IQueryable<T>`. That is not an abstraction over the database, it is
a direct pipe to it. Every caller now writes LINQ that EF Core will translate, or fail to
translate, at runtime. Change the provider and every one of those call sites can break.
You have paid for an abstraction and received a rename.

The costs are concrete:

- **You lose the tools you paid for.** `Include`, `AsNoTracking`, split queries,
  compiled queries, and bulk updates all live on EF's surface. A narrow repository hides
  them. A wide one is just `DbContext` with extra steps.
- **N+1 queries become invisible.** When the caller cannot see the query, the caller
  cannot see the loop that runs it 400 times.
- **The unit of work gets lost.** `DbContext` batches into one `SaveChanges`. Repositories
  that each call `SaveChanges` turn one transaction into many.

## Not this

```csharp
// Real code from this repository's previous life.
public interface ICommonRepository<T> where T : IEntity
{
    IQueryable<T> AsQuery();     // leaks EF straight through
    void Add(T item);
    void Remove(T item);
}

public interface IPostRepository : ICommonRepository<Post> { }
```

Called like this, three layers deep:

```csharp
// Controller -> Manager -> Repository -> DbContext.
// Two of those four layers forward the call unchanged.
var post = _postRepository.AsQuery().FirstOrDefault(p => p.Id == id);
```

Then the loop nobody can see:

```csharp
// Looks innocent. `post.Tags` is a lazy-loaded navigation property,
// so this is one query per tag, per post. The repository hid that.
foreach (var item in post.Tags)
{
    if (item.Posts.FirstOrDefault(k => k.Id == post.Id) != null)
        postDetails.Tags.Add(item.Name);
}
```

Nothing in the repository interface warns you. With `DbContext` in front of you, the
missing `Include` is visible at the call site.

## Do this

Use `DbContext` directly inside the feature that needs it.

```csharp
// Features/Posts/GetPost/GetPostHandler.cs
public sealed class GetPostHandler(BlogDbContext db)
{
    public async Task<PostDetails?> Handle(PostId id, CancellationToken ct) =>
        await db.Posts
            .AsNoTracking()                       // visible: this is a read
            .Include(p => p.Tags)                 // visible: one query, not N+1
            .Where(p => p.Id == id)
            .Select(p => new PostDetails(         // visible: project, do not over-fetch
                p.Id,
                p.Title,
                p.Body,
                p.Tags.Select(t => t.Name).ToList()))
            .FirstOrDefaultAsync(ct);
}
```

Every performance decision is on screen. A reviewer can see the whole query in one place.

`DbContext` is testable. You do not need to mock it:

- **Integration tests against a real database in a container** are the honest test, and
  they are fast enough now. This is what I use.
- `UseInMemoryDatabase` exists, but it does not enforce constraints and does not behave
  like SQL. It will pass tests that production fails. Treat it as a smoke test only.

If you want a seam anyway, make it a **named, task-specific** one rather than a generic
one. See [[elegant-repository-pattern]] for the version I do defend.

## When this does not apply

There is a real case, and this note would be dishonest without it.

- **You genuinely have two stores.** A `IPriceFeed` with a SQL implementation and a
  vendor-API implementation is a real abstraction over two real things. That is not this
  anti-pattern.
- **The persistence library is genuinely hostile to testing.** Dapper with raw SQL
  strings, or a vendor SDK with sealed types and no interfaces, is worth wrapping. The
  wrapper earns its place by hiding something you cannot otherwise fake.
- **A rich domain model that must not know about EF.** If `Post` enforces its own
  invariants and you want zero persistence concepts inside it, a repository at the
  aggregate boundary is the standard answer. Note the shape: one repository per
  aggregate, with named methods, not `IRepository<T>` per table.
- **Team convention.** If the codebase already has 200 repositories, adding the 201st is
  cheaper than being the one file that is different. Change it deliberately, or not at
  all.

The distinction that matters: **a repository over an aggregate is a domain concept. A
generic repository over a table is a rename.**

## Where this came from

- The `ICommonRepository<T>` above, taken from the ASP.NET sample application this
  repository replaced.
- Jimmy Bogard's writing on why the generic repository fails, which named the leak for me.
- Eric Evans in *Domain-Driven Design*, who described repositories as
  aggregate-scoped and collection-like. The generic version is not what that book asked
  for.
- The counterargument I take seriously: [[elegant-repository-pattern]] and
  [[why-i-stopped-using-a-generic-repository]].
