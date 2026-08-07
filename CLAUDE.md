# CLAUDE.md

## What this is

A personal engineering philosophy, published as a Quartz v5 site. The content is opinion
about software design, not software. There is no application to build here.

The repo practises what `content/ai/good-claude-instructions.md` argues for, so this file
is context and conventions, not encouragement.

## Structure

- `content/` — every note. This is the only directory whose content matters.
- `quartz/`, `quartz.config.yaml` — the site generator. Vendored from upstream Quartz v5.
  Do not edit files under `quartz/`; they are replaced on upgrade.
- `templates/note.md` — the note shape.
- `scripts/check-notes.mjs` — the repo's own checker.

## Conventions for content

**Filenames are lowercase kebab-case.** No spaces, no underscores, no uppercase. Never a
`#` in a filename: it is the URL fragment delimiter and breaks the link on every static
site generator. C# notes are `-csharp`, as in `beautiful-csharp.md`.

**Every rule note follows the shape in `templates/note.md`**, with all five headings:
`## Why`, `## Do this`, `## Not this`, `## When this does not apply`, and
`## Where this came from`.

`## When this does not apply` is required and must contain at least two honest cases. This
is the convention that matters most in the repo. A rule with no stated limit is dogma, and
the whole point of the collection is that it is not dogma. If you cannot name a case where
the rule is wrong, the note is not ready.

Notes exempt from that shape, because they have their own: any `index.md`, anything under
`decisions/`, `checklists/`, or `articles/til/`, and `glossary.md`. `scripts/check-notes.mjs`
encodes this list.

**Frontmatter is `title`, `tags`, `created`, `modified`.** Quartz reads `created` and
`modified`; other date field names are ignored. Status goes in the visible body line
(`*Status: seedling · Last reviewed: YYYY-MM-DD*`), not in frontmatter, because Quartz
would not render a custom field.

**`Do this` and `Not this` are code blocks, not prose.** C# unless the note is about
something else.

**Cross-link with `[[wikilinks]]`.** Link resolution is `shortest`, so `[[naming]]` finds
`content/code/naming.md` from anywhere. Every new note must be linked from at least one
other note, usually its section `index.md` — the checker fails on orphans.

## Writing style

Follow the plain-English rules the author uses everywhere: one idea per sentence, active
voice, no contractions, no em dashes, serial commas, sentence-style headings. Never trade
accuracy for simplicity; split a sentence instead of blurring it.

Do not soften a claim that is negative. "This is wrong and here is why" is the register.

## Claims and evidence

Every factual claim in a note must come from a source that was actually read. This applies
to book titles, RFC numbers, API behaviour, and vendor guidance alike. A claim attributed
to the wrong source is a defect even when the claim itself is true.

Any measured number carries the date it was measured. `content/ai/` rots faster than
anything else here, so those notes state when they were last checked.

## Commands

- Preview: `npx quartz build --serve`
- Build: `npx quartz build`
- Check notes: `node scripts/check-notes.mjs`

Run the checker before committing. It verifies wikilinks, filenames, the note shape, and
orphans.

## Deploy

Pushing to `main` triggers `.github/workflows/deploy.yml`, which publishes to GitHub Pages
at `namphuongtran.github.io/engineering-taste`. The Pages source must be set to
"GitHub Actions" in repository settings.
