---
title: Vertical slice
tags:
  - architecture
  - csharp
  - dotnet
created: 2026-08-07
modified: 2026-08-07
---

> Put everything one feature needs in one folder, even when that means repeating yourself
> across features.

*Status: evergreen · Last reviewed: 2026-08-07*

## Why

A layered project (`Controllers/`, `Services/`, `Repositories/`, `Models/`) optimises for
a question nobody asks. Nobody says "show me every repository." People say "change how
publishing a post works." In a layered project that request touches four folders. In a
sliced project it touches one.

Three practical results follow.

1. **You can delete a feature.** Remove the folder, remove one line of registration, and
   the feature is gone. If deletion is hard, the boundary was wrong, and you have found
   that out cheaply.
2. **Coupling becomes visible.** When two slices need the same thing, you have to move it
   somewhere shared on purpose. In a layered project that sharing happens by accident,
   because everything already sits in the same `Services` folder.
3. **The diff tells the story.** A pull request that touches one folder is a pull request
   a reviewer can hold in their head.

The cost is duplication. I pay it. Duplication is cheap to see and cheap to fix. The
wrong abstraction is expensive to see and expensive to fix.

## Do this

```
src/Blog/
  Features/
    Posts/
      Publish/
        PublishPost.cs          // command, handler, validator, response: one file
        PublishPostEndpoint.cs
        PublishPostTests.cs
      Archive/
        ArchivePost.cs
        ArchivePostEndpoint.cs
    Tags/
      Rename/
        RenameTag.cs
        RenameTagEndpoint.cs
  Shared/
    BlogDbContext.cs            // things genuinely shared, moved here on purpose
```

```csharp
// Features/Posts/Publish/PublishPost.cs
// The whole feature. Request, rules, and result, in one readable file.
public sealed record PublishPost(PostId Id, Instant PublishedAt);

public sealed record PublishPostResult(PostId Id, Instant PublishedAt);

public sealed class PublishPostHandler(BlogDbContext db, TimeProvider clock)
{
    public async Task<Result<PublishPostResult>> Handle(
        PublishPost command,
        CancellationToken ct)
    {
        var post = await db.Posts.FindAsync([command.Id], ct);
        if (post is null)
            return Result.NotFound($"Post {command.Id} does not exist.");

        if (post.PublishedAt is not null)
            return Result.Conflict($"Post {command.Id} is already published.");

        if (string.IsNullOrWhiteSpace(post.Body))
            return Result.Invalid("A post cannot be published with an empty body.");

        post.PublishedAt = command.PublishedAt;
        await db.SaveChangesAsync(ct);

        return new PublishPostResult(post.Id, command.PublishedAt);
    }
}
```

Notice what is absent. There is no `IPostService`, no `IPostRepository`, and no
`PostManager`. The handler is the only caller of this logic, so an interface would have
exactly one implementation and exactly one consumer. See [[manager-and-helper-classes]].

## Not this

```
src/Blog/
  Controllers/
    PostController.cs      // publish, archive, list, delete, and 6 more actions
  Services/
    PostService.cs         // 900 lines. Every post rule in the system.
    IPostService.cs        // one implementation, one caller
  Repositories/
    PostRepository.cs
    IPostRepository.cs
  Models/
    PostModel.cs           // used by 11 features, so nobody dares change it
```

```csharp
// Services/PostService.cs
// To find "how does publishing work", you now read this class and guess.
public class PostService : IPostService
{
    public void Publish(int id) { /* ... */ }
    public void Archive(int id) { /* ... */ }
    public void Save(PostModel model) { /* insert or update, decided at runtime */ }
    public PostModel Get(int id) { /* ... */ }
    public ICollection<PostModel> List() { /* ... */ }
    // ...and every rule any feature ever needed
}
```

`Save` is the tell. It handles insert and update behind one name because the layer, not
the feature, decided the shape. Two different operations, two different rules, one method.

## When this does not apply

- **A genuine library.** If you are shipping a NuGet package, consumers care about the
  technical surface, not your features. Layer it.
- **A team that is not co-located in the codebase.** If one team owns all data access
  across every feature, slicing fights the org chart. Conway wins that fight. Change the
  org chart first, or accept layers.
- **Fewer than about five features.** With three endpoints, a flat folder is clearer than
  a slice tree. Slice when the flat folder starts to hurt, not before.
- **Cross-cutting rules that must never diverge.** Authorisation, audit, and tenancy
  belong in one place. Duplicating a security rule across slices is how you get one slice
  that forgot it. Put these in shared middleware, not in the slice.

## Where this came from

- Jimmy Bogard's writing on vertical slice architecture, which named the pattern for me.
- Being on call for a layered service where a one-line rule change touched five files in
  four folders, and the reviewer approved it without reading three of them.
- The counterweight is [[why-vertical-slice-over-layers]], where I wrote down what
  layering is actually good at, so I do not pretend the trade-off is free.
