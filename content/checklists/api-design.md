---
title: API design
tags:
  - checklists
  - api
  - http
created: 2026-08-07
modified: 2026-08-07
---

> Everything on this list is cheap now and permanent later. That is the whole reason it
> is a checklist and not a note.

*Status: growing · Last reviewed: 2026-08-07*

Use this before an endpoint has its first external consumer. After that, most of these
items become a versioning exercise.

## The contract

- [ ] Is the resource a noun and the operation a method? `POST /posts/{id}/publish` is a
      reasonable exception for a state transition. `POST /doPublishPost` is not.
- [ ] Is the version in the URL (`/v1/posts`)? Header versioning is more elegant and less
      usable. A URL can be pasted into a browser or a support ticket.
- [ ] Does every collection endpoint paginate **already**? Adding pagination later is a
      breaking change.
- [ ] Is pagination cursor-based rather than offset-based? An insert shifts an offset page
      under the client.

## Errors

- [ ] Does every failure return 4xx or 5xx, never 200 with `success: false`? A client, a
      proxy, and a dashboard all read the status code.
- [ ] Is 4xx used only when the client can fix it? This decides whether the client retries.
- [ ] Are these four distinguishable: 400 (malformed), 401 (not authenticated), 403 (not
      allowed), 404 (not there)?
- [ ] Is "exists but wrong state" a 409, not a 400?
- [ ] Does the error body have a **stable machine-readable key** that clients can branch
      on, separate from the human-readable prose?
- [ ] Does 429 include `Retry-After`?

## Safety

- [ ] Does every unsafe POST accept an idempotency key? Networks retry. Without a key, a
      retried payment is a second payment.
- [ ] Is PUT actually idempotent? Sending it twice must leave the same state.
- [ ] Can a caller tell a partial success from a full one on any bulk endpoint?
- [ ] Is there a size limit on every request body, and does exceeding it return 413?

## Data

- [ ] Are all timestamps UTC and ISO 8601, with an explicit offset?
- [ ] Does every money value carry its currency? See [[primitive-obsession]].
- [ ] Are enums closed and documented, and does the client know what to do with a value it
      has not seen?
- [ ] Is anything in this response a field you would be unable to remove later? Every
      field you emit is a promise.
- [ ] Are you leaking an internal model? A DTO that is your entity is a schema you can
      never refactor. See [[anemic-domain-model]].

## Before you ship

- [ ] Does the generated OpenAPI document list every status code the endpoint can return,
      not just the happy one?
- [ ] Can someone integrate against this using only the documentation, without reading
      your code or asking you? That is the actual test.

## When this does not apply

- **Internal endpoints with one consumer, deployed together.** Keep the status codes
  honest and skip the ceremony.
- **GraphQL and gRPC.** Both deliberately use their own status space. Do not force HTTP
  semantics onto them.
- **An existing public API.** Consistency beats correctness. A second error format is
  worse than one imperfect format. Fix it at the next major version.

## Related

- [[good-rest-apis]] — the reasoning behind each item.
- [[minimal-api-examples]] — the .NET code.
