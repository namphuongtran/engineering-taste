---
title: Before you add a dependency
tags:
  - checklists
  - dependencies
created: 2026-08-07
modified: 2026-08-07
---

> Adding a dependency takes an afternoon. Removing one takes a quarter. Price it at the
> removal.

*Status: evergreen · Last reviewed: 2026-08-07*

## The two questions that decide it

- [ ] **How much of this library will I use?** If the answer is "one function", write the
      function. A 40-line helper you own beats a package you must track forever.
- [ ] **What is the exit?** If this project is abandoned in two years, what do I do? If
      you cannot answer, you are not adding a library, you are adopting one.

Most decisions end here. The rest of the list is for the ones that do not.

## Health

- [ ] When was the last release? A package with no release in two years is either finished
      or abandoned, and those look identical from outside.
- [ ] How many people can merge a fix? One maintainer is a single point of failure, not a
      moral failing.
- [ ] Are open issues answered, even with "no"? Silence is the signal, not the count.
- [ ] How many transitive dependencies does it bring? Check the actual resolved tree, not
      the direct list.

## Risk

- [ ] What is the licence, and does it survive your distribution model?
- [ ] Does it run code at install time, or at startup?
- [ ] Does it need network access, credentials, or the filesystem at runtime?
- [ ] Does it use reflection, source generation, or runtime code emission? Those bite on
      trimming, AOT, and version upgrades.
- [ ] Is there a CVE history, and were fixes prompt?

## Fit

- [ ] Does it force a shape on your code? A logging library you call is fine. A framework
      that owns your composition root is a marriage.
- [ ] Can you wrap it behind something small so a swap touches one file? If the answer is
      no, that is a genuine reason for the wrapper this repo otherwise argues against. See
      [[repository-over-ef-core]].
- [ ] Does the standard library already do this? .NET has grown a lot. `TimeProvider`,
      `System.Text.Json`, and `HttpClientFactory` each replaced a popular package.
- [ ] Is it already in the solution under a different name? Two JSON libraries is a
      recurring, avoidable defect.

## After you decide to add it

- [ ] Pin the version. Do not take a floating range in an application.
- [ ] Record **why** in the commit message. The next person will ask, and the answer will
      not be in the code.
- [ ] Add it in its own commit, separate from the feature that needed it, so it can be
      reverted alone.

## When this does not apply

- **Your framework and platform.** ASP.NET Core, EF Core, and the BCL are not decisions
  you relitigate per feature.
- **Prototypes and spikes with a known end date.** Take everything. The cost of removal is
  zero when you delete the whole project.
- **Security and cryptography.** Here the calculus inverts completely. Never hand-roll it.
  A maintained library with a review history beats your 40 lines, always.
- **A dependency the team already uses elsewhere.** The marginal cost of the second usage
  is near zero, and consistency has value.

## Where this came from

- The `packages/` folder in the ASP.NET application this repository replaced: 35 committed
  packages, several of which had one call site, and two of which did the same job.
- `TimeProvider` shipping in .NET 8, which retired every hand-rolled `IClock` package at
  once. Platforms absorb libraries. Betting against that is usually the wrong side.
- Related: [[dependency-injection]], [[when-to-reach-for-mediatr]].
