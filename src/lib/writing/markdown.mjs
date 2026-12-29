import { unified } from "unified";
import remarkParse from "remark-parse";
import remarkGfm from "remark-gfm";
import remarkDirective from "remark-directive";
import { SKIP, visit } from "unist-util-visit";

const headingSuffix = /\s+\{#([^{}]*)\}$/;
const validHeadingId = /^[a-z][a-z0-9-]*$/;
const slugify = (value) => value.normalize("NFKD").toLowerCase()
  .replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

export const textOf = (node) => typeof node.value === "string"
  ? node.value : (node.children ?? []).map(textOf).join("");

function setData(node, name, properties) {
  node.data = { ...node.data, hName: name, hProperties: properties };
}

function contextFlow(node) {
  const { label, caption } = node.attributes ?? {};
  if (!label || !caption || Object.keys(node.attributes ?? {}).some((key) => !["label", "caption"].includes(key))
    || node.children.length !== 1 || node.children[0].type !== "table") {
    throw new Error("context-flow requires label, caption and one Markdown table");
  }
  const [headers, ...rows] = node.children[0].children.map((row) =>
    row.children.map((cell) => {
      if (cell.children.some((child) => child.type !== "text")) {
        throw new Error("context-flow cells must contain plain text");
      }
      return textOf(cell);
    })
  );
  if (headers.join("|") !== "Visitor action|Example question|On screen|Chat topic|Status"
    || !rows.length || rows.some((row) => row.length !== 5 || !row[0] || !row[2] || !row[3] || !row[4])) {
    throw new Error("context-flow table requires the documented five columns");
  }
  setData(node, "div", {
    "data-writing-block": "context-flow",
    "data-flow": JSON.stringify({ label, caption, rows }),
  });
  node.children = [];
}

function sourceNote(node) {
  if (Object.keys(node.attributes ?? {}).length || node.children.length !== 1 || node.children[0].type !== "paragraph") {
    throw new Error("source-note requires one paragraph");
  }
  setData(node, "p", { "data-writing-block": "source-note" });
  node.children = node.children[0].children;
}

export function codeDetails(node) {
  const language = (node.lang || "text").toLowerCase();
  if (!/^[a-z0-9_+-]+$/.test(language)) throw new Error("Invalid code language");
  const meta = node.meta?.trim();
  let title = language.toUpperCase() + " example";
  if (meta) {
    const match = /^title=("(?:[^"\\]|\\.)*")$/.exec(meta);
    if (!match) throw new Error('Use code fence metadata title="File name"');
    title = JSON.parse(match[1]);
    if (!title.trim()) throw new Error("Empty code title");
  }
  return { language, title, code: node.value };
}

// Shared transformation: the analyzer and the React renderer use the same grammar.
export function remarkWriting() {
  return (tree, file) => {
    // Validate the original tree before custom block transformations discard descendants.
    visit(tree, (node) => {
      if (node.type === "html") throw new Error("Raw HTML is not supported in articles");
      if (["leafDirective", "containerDirective"].includes(node.type)
        && !(node.type === "containerDirective" && ["context-flow", "source-note"].includes(node.name))) {
        throw new Error("Unsupported writing block: " + node.name);
      }
    });
    // remark-directive also recognizes ordinary colon-words, ratios and times.
    // There are no inline directives in our grammar: preserve their source as text.
    const source = file.toString();
    visit(tree, "textDirective", (node, index, parent) => {
      const { start, end } = node.position ?? {};
      if (!parent || index === undefined || start?.offset === undefined || end?.offset === undefined) {
        throw new Error("Cannot recover literal inline directive");
      }
      parent.children[index] = {
        type: "text",
        value: source.slice(start.offset, end.offset),
        position: node.position,
      };
      return SKIP;
    });
    const ids = new Set();
    visit(tree, (node) => {
      if (node.type === "heading") {
        if (node.depth !== 2) throw new Error("Article headings must use ## (H2)");
        const last = node.children.at(-1);
        const rawText = (child) => source.slice(child.position?.start.offset, child.position?.end.offset);
        // Scan all direct text fragments: directives or emphasis can split a malformed
        // suffix across AST nodes. Inline code and escaped braces remain literal.
        const hasMarker = node.children.some((child) =>
          child.type === "text" && /(?:^|\s)\{#/.test(rawText(child)));
        const match = hasMarker && last?.type === "text" && headingSuffix.exec(last.value);
        const rawMatch = hasMarker && last?.type === "text" && headingSuffix.exec(rawText(last));
        if (hasMarker && (!match || !rawMatch || rawMatch[1] !== match[1] || !validHeadingId.test(match[1]))) {
          throw new Error("Invalid explicit heading ID");
        }
        if (match) last.value = last.value.slice(0, match.index);
        const base = match ? match[1] : slugify(textOf(node)) || "section";
        let id = base;
        if (match && ids.has(id)) throw new Error("Duplicate explicit heading ID: " + id);
        let suffix = 2;
        while (ids.has(id)) id = base + "-" + suffix++;
        ids.add(id);
        node.data = { ...node.data, hProperties: { id } };
      }
      if (node.type === "code") {
        const { language, title } = codeDetails(node);
        node.data = { ...node.data, hProperties: {
          "data-code-language": language, "data-code-title": title,
        }};
      }
      if (node.type === "image") {
        const match = /^width=([1-9]\d*) height=([1-9]\d*)$/.exec(node.title ?? "");
        if (!match || !match.slice(1).every((size) => Number.isSafeInteger(Number(size)))) {
          throw new Error('Images require a title with "width=1200 height=800" (use actual dimensions)');
        }
        node.data = { ...node.data, hProperties: { width: Number(match[1]), height: Number(match[2]) } };
        node.title = null;
      }
      if (node.type === "imageReference") {
        throw new Error("Use inline Markdown images with explicit dimensions");
      }
      if (["leafDirective", "containerDirective"].includes(node.type)) {
        if (node.type === "containerDirective" && node.name === "context-flow") contextFlow(node);
        else if (node.type === "containerDirective" && node.name === "source-note") sourceNote(node);
        else throw new Error("Unsupported writing block: " + node.name);
      }
    });
  };
}

export const writingRemarkPlugins = [remarkGfm, remarkDirective, remarkWriting];

export function analyzeMarkdown(markdown) {
  const processor = unified().use(remarkParse).use(writingRemarkPlugins);
  const original = processor.parse(markdown);
  let words = 0;
  const codes = [];
  visit(original, (node) => {
    if (node.type === "text" || node.type === "code" || node.type === "inlineCode") {
      words += (node.value.trim().match(/\S+/g) ?? []).length;
    }
    if (node.type === "code") codes.push(codeDetails(node));
  });
  const tree = processor.runSync(original, markdown);
  const sections = [];
  visit(tree, "heading", (heading) => {
    if (heading.depth === 2) sections.push({ id: heading.data.hProperties.id, label: textOf(heading) });
  });
  return { sections, codes, readingMinutes: Math.max(1, Math.ceil(words / 180)) };
}
