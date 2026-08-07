---
title: Primitive obsession
tags:
  - anti-patterns
  - csharp
  - modelling
created: 2026-08-07
modified: 2026-08-07
---

> If `PostId` and `AuthorId` are both `int`, then the compiler thinks they are the same
> thing, and one day your code will agree with it.

*Status: growing · Last reviewed: 2026-08-07*

## Why

Every identifier, quantity, and code in your domain has rules. An email address has a
shape. A price has a currency. A post identifier is not an author identifier.

When you represent all of them as `int`, `string`, and `decimal`, you throw those rules
away at the type level and re-implement them at every call site. Then you miss one.

The bug this prevents is the argument swap:

```csharp
// Both are int. This compiles. It is wrong.
Transfer(destinationAccountId, sourceAccountId, amount);
```

No test catches this unless someone thought to write it. A distinct type catches it at
build time, every time, in every file, forever.

The second benefit is that validation happens once. If `EmailAddress` cannot be
constructed from an invalid string, then every `EmailAddress` in your system is valid.
You stop writing `if (IsValidEmail(x))` and you stop forgetting to.

C# makes this nearly free now. A `readonly record struct` allocates nothing and gives you
equality, `ToString`, and deconstruction for one line of code.

## Do this

```csharp
// One line each. No allocation. The compiler now separates them.
public readonly record struct PostId(Guid Value)
{
    public static PostId New() => new(Guid.CreateVersion7());
    public override string ToString() => Value.ToString();
}

public readonly record struct AuthorId(Guid Value);
```

```csharp
// A type that cannot hold an invalid value.
public readonly record struct EmailAddress
{
    public string Value { get; }

    private EmailAddress(string value) => Value = value;

    // The only entrance, and it is a checkpoint.
    public static Result<EmailAddress> Create(string? input)
    {
        if (string.IsNullOrWhiteSpace(input))
            return Result.Invalid("Email address is required.");
        if (!input.Contains('@'))
            return Result.Invalid($"'{input}' is not an email address.");

        return new EmailAddress(input.Trim().ToLowerInvariant());
    }
}
```

```csharp
// Money without a currency is a bug waiting for an international customer.
public readonly record struct Money(decimal Amount, Currency Currency)
{
    public static Money operator +(Money a, Money b) =>
        a.Currency == b.Currency
            ? new Money(a.Amount + b.Amount, a.Currency)
            : throw new InvalidOperationException(
                $"Cannot add {a.Currency} to {b.Currency}.");
}
```

```csharp
// The payoff. The swap no longer compiles.
public Task<Result> TransferAsync(AccountId from, AccountId to, Money amount);

// And the signature documents itself. No comment needed:
public Task<Result<Post>> PublishAsync(PostId id, AuthorId requestedBy);
```

For EF Core, register a value converter once and forget about it:

```csharp
protected override void ConfigureConventions(ModelConfigurationBuilder builder)
{
    builder.Properties<PostId>().HaveConversion<PostIdConverter>();
}
```

## Not this

```csharp
// Every identifier is interchangeable. Every one of these calls compiles.
public void Save(int postId, int authorId, int tagId) { }

Save(authorId, postId, tagId);       // wrong order, silently accepted
```

```csharp
// A string that is validated somewhere else, maybe, on some paths.
public class User
{
    public string Email { get; set; }        // is it validated? lowercase? trimmed?
    public string PhoneNumber { get; set; }  // in what format?
    public string CountryCode { get; set; }  // ISO 2 or 3? nobody knows
}

// So this appears in eleven places, and is subtly different in three of them.
if (!string.IsNullOrEmpty(user.Email) && user.Email.Contains("@")) { ... }
```

```csharp
// A decimal with no unit. Is this dollars or cents? Pre-tax or post-tax?
public decimal Price { get; set; }

// A bool pair that can express a state that cannot exist.
public bool IsDraft { get; set; }
public bool IsPublished { get; set; }        // both true is meaningless, and reachable
```

That last one is the same disease. Model it as one state, not two flags:
`PostState { Draft, Scheduled, Published }`, or better, `Instant? PublishedAt`.

## When this does not apply

- **Genuinely primitive things.** A loop counter is an `int`. A percentage in a local
  calculation is a `decimal`. Do not wrap what has no rules.
- **Boundaries you do not own.** Wire formats, database columns, and third-party SDKs
  speak in primitives. Convert at the edge, once, and use rich types inside.
- **Small scripts and one-off tools.** The wrapper costs a line and pays back over years.
  A tool with a one-week life span never reaches payback.
- **Serialisation cost.** Every wrapper needs a JSON converter, an EF converter, and
  possibly a model binder. That is real setup work. Do it once in a shared file, or the
  friction will make the team abandon the pattern.
- **Teams that have not agreed to it.** Half-applied, this is worse than not applied. If
  three of forty entities use strong identifiers, readers cannot trust either convention.

## Where this came from

- The term is from *Refactoring*, Martin Fowler, where it is listed as a code smell.
- *Domain Modeling Made Functional*, Scott Wlaschin, for the constructive version: make
  illegal states unrepresentable.
- `readonly record struct` arriving in C# 10, which took the cost from "a page of
  boilerplate" to "one line" and removed my last excuse.
- Related: [[anemic-domain-model]], [[beautiful-csharp]].
