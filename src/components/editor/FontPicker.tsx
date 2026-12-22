"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Check, ChevronDown, Search, Type } from "lucide-react";
import { ALL_FONTS, BENGALI_FONTS, ENGLISH_FONTS } from "@/lib/fonts/registry";
import { ensureFontLoaded, ensureFontsLoadedBatch } from "@/lib/fonts/loader";
import { FontDefinition } from "@/types/fonts";

interface FontPickerProps {
  value: string;
  onChange: (family: string) => void;
}

type FilterTab = "all" | "bengali" | "latin" | "serif" | "display" | "monospace";

const TABS: Array<{ id: FilterTab; label: string }> = [
  { id: "all", label: "All" },
  { id: "bengali", label: "বাংলা" },
  { id: "latin", label: "English" },
  { id: "serif", label: "Serif" },
  { id: "display", label: "Display" },
  { id: "monospace", label: "Mono" },
];

export default function FontPicker({ value, onChange }: FontPickerProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [tab, setTab] = useState<FilterTab>("all");
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    if (open) {
      document.addEventListener("mousedown", handleOutside);
    }
    return () => document.removeEventListener("mousedown", handleOutside);
  }, [open]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return ALL_FONTS.filter((f) => {
      if (tab === "bengali" && f.script !== "bengali") return false;
      if (tab === "latin" && f.script !== "latin") return false;
      if ((tab === "serif" || tab === "display" || tab === "monospace") && f.category !== tab) return false;
      if (!q) return true;
      return f.label.toLowerCase().includes(q) || f.family.toLowerCase().includes(q) || f.category.includes(q);
    });
  }, [query, tab]);

  // Eagerly batch-load visible filtered fonts whenever dropdown opens or tab/search changes
  useEffect(() => {
    if (!open) return;
    const families = filtered.slice(0, 60).map((f) => f.family);
    ensureFontsLoadedBatch(families);
  }, [open, filtered]);

  function handleSelect(font: FontDefinition) {
    ensureFontLoaded(font.family);
    onChange(font.family);
    setOpen(false);
  }

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-800 shadow-sm transition hover:border-blue-400 hover:bg-slate-50"
        title="Select font family"
      >
        <Type className="h-3.5 w-3.5 text-slate-400" />
        <span
          className="max-w-[128px] truncate text-left"
          style={{ fontFamily: `'${value}', 'SolaimanLipi', 'Hind Siliguri', sans-serif` }}
        >
          {value}
        </span>
        <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
      </button>

      {open && (
        <div className="absolute left-0 top-10 z-50 w-80 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
          {/* Search */}
          <div className="border-b border-slate-100 p-2.5">
            <div className="relative">
              <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={`Search ${ENGLISH_FONTS.length} English + ${BENGALI_FONTS.length} বাংলা...`}
                className="w-full rounded-lg border border-slate-200 bg-slate-50 py-1.5 pl-8 pr-3 text-xs outline-none focus:border-blue-500 focus:bg-white"
              />
            </div>

            {/* Filter tabs */}
            <div className="mt-2 flex flex-wrap gap-1">
              {TABS.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTab(t.id)}
                  className={`rounded-md px-2 py-0.5 text-[11px] font-medium transition ${
                    tab === t.id
                      ? "bg-blue-600 text-white"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          {/* Font list with exact real typeface previews */}
          <div className="max-h-80 overflow-y-auto p-1.5">
            {filtered.length === 0 ? (
              <div className="py-8 text-center text-xs text-slate-400">No matching fonts found.</div>
            ) : (
              filtered.map((f) => {
                const active = f.family.toLowerCase() === value.toLowerCase();
                return (
                  <FontOptionRow
                    key={f.family}
                    font={f}
                    active={active}
                    onSelect={() => handleSelect(f)}
                  />
                );
              })
            )}
          </div>

          <div className="border-t border-slate-100 bg-slate-50 px-3 py-1.5 text-[11px] text-slate-500">
            Showing {filtered.length} of {ALL_FONTS.length} fonts · Live typeface previews
          </div>
        </div>
      )}
    </div>
  );
}

function FontOptionRow({
  font,
  active,
  onSelect,
}: {
  font: FontDefinition;
  active: boolean;
  onSelect: () => void;
}) {
  const rowRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const el = rowRef.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      ensureFontLoaded(font.family);
      return;
    }
    const obs = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          ensureFontLoaded(font.family);
          obs.disconnect();
        }
      },
      { rootMargin: "120px" }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [font.family]);

  const previewGlyph = font.script === "bengali" ? "অআ" : "Aa";

  return (
    <button
      ref={rowRef}
      type="button"
      onMouseEnter={() => ensureFontLoaded(font.family)}
      onClick={onSelect}
      className={`group flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left transition ${
        active ? "bg-blue-50 text-blue-700" : "hover:bg-slate-100 text-slate-800"
      }`}
    >
      <div className="flex min-w-0 items-center gap-2.5">
        <span
          style={{ fontFamily: `'${font.family}', sans-serif` }}
          className={`flex h-7 w-9 shrink-0 items-center justify-center rounded-md border text-sm font-medium ${
            active ? "border-blue-200 bg-white text-blue-700" : "border-slate-200 bg-slate-50 text-slate-700 group-hover:bg-white"
          }`}
        >
          {previewGlyph}
        </span>
        <div className="min-w-0">
          <div
            style={{ fontFamily: `'${font.family}', sans-serif` }}
            className="truncate text-[14px] leading-snug"
          >
            {font.label}
          </div>
          <div className="text-[10px] uppercase tracking-wide text-slate-400">
            {font.script === "bengali" ? `Bengali · ${font.source}` : font.category}
          </div>
        </div>
      </div>
      {active && <Check className="h-4 w-4 shrink-0 text-blue-600" />}
    </button>
  );
}
