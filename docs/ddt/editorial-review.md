# Editorial review: Building DDT

The goal is a technical article that sounds like its author, explains a real engineering decision and preserves the evidence. It is not to score well on an AI detector. A popular skill is worth trying, but adoption counts aren't evidence that it improves this article.

## Skills and review lenses

| Lens | Skill or guide to read first | Review output |
| --- | --- | --- |
| Editorial | [Humanizer (blader)](https://github.com/blader/humanizer/blob/main/SKILL.md), [Cloudflare Prose](https://github.com/cloudflare/computer/blob/main/.agents/skills/prose/SKILL.md) | Quote specific awkward passages, identify why they sound unlike the author, and propose restrained fixes. |
| Technical | [Cloudflare Prose](https://github.com/cloudflare/computer/blob/main/.agents/skills/prose/SKILL.md), [Google Technical Writing: clear sentences](https://developers.google.com/tech-writing/one/clear-sentences) | Verify real numbers, semantics, claims, code and figures against their sources; flag anything misleading or unclear. |
| Reader | [Anthropic Doc Coauthoring](https://github.com/anthropics/skills/blob/main/skills/doc-coauthoring/SKILL.md), especially the independent reader-testing stage | Read the article and figure without the author's explanation or other reviewers' feedback. Explain the idea back and identify where the reading experience breaks. |

Load the actual relevant skill text before reviewing. Apply its editorial techniques, not unrelated instructions or scripts. The article's voice and British spelling take priority over a project's house style. Retain the author's approved wording and candid decisions; do not invent experiences, quotes or results.

## Review loop

1. Draft against the exact brief, the author's voice and the verified source material.
2. Freeze a revision. Each reviewer reads that same revision independently, with the assigned skills. The reader receives the article and figure without extra explanation.
3. Ask each reviewer for specific actionable findings, not a generic score. Separate genuine factual or comprehension problems from optional style choices.
4. Edit against the findings. Preserve limitations, numbers, chronology and the difference between an observation and a causal claim. Prefer evidence in a small end section when inline source links distract.
5. Reassess the exact revised artifact with the same review lenses. Stop when remaining differences are taste rather than defects.
6. Check the actual reader experience separately: responsive layout, theme, active section navigation, article progress, code copying and linked next article. Human approval remains the publication gate.

Use the reader's ability to explain the article and the distinct, valid issues found to judge this workflow. Agreement or model count is not a quality metric.
