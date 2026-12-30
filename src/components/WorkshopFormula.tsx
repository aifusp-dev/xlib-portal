"use client";

import Field from "@/components/Field";
import { Plus, Trash2 } from "lucide-react";
import { chance, DEFAULT_FORMULA, DEFAULT_DIFFICULTIES, colorOf, stripColor, type Formula } from "@/lib/workshop";

type Obj = Record<string, any>;
interface Props { settings: Obj; onChange: (next: Obj) => void; }

const inputCls = "w-full bg-black/20 border border-line rounded-lg px-3 py-2 text-xs text-ink outline-none focus:border-accent/50";
const pct = (n: number) => `${Math.round(n * 100)} %`;

export default function WorkshopFormula({ settings, onChange }: Props) {
  const f: Formula = { ...DEFAULT_FORMULA, ...(settings.formula || {}) };
  const levels: Obj = settings["difficulty-levels"] || DEFAULT_DIFFICULTIES;
  const toolQ: Obj = settings["tool-quality"] || {};
  const mut = (fn: (s: Obj) => void) => { const next = structuredClone(settings); fn(next); onChange(next); };
  const setF = (k: keyof Formula, v: number) => mut((s) => { s.formula = { ...(s.formula || {}), [k]: v }; });

  const W = 420, H = 150;
  const curve = (sb: number, tq: number, offset: number) =>
    Array.from({ length: 21 }, (_, i) => { const x = i / 20; return `${(x * W).toFixed(1)},${(H - chance(f, sb, x, tq, 0, offset) * H).toFixed(1)}`; }).join(" ");
  const totalW = f["weight-base"] + f["weight-minigame"] + f["weight-tool"];

  return (
    <div className="space-y-8">
      <section className="grid grid-cols-[1fr_440px] gap-8">
        <div className="space-y-4">
          <h4 className="eyebrow">Fórmula de probabilidad</h4>
          <p className="text-[10px] text-ink-3">probabilidad = peso·base + peso·minijuego + peso·herramienta − dificultad (acotada entre mínimo y máximo).</p>
          {(["weight-base", "weight-minigame", "weight-tool"] as const).map((k) => (
            <Field key={k} label={`${k === "weight-base" ? "Peso de la probabilidad base" : k === "weight-minigame" ? "Peso del minijuego" : "Peso de la herramienta"}: ${pct(f[k])}`}>
              <input type="range" min={0} max={1} step={0.05} value={f[k]} onChange={(e) => setF(k, parseFloat(e.target.value))} className="w-full" />
            </Field>
          ))}
          {Math.abs(totalW - 1) > 0.001 && <p className="text-[10px] text-amber-400">Los pesos suman {pct(totalW)}; lo habitual es 100 % (con otra suma, el rango de la probabilidad se desplaza).</p>}
          <div className="grid grid-cols-2 gap-3">
            <Field label="Probabilidad mínima"><input type="number" step="0.01" min={0} max={1} value={f["min-chance"]} onChange={(e) => setF("min-chance", parseFloat(e.target.value) || 0)} className={inputCls} /></Field>
            <Field label="Probabilidad máxima"><input type="number" step="0.01" min={0} max={1} value={f["max-chance"]} onChange={(e) => setF("max-chance", parseFloat(e.target.value) || 0)} className={inputCls} /></Field>
          </div>
        </div>

        <div className="bg-surface-0 border border-line rounded-md p-5 space-y-3">
          <div className="text-[9px] font-black uppercase tracking-widest text-ink-3">Éxito según tu puntuación en el minijuego (base 50 %, herramienta básica 40 %)</div>
          <svg viewBox={`0 0 ${W} ${H}`} className="w-full bg-black/20 rounded-md border border-line" preserveAspectRatio="none">
            {[0.25, 0.5, 0.75].map((y) => <line key={y} x1={0} x2={W} y1={H - y * H} y2={H - y * H} stroke="currentColor" className="text-line" strokeDasharray="3 3" />)}
            {Object.entries(levels).map(([k, v]: [string, any]) => (
              <polyline key={k} points={curve(0.5, 0.4, Number(v.offset) || 0)} fill="none" stroke={colorOf(v.label)} strokeWidth={2} vectorEffect="non-scaling-stroke" />
            ))}
          </svg>
          <div className="flex gap-3 flex-wrap">
            {Object.entries(levels).map(([k, v]: [string, any]) => (
              <span key={k} className="flex items-center gap-1.5 text-[10px] font-bold" style={{ color: colorOf(v.label) }}><span className="w-3 h-0.5 rounded" style={{ background: colorOf(v.label) }} />{stripColor(v.label || k)}</span>
            ))}
          </div>
          <p className="text-[9px] text-ink-3 italic">Eje X: puntuación 0 → 100 %. Eje Y: probabilidad. Una línea por nivel de dificultad.</p>
        </div>
      </section>

      <section className="space-y-3">
        <h4 className="eyebrow">Niveles de dificultad</h4>
        <div className="grid grid-cols-5 gap-3">
          {Object.entries(levels).map(([k, v]: [string, any]) => (
            <div key={k} className="bg-surface-0 border border-line rounded-md p-3 space-y-2" style={{ borderTopColor: colorOf(v.label), borderTopWidth: 2 }}>
              <div className="text-[10px] font-black uppercase" style={{ color: colorOf(v.label) }}>{k}</div>
              <Field label="Etiqueta"><input value={v.label || ""} onChange={(e) => mut((s) => { s["difficulty-levels"] = s["difficulty-levels"] || structuredClone(DEFAULT_DIFFICULTIES); s["difficulty-levels"][k].label = e.target.value; })} className={inputCls} /></Field>
              <Field label="Offset (±)"><input type="number" step="0.005" value={v.offset ?? 0} onChange={(e) => mut((s) => { s["difficulty-levels"] = s["difficulty-levels"] || structuredClone(DEFAULT_DIFFICULTIES); s["difficulty-levels"][k].offset = parseFloat(e.target.value) || 0; })} className={inputCls} /></Field>
              <Field label="XP"><input type="number" min={0} value={v.xp ?? 0} onChange={(e) => mut((s) => { s["difficulty-levels"] = s["difficulty-levels"] || structuredClone(DEFAULT_DIFFICULTIES); s["difficulty-levels"][k].xp = parseInt(e.target.value) || 0; })} className={inputCls} /></Field>
            </div>
          ))}
        </div>
      </section>

      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h4 className="eyebrow">Calidad de las herramientas</h4>
          <button onClick={() => mut((s) => { s["tool-quality"] = { ...(s["tool-quality"] || {}), "xitems:nueva_herramienta": 0.5 }; })} className="flex items-center gap-1 text-[10px] font-black text-blue-400 uppercase"><Plus className="w-3 h-3" /> Herramienta</button>
        </div>
        <div className="grid grid-cols-2 gap-3">
          {Object.entries(toolQ).map(([ref, q]) => (
            <div key={ref} className="flex items-center gap-3 bg-surface-0 border border-line rounded-md px-4 py-3">
              <input defaultValue={ref} onBlur={(e) => { const to = e.target.value.trim(); if (to && to !== ref) mut((s) => { const n: Obj = {}; for (const [k, v] of Object.entries(s["tool-quality"])) n[k === ref ? to : k] = v; s["tool-quality"] = n; }); }} className="flex-1 bg-transparent text-xs text-ink outline-none border-b border-transparent focus:border-accent/50" />
              <input type="range" min={0} max={1} step={0.05} value={Number(q)} onChange={(e) => mut((s) => { s["tool-quality"][ref] = parseFloat(e.target.value); })} className="w-32" />
              <span className="text-[10px] font-bold text-ink-2 w-10 text-right">{pct(Number(q))}</span>
              <button onClick={() => mut((s) => { delete s["tool-quality"][ref]; })} className="text-ink-3 hover:text-red-500"><Trash2 className="w-3.5 h-3.5" /></button>
            </div>
          ))}
        </div>
        <div className="max-w-[260px]"><Field label="Calidad por defecto (herramientas no listadas)"><input type="number" step="0.05" min={0} max={1} value={settings["default-tool-quality"] ?? 0.5} onChange={(e) => mut((s) => { s["default-tool-quality"] = parseFloat(e.target.value) || 0; })} className={inputCls} /></Field></div>
      </section>
    </div>
  );
}
