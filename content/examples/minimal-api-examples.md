---
title: Minimal API examples
tags:
  - examples
  - csharp
  - dotnet
  - api
created: 2026-08-07
modified: 2026-08-07
---

> Minimal APIs are not "controllers with less ceremony". They are an invitation to put the
> whole feature in one readable file, and a trap if you put the whole application in one.

*Status: growing · Last reviewed: 2026-08-07*

## Why

The default `Program.cs` in the templates puts every endpoint in one file. That is fine
for three endpoints and unreadable at thirty. The fix is not to go back to controllers. It
is to give each feature its own registration and let `Program.cs` stay a table of contents.

These examples build up in the order I actually write them.

## Do this

### 1. The smallest honest endpoint

```csharp
// Program.cs
var builder = WebApplication.CreateBuilder(args);
builder.Services.AddDbContext<BlogDbContext>(o => o.UseNpgsql(cs));

var app = builder.Build();

app.MapGet("/v1/posts/{id:guid}", async (
    Guid id,
    BlogDbContext db,
    CancellationToken ct) =>
{
    var post = await db.Posts
        .AsNoTracking()
        .Where(p => p.Id == id)
        .Select(p => new PostDetails(p.Id, p.Title, p.Body, p.PublishedAt))
        .FirstOrDefaultAsync(ct);

    // The whole point. Missing is 404, not 200 with an empty object.
    return post is null ? Results.NotFound() : Results.Ok(post);
});

app.Run();
```

Three things are already right: the route is versioned, the id is constrained
(`{id:guid}` rejects garbage before your code runs), and a missing post is a 404.

### 2. One file per feature

At about five endpoints, move each one out. The pattern is an extension method per
feature, so `Program.cs` never grows.

```csharp
// Features/Posts/Get/GetPostEndpoint.cs
public static class GetPostEndpoint
{
    public static IEndpointRouteBuilder MapGetPost(this IEndpointRouteBuilder app)
    {
        app.MapGet("/v1/posts/{id:guid}", Handle)
            .WithName("GetPost")
            .Produces<PostDetails>(StatusCodes.Status200OK)
            .ProducesProblem(StatusCodes.Status404NotFound);

        return app;
    }

    private static async Task<IResult> Handle(
        Guid id, BlogDbContext db, CancellationToken ct)
    {
        var post = await db.Posts
            .AsNoTracking()
            .Where(p => p.Id == id)
            .Select(p => new PostDetails(p.Id, p.Title, p.Body, p.PublishedAt))
            .FirstOrDefaultAsync(ct);

        return post is null ? Results.NotFound() : Results.Ok(post);
    }
}
```

```csharp
// Program.cs stays a table of contents, forever.
app.MapGetPost()
   .MapListPosts()
   .MapPublishPost()
   .MapArchivePost();
```

`Produces` and `ProducesProblem` are not decoration. They are what makes the generated
OpenAPI document list every status code, which is the difference between a client that can
integrate from the docs and one that has to ask you.

### 3. A write, with errors as values

```csharp
// Features/Posts/Publish/PublishPostEndpoint.cs
public static class PublishPostEndpoint
{
    public static IEndpointRouteBuilder MapPublishPost(this IEndpointRouteBuilder app)
    {
        app.MapPost("/v1/posts/{id:guid}/publish", Handle)
            .WithName("PublishPost")
            .Produces<PublishPostResult>(StatusCodes.Status200OK)
            .ProducesProblem(StatusCodes.Status404NotFound)
            .ProducesProblem(StatusCodes.Status409Conflict)
            .ProducesValidationProblem()
            .RequireAuthorization("CanPublish");

        return app;
    }

    private static async Task<IResult> Handle(
        Guid id,
        PublishPostHandler handler,        // concrete. No IPublishPostHandler.
        CancellationToken ct)
    {
        var result = await handler.Handle(new PublishPost(new PostId(id)), ct);

        // The only place HTTP appears. The handler never heard of status codes.
        return result.Status switch
        {
            ResultStatus.Ok       => Results.Ok(result.Value),
            ResultStatus.NotFound => Results.Problem(
                title: "Post not found",
                type: "https://api.example.com/errors/post-not-found",
                detail: result.Message,
                statusCode: StatusCodes.Status404NotFound),
            ResultStatus.Conflict => Results.Problem(
                title: "Post already published",
                type: "https://api.example.com/errors/post-already-published",
                detail: result.Message,
                statusCode: StatusCodes.Status409Conflict),
            ResultStatus.Invalid  => Results.ValidationProblem(result.Errors),
            _ => throw new UnreachableException()
        };
    }
}
```

The `type` field is the stable machine key. Clients branch on `type`, never on `detail`,
because `detail` is prose and prose changes.

### 4. Typed results, when you want the compiler to check the contract

```csharp
// TypedResults makes the return type the documentation, and the compiler
// enforces that you cannot return a code you did not declare.
private static async Task<Results<Ok<PostDetails>, NotFound>> Handle(
    Guid id, BlogDbContext db, CancellationToken ct)
{
    var post = await db.Posts...FirstOrDefaultAsync(ct);

    return post is null
        ? TypedResults.NotFound()
        : TypedResults.Ok(post);
}
```

Worth it on endpoints with two or three outcomes. It gets noisy past four, which is where I
go back to `IResult` and lean on `ProducesProblem`.

## Not this

```csharp
// Everything in Program.cs. Fine at three endpoints, unreadable at thirty,
// and there is no natural moment at which anyone stops.
app.MapGet("/posts", ...);
app.MapGet("/posts/{id}", ...);
app.MapPost("/posts", ...);
// ...27 more
```

```csharp
// No route constraint. A non-guid id now reaches your code and throws,
// producing a 500 for what is a client mistake.
app.MapGet("/v1/posts/{id}", async (string id, ...) =>
{
    var guid = Guid.Parse(id);   // 500 on bad input
    ...
});
```

```csharp
// try/catch mapping every exception to 200. The status code stops carrying
// information, and no proxy or dashboard can tell a failure from a success.
app.MapPost("/v1/posts/{id:guid}/publish", async (...) =>
{
    try
    {
        await handler.Handle(...);
        return Results.Ok(new { success = true });
    }
    catch (Exception ex)
    {
        return Results.Ok(new { success = false, message = ex.Message });
    }
});
```

```csharp
// No CancellationToken. The client hangs up, and your database keeps working
// on a result nobody will read.
private static async Task<IResult> Handle(Guid id, BlogDbContext db)
```

## When this does not apply

- **You need model binding features minimal APIs do not have.** Complex binders, some
  filter scenarios, and certain OData or content-negotiation cases are still easier with
  controllers. Use controllers; they are not deprecated.
- **The team knows controllers and not this.** Consistency wins.
- **Very large APIs with heavy shared conventions.** Controller base classes and
  convention filters do real work at that scale. Endpoint filters cover most of it now, but
  not all.

## Where this came from

- The .NET minimal API documentation, for `TypedResults` and the endpoint filter surface.
- Reading a `Program.cs` with 34 endpoints in it, and realising the file had no natural
  point at which anyone would have stopped adding to it. Structure has to be there before
  the pressure arrives.
- RFC 9457, for the `type` field being the stable key rather than the prose. See
  [[good-rest-apis]].

## Related

- [[good-rest-apis]] — the reasoning behind the status codes above.
- [[api-design]] — the checklist to run before shipping any of this.
- [[vertical-slice]] — why each endpoint lives beside its handler.
