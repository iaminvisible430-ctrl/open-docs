"use client";

import { useMemo, useState } from "react";
import { X, Sparkles } from "lucide-react";
import { renderLatexSafe, stripMathDelimiters } from "@/lib/editor/mathExtension";

interface EquationModalProps {
  open: boolean;
  onClose: () => void;
  onInsert: (latex: string, displayMode: boolean) => void;
}

const TEMPLATES = [
  { label: "Fraction", latex: "\\frac{a}{b}" },
  { label: "Square Root", latex: "\\sqrt{x^2 + y^2}" },
  { label: "Quadratic", latex: "x = \\frac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}" },
  { label: "Integral", latex: "\\int_{a}^{b} f(x)\\,dx" },
  { label: "Summation", latex: "\\sum_{i=1}^{n} i = \\frac{n(n+1)}{2}" },
  { label: "Limit", latex: "\\lim_{x \\to \\infty} \\left(1 + \\frac{1}{x}\\right)^x = e" },
  { label: "Matrix", latex: "\\begin{bmatrix} a & b \\\\ c & d \\end{bmatrix}" },
  { label: "Euler", latex: "e^{i\\pi} + 1 = 0" },
];

const SYMBOLS = ["\\alpha", "\\beta", "\\gamma", "\\theta", "\\pi", "\\infty", "\\pm", "\\neq", "\\leq", "\\geq", "\\times", "\\div", "\\partial", "\\nabla", "\\rightarrow", "\\in"];

export default function EquationModal({ open, onClose, onInsert }: EquationModalProps) {
  const [raw, setRaw] = useState("x = \\frac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}");
  const [displayMode, setDisplayMode] = useState(true);

  const cleanLatex = useMemo(() => stripMathDelimiters(raw), [raw]);
  const previewHtml = useMemo(() => renderLatexSafe(cleanLatex, displayMode), [cleanLatex, displayMode]);

  if (!open) return null;

  return (
    <div className="no-print fixed inset-0 z-50 flex items-center justify-center bg-zinc-900/40 p-4 backdrop-blur-[2px]">
      <div className="w-full max-w-xl overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-zinc-200 px-5 py-3.5">
          <div>
            <h3 className="text-sm font-semibold text-zinc-900">Insert Equation (LaTeX / KaTeX)</h3>
            <p className="text-[11px] text-zinc-500">
              Type or paste normal / AI-generated LaTeX (with or without <code className="rounded bg-zinc-100 px-1">$</code>, <code className="rounded bg-zinc-100 px-1">$$</code>, <code className="rounded bg-zinc-100 px-1">\[...\]</code>).
            </p>
          </div>
          <button
            onClick={onClose}
            className="rounded-md p-1 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4 p-5">
          {/* Mode toggle */}
          <div className="flex items-center justify-between">
            <div className="inline-flex rounded-lg border border-zinc-200 bg-zinc-100 p-0.5 text-xs">
              <button
                type="button"
                onClick={() => setDisplayMode(true)}
                className={`rounded-md px-3 py-1 font-medium transition ${
                  displayMode ? "bg-white text-zinc-900 shadow-sm" : "text-zinc-500 hover:text-zinc-800"
                }`}
              >
                Block (Centered)
              </button>
              <button
                type="button"
                onClick={() => setDisplayMode(false)}
                className={`rounded-md px-3 py-1 font-medium transition ${
                  !displayMode ? "bg-white text-zinc-900 shadow-sm" : "text-zinc-500 hover:text-zinc-800"
                }`}
              >
                Inline
              </button>
            </div>

            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700">
              <Sparkles className="h-3 w-3" />
              Live KaTeX preview
            </span>
          </div>

          {/* Live rendered math preview */}
          <div className="flex min-h-[88px] items-center justify-center overflow-x-auto rounded-lg border border-zinc-200 bg-zinc-50/80 px-4 py-5 text-zinc-900">
            {cleanLatex ? (
              <div dangerouslySetInnerHTML={{ __html: previewHtml }} />
            ) : (
              <span className="text-xs text-zinc-400">Your rendered equation will appear here</span>
            )}
          </div>

          {/* LaTeX input */}
          <div>
            <label className="mb-1 block text-[11px] font-medium uppercase tracking-wider text-zinc-500">
              LaTeX Source
            </label>
            <textarea
              rows={3}
              value={raw}
              onChange={(e) => setRaw(e.target.value)}
              placeholder="Paste e.g. $$\int_0^\infty e^{-x^2} dx = \frac{\sqrt{\pi}}{2}$$"
              className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 font-mono text-xs text-zinc-900 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/10"
            />
          </div>

          {/* Quick templates */}
          <div>
            <div className="mb-1.5 text-[11px] font-medium uppercase tracking-wider text-zinc-500">
              Quick Templates
            </div>
            <div className="flex flex-wrap gap-1.5">
              {TEMPLATES.map((t) => (
                <button
                  key={t.label}
                  type="button"
                  onClick={() => setRaw(t.latex)}
                  className="rounded-md border border-zinc-200 bg-white px-2.5 py-1 text-[11px] font-medium text-zinc-700 hover:border-zinc-400 hover:bg-zinc-50"
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          {/* Quick symbols */}
          <div>
            <div className="mb-1.5 text-[11px] font-medium uppercase tracking-wider text-zinc-500">
              Symbols
            </div>
            <div className="flex flex-wrap gap-1">
              {SYMBOLS.map((sym) => (
                <button
                  key={sym}
                  type="button"
                  onClick={() => setRaw((prev) => `${prev}${prev && !prev.endsWith(" ") ? " " : ""}${sym}`)}
                  className="rounded border border-zinc-200 bg-zinc-50 px-2 py-1 font-mono text-[11px] text-zinc-700 hover:bg-zinc-200"
                  title={sym}
                >
                  {sym.replace("\\", "")}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2 border-t border-zinc-200 bg-zinc-50 px-5 py-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-md border border-zinc-300 bg-white px-3.5 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-100"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={!cleanLatex}
            onClick={() => {
              onInsert(cleanLatex, displayMode);
              onClose();
            }}
            className="rounded-md bg-zinc-900 px-4 py-1.5 text-xs font-medium text-white hover:bg-zinc-800 disabled:opacity-40"
          >
            Insert Equation
          </button>
        </div>
      </div>
    </div>
  );
}
