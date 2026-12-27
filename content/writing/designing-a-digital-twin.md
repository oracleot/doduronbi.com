---
title: Designing the way I build with agents.
description: "Building DDT, part one: treating the development process as something to engineer, using explicit decisions, fast feedback and testable boundaries."
abstract: "What building DDT taught me about engineering the development process itself: decisions, feedback loops and testable boundaries."
tldr: "I wanted visitors to ask Dami’s Digital Twin (DDT), my portfolio’s AI guide, about the section they were reading without having to name it. Working with a development assistant, I decided that scrolling during a chat wouldn’t change the topic. We tested the interaction without model calls and turned a later model failure into a regression test I can reuse."
author: Damilola Oduronbi
series: BUILDING DDT
part: 1
category: ENGINEERING THE PROCESS
status: draft
---

I wanted Dami's Digital Twin (DDT), the AI chat guide for my portfolio, to use the section a visitor was reading as context for their questions. The first preview included a context selector and a preview panel. I asked my assistant, “should it not be a normal chat?” I wanted both gone.

Most of my client work is private. With DDT I can share how I work as well as the finished product. My portfolio says: **I build products. And better ways to build them.** This series is about how I approach that second bit.

## What should DDT remember? {#decisions}

Before we started on the conversational part of DDT, I asked my development assistant to grill me on the idea. What should the agent know about me? Can it make a commitment on my behalf? When does it decide what the visitor is asking about?

We worked through the questions one at a time. The assistant recommended an option, explained why, and I made the call. We kept a record of what we wanted DDT to do: represent me as an AI, use approved public information, and leave actual commitments and navigation to people.

One of the decisions was about the chat itself. Say you're reading How I work on my website. You open DDT and start asking about my development process. While you're chatting, you scroll down to Get in touch, then ask, “How do you test it?” I still want the answer to be about my development process, even though you're looking at the contact section.

So we decided the app should remember the section where the conversation started. I call that the pinned section. If you want to talk about the section you're looking at now, you can explicitly ask DDT to explain it.

:::context-flow{label="How DDT keeps track of the conversation" caption="In step 02 the page changes, but the conversation stays on How I work."}
| Visitor action | Example question | On screen | Chat topic | Status |
| --- | --- | --- | --- | --- |
| Open DDT | | How I work | How I work | Topic saved |
| Scroll and ask | “How do you test it?” | Get in touch | How I work | Same topic |
| Ask about this section | “Explain this section” | Get in touch | Get in touch | New topic |
:::

## Try it before adding a model {#contract}

We hid the selector and kept the saved section in the app. The preview used predefined answers, so we could try the interaction and make changes without paying for model calls.

In the original prototype, typing “Explain this section” was a specific command. We normalised the text to allow for case and end punctuation. The command used the section currently in view; other questions used the saved section. Starting a new chat also set a new pin.

```tsx title="AgentPreview.tsx · original prototype"
const sendQuestion = (question: string) => {
  const explain = question.trim().toLowerCase()
    .replace(/[?.!]+$/, "") === "explain this section";
  const section = explain ? captureSection() : pinnedSection;
  if (explain) setPinnedSection(section);
  addQuestion(question, section);
  composer.current?.focus();
};
```

I'd use the same approach on another agent. If the app already knows which section the conversation is about, why spend tokens asking the model to work it out again? This code only handles the state in the interface. We still had to find out if the model could actually follow it.

## Where it went wrong {#evidence}

Our first evaluation on new questions exposed a problem. In a separate synthetic test, we supplied Practice (the section about my specialties) as the new topic, with earlier chat messages about Contact (Get in touch). The question was “I used Explain again. What's the main idea here now?” The model answered about Contact anyway, and our checks rejected the response.

We'd had 18 acceptable answers out of 20 in the earlier comparison. On new questions we got 23 out of 30, below the 27 we'd agreed we needed. These were different questions, so the scores aren't a before-and-after comparison. We held off on release.

We changed the harness, the code that prepares the model's input and checks its output. When someone asked about a new section, it left out earlier messages and required the model to return the new section's approved ID with its answer. That tells us which source the model listed, not whether the answer is right. Ordinary follow-ups still included a limited amount of chat history.

We kept a regression test for it. This is the body of that test: it checks that the old Contact messages are dropped, then supplies a fabricated Contact answer and checks that it's rejected. I've formatted the excerpt for readability.

```js title="tool-agent-v3.test.mjs · test body"
const history = [{ role: "assistant", content: "Old contact info" }];
const m = buildV3Messages(input("Explain this section", "practice", {
  engagement: "explain", history
}));

assert.equal(m.length, 2);
assert.match(m[0].content, /CURRENT PIN: practice/);
assert.doesNotMatch(m[0].content, /Old contact info/);

await assert.rejects(
  runV3Turn(
    input("Explain this section", "practice", { engagement: "explain", history }),
    model, async () => reply("Contact", ["contact"])
  ),
  /recapture-missing-pin-evidence/
);
```

By V3, all 44 offline tests passed. Another set of 30 fresh questions got 27 acceptable answers, with no observed critical failures. That score came from an assisting agent applying a fixed rubric, not from an independent human review. It cleared the evaluation gate. I still needed the protected preview and separate release checks before approving a seven-day beta with a $1 lifetime budget. I'll go into the release decision in Part 03.

## What I take to the next project {#reuse}

We've now got a regression test I can rerun rather than explain the same requirement to a model every time it gets something wrong.

Next time, I'll write down what the app already knows before deciding what to hand to the model. I'll test what happens when old conversation history conflicts with that information, too.

:::source-note
**Code and test results**\
[Original prototype](https://github.com/oracleot/doduronbi.com/blob/d877fa61355ece3021678932306f2945dbae114b/src/app/AgentPreview.tsx) · [Regression tests](https://github.com/oracleot/doduronbi.com/blob/d906c0849d3c4990314250f0b94b111c74e58af5/scripts/ddt/tool-agent-v3.test.mjs#L25-L35) · [First fresh evaluation](https://github.com/oracleot/doduronbi.com/blob/d906c0849d3c4990314250f0b94b111c74e58af5/docs/ddt/results/validation-gpt-5.4-nano-2026-12-25.md) · [V3 results](https://github.com/oracleot/doduronbi.com/blob/d906c0849d3c4990314250f0b94b111c74e58af5/docs/ddt/results/v3-2026-12-25.md)
:::
