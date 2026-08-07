---
title: Beautiful C#
tags:
  - code
  - csharp
  - dotnet
created: 2026-08-07
modified: 2026-08-07
---

> Beautiful C# is C# where the compiler already rejected the bugs you were going to write.

*Status: growing · Last reviewed: 2026-08-07*

Note on the filename: this file is `beautiful-csharp.md`, not `beautiful-c#.md`. The `#`
character is the URL fragment delimiter, so a `#` in a filename breaks the link on every
static site generator.

## Why

Modern C# gives you three cheap ways to move a runtime bug to compile time. Most code I
read uses none of them.

1. **`sealed` and `record` by default.** Inheritance you did not plan for is a
   maintenance bill. Records give you value equality and immutability without ceremony.
2. **Nullable reference types, turned on and taken seriously.** `<Nullable>enable</Nullable>`
   plus `<TreatWarningsAsErrors>true</TreatWarningsAsErrors>` converts a whole class of
   production incidents into build failures.
3. **Types instead of primitives.** `PostId` cannot be passed where `AuthorId` is
   expected. `int` can. See [[primitive-obsession]].

Beyond that, the aesthetic is: short methods, no `else` after a guard, and no `var` when
the type is not obvious from the right-hand side.

## Do this

```csharp
// Immutable by default, value equality for free, cannot be subclassed by accident.
public sealed record Post(
    PostId Id,
    AuthorId AuthorId,
    string Title,
    string Body,
    Instant? PublishedAt)
{
    public bool IsPublished => PublishedAt is not null;

    // Non-destructive mutation. The original is never modified.
    public Post PublishAt(Instant when) => this with { PublishedAt = when };
}
```

```csharp
// Guard clauses. The happy path stays at the left margin, unindented.
public Result<Post> Publish(Post post, Instant now)
{
    if (post.IsPublished)
        return Result.Conflict("Already published.");

    if (string.IsNullOrWhiteSpace(post.Body))
        return Result.Invalid("Body is empty.");

    return post.PublishAt(now);
}
```

```csharp
// Pattern matching, so the shape of the data is visible in the code.
string Describe(Post post) => post switch
{
    { PublishedAt: null }                        => "Draft",
    { PublishedAt: var t } when t > _clock.Now   => "Scheduled",
    _                                            => "Published"
};

// Switch expressions are exhaustive. Add a state to the model, and this stops compiling.
// That is the feature.
```

```csharp
// Primary constructors. No field boilerplate, no assignment ritual.
public sealed class PostPublisher(BlogDbContext db, TimeProvider clock)
{
    public async Task<Result<Post>> PublishAsync(PostId id, CancellationToken ct) { ... }
}

// TimeProvider, not DateTime.Now. Time is a dependency. Inject it, and your
// "publishes at midnight" test does not need a real midnight.
```

```xml
<!-- The single highest-value block in any .csproj I own. -->
<PropertyGroup>
  <Nullable>enable</Nullable>
  <TreatWarningsAsErrors>true</TreatWarningsAsErrors>
  <EnforceCodeStyleInBuild>true</EnforceCodeStyleInBuild>
  <LangVersion>latest</LangVersion>
</PropertyGroup>
```

## Not this

```csharp
// Mutable class, public setters, no equality, open to inheritance.
// Any caller anywhere can put it into an invalid state.
public class PostModel
{
    public int Id { get; set; }
    public string Title { get; set; }
    public string Body { get; set; }
    public DateTime? DateCreated { get; set; }
    public List<string> Tags { get; set; }   // and mutate your list from outside
}
```

```csharp
// Arrow-shaped code. The important line is four levels deep.
public void Publish(int id)
{
    var post = _repository.Get(id);
    if (post != null)
    {
        if (!post.IsPublished)
        {
            if (!string.IsNullOrEmpty(post.Body))
            {
                post.PublishedAt = DateTime.Now;   // the actual work, indented into a corner
                _repository.Save(post);
            }
            else { throw new Exception("no body"); }
        }
        else { throw new Exception("already published"); }
    }
    else { throw new Exception("not found"); }
}
```

```csharp
// DateTime.Now: an untestable dependency on the machine clock and its time zone.
post.DateCreated = DateTime.Now;

// Static mutable global, hidden from the constructor. AutoMapper 3's static API.
var dto = Mapper.Map<PostDetailsModel>(post);

// Exception as control flow for an expected outcome.
// "This post does not exist" is not exceptional. It is Tuesday.
throw new ArgumentException($"Specified post (id={id}) does not exist");

// var when the type is invisible.
var result = Process(input);   // what is `result`? Read three files to find out.
```

## When this does not apply

- **Hot paths.** `record` allocates. In a tight loop or a high-throughput parser, a
  mutable `struct` and a pooled buffer beat elegance. Measure first, then make it ugly on
  purpose, and leave a comment saying why.
- **Legacy codebases.** Turning on `TreatWarningsAsErrors` in a million-line solution
  produces 40,000 errors and a demoralised team. Turn it on per project, at the edges,
  as you touch them.
- **Entity Framework entities.** EF needs a parameterless constructor and settable
  properties for change tracking. You can fight it with backing fields, but decide
  whether that fight is worth it before you start.
- **Public library surfaces.** `sealed` is a breaking change to remove for consumers who
  wanted to derive. Seal internal types freely, and think before sealing public ones.

## Where this came from

- The .NET team's own guidance on nullable reference types, which is more emphatic than
  most teams' adoption of it.
- *Domain Modeling Made Functional*, Scott Wlaschin. It is F#, and the ideas transfer
  directly. This note is largely C# translations of that book.
- Removing `DateTime.Now` from a codebase to make tests deterministic, which is how
  `TimeProvider` earned its place here.
