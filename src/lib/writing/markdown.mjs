import { unified } from "unified";
import remarkParse from "remark-parse";
import remarkGfm from "remark-gfm";
import remarkDirective from "remark-directive";
import { visit } from "unist-util-visit";

const headingSuffix = /\s+\{#([a-z][a-z0-9-]*)\}$/;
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
  return (tree) => {
    // Validate the original tree before custom block transformations discard descendants.
    visit(tree, (node) => {
      if (node.type === "html") throw new Error("Raw HTML is not supported in articles");
      if (["textDirective", "leafDirective", "containerDirective"].includes(node.type)
        && !(node.type === "containerDirective" && ["context-flow", "source-note"].includes(node.name))) {
        throw new Error("Unsupported writing block: " + node.name);
      }
    });
    const ids = new Set();
    visit(tree, (node) => {
      if (node.type === "heading") {
        const last = node.children.at(-1);
        const match = last?.type === "text" && headingSuffix.exec(last.value);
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
      if (["textDirective", "leafDirective", "containerDirective"].includes(node.type)) {
        if (node.type === "containerDirective" && node.name === "context-flow") contextFlow(node);
        else if (node.type === "containerDirective" && node.name === "source-note") sourceNote(node);
        else throw new Error("Unsupported writing block: " + node.name);
      }
    });
  };
}

export function analyzeMarkdown(markdown) {
  const processor = unified().use(remarkParse).use(remarkGfm).use(remarkDirective).use(remarkWriting);
  const original = processor.parse(markdown);
  let words = 0;
  const codes = [];
  visit(original, (node) => {
    if (node.type === "text" || node.type === "code" || node.type === "inlineCode") {
      words += (node.value.trim().match(/\S+/g) ?? []).length;
    }
    if (node.type === "code") codes.push(codeDetails(node));
  });
  const tree = processor.runSync(original);
  const sections = [];
  visit(tree, "heading", (heading) => {
    if (heading.depth === 2) sections.push({ id: heading.data.hProperties.id, label: textOf(heading) });
  });
  return { sections, codes, readingMinutes: Math.max(1, Math.ceil(words / 180)) };
}
