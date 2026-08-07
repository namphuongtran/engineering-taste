---
title: Dependency injection
tags:
  - code
  - csharp
  - dotnet
created: 2026-08-07
modified: 2026-08-07
---

> Inject the things you cannot control: the clock, the network, the disk, and randomness.
> Everything else is just an argument.

*Status: evergreen · Last reviewed: 2026-08-07*

## Why

Dependency injection exists to solve one problem: some code reaches outside the process,
and code that reaches outside the process cannot be tested or reasoned about locally.
Injection puts a seam there so you can substitute the outside world.

That is the entire justification. It is not "loose coupling" in the abstract, and it is
not "program to an interface" as a ritual.

The failure mode is applying it to everything. An interface with one implementation and
one consumer adds a file, a registration line, and an indirection, and removes nothing.
You now have to open two files to read one behaviour. That is a net loss, and it is the
single most common thing I delete in a code review.

The question to ask is not "could this vary?" It is **"has it varied, or do I need to
substitute it in a test?"** If the answer to both is no, use the concrete type.

## Do this

```csharp
// Real seams: things outside the process.
public sealed class PostPublisher(
    BlogDbContext db,          // concrete. EF Core is already a seam via the provider.
    TimeProvider clock,        // the clock. Built into .NET 8+. Fake it in tests.
    IEmailSender email,        // the network. Genuinely substitutable.
    ILogger<PostPublisher> log)
{
    public async Task<Result<Post>> PublishAsync(PostId id, CancellationToken ct)
    {
        var post = await db.Posts.FindAsync([id], ct);
        if (post is null)
            return Result.NotFound($"Post {id} does not exist.");

        var published = post.PublishAt(clock.GetUtcNow().ToInstant());
        await db.SaveChangesAsync(ct);
        await email.NotifySubscribersAsync(published, ct);

        return published;
    }
}
```

```csharp
// Register at the edge, once, near the feature it belongs to.
public static IServiceCollection AddPosts(this IServiceCollection services)
{
    services.AddScoped<PostPublisher>();          // concrete registration, no interface
    services.AddSingleton(TimeProvider.System);
    return services;
}
```

Lifetime rules I do not break:

| Lifetime | Use for | Trap |
|---|---|---|
| Singleton | Stateless services, config, `TimeProvider` | Must be thread safe. Never capture a scoped service. |
| Scoped | Anything per request, especially `DbContext` | Injecting one into a singleton is the classic captive-dependency bug. |
| Transient | Cheap, stateless, short-lived | A transient `IDisposable` resolved from the root container leaks until shutdown. |

```csharp
// Pure logic takes arguments, not constructor dependencies.
// This needs no container, no mock, and no registration.
public static class PostRules
{
    public static bool CanPublish(Post post) =>
        post.PublishedAt is null && !string.IsNullOrWhiteSpace(post.Body);
}
```

## Not this

```csharp
// An interface with exactly one implementation and exactly one caller.
// Two files, one registration line, and zero substitution.
public interface IPostManager
{
    void Save(PostDetailsModel postDetails);
    PostDetailsModel Get(int id);
    ICollection<PostListItemModel> List();
    void Remove(int id);
}

public class PostManager : IPostManager { /* the only implementation, ever */ }
```

This is not a straw man. It is the exact shape I have most often found in ASP.NET
codebases, usually three layers deep: `IPostManager` wrapping `IPostRepository` wrapping
`DbContext`, with each layer forwarding calls unchanged. See
[[manager-and-helper-classes]] and [[repository-over-ef-core]].

```csharp
// Service locator. The dependencies are now invisible.
// You cannot tell what this class needs without reading every line of it.
public class PostService
{
    public void Publish(int id)
    {
        var repo = ServiceLocator.Current.GetInstance<IPostRepository>();
        var mail = ServiceLocator.Current.GetInstance<IEmailSender>();
        ...
    }
}
```

```csharp
// Captive dependency. A scoped DbContext trapped inside a singleton
// lives for the lifetime of the app and will throw or serve stale data.
services.AddSingleton<PostCache>();          // singleton...
public class PostCache(BlogDbContext db) { } // ...holding a scoped DbContext
```

```csharp
// Constructor with nine dependencies.
// This is not a DI problem. It is a "this class does nine things" problem.
// Injection is telling you the truth. Listen to it.
public PostService(
    IPostRepository posts, ITagRepository tags, IEmailSender email,
    ICacheProvider cache, ILogger log, IMapper mapper,
    IConfiguration config, IAuthService auth, IAuditLog audit) { }
```

## When this does not apply

- **You genuinely have two implementations.** A real `IPaymentGateway` with a Stripe
  implementation and a sandbox implementation earns its interface. That is the case the
  tool was built for.
- **You are publishing a library.** Consumers need seams you cannot predict. Be more
  generous with interfaces at a public boundary than inside an application.
- **Integration tests over unit tests.** With `WebApplicationFactory` and a real database
  in a container, you can substitute at the composition root instead of at every class.
  That deletes most interfaces. It is often the better trade, and it is what I reach for
  now.
- **Frameworks that require it.** Some libraries only bind to interfaces. Do not fight
  the framework to win a philosophical point.

## Where this came from

- *Dependency Injection Principles, Practices, and Patterns*, Mark Seemann and Steven van
  Deursen, especially the parts on the composition root and on the cost of abstractions.
- `TimeProvider` shipping in .NET 8, which removed the last good reason to hand-roll
  `IClock`.
- Deleting interfaces. I have never once regretted deleting a single-implementation
  interface, and I have regretted adding many.
- Related decision: [[when-to-reach-for-mediatr]].
