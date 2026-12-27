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

Headings generate anchors automatically; add an explicit `{#stable-id}` to
preserve old URLs when a heading's wording changes. H2 headings populate the
article navigation. GFM tables, lists, blockquotes, links, inline code and
images are supported.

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
release review. To simulate a preview build locally use
`VERCEL_ENV=preview yarn build` then `VERCEL_ENV=preview yarn start`.

Part 01 is the proof of concept. Parts 02 and 03 remain on their reviewed
React pages and are preview-only until migration is approved. Do not publish
the other parts or modify the public DDT knowledge base during this experiment.

Run `yarn test:writing` before committing, then verify the exact preview on desktop
and mobile in both themes. Check the copy button, section navigation, progress,
and next article. No copy edits are required to migrate an approved article.
