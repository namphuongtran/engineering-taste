---
title: Anemic domain model
tags:
  - anti-patterns
  - csharp
  - modelling
created: 2026-08-07
modified: 2026-08-07
---

> When your objects hold data and your services hold rules, nothing owns correctness, and
> every caller is free to invent a new invalid state.

*Status: growing · Last reviewed: 2026-08-07*

## Why

An anemic model is a class of public setters and no behaviour. The rules that should
protect it live somewhere else, usually in a service. This looks organised. It is not.

The problem is arithmetic. If one service enforces "a published post must have a body",
then the rule holds in one place. Nothing stops the next feature, the next import script,
or the next background job from setting `PublishedAt` directly. Each new caller is a new
opportunity to skip the rule, and the compiler helps none of them.

You can see this in the bug reports. Anemic models produce bugs that read like "how did
this row get into this state?" Nobody knows, because every writer had permission.

The second cost is discoverability. To find out what a `Post` may legally do, you have to
find every service that touches one. With a rich model, you open `Post.cs`.

## Not this

```csharp
// Data only. Every field is writable by anyone, forever.
public class PostDetailsModel
{
    public int Id { get; set; }
    public string Title { get; set; }
    public string Content { get; set; }
    public DateTime? DateCreated { get; set; }
    public DateTime? DateModified { get; set; }
    public string CreatedById { get; set; }
    public List<string> Tags { get; set; }
}
```

```csharp
// The rules, far away, in a class that also does four other things.
public class PostManager : IPostManager
{
    public void Save(PostDetailsModel postDetails)
    {
        if (string.IsNullOrEmpty(postDetails.Title))
            throw new ArgumentException("Post title is empty");
        if (string.IsNullOrEmpty(postDetails.Content))
            throw new ArgumentException("Post content is empty");
        ...
    }
}
```

Then somewhere else, entirely legally:

```csharp
// The importer. It never heard of PostManager.
var post = new PostDetailsModel { Title = "", Content = null };
db.Posts.Add(post);
await db.SaveChangesAsync();     // an empty post is now in production
```

And the read side has the same disease:

```csharp
public PostDetailsModel Get(int id)
{
    PostDetailsModel postDetails = new PostDetailsModel();   // valid-looking, entirely empty
    var post = _repository.AsQuery().FirstOrDefault(p => p.Id == id);
    if (post != null) { /* map */ }
    return postDetails;
}
```

A missing post and an empty post are now the same value. The caller cannot distinguish
them, so it will not try. See [[good-rest-apis]].

## Do this

Make the type refuse to be invalid.

```csharp
public sealed class Post
{
    // Private setters. The only way in is through a method that checks.
    public PostId Id { get; private set; }
    public AuthorId AuthorId { get; private set; }
    public NonEmptyString Title { get; private set; }
    public NonEmptyString Body { get; private set; }
    public Instant? PublishedAt { get; private set; }

    private Post() { }   // EF Core

    // The only way to create one. A Post that exists is a Post that is valid.
    public static Result<Post> Draft(AuthorId author, NonEmptyString title, NonEmptyString body)
        => new Post { Id = PostId.New(), AuthorId = author, Title = title, Body = body };

    public bool IsPublished => PublishedAt is not null;

    // The rule lives next to the data it protects.
    public Result Publish(Instant now)
    {
        if (IsPublished)
            return Result.Conflict("Already published.");

        PublishedAt = now;
        return Result.Ok();
    }

    public Result Retitle(NonEmptyString title)
    {
        if (IsPublished)
            return Result.Conflict("A published post cannot be retitled.");

        Title = title;
        return Result.Ok();
    }
}
```

Now the importer cannot write an empty post. `NonEmptyString` will not construct from
`""`, and there is no setter to reach around. See [[primitive-obsession]].

Read models stay anemic on purpose, and that is fine:

```csharp
// A DTO going out over HTTP. Data only, no rules, no invariants to protect.
public sealed record PostSummary(Guid Id, string Title, DateTimeOffset? PublishedAt);
```

The distinction is the whole point. **Write models protect invariants. Read models carry
data.** Anemia is a defect in the first and correct in the second.

## When this does not apply

- **DTOs, view models, and API contracts.** These exist to be serialised. Giving them
  behaviour couples your wire format to your rules. Keep them anemic.
- **CRUD with no rules.** A lookup table of country codes has no invariants. A rich model
  would be ceremony around nothing. Not every table is a domain.
- **Reporting and analytics.** Read-heavy projections should be flat, wide, and dumb.
- **Legacy EF entities.** EF wants a parameterless constructor and settable properties
  for change tracking. You can work around it with backing fields and
  `UsePropertyAccessMode`, but decide whether that fight pays for itself before starting.

Martin Fowler named this an anti-pattern in 2003. He was writing about domains with real
rules. Applying his complaint to a settings table is cargo cult.

## Where this came from

- Martin Fowler's 2003 article naming the pattern, which is where the term comes from.
- *Domain Modeling Made Functional*, Scott Wlaschin, on making illegal states
  unrepresentable, which is the constructive half of this note.
- The `SampleBlog` code above, preserved from this repository's previous life. See
  [[manager-and-helper-classes]] for the rest of the autopsy.
