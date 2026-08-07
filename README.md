# Engineering taste

A personal engineering philosophy, written down so I can argue with it later.

Not a style guide. A style guide tells you where the brace goes. This says which of two
working designs I would ship, and why. The examples are C# and .NET.

**Read it at [namphuongtran.github.io/engineering-taste](https://namphuongtran.github.io/engineering-taste)**,
or start at [`content/index.md`](content/index.md) here on GitHub.

## How the notes are shaped

Every rule note answers the same five questions, in the same order:

1. **Why** the rule exists.
2. **Do this**, as code.
3. **Not this**, as code.
4. **When this does not apply.**
5. **Where this came from.**

Section 4 is the one that matters. A rule with no stated limit is dogma, not taste. Any
note here that cannot name an honest case where it is wrong is a note that needs
rewriting.

Each note also carries a status: `seedling` (a first opinion), `growing` (applied more
than once and it held), or `evergreen` (I would defend it in a design review).

## What is in here

| Section | What it holds |
|---|---|
| `content/architecture/` | How I arrange a system before any of it exists. |
| `content/api/` | The contract other people have to live with. |
| `content/code/` | What good looks like inside one file. |
| `content/ai/` | Working with Claude as a real part of the toolchain. |
| `content/anti-patterns/` | The negative space. Shapes I have learned to distrust. |
| `content/decisions/` | Dated records of a trade-off, with the losing option written down. |
| `content/checklists/` | The same opinions, made usable during the work. |
| `content/examples/` | Longer worked code, where a snippet is not enough. |
| `content/articles/til/` | One dated lesson per file. |
| `content/reading/` | Where the opinions came from, and where I disagree with the source. |
| `content/glossary.md` | One word per concept, so the notes do not drift. |

## Running it locally

Requires Node 22 or later.

```sh
npm ci
npx quartz plugin install --from-config
npx quartz build --serve
```

Then open the URL it prints. Edits to `content/` reload live.

## Adding a note

1. Copy [`templates/note.md`](templates/note.md) into the right section folder.
2. Name it in lowercase kebab-case. No spaces, no underscores, no uppercase, and never a
   `#` — it is the URL fragment delimiter and breaks the link everywhere.
3. Fill in all five headings, including `## When this does not apply`.
4. Link it from at least one other note, usually the section's `index.md`.
5. Run the checker.

```sh
node scripts/check-notes.mjs
```

It verifies that every `[[wikilink]]` resolves, that filenames follow the convention, that
every rule note has all five headings, and that no note is an orphan. CI runs the same
check on every push.

## Built with

[Quartz v5](https://quartz.jzhao.xyz), for wikilinks, backlinks, graph view, and full-text
search out of the box. Deployed to GitHub Pages by
[`.github/workflows/deploy.yml`](.github/workflows/deploy.yml) on every push to `main`.

Everything under `quartz/` is vendored from upstream and should not be edited by hand.
