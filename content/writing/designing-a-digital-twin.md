---
title: "From a playful idea to a tested interaction"
description: "Building DDT, part one: how a playful character became a proactive portfolio assistant, with design decisions and testable behaviour."
abstract: "How I worked with a coding agent to turn a cursor-following character into a tested, proactive portfolio interaction."
tldr: "I built Dami’s Digital Twin (DDT) so visitors could ask questions about me and my work without reading my entire portfolio. A character that followed the cursor gave me an idea: let it offer help when someone spends time on a section. Here’s how I worked with an agent to turn that idea into a tested interaction."
author: Damilola Oduronbi
series: BUILDING DDT
part: 1
category: ENGINEERING THE PROCESS
status: published
---

## Why I built DDT {#why-ddt}

I don’t expect everyone who visits my portfolio to read it from top to bottom. A recruiter might want to know how I use AI to build software. A potential client might care more about how I approach a project. They could find those answers on the site, but many of us have become used to asking AI for quick answers. I wanted to give visitors that option too.

That’s why I built Dami’s Digital Twin (DDT), an AI guide that lives on my portfolio as a small character. The first thing I wanted it to do was answer questions about me and my work using the information already on the site. I have other ideas for DDT, but I wanted to get this part right first.

## From following the cursor to offering help {#proactive-help}

I didn’t start out with a proactive assistant in mind. I just wanted the little DDT character to follow the cursor around the site and get visitors’ attention. Then I realised that the same interaction could do something more useful: offer to explain a section where the visitor was spending time.

When should DDT actually approach someone, and what should happen if they don’t want help? Before implementing that idea, I asked my coding agent to grill me on it. It asked one question at a time and offered a recommendation I could accept or challenge.

We settled on 45 seconds on the same section with the tab in the foreground. On desktop, DDT uses the section under the cursor; on mobile, it uses the section occupying the largest visible area below the sticky header. If the visitor moves to another section before the timer runs out, the wait starts again. Time spent on a section doesn’t tell us whether they’re reading or need help, which is why DDT asks rather than assuming.

DDT’s offer had to be easy to ignore as well as easy to accept. DDT stops and shows a small bubble that names the section, with Yes and No buttons. If the visitor moves to another section, DDT retreats. Choosing No leaves the chat closed and pauses new offers for five minutes. DDT also never offers the same section twice in one visit, so after the pause it waits for another 45 seconds on a section it hasn’t offered yet. Visitors can also turn proactive help off for future visits.

Suppose DDT offers to explain how I work. If the visitor accepts, the chat opens with a question about that section and DDT answers it. If they then want to know how to contact me, they can ask in the same conversation. DDT can draw on the Contact section even if the visitor stays where they are. Visitors who open the chat directly can start with their own question too.

## Testing the interaction without a model {#testing-without-model}

Before evaluating answers in this new interaction, we needed to test when DDT would approach or retreat. We built a prototype with predefined answers based on my portfolio, so we could try it in the browser without making a single model call.

We turned the 45-second rule into an automated test. The function that decides whether DDT should offer help, `advanceCompanion`, takes a timestamp, so a test can advance time without waiting. We checked for no offer one millisecond before the deadline and an offer at exactly 45 seconds. Another test checked that changing sections restarts the timer and that switching back to the tab starts a fresh 45-second wait.

```js title="companion.test.mjs · timing test excerpt"
const tick = (state, section, now, active = true) => advanceCompanion(state, { section, now, active });

let state = tick(companionState(), "practice", 0);
state = tick(state, "practice", DWELL_MS - 1);
assert.equal(state.offer, null);
state = tick(state, "practice", DWELL_MS);
assert.equal(state.offer, "practice");
```

`DWELL_MS` is 45,000 milliseconds.

Those tests could tell me whether DDT followed the timing rules, but they couldn’t tell me how the interaction felt to use. I tried the prototype on desktop and on a real mobile device, and it worked well on both.

## Better ways to build {#better-ways}

Before implementing this interaction, I worked with my coding agent to agree on how DDT should behave. That’s part of what I mean when I say, ‘I build products. And better ways to build them.’ We recorded those decisions as rules the agent could implement and test.

The prototype still used predefined answers. In Part Two, I’ll show how DDT connects to a live model and what information it sends to answer a visitor’s question. I’ll also explain how I evaluated those answers and tested whether changes to DDT’s harness (the instructions and tools around the model) improved them.
