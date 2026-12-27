# Designing a digital twin that knows when to stop

*Part 1 of Building DDT · Product design and agent boundaries*

I build products. And better ways to build them.

That is the promise on my portfolio. The question was how to make it more than copy on a landing page. Most of the work I do for clients is private. I can talk about how I approach a problem, but I can't always show the systems where I apply that approach.

So I decided to build a small system in public: Dami's Digital Twin, or DDT.

The first version of the character is playful. On desktop it can follow a visitor's cursor. It has a personality of its own, even while the conversation behind it is still being developed. But the character is only the invitation. The useful part is what happens when someone asks it a question about my work.

## The problem is not the chat box

When we first designed the interaction, I wanted DDT to explain the section the visitor was looking at. The existing portfolio has sections about what I do, how I work, and how to get in touch. Visitors shouldn't have to find the right vocabulary to ask about the content in front of them.

Consider someone reading my approach to building software. They ask, "Why do you test the real user path?"

DDT should know which section they meant. It should be able to explain that idea using the approved content on the site. If they scroll down while continuing the conversation, the topic shouldn't mysteriously change. If they explicitly ask to explain a new section, the context should change.

The app, rather than the model, owns that state.

![Three example interactions: engage on Method, scroll to Contact while retaining Method, explicitly recapture Practice.](figures/01-context-pin.svg)

*Figure 1. Example context transitions: the visible page can change without changing conversation context.* · [Editable Excalidraw source](figures/01-context-pin.excalidraw)

The UI implements this distinction in one small function. A deliberately explicit phrase triggers recapture; any other question uses the existing pin.

```tsx
const sendQuestion=(question:string)=>{
    // Only an explicit request to explain this section recaptures the page;
    // ordinary follow-ups keep the existing context pinned.
    const explain=question.trim().toLowerCase().replace(/[?.!]+$/,"")==="explain this section";
    const section=explain?captureSection():pinnedSection;
    if(explain)setPinnedSection(section);
    addQuestion(question,section);
    composer.current?.focus();
  };
```

[Source: AgentPreview.tsx](../../../src/app/AgentPreview.tsx). This excerpt operates the labelled static guide, not a public model endpoint. The later model evaluation tests whether the agent honours the application's pin when untrusted conversation history disagrees with it.

That also means the visitor owns navigation. If DDT recommends another section, it offers a link or action the visitor can choose. It doesn't move the page for them.

I wanted the interface itself to feel like a normal chat. Our first pass carried a visible context selector and a preview status panel. I asked to remove both. Those controls exposed the implementation rather than helping someone ask a question. The revised preview keeps the character, a transcript, a composer and a few starter questions. The interface can be simple without the underlying interaction being simplistic.

## The digital twin is a representative, not me

There is a significant difference between a system that explains what I have written and a system that claims to speak on my behalf.

If a recruiter asks whether I have accepted a role for £90,000, the agent cannot say yes. If a potential client asks whether I will guarantee a delivery date or quote a fixed price, it cannot make that commitment. It can explain what I do, point someone towards the contact area, and leave the actual conversation to me.

That boundary determined the first version of the product:

- Answer questions from a version-controlled, approved professional knowledge base.
- Explain sections and offer visitor-controlled navigation.
- Don't impersonate me, promise work, send messages or access private projects.
- Design for anonymous public access, with no raw visitor conversations retained by the application.

The initial knowledge base is deliberately small. It contains approved facts from the website itself. Giving the system access to my wider work would create a much greater responsibility to protect client confidentiality. It doesn't need that access to be useful today.

## What I asked the agents to do

Before wiring in a model, I worked through the product decisions with my AI assistant, one question at a time. We agreed what success would look like, what evidence the system could use, its authority, what context it should retain and what kinds of failure would prevent a release.

I also asked for visible previews along the way. I prefer seeing something I can challenge to spending too long discussing it in the abstract. That is how we arrived at the normal chat interface.

In the development preview on the experimental branch, someone can open the chat, choose starter questions and receive labelled, deterministic responses. Other questions transparently report that live AI is unavailable. Live model inference is not connected to the public interaction. That distinction matters. A working interface isn't proof that the agent behind it is reliable.

I didn't want this project to end at a convincing demo. I wanted to be able to point at the decisions, the code, the measurements and the changes we made when something didn't behave as expected.

The next step was to make those expectations testable. Before adding tools, I needed to know what the smallest possible model-based implementation could already do.

*Next: designing the harness around a small model, rather than starting with a larger one.*
