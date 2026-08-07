---
title: Elegant repository pattern
tags:
  - examples
  - csharp
  - dotnet
  - data
created: 2026-08-07
modified: 2026-08-07
---

> A repository is elegant when it is named for the domain and returns finished answers. It
> is a rename when it is generic and returns `IQueryable`.

*Status: growing · Last reviewed: 2026-08-07*

## Why

[[repository-over-ef-core]] argues against `IRepository<T>`. This note argues *for* a
different thing that shares the name. Both are true. The difference is not a matter of
degree, it is a different pattern.

| | Generic repository | Aggregate repository |
|---|---|---|
| Scope | One per table | One per aggregate |
| Methods | `AsQuery`, `Add`, `Remove` | Named for the domain question |
| Returns | `IQueryable<T>` | A loaded aggregate, or nothing |
| Hides EF? | No, it pipes it through | Yes, completely |
| Callers | Compose queries themselves | Ask a question, get an answer |
| Substitutable? | Not really, the LINQ leaks | Yes, it is a real seam |

The elegant version earns its place by taking responsibility. It decides what to
`Include`, whether to track, and what "loaded" means for this aggregate. The generic
version pushes all of that onto every caller and then claims to have abstracted something.

## Do this

```csharp
// One repository per aggregate. Named for the domain, not the table.
public interface IPostRepository
{
    // Named for the question, not the mechanism.
    // The caller never decides what "loaded" means. This does.
    Task<Post?> FindForPublishing(PostId id, CancellationToken ct);

    Task<Post?> FindBySlug(Slug slug, CancellationToken ct);

    Task Add(Post post, CancellationToken ct);

    // No SaveChanges here. The unit of work is the caller's, not ours.
}
```

```csharp
public sealed class PostRepository(BlogDbContext db) : IPostRepository
{
    // The Include list is a decision, made once, in the place that owns it.
    // A caller cannot forget it, because a caller cannot express it.
    public Task<Post?> FindForPublishing(PostId id, CancellationToken ct) =>
        db.Posts
            .Include(p => p.Tags)
            .Include(p => p.Author)
            .FirstOrDefaultAsync(p => p.Id == id, ct);

    public Task<Post?> FindBySlug(Slug slug, CancellationToken ct) =>
        db.Posts
            .AsNoTracking()                  // read-only: stated here, not guessed there
            .FirstOrDefaultAsync(p => p.Slug == slug, ct);

    public async Task Add(Post post, CancellationToken ct) =>
        await db.Posts.AddAsync(post, ct);
}
```

Three properties follow, and each is the reason the pattern is worth its file:

1. **The interface has no EF types in it.** `PostId`, `Slug`, `Post`, and
   `CancellationToken`. That is a seam you could actually implement against a different
   store, because nothing in the signature assumes a query provider.
2. **Every method answers a question.** `FindForPublishing` says what it is for, so it can
   decide what to load. `AsQuery()` says nothing, so it can decide nothing.
3. **`SaveChanges` is not here.** The repository loads and adds. The handler owns the
   transaction. One unit of work, one commit.

The read side does not go through this at all:

```csharp
// Queries are not aggregates. Project straight from the DbContext.
// Do not force a list screen through a repository built for invariants.
public sealed class ListPostsHandler(BlogDbContext db)
{
    public Task<List<PostSummary>> Handle(CancellationToken ct) =>
        db.Posts
            .AsNoTracking()
            .Where(p => p.PublishedAt != null)
            .OrderByDescending(p => p.PublishedAt)
            .Select(p => new PostSummary(p.Id, p.Title, p.PublishedAt))
            .ToListAsync(ct);
}
```

That split is the whole design. **Writes go through the aggregate repository, because
writes must not break invariants. Reads go straight to the context, because reads have no
invariants to break.**

## Not this

```csharp
// Generic, per-table, and it hands the caller a query provider.
// This is the one the other note argues against.
public interface ICommonRepository<T> where T : IEntity
{
    IQueryable<T> AsQuery();
    void Add(T item);
    void Remove(T item);
}

// Every caller now decides Include, tracking, and projection.
// The rules live nowhere, so they live in eleven places, differently.
var post = _repo.AsQuery().FirstOrDefault(p => p.Id == id);
foreach (var tag in post.Tags)   // lazy loading, one query per tag
    ...
```

```csharp
// SaveChanges inside the repository. One transaction becomes three,
// and a partial failure leaves the aggregate half-written.
public async Task Add(Post post)
{
    db.Posts.Add(post);
    await db.SaveChangesAsync();   // not yours to call
}
```

## When this does not apply

- **There is no aggregate.** A lookup table of country codes has no invariants to protect.
  A repository around it is ceremony. Use the context.
- **Read-heavy applications.** If most of the system is queries and reports, most of it
  should bypass this entirely. Build the write side properly and let the read side be flat.
- **Small projects.** Below roughly five aggregates, the indirection costs more than it
  returns. Add it when the invariants start to hurt, not in anticipation.
- **The team already uses generic repositories.** Consistency wins. One file that is
  different is worse than a codebase that is uniformly imperfect.

## Where this came from

- Eric Evans in *Domain-Driven Design*, where repositories are aggregate-scoped and
  collection-like. The generic version is not what that book described.
- Writing the same `Include` list in four handlers, forgetting it in the fifth, and
  shipping a page with no tags on it.
- Related: [[repository-over-ef-core]], [[why-i-stopped-using-a-generic-repository]],
  [[anemic-domain-model]].
