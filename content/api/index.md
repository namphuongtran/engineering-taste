---
title: API
tags:
  - index
  - api
created: 2026-08-07
modified: 2026-08-07
---

> Your API is the only part of your system that other people cannot refactor.

Internal code is soft. You can rename it on a Tuesday. A published endpoint is hard. Once
a client depends on it, every mistake in it is permanent until you version it.

So the effort profile is inverted: think longest about the surface, and be quick about
the internals behind it.

## Notes

- [[good-rest-apis]] — what I hold an HTTP API to.

## Related

- [[api-design]] — the checklist version, for use during the work.
- [[minimal-api-examples]] — worked .NET code for the shapes described here.
