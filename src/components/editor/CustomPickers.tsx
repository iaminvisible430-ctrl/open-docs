"use client";

import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown, Minus, Plus } from "lucide-react";

const FONT_SIZE_PRESETS = [8, 9, 10, 11, 12, 13, 14, 15, 16, 18, 20, 22, 24, 28, 32, 36, 48, 64, 72];

export function FontSizePicker({ value, onChange }: { value: number; onChange: (px: number) => void }) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(String(value));
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => setDraft(String(value)), [value]);

  useEffect(() => {
    function outside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    if (open) document.addEventListener("mousedown", outside);
    return () => document.removeEventListener("mousedown", outside);
  }, [open]);

  function commit(raw: string) {
    const n = parseInt(raw, 10);
    if (!Number.isNaN(n)) {
      const clamped = Math.max(8, Math.min(96, n));
      onChange(clamped);
      setDraft(String(clamped));
    } else {
      setDraft(String(value));
    }
  }

  return (
    <div ref={ref} className="relative flex h-7 items-center rounded-md border border-zinc-200 bg-white">
      <button
        type="button"
        onClick={() => onChange(Math.max(8, value - 1))}
        className="flex h-full w-6 items-center justify-center rounded-l-md text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900"
        title="Decrease font size"
      >
        <Minus className="h-3 w-3" />
      </button>

      <input
        value={draft}
        onFocus={() => setOpen(true)}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={() => commit(draft)}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            commit(draft);
            setOpen(false);
          }
        }}
        className="h-full w-9 border-x border-zinc-200 bg-transparent text-center text-xs font-medium text-zinc-800 outline-none"
        title="Custom font size (px)"
      />

      <button
        type="button"
        onClick={() => onChange(Math.min(96, value + 1))}
        className="flex h-full w-6 items-center justify-center rounded-r-md text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900"
        title="Increase font size"
      >
        <Plus className="h-3 w-3" />
      </button>

      {open && (
        <div className="absolute left-0 top-9 z-50 max-h-64 w-24 overflow-y-auto rounded-lg border border-zinc-200 bg-white p-1 shadow-xl">
          {FONT_SIZE_PRESETS.map((sz) => (
            <button
              key={sz}
              type="button"
              onMouseDown={(e) => {
                e.preventDefault();
                onChange(sz);
                setOpen(false);
              }}
              className={`flex w-full items-center justify-between rounded px-2 py-1 text-xs ${
                sz === value ? "bg-zinc-100 font-semibold text-zinc-900" : "text-zinc-700 hover:bg-zinc-50"
              }`}
            >
              <span>{sz}</span>
              {sz === value && <Check className="h-3 w-3 text-blue-600" />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

const SPACING_PRESETS = [
  { label: "Single", value: 1.15 },
  { label: "Compact", value: 1.35 },
  { label: "Normal", value: 1.5 },
  { label: "Comfortable", value: 1.65 },
  { label: "Double", value: 2.0 },
];

export function LineHeightPicker({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  const [open, setOpen] = useState(false);
  const [custom, setCustom] = useState(String(value));
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => setCustom(String(value)), [value]);

  useEffect(() => {
    function outside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    if (open) document.addEventListener("mousedown", outside);
    return () => document.removeEventListener("mousedown", outside);
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex h-7 items-center gap-1 rounded-md border border-zinc-200 bg-white px-2 text-xs font-medium text-zinc-700 hover:bg-zinc-50"
        title="Line spacing"
      >
        <span>{value.toFixed(2).replace(/\.00$/, "")}×</span>
        <ChevronDown className="h-3 w-3 text-zinc-400" />
      </button>

      {open && (
        <div className="absolute left-0 top-9 z-50 w-44 rounded-lg border border-zinc-200 bg-white p-1.5 shadow-xl">
          {SPACING_PRESETS.map((p) => (
            <button
              key={p.value}
              type="button"
              onClick={() => {
                onChange(p.value);
                setOpen(false);
              }}
              className={`flex w-full items-center justify-between rounded px-2 py-1.5 text-xs ${
                Math.abs(value - p.value) < 0.01
                  ? "bg-zinc-100 font-semibold text-zinc-900"
                  : "text-zinc-700 hover:bg-zinc-50"
              }`}
            >
              <span>{p.label}</span>
              <span className="text-zinc-400">{p.value}</span>
            </button>
          ))}
          <div className="mt-1.5 border-t border-zinc-100 pt-1.5">
            <label className="mb-1 block px-1 text-[10px] font-medium uppercase tracking-wider text-zinc-400">
              Custom
            </label>
            <div className="flex gap-1">
              <input
                type="number"
                step="0.05"
                min="1"
                max="3"
                value={custom}
                onChange={(e) => setCustom(e.target.value)}
                className="w-full rounded border border-zinc-200 px-2 py-1 text-xs outline-none focus:border-blue-600"
              />
              <button
                type="button"
                onClick={() => {
                  const n = parseFloat(custom);
                  if (!Number.isNaN(n)) onChange(Math.max(1, Math.min(3, n)));
                  setOpen(false);
                }}
                className="rounded bg-zinc-900 px-2 text-[11px] font-medium text-white"
              >
                Set
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export interface CustomPageDimensions {
  name: string;
  widthMm: number;
  heightMm: number;
  marginMm: number;
}

const PAGE_PRESETS: Array<{ name: string; widthMm: number; heightMm: number }> = [
  { name: "A4", widthMm: 210, heightMm: 297 },
  { name: "Letter", widthMm: 216, heightMm: 279 },
  { name: "Legal", widthMm: 216, heightMm: 356 },
  { name: "Executive", widthMm: 184, heightMm: 267 },
  { name: "A5", widthMm: 148, heightMm: 210 },
];

export function PageSetupPicker({
  value,
  onChange,
}: {
  value: CustomPageDimensions;
  onChange: (next: CustomPageDimensions) => void;
}) {
  const [open, setOpen] = useState(false);
  const [w, setW] = useState(String(value.widthMm));
  const [h, setH] = useState(String(value.heightMm));
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setW(String(value.widthMm));
    setH(String(value.heightMm));
  }, [value.widthMm, value.heightMm]);

  useEffect(() => {
    function outside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    if (open) document.addEventListener("mousedown", outside);
    return () => document.removeEventListener("mousedown", outside);
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex h-7 items-center gap-1 rounded-md border border-zinc-200 bg-white px-2.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50"
        title="Page size & margins"
      >
        <span>{value.name}</span>
        <ChevronDown className="h-3 w-3 text-zinc-400" />
      </button>

      {open && (
        <div className="absolute right-0 top-9 z-50 w-60 rounded-xl border border-zinc-200 bg-white p-3 shadow-xl">
          <div className="mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
            Paper Size
          </div>
          <div className="space-y-0.5">
            {PAGE_PRESETS.map((p) => (
              <button
                key={p.name}
                type="button"
                onClick={() => {
                  onChange({ ...value, name: p.name, widthMm: p.widthMm, heightMm: p.heightMm });
                  setOpen(false);
                }}
                className={`flex w-full items-center justify-between rounded-md px-2 py-1.5 text-xs ${
                  value.name === p.name ? "bg-zinc-100 font-semibold text-zinc-900" : "text-zinc-700 hover:bg-zinc-50"
                }`}
              >
                <span>{p.name}</span>
                <span className="text-[11px] text-zinc-400">
                  {p.widthMm} × {p.heightMm} mm
                </span>
              </button>
            ))}
          </div>

          <div className="mt-3 border-t border-zinc-100 pt-2.5">
            <div className="mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
              Custom Dimensions (mm)
            </div>
            <div className="flex items-center gap-1.5">
              <input
                type="number"
                min={100}
                max={450}
                value={w}
                onChange={(e) => setW(e.target.value)}
                className="w-full rounded border border-zinc-200 px-2 py-1 text-xs outline-none focus:border-blue-600"
                placeholder="W"
              />
              <span className="text-xs text-zinc-400">×</span>
              <input
                type="number"
                min={100}
                max={600}
                value={h}
                onChange={(e) => setH(e.target.value)}
                className="w-full rounded border border-zinc-200 px-2 py-1 text-xs outline-none focus:border-blue-600"
                placeholder="H"
              />
              <button
                type="button"
                onClick={() => {
                  const widthMm = Math.max(100, Math.min(450, parseInt(w, 10) || 210));
                  const heightMm = Math.max(100, Math.min(600, parseInt(h, 10) || 297));
                  onChange({ ...value, name: "Custom", widthMm, heightMm });
                  setOpen(false);
                }}
                className="rounded bg-zinc-900 px-2.5 py-1 text-[11px] font-medium text-white"
              >
                OK
              </button>
            </div>
          </div>

          <div className="mt-3 border-t border-zinc-100 pt-2.5">
            <div className="mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
              Margins
            </div>
            <div className="grid grid-cols-3 gap-1">
              {[
                { label: "Narrow", mm: 12 },
                { label: "Normal", mm: 22 },
                { label: "Wide", mm: 32 },
              ].map((m) => (
                <button
                  key={m.label}
                  type="button"
                  onClick={() => onChange({ ...value, marginMm: m.mm })}
                  className={`rounded py-1 text-[11px] font-medium ${
                    value.marginMm === m.mm ? "bg-zinc-900 text-white" : "bg-zinc-100 text-zinc-600 hover:bg-zinc-200"
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
