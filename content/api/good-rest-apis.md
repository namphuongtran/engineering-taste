---
title: Good REST APIs
tags:
  - api
  - http
  - dotnet
created: 2026-08-07
modified: 2026-08-07
---

> The status code is part of the contract. If every failure returns 500, you have not
> written an API, you have written a crash report generator.

*Status: evergreen · Last reviewed: 2026-08-07*

## Why

A client cannot ask you what went wrong. It only has the response. So the response has to
carry three things without a human in the loop:

1. **Whose fault was it?** 4xx means the client can fix it. 5xx means it cannot. This one
   distinction decides whether the client retries, and getting it backwards causes
   retry storms.
2. **What exactly was wrong?** "Bad Request" with an empty body is a support ticket.
3. **Can I retry safely?** Answered by the method plus an idempotency key, not by hope.

Most APIs get the happy path right and invent a new error format per endpoint. Errors are
where the contract actually lives, because errors are what the client's code branches on.

## Do this

Use the status code as the primary signal, and RFC 9457 `application/problem+json` as the
body. .NET has this built in, so there is no excuse to invent a format.

| Situation | Status | Why |
|---|---|---|
| Created a thing | 201 + `Location` | The client learns the URL of what it made. |
| Accepted, not done yet | 202 + status URL | Honest about async work. |
| Nothing to return | 204 | An empty 200 body makes clients write `if (body)`. |
| Client sent nonsense | 400 | The client can fix it. |
| Not authenticated | 401 | Distinct from 403. Clients retry these differently. |
| Authenticated, not allowed | 403 | |
| Does not exist | 404 | |
| Exists, wrong state | 409 | "Already published" is not a 400. |
| Failed a business rule | 422 | Syntactically valid, semantically refused. |
| Too many requests | 429 + `Retry-After` | Tell the client when, do not make it guess. |

```csharp
// Errors as values, converted to HTTP once, at the boundary.
app.MapPost("/posts/{id:guid}/publish", async (
    Guid id,
    PublishPostHandler handler,
    CancellationToken ct) =>
{
    var result = await handler.Handle(new PublishPost(new PostId(id)), ct);

    return result.Status switch
    {
        ResultStatus.Ok       => Results.Ok(result.Value),
        ResultStatus.NotFound => Results.Problem(
            title: "Post not found",
            detail: result.Message,
            statusCode: StatusCodes.Status404NotFound),
        ResultStatus.Conflict => Results.Problem(
            title: "Post already published",
            detail: result.Message,
            statusCode: StatusCodes.Status409Conflict),
        ResultStatus.Invalid  => Results.ValidationProblem(result.Errors),
        _ => throw new UnreachableException()
    };
})
.Produces<PublishPostResult>(StatusCodes.Status200OK)
.ProducesProblem(StatusCodes.Status404NotFound)
.ProducesProblem(StatusCodes.Status409Conflict)
.ProducesValidationProblem();
```

A body a client can actually branch on:

```json
{
  "type": "https://api.example.com/errors/post-already-published",
  "title": "Post already published",
  "status": 409,
  "detail": "Post 8f1c... was published at 2026-08-01T09:12:00Z.",
  "instance": "/posts/8f1c.../publish",
  "traceId": "00-4bf92f...-01"
}
```

`type` is the stable machine key. `title` and `detail` are for humans. Clients switch on
`type`, never on `detail`, because `detail` is prose and prose changes.

Three more rules I hold to:

- **Version in the URL: `/v1/posts`.** Header versioning is more elegant and less usable.
  A URL you can paste into a browser or a support ticket wins.
- **Paginate every collection from day one.** Adding pagination later is a breaking
  change. Use a cursor, not an offset, so inserts do not shift the page under the client.
- **Accept an `Idempotency-Key` header on every unsafe POST.** Networks retry. Without a
  key, a retried payment is a second payment.

## Not this

```csharp
// Everything is 200. The client has to parse prose to find out if it worked.
[HttpPost("publish")]
public IActionResult Publish(int id)
{
    try
    {
        _postManager.Publish(id);
        return Ok(new { success = true, message = "ok" });
    }
    catch (Exception ex)
    {
        // 200 with success:false. Now no HTTP client, proxy, or dashboard
        // can tell a failure from a success.
        return Ok(new { success = false, message = ex.Message });
    }
}
```

```csharp
// ArgumentException used for "not found". This becomes a 500 or a 400.
// Neither is 404, and the client cannot tell "you typed the wrong id"
// from "our database is down".
public PostDetailsModel Get(int id)
{
    if (id <= 0)
        throw new ArgumentException($"Specified post (id={id}) does not exist");
    ...
}
```

```csharp
// Returning an empty object instead of 404.
// The client gets 200 and a post with Title = "". It will render an empty page
// and nobody will notice for a month.
public PostDetailsModel Get(int id)
{
    var postDetails = new PostDetailsModel();
    var post = _repository.AsQuery().FirstOrDefault(p => p.Id == id);
    if (post != null) { /* map */ }
    return postDetails;   // silently empty when not found
}
```

That last one is not invented. It is the shape I have most often had to fix. See
[[anemic-domain-model]] for how it happens.

## When this does not apply

- **Internal, single-consumer endpoints.** If you own both sides and deploy them
  together, ceremony has a cost and no benefit. Keep the status codes honest and skip the
  rest.
- **GraphQL and gRPC.** Both deliberately return transport-level 200 or their own status
  space. Do not force HTTP semantics onto them.
- **Bulk endpoints.** One status code cannot describe 500 partial outcomes. Use 207, or
  return 202 and a result document. Be explicit that this is an exception.
- **Public APIs already in the wild.** Consistency beats correctness. If your existing
  API returns a custom error envelope, a second format is worse than an imperfect one.
  Fix it at the next major version.

## Where this came from

- RFC 9457 (Problem Details for HTTP APIs), which is the format `Results.Problem` emits.
- Stripe's API documentation, which is the clearest worked example of idempotency keys I
  know.
- The 200-with-`success:false` pattern, which I have now removed from three codebases and
  expect to remove from more.
- Operational version: [[api-design]]. Worked code: [[minimal-api-examples]].
