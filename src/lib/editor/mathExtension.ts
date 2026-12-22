import { Node, mergeAttributes } from "@tiptap/core";
import katex from "katex";

export function renderLatexSafe(latex: string, displayMode: boolean): string {
  const cleaned = latex.trim();
  if (!cleaned) return "";
  try {
    return katex.renderToString(cleaned, {
      displayMode,
      throwOnError: false,
      strict: false,
      trust: false,
    });
  } catch {
    return cleaned;
  }
}

export function stripMathDelimiters(raw: string): string {
  let s = raw.trim();
  if (s.startsWith("$$") && s.endsWith("$$") && s.length > 4) {
    s = s.slice(2, -2).trim();
  } else if (s.startsWith("\\[") && s.endsWith("\\]") && s.length > 4) {
    s = s.slice(2, -2).trim();
  } else if (s.startsWith("\\(") && s.endsWith("\\)") && s.length > 4) {
    s = s.slice(2, -2).trim();
  } else if (s.startsWith("$") && s.endsWith("$") && s.length > 2) {
    s = s.slice(1, -1).trim();
  }
  return s;
}

/**
 * Converts AI-generated or manually typed LaTeX delimiters inside HTML text
 * ($$...$$, \[...\], \(...\), $...$) into rendered KaTeX math nodes.
 */
export function convertDelimitersToMathHtml(html: string): string {
  let out = html;
  // Block math: $$...$$
  out = out.replace(/\$\$([\s\S]+?)\$\$/g, (_m, expr: string) => {
    const clean = expr.trim();
    const esc = clean.replace(/"/g, "&quot;");
    return `<div data-math-block="true" data-latex="${esc}" class="math-block-node">${renderLatexSafe(clean, true)}</div>`;
  });
  // Block math: \[...\]
  out = out.replace(/\\\[([\s\S]+?)\\\]/g, (_m, expr: string) => {
    const clean = expr.trim();
    const esc = clean.replace(/"/g, "&quot;");
    return `<div data-math-block="true" data-latex="${esc}" class="math-block-node">${renderLatexSafe(clean, true)}</div>`;
  });
  // Inline math: \(...\)
  out = out.replace(/\\\(([\s\S]+?)\\\)/g, (_m, expr: string) => {
    const clean = expr.trim();
    const esc = clean.replace(/"/g, "&quot;");
    return `<span data-math-inline="true" data-latex="${esc}" class="math-inline-node">${renderLatexSafe(clean, false)}</span>`;
  });
  // Inline math: $...$ (avoid matching currency like $10 and $20)
  out = out.replace(/\$([^\n$<>]+?)\$/g, (match, expr: string) => {
    const clean = expr.trim();
    if (/^\d+(\.\d+)?$/.test(clean)) return match;
    const esc = clean.replace(/"/g, "&quot;");
    return `<span data-math-inline="true" data-latex="${esc}" class="math-inline-node">${renderLatexSafe(clean, false)}</span>`;
  });
  return out;
}

export const MathBlock = Node.create({
  name: "mathBlock",
  group: "block",
  atom: true,
  selectable: true,
  draggable: true,

  addAttributes() {
    return {
      latex: {
        default: "E = mc^2",
        parseHTML: (element) => element.getAttribute("data-latex") || element.textContent || "",
        renderHTML: (attrs) => ({ "data-latex": attrs.latex }),
      },
    };
  },

  parseHTML() {
    return [{ tag: "div[data-math-block]" }];
  },

  renderHTML({ HTMLAttributes }) {
    const latex = String(HTMLAttributes["data-latex"] || "");
    return [
      "div",
      mergeAttributes(HTMLAttributes, {
        "data-math-block": "true",
        class: "math-block-node",
      }),
      latex,
    ];
  },

  addNodeView() {
    return ({ node }) => {
      const dom = document.createElement("div");
      dom.setAttribute("data-math-block", "true");
      dom.setAttribute("data-latex", node.attrs.latex || "");
      dom.className = "math-block-node";
      dom.contentEditable = "false";
      dom.innerHTML = renderLatexSafe(String(node.attrs.latex || ""), true);
      return { dom };
    };
  },
});

export const MathInline = Node.create({
  name: "mathInline",
  group: "inline",
  inline: true,
  atom: true,
  selectable: true,

  addAttributes() {
    return {
      latex: {
        default: "x^2",
        parseHTML: (element) => element.getAttribute("data-latex") || element.textContent || "",
        renderHTML: (attrs) => ({ "data-latex": attrs.latex }),
      },
    };
  },

  parseHTML() {
    return [{ tag: "span[data-math-inline]" }];
  },

  renderHTML({ HTMLAttributes }) {
    const latex = String(HTMLAttributes["data-latex"] || "");
    return [
      "span",
      mergeAttributes(HTMLAttributes, {
        "data-math-inline": "true",
        class: "math-inline-node",
      }),
      latex,
    ];
  },

  addNodeView() {
    return ({ node }) => {
      const dom = document.createElement("span");
      dom.setAttribute("data-math-inline", "true");
      dom.setAttribute("data-latex", node.attrs.latex || "");
      dom.className = "math-inline-node";
      dom.contentEditable = "false";
      dom.innerHTML = renderLatexSafe(String(node.attrs.latex || ""), false);
      return { dom };
    };
  },
});
