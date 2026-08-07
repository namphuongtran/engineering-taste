---
title: Manager and helper classes
tags:
  - anti-patterns
  - csharp
  - naming
created: 2026-08-07
modified: 2026-08-07
---

> `Manager`, `Helper`, `Util`, and `Processor` are not names. They are the absence of a
> name, and they mark the place where design stopped.

*Status: evergreen · Last reviewed: 2026-08-07*

## Why

The word fits anywhere, which is exactly the problem. `PostManager` tells you the class
is about posts and that it does something. You already knew both facts from the folder it
lives in.

Because the name excludes nothing, the class attracts everything. Nobody has to justify
adding a method, because any post-related method plausibly belongs in a thing that
"manages posts". Six months later it is 900 lines and it is the file three people are
editing in every sprint.

The second cost is the interface that always comes with it. `IPostManager` has one
implementation and one caller. It doubles the file count and substitutes nothing. See
[[dependency-injection]].

The tell is a method named `Save` that decides between insert and update at runtime.
That is two operations with different rules, different authorisation, and different
failure modes, sharing one name because the class had no opinion about either.

## Not this

This is real code, from the ASP.NET sample application that used to live in this
repository. I kept it because invented examples are always too tidy.

```csharp
// A CRUD passthrough interface. One implementation, one caller.
public interface IPostManager
{
    void Save(PostDetailsModel postDetails);   // insert or update, decided at runtime
    PostDetailsModel Get(int id);
    ICollection<PostListItemModel> List();
    void Remove(int id);
}
```

```csharp
public class PostManager : IPostManager
{
    private IPostRepository _postRepository;

    public void Save(PostDetailsModel postDetails)
    {
        if (string.IsNullOrEmpty(postDetails.Title))
            throw new ArgumentException("Post title is empty");

        // Two operations behind one name.
        if (postDetails.Id > 0)
        {
            var existingPost = _postRepository.AsQuery().FirstOrDefault(p => p.Id == postDetails.Id);
            if (existingPost == null)
                throw new ArgumentException($"Specified post (id={postDetails.Id}) does not exist");

            savedEntity = Mapper.Map<PostDetailsModel, Post>(postDetails, existingPost);
            savedEntity.DateModified = DateTime.UtcNow;
        }
        else
        {
            savedEntity = Mapper.Map<Post>(postDetails);
            _postRepository.Add(savedEntity);
        }
    }

    public PostDetailsModel Get(int id)
    {
        PostDetailsModel postDetails = new PostDetailsModel();
        ...
        return postDetails;   // an empty object when the post does not exist
    }
}
```

Count the defects the name enabled:

1. **`Save` hides two operations.** Create and update have different rules. Nothing in
   the signature says which one you will get.
2. **`ArgumentException` means "not found".** The caller cannot map this to a 404. See
   [[good-rest-apis]].
3. **`Get` returns an empty object on a miss.** The caller receives HTTP 200 and a post
   with an empty title, and renders a blank page. Nobody notices for a month.
4. **Static `Mapper.Map`.** Global mutable state, invisible to the constructor.
5. **The controller became a delegate.** Every action was one line forwarding to the
   manager, so the controller carried no meaning either.

And the matching controller, where the business rule ended up in the transport layer:

```csharp
public int Post([FromBody] PostDetailsModel post)
{
    post.DateCreated = DateTime.UtcNow;        // rule lives in the controller
    if (User != null)
        post.CreatedById = User.Identity.Name;
    _postManager.Save(post);
    return post.Id;
}

[HttpPut]
public void Put([FromBody] PostDetailsModel post)
{
    _postManager.Save(post);                   // ...and Put forgets it, silently
}
```

`Post` sets `CreatedById`. `Put` does not. Because both call `Save`, an update writes
`CreatedById` as null and erases the author. The manager could not prevent this, because
it never knew which operation it was performing.

## Do this

Name the operation, and let the name be the whole class.

```csharp
// Features/Posts/Publish/PublishPost.cs
public sealed record PublishPost(PostId Id);

public sealed class PublishPostHandler(BlogDbContext db, TimeProvider clock)
{
    public async Task<Result<Post>> Handle(PublishPost command, CancellationToken ct)
    {
        var post = await db.Posts.FindAsync([command.Id], ct);
        if (post is null)
            return Result.NotFound($"Post {command.Id} does not exist.");
        if (post.IsPublished)
            return Result.Conflict($"Post {command.Id} is already published.");

        post.PublishedAt = clock.GetUtcNow().ToInstant();
        await db.SaveChangesAsync(ct);
        return post;
    }
}
```

`CreatePost` and `UpdatePost` become separate files, with separate rules and separate
tests. The `CreatedById` bug above cannot be written, because `UpdatePost` never touches
that field and `CreatePost` always does.

For genuinely stateless logic, use a static class named for the domain concept:

```csharp
public static class PostRules
{
    public static bool CanPublish(Post post) =>
        post.PublishedAt is null && !string.IsNullOrWhiteSpace(post.Body);
}
```

That is a `Helper` with a real name. The name tells you what belongs in it, which means
it also tells you what does not.

## When this does not apply

- **The domain actually says "manager".** In an identity system, a `UserManager` that
  genuinely manages user lifecycle is the domain's word. ASP.NET Identity ships one. Do
  not rename it to be clever.
- **Lifecycle coordinators.** A `ConnectionPoolManager` that owns creation, reuse, and
  disposal is doing management, in the literal sense. The word carries information there.
- **Framework conventions.** `IHostedService`, `DelegatingHandler`, and friends use
  `Handler` as a protocol word. Follow the framework.

The test in all three cases: **does removing the word lose information?** For
`PostManager`, no. For `ConnectionPoolManager`, yes.

## Where this came from

- The `SampleBlog` project that occupied this repository before this one. Deleting it was
  the first commit of this repo, and the code above is preserved here because it is a
  better teacher than anything I could invent.
- *Clean Code* on class names being nouns with meaning, though I disagree with that book
  in other places.
- Related: [[naming]], [[vertical-slice]], [[anemic-domain-model]].
