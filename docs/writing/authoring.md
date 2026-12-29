# Writing engine

New articles can be written as Markdown in `content/writing/<slug>.md` instead
of individual React pages. The filename is the URL slug. The engine supplies
the existing article layout, metadata, index card, table of contents, estimated
reading time, reading progress, and next article from the same content.

## Start an article

```md
---
title: A better way to build
description: A short SEO description.
abstract: A sentence for the writing index.
tldr: "The question, what the article shows, and what readers can take away."
author: Damilola Oduronbi
series: BUILDING DDT
part: 4
category: ENGINEERING THE PROCESS
status: draft
---

This is a paragraph. **Bold**, *emphasis*, and [links](https://example.com)
use normal Markdown.

## A useful section {#useful-section}

- First point
- Second point
```

For a standalone article, omit both `series` and `part`.

The required `tldr` is one short paragraph (up to 450 characters), rendered
above the opening paragraph in a separate TL;DR callout. Make a concrete
promise about what the reader will learn without exaggerating the evidence.
It is distinct from the shorter index abstract; the reading estimate is
calculated from the article body.

Headings generate anchors automatically; add an explicit `{#stable-id}` to
preserve old URLs when a heading's wording changes. IDs must start with a
lowercase letter and contain only lowercase letters, digits and hyphens.
Only H2 (`##`) headings are supported in article bodies, because the title is
already an H1 and every section appears in the navigation. GFM tables, lists,
blockquotes, links and inline code are supported.

Colons in ordinary prose (for example `3:1`, `10:30am` and `:word`) are
literal; there are no inline directives. A backslash before a colon is also
valid Markdown when you want to explicitly escape it.

Use inline image syntax with the asset's actual pixel dimensions:
`![Architecture diagram](/images/example.png "width=1200 height=800")`.
Images have responsive sizing and lazy loading; invalid or missing dimensions
fail validation. Image references are not supported.

## Code blocks

Use a fenced code block with a language and optional title:

~~~md
```js title="example.js"
const answer = await runAgent(task);
```
~~~

Supported language names receive server-rendered, theme-aware syntax
highlighting. Unrecognized languages display plain text. The Copy button
always copies the original code, not the highlighted presentation.

## Custom blocks

Structured extensions are deliberately limited. The comparison block is a
responsive graphical alternative to the table and keeps the existing design.
Keep comparison cells plain text; ordinary Markdown tables support inline formatting.

```md
:::context-flow{label="Conversation context" caption="Scrolling does not change the topic."}
| Visitor action | Example question | On screen | Chat topic | Status |
| --- | --- | --- | --- | --- |
| Open chat | | How I work | How I work | Topic saved |
| Scroll | What about testing? | Get in touch | How I work | Same topic |
:::
```

Use a source note for supporting evidence:

```md
:::source-note
**References**\
[Original prototype](https://example.com)
:::
```

Raw HTML and arbitrary React/JavaScript are not allowed. Code fences are
displayed, never executed. Unknown custom blocks and invalid metadata fail
validation instead of silently rendering broken pages.

## Preview and publication

Draft articles are visible on Vercel Preview and during local development.
Published Vercel Production only lists and serves articles marked
`status: published`. Publishing requires the owner's approval and normal
release review.

**Never promote a Vercel Preview deployment to Production.** The draft gate is
evaluated during the build, and promoting an existing preview can serve its
already-generated draft pages. Production releases must use a new production
build from the approved production branch, not a promoted preview artifact.
Confirm the production deployment is built with `VERCEL_ENV=production` and
that every unpublished article URL returns 404 before declaring a release live.

To simulate a preview build locally use
`VERCEL_ENV=preview yarn build` then `VERCEL_ENV=preview yarn start`.

Part One is the only article in this release. Add future parts as new Markdown
files after owner review. A next-article card appears only when another visible
article in the same series exists. Do not modify the public DDT knowledge base
when authoring articles.

Run `yarn test:writing` before committing, then verify the exact preview on desktop
and mobile in both themes. Check the copy button, section navigation, progress,
and the next-article card when another article is available. No copy edits are
required to migrate an approved article.
