---
title: An empty object is not a missing object
tags:
  - til
  - api
  - csharp
created: 2026-08-07
modified: 2026-08-07
---

## What happened

Found this in a `Get` method, and recognised it because I have written it:

```csharp
public PostDetailsModel Get(int id)
{
    PostDetailsModel postDetails = new PostDetailsModel();
    var post = _repository.AsQuery().FirstOrDefault(p => p.Id == id);
    if (post != null) { /* map into postDetails */ }
    return postDetails;
}
```

## What I thought was true

That returning an initialised object rather than null was the defensive choice. The caller
never gets a `NullReferenceException`, so fewer crashes.

## What is actually true

It does prevent the crash. It also destroys the information that would have told anyone
something was wrong.

A missing post and an existing post with an empty title are now the same value. The
endpoint returns HTTP 200. The client renders a page with a blank heading. Nothing logs,
nothing alerts, no exception is thrown, and the bug survives until a human happens to look
at that page.

A crash is a bad outcome that announces itself in seconds. A silent empty object is a bad
outcome that hides for a month. The second is worse, and the "defensive" instinct chooses
it.

## What I do differently now

Absence has to be representable. `Post?`, or a `Result` with a `NotFound` status, or an
exception at a boundary that maps to 404. Never a valid-looking object standing in for a
missing one.

The general form: **never let two different states share one value.** That is the same
disease as `IsDraft` and `IsPublished` both being true.

Promoted to [[anemic-domain-model]] and [[good-rest-apis]].
