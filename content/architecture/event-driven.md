---
title: Event driven
tags:
  - architecture
  - messaging
  - dotnet
created: 2026-08-07
modified: 2026-08-07
---

> An event states a fact that already happened. The moment it tells the receiver what to
> do, you have built a remote procedure call with worse error handling.

*Status: growing · Last reviewed: 2026-08-07*

## Why

Events buy you one thing: the publisher stops needing to know who cares. That is the
whole benefit, and it is a large one. Adding a new consumer becomes a change in the
consumer, not in the publisher.

You pay for it in three currencies:

- **Ordering.** Messages arrive out of order. Design for it or lose data.
- **Delivery.** At-least-once is the realistic guarantee. Every handler must be
  idempotent, which means it must be safe to run twice.
- **Debugging.** A stack trace stops at the queue. You need correlation identifiers on
  every message or you are guessing.

Only pay that price when you actually need the publisher to be ignorant of its consumers.
If there is one consumer and there will only ever be one, a method call is better. It is
synchronous, typed, and it produces a stack trace.

The naming rule is the whole discipline. `PostPublished` is a fact. `SendPostEmail` is an
instruction. Once you publish instructions, the publisher has to know that email exists,
and you have paid the queue's cost while keeping the coupling you were trying to remove.

## Do this

```csharp
// A fact. Past tense. Carries what happened, not what should happen next.
public sealed record PostPublished(
    PostId PostId,
    AuthorId AuthorId,
    Instant PublishedAt,
    // Version the contract from day one. Adding this later is a migration.
    int Version = 1);
```

```csharp
// The consumer decides what a published post means for email.
// The publisher has never heard of email.
public sealed class SendPostEmailOnPublished(
    IEmailSender email,
    NotificationDbContext db)
{
    public async Task Handle(PostPublished e, CancellationToken ct)
    {
        // Idempotent by construction: the message id is the primary key.
        // A duplicate delivery loses the race and does nothing.
        var alreadySent = await db.SentEmails
            .AnyAsync(x => x.PostId == e.PostId && x.Kind == EmailKind.PostPublished, ct);

        if (alreadySent)
            return;

        await email.SendAsync(...);

        db.SentEmails.Add(new SentEmail(e.PostId, EmailKind.PostPublished, e.PublishedAt));
        await db.SaveChangesAsync(ct);
    }
}
```

Publish inside the same transaction that wrote the fact, using an outbox table. If the
row is committed and the message is not, the two halves of your system disagree forever.

```csharp
// The outbox: one transaction, one truth.
post.PublishedAt = command.PublishedAt;
db.Outbox.Add(OutboxMessage.From(new PostPublished(post.Id, post.AuthorId, command.PublishedAt)));
await db.SaveChangesAsync(ct);   // both rows, or neither
```

## Not this

```csharp
// An instruction dressed as an event.
public record SendPostPublishedEmail(string ToAddress, string Subject, string Body);

// Now the publisher knows about email, knows the address, and knows the template.
// You have a queue in the middle of a method call, and none of the decoupling.
await bus.Publish(new SendPostPublishedEmail(author.Email, "New post", RenderBody(post)));
```

```csharp
// A handler that is not idempotent. At-least-once delivery will charge this card twice.
public async Task Handle(OrderPlaced e, CancellationToken ct)
{
    await payments.ChargeAsync(e.CustomerId, e.Amount, ct);
}
```

```csharp
// Fat event carrying a whole mutable entity.
// Every consumer now depends on your internal model, so you can never change it.
public record PostPublished(Post ThePost);
```

## When this does not apply

- **One consumer, and you know it.** Call the method. Add the queue when the second
  consumer appears, not in anticipation of it.
- **You need an answer.** Events are one way. If the caller needs a result to continue,
  that is a request, not an event. Do not build request and reply on top of a bus and
  call it decoupled.
- **Strong consistency is required.** If the invariant must hold across both writes at
  all times, eventual consistency is the wrong tool. Use one transaction.
- **No operational maturity yet.** Events without a dead-letter queue, correlation
  identifiers, and a replay story produce silent data loss. If you cannot fund that, a
  monolith with method calls is the honest choice.

## Where this came from

- The publisher-ignorance framing is standard in the messaging literature. I got the
  discipline of it from watching a system where half the events were verbs.
- One production incident where a retry charged a customer twice. The handler looked
  correct. It was not idempotent. That is the reason the idempotency point is not
  optional here.
- Related: [[good-rest-apis]] for the synchronous side of the same contract question.
