---
title: Naming
tags:
  - code
  - csharp
created: 2026-08-07
modified: 2026-08-07
---

> If the name needs a comment to explain it, the comment is a bug report about the name.

*Status: evergreen · Last reviewed: 2026-08-07*

## Why

Naming is the only design tool that costs nothing to apply and nothing to change. It is
also the only one that every reader is forced to use, on every line, forever.

Three rules do most of the work:

1. **Name what it is, not how it is built.** `PriceList` survives a rewrite. `PriceCache`
   becomes a lie the day you drop the cache.
2. **Length should track scope.** A loop index can be `i`. A public class name cannot.
   The further a name travels from its definition, the more it has to carry alone.
3. **One word per concept, forever.** If you have `user`, `account`, and `customer` in
   one system, every reader must first work out whether they are three things or one. See
   [[glossary]].

The words to distrust are the ones that fit anywhere: `Manager`, `Helper`, `Util`,
`Processor`, `Handler`, `Data`, `Info`, `Base`. They fit anywhere because they say
nothing. A class named `PostManager` tells you it is about posts and does something. You
knew that from the folder. See [[manager-and-helper-classes]].

## Do this

```csharp
// The name is the whole documentation.
public sealed record PublishPost(PostId Id, Instant PublishedAt);

public sealed class PostPublisher
{
    // Reads as a sentence. No comment can improve on it.
    public bool CanPublish(Post post) => post is { PublishedAt: null, Body.Length: > 0 };
}

// Booleans read as an assertion, so `if` reads as English.
bool isPublished  = post.PublishedAt is not null;
bool hasSubscribers = subscribers.Count > 0;

// Units in the name. This has prevented more outages for me than any test.
TimeSpan requestTimeout      = TimeSpan.FromSeconds(30);
int      retryDelayMs        = 250;
decimal  priceInMinorUnits   = 1999m;   // 19.99, in cents

// Say what the collection holds, not that it is a collection.
IReadOnlyList<Post> draftPosts = ...;   // not `postList`, not `posts2`
```

```csharp
// Method names are verbs. The verb states the cost.
post.Title;                      // property: free, no surprise
await repository.FetchAsync();   // "Fetch" warns: this crosses a network
ComputeMonthlyTotals();          // "Compute" warns: this is not cheap
```

Two conventions I hold to in C#:

- **Async methods end in `Async`.** It is noise until the day you forget an `await`.
- **Interfaces are named for the capability, not the implementer.** `IClock`, not
  `IClockService`. If the only name you can find for the interface is the class name plus
  `I`, you probably do not need the interface. See [[dependency-injection]].

## Not this

```csharp
// Every one of these needs a comment, which is the point.
public class PostManager { }      // does what to posts?
public class DataHelper { }       // helps whom, with what data?
public class PostProcessor { }    // processes how? into what?
public class PostUtil { }         // a drawer for things nobody named

// The comment is doing the work the name should do.
// Number of milliseconds to wait before retrying a failed request
public int Delay = 250;

// Implementation in the name. Rename required the day storage changes.
public class PostSqlCacheRepository { }

// Three words for one concept, in one file.
public void Save(PostModel model, User user, Account account, Customer customer) { }

// A boolean that reads backwards. `if (!IsNotPublished)` is a puzzle.
bool IsNotPublished { get; }

// A method named for its mechanism, so callers cannot tell what it does.
public void Handle(int id) { }
```

The worst version I have met in real code:

```csharp
// Two operations behind one name. The caller cannot tell which one it will get,
// and neither can the reviewer.
public void Save(PostDetailsModel postDetails)
{
    if (postDetails.Id > 0) { /* update */ }
    else                    { /* insert */ }
}
```

`Save` is not a name, it is a shrug. The two operations have different rules, different
authorisation, and different failure modes. Call them `CreatePost` and `UpdatePost`.

## When this does not apply

- **Established domain jargon.** If accountants say "journal entry", call it
  `JournalEntry`, even though "entry" is a weak word in general. The domain's word beats
  your word every time.
- **Mathematical and algorithmic code.** In a matrix routine, `i`, `j`, `n`, and `A` are
  clearer than `rowIndex` and `coefficientMatrix`, because they match the paper the
  algorithm came from.
- **Framework conventions.** ASP.NET wants `Startup` and `Program`. Fighting the
  framework's vocabulary costs more than it returns.
- **`Manager` and `Handler` when the domain means them.** A `CacheManager` that genuinely
  manages a cache lifecycle is fine. The word is a smell, not a crime. The test is
  whether removing it loses information.

## Where this came from

- Phil Karlton's line about the two hard things, which is quoted too often and applied
  too rarely.
- *A Philosophy of Software Design*, John Ousterhout, on names that are precise and
  general at the same time.
- Every code review where the discussion about a name turned out to be a discussion about
  the design, which is most of them.
