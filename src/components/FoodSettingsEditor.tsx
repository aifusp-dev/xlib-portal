"use client";

import { useMemo, useState } from "react";
import yaml from "js-yaml";
import { Sparkles, ChefHat, Apple, Plus, Trash2, Info } from "lucide-react";
import Field from "@/components/Field";
import { stringifyYaml, type PassthroughFile } from "@/lib/studio";

type Obj = Record<string, any>;
const CFG_PATH = "xFoods/config.yml";
const inputCls = "w-full bg-black/20 border border-line rounded-lg px-3 py-2 text-xs text-ink outline-none focus:border-accent/50";
const NUTRIENTS = ["proteins", "carbs", "sugars", "vitamins"] as const;
const NUTRI_COLOR: Record<string, string> = { proteins: "#ef4444", carbs: "#f59e0b", sugars: "#ec4899", vitamins: "#22c55e" };
const NUTRI_LABEL: Record<string, string> = { proteins: "Proteínas", carbs: "Carbohidratos", sugars: "Azúcares", vitamins: "Vitaminas" };
const MC_COLORS: Record<string, string> = { "0": "#000", "1": "#00a", "2": "#0a0", "3": "#0aa", "4": "#a00", "5": "#a0a", "6": "#fa0", "7": "#aaa", "8": "#555", "9": "#55f", a: "#5f5", b: "#5ff", c: "#f55", d: "#f5f", e: "#ff5", f: "#fff" };
const colorOf = (c?: string) => MC_COLORS[(c || "").replace("&", "").toLowerCase()] || "#aaa";
const QUALITY_LABEL: Record<string, string> = { poor: "Pobre", good: "Buena", delicious: "Deliciosa", masterpiece: "Obra maestra" };
const DIFF_LABEL: Record<string, string> = { trivial: "Trivial", easy: "Fácil", normal: "Normal", hard: "Difícil", expert: "Experto" };

const load = (files: PassthroughFile[]): Obj => {
  const f = files.find((x) => x.path === CFG_PATH);
  if (!f) return {};
  try { const p = yaml.load(f.content); return p && typeof p === "object" ? (p as Obj) : {}; } catch { return {}; }
};
const save = (files: PassthroughFile[], data: Obj): PassthroughFile[] => {
  const content = stringifyYaml(data);
  return files.some((f) => f.path === CFG_PATH) ? files.map((f) => (f.path === CFG_PATH ? { ...f, content } : f)) : [...files, { path: CFG_PATH, content }];
};


/** Valores por defecto del plugin (los de xFoods/config.yml de fábrica): se muestran si el fichero del servidor no trae la sección. */
const DEFAULTS: Obj = {
  quality: { enabled: true, "default-ingredient": 0.5, step: 0.05, "stat-multiplier": { min: 0.75, max: 1.3 }, "expiry-multiplier": { min: 0.9, max: 1.3 },
    "drop-roll": { enabled: true, min: 0.3, max: 0.9 },
    states: { masterpiece: { min: 0.85, color: "&6" }, delicious: { min: 0.6, color: "&a" }, good: { min: 0.3, color: "&2" }, poor: { min: 0, color: "&7" } } },
  cooking: { enabled: true, level: { "xp-base": 60, "max-level": 20, "quality-per-level": 0.012, "fail-reduction-per-level": 0.04, "speed-per-level": 0.01 },
    "minigame-bonus": 0.08, "burn-penalty": 0.3, "failure-xp-factor": 0.3, jitter: 0.05,
    "difficulty-levels": { trivial: { xp: 4, "quality-offset": 0.1 }, easy: { xp: 7, "quality-offset": 0.05 }, normal: { xp: 10, "quality-offset": 0 }, hard: { xp: 18, "quality-offset": -0.07 }, expert: { xp: 30, "quality-offset": -0.15 } } },
  diet: { enabled: true, "half-life-minutes": 90, "per-bite-scale": 1.0, "check-interval-seconds": 60, "potion-effects": true,
    states: {
      vitamin_deficient: { "min-total": 30, max: { vitamins: 3 }, effects: ["WEAKNESS:0"] },
      junk: { min: { carbs: 40 }, max: { proteins: 5, vitamins: 5 }, effects: ["MINING_FATIGUE:0"] },
      sugar_rush: { min: { sugars: 45 }, effects: ["SPEED:0"] },
      athlete: { min: { proteins: 30, vitamins: 10 }, effects: ["STRENGTH:0"] },
      balanced: { min: { proteins: 15, carbs: 15, vitamins: 10 }, max: { sugars: 40 }, effects: ["RESISTANCE:0", "REGENERATION:0"] },
    } },
};
const merge = (base: any, over: any): any => {
  if (over === undefined) return structuredClone(base);
  if (base && over && typeof base === "object" && typeof over === "object" && !Array.isArray(base) && !Array.isArray(over)) {
    const out: Obj = structuredClone(base);
    for (const k of Object.keys(over)) out[k] = k === "states" && base[k] ? over[k] : merge(base[k], over[k]);
    return out;
  }
  return over;
};

interface Props { extraFiles: PassthroughFile[]; mutateExtra: (fn: (files: PassthroughFile[]) => PassthroughFile[]) => void; }
type Tab = "quality" | "cooking" | "diet";

export default function FoodSettingsEditor({ extraFiles, mutateExtra }: Props) {
  const [tab, setTab] = useState<Tab>("quality");
  const cfg = useMemo(() => load(extraFiles), [extraFiles]);
  const mut = (fn: (c: Obj) => void) => mutateExtra((files) => { const next = structuredClone(load(files)); fn(next); return save(files, next); });
  const sec = (k: string): Obj => merge(DEFAULTS[k], cfg[k]);
  const set = (path: string[], v: unknown) => mut((c) => {
    if (path[0] === "diet" && path[1] === "states" && !c.diet?.states) { c.diet = c.diet || {}; c.diet.states = structuredClone(DEFAULTS.diet.states); }
    let cur = c;
    for (let i = 0; i < path.length - 1; i++) { if (cur[path[i]] == null || typeof cur[path[i]] !== "object") cur[path[i]] = {}; cur = cur[path[i]]; }
    if (v === undefined) delete cur[path[path.length - 1]]; else cur[path[path.length - 1]] = v;
  });
  const num = (path: string[], cur: any, step = 0.01, min?: number, max?: number) => (
    <input type="number" step={step} min={min} max={max} value={cur ?? ""} onChange={(e) => set(path, e.target.value === "" ? undefined : parseFloat(e.target.value))} className={inputCls} />
  );
  const toggle = (label: string, path: string[], cur: any) => (
    <label className="flex items-center gap-2 cursor-pointer w-fit">
      <input type="checkbox" checked={cur !== false && !!cur} onChange={(e) => set(path, e.target.checked)} className="rounded bg-black border-line-strong" />
      <span className="text-[10px] font-bold text-ink-2 uppercase">{label}</span>
    </label>
  );

  const hasData = extraFiles.some((f) => f.path === CFG_PATH);
  const q = sec("quality"), ck = sec("cooking"), dt = sec("diet");

  // ---------- Calidad ----------
  const states: Obj = q.states || {};
  const stateList = Object.entries(states).map(([id, v]: [string, any]) => ({ id, min: Number(v.min) || 0, color: v.color })).sort((a, b) => a.min - b.min);
  const sm = q["stat-multiplier"] || { min: 0.75, max: 1.3 };
  const qualityTab = (
    <div className="space-y-8">
      <div className="flex gap-6 flex-wrap">{toggle("Calidad activada", ["quality", "enabled"], q.enabled)}</div>
      <section className="space-y-3">
        <h4 className="eyebrow">Estados de calidad</h4>
        <p className="text-[10px] text-ink-3">El jugador solo ve el estado; el número (0–1) es interno. Cada estado empieza en su «mínimo».</p>
        <div className="flex h-10 rounded-md overflow-hidden border border-line">
          {stateList.map((s, i) => {
            const end = i + 1 < stateList.length ? stateList[i + 1].min : 1;
            return <div key={s.id} style={{ width: `${Math.max(0, end - s.min) * 100}%`, background: `color-mix(in srgb, ${colorOf(s.color)} 30%, transparent)`, borderRight: "1px solid rgba(255,255,255,.1)" }} className="flex items-center justify-center text-[10px] font-black uppercase" title={`${s.id}: ${s.min} – ${end}`}><span style={{ color: colorOf(s.color) }}>{QUALITY_LABEL[s.id] || s.id}</span></div>;
          })}
        </div>
        <div className="grid grid-cols-4 gap-3">
          {stateList.map((s) => (
            <div key={s.id} className="bg-surface-0 border border-line rounded-md p-3 space-y-2" style={{ borderTopColor: colorOf(s.color), borderTopWidth: 2 }}>
              <div className="text-[10px] font-black uppercase" style={{ color: colorOf(s.color) }}>{QUALITY_LABEL[s.id] || s.id}</div>
              <Field label={`Mínimo: ${Math.round(s.min * 100)} %`}>
                <input type="range" min={0} max={1} step={0.05} value={s.min} onChange={(e) => set(["quality", "states", s.id, "min"], parseFloat(e.target.value))} className="w-full" />
              </Field>
              <Field label="Color (&x)"><input value={s.color || ""} onChange={(e) => set(["quality", "states", s.id, "color"], e.target.value)} className={inputCls} /></Field>
            </div>
          ))}
        </div>
      </section>
      <section className="grid grid-cols-2 gap-8">
        <div className="space-y-3">
          <h4 className="eyebrow">Efecto de la calidad</h4>
          <div className="bg-surface-0 border border-line rounded-md p-4 space-y-3">
            <div className="text-[9px] font-black uppercase text-ink-3">Multiplicador de hambre/saturación/efectos (peor → mejor)</div>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Peor calidad">{num(["quality", "stat-multiplier", "min"], sm.min)}</Field>
              <Field label="Mejor calidad">{num(["quality", "stat-multiplier", "max"], sm.max)}</Field>
            </div>
            <div className="text-[9px] font-black uppercase text-ink-3">Multiplicador de caducidad</div>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Peor">{num(["quality", "expiry-multiplier", "min"], q["expiry-multiplier"]?.min)}</Field>
              <Field label="Mejor">{num(["quality", "expiry-multiplier", "max"], q["expiry-multiplier"]?.max)}</Field>
            </div>
            <div className="space-y-1 pt-2">
              <div className="text-[9px] font-black uppercase text-ink-3">Ejemplo: comida de 6 de hambre</div>
              {stateList.map((s, i) => {
                const mid = (s.min + (i + 1 < stateList.length ? stateList[i + 1].min : 1)) / 2;
                const mult = (sm.min ?? 0.75) + ((sm.max ?? 1.3) - (sm.min ?? 0.75)) * mid;
                return <div key={s.id} className="flex items-center gap-2 text-[10px]"><span className="w-24 font-bold" style={{ color: colorOf(s.color) }}>{QUALITY_LABEL[s.id] || s.id}</span><div className="h-2 rounded" style={{ width: `${mult * 90}px`, background: colorOf(s.color) }} /><span className="text-ink-3">{(6 * mult).toFixed(1)}</span></div>;
              })}
            </div>
          </div>
        </div>
        <div className="space-y-3">
          <h4 className="eyebrow">Origen de la calidad</h4>
          <div className="bg-surface-0 border border-line rounded-md p-4 space-y-3">
            <Field label="Calidad asumida de un ingrediente sin calidad (vanilla)">{num(["quality", "default-ingredient"], q["default-ingredient"], 0.05, 0, 1)}</Field>
            <Field label="Redondeo (para que ítems parecidos apilen)">{num(["quality", "step"], q.step, 0.01, 0.01, 0.5)}</Field>
            {toggle("Calidad aleatoria en comida sin cocinar (drops, cosechas)", ["quality", "drop-roll", "enabled"], q["drop-roll"]?.enabled)}
            <div className="grid grid-cols-2 gap-3">
              <Field label="Mín.">{num(["quality", "drop-roll", "min"], q["drop-roll"]?.min, 0.05, 0, 1)}</Field>
              <Field label="Máx.">{num(["quality", "drop-roll", "max"], q["drop-roll"]?.max, 0.05, 0, 1)}</Field>
            </div>
          </div>
        </div>
      </section>
    </div>
  );

  // ---------- Cocina ----------
  const lv = ck.level || {};
  const xpBase = Number(lv["xp-base"] ?? 60), maxLv = Number(lv["max-level"] ?? 20);
  const xpTo = (L: number) => Math.round(xpBase * Math.pow(L - 1, 1.5));
  const qpl = Number(lv["quality-per-level"] ?? 0.012), frl = Number(lv["fail-reduction-per-level"] ?? 0.04), spl = Number(lv["speed-per-level"] ?? 0.01);
  const levels = Array.from({ length: Math.max(1, maxLv) }, (_, i) => i + 1);
  const maxXp = Math.max(1, xpTo(maxLv));
  const diffs: Obj = ck["difficulty-levels"] || {};
  const cookingTab = (
    <div className="space-y-8">
      <div className="flex gap-6">{toggle("Experiencia de cocina activada", ["cooking", "enabled"], ck.enabled)}</div>
      <section className="grid grid-cols-[1fr_440px] gap-8">
        <div className="space-y-3">
          <h4 className="eyebrow">Nivel del cocinero (por tipo de máquina)</h4>
          <div className="grid grid-cols-3 gap-3">
            <Field label="XP base">{num(["cooking", "level", "xp-base"], lv["xp-base"], 5, 1)}</Field>
            <Field label="Nivel máximo">{num(["cooking", "level", "max-level"], lv["max-level"], 1, 1, 100)}</Field>
            <Field label="Calidad por nivel">{num(["cooking", "level", "quality-per-level"], lv["quality-per-level"], 0.002)}</Field>
            <Field label="Menos fallo por nivel">{num(["cooking", "level", "fail-reduction-per-level"], lv["fail-reduction-per-level"], 0.01)}</Field>
            <Field label="Velocidad por nivel">{num(["cooking", "level", "speed-per-level"], lv["speed-per-level"], 0.005)}</Field>
          </div>
          <h4 className="eyebrow pt-2">Minijuego y fallos</h4>
          <div className="grid grid-cols-4 gap-3">
            <Field label="Bonus minijuego">{num(["cooking", "minigame-bonus"], ck["minigame-bonus"], 0.01)}</Field>
            <Field label="Penal. quemado">{num(["cooking", "burn-penalty"], ck["burn-penalty"], 0.05)}</Field>
            <Field label="XP si falla (×)">{num(["cooking", "failure-xp-factor"], ck["failure-xp-factor"], 0.05)}</Field>
            <Field label="Suerte (±)">{num(["cooking", "jitter"], ck.jitter, 0.01)}</Field>
          </div>
        </div>
        <div className="bg-surface-0 border border-line rounded-md p-5 space-y-3">
          <div className="text-[9px] font-black uppercase tracking-widest text-ink-3">Progresión por nivel</div>
          <div className="flex items-end gap-[3px] h-28 bg-black/20 rounded-md border border-line p-2">
            {levels.map((L) => <div key={L} className="flex-1 bg-orange-400/70 rounded-t" style={{ height: `${Math.max(2, (xpTo(L) / maxXp) * 100)}%` }} title={`Nivel ${L}: ${xpTo(L)} XP`} />)}
          </div>
          <p className="text-[9px] text-ink-3">XP total para llegar a cada nivel (nivel {maxLv}: {xpTo(maxLv)} XP).</p>
          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="bg-black/20 rounded p-2"><div className="text-[9px] text-ink-3 uppercase">Calidad</div><div className="text-sm font-black text-emerald-400">+{(qpl * (maxLv - 1) * 100).toFixed(0)} %</div></div>
            <div className="bg-black/20 rounded p-2"><div className="text-[9px] text-ink-3 uppercase">Menos fallo</div><div className="text-sm font-black text-sky-400">−{Math.min(80, frl * (maxLv - 1) * 100).toFixed(0)} %</div></div>
            <div className="bg-black/20 rounded p-2"><div className="text-[9px] text-ink-3 uppercase">Rapidez</div><div className="text-sm font-black text-amber-400">+{Math.min(40, spl * (maxLv - 1) * 100).toFixed(0)} %</div></div>
          </div>
          <p className="text-[9px] text-ink-3 italic">Bonificaciones acumuladas al nivel máximo.</p>
        </div>
      </section>
      <section className="space-y-3">
        <h4 className="eyebrow">Dificultad de las recetas</h4>
        <div className="grid grid-cols-5 gap-3">
          {Object.entries(diffs).map(([k, v]: [string, any]) => (
            <div key={k} className="bg-surface-0 border border-line rounded-md p-3 space-y-2">
              <div className="text-[10px] font-black uppercase text-orange-400">{DIFF_LABEL[k] || k}</div>
              <Field label="XP">{num(["cooking", "difficulty-levels", k, "xp"], v.xp, 1, 0)}</Field>
              <Field label={`Calidad ${v["quality-offset"] >= 0 ? "+" : ""}${Math.round((v["quality-offset"] || 0) * 100)} %`}>
                <input type="range" min={-0.3} max={0.3} step={0.01} value={v["quality-offset"] ?? 0} onChange={(e) => set(["cooking", "difficulty-levels", k, "quality-offset"], parseFloat(e.target.value))} className="w-full" />
              </Field>
            </div>
          ))}
        </div>
        <p className="text-[10px] text-ink-3">Cada receta de máquina elige su dificultad, nivel requerido, XP y fallo base en la pestaña de Estaciones.</p>
      </section>
    </div>
  );

  // ---------- Dieta ----------
  const dStates: Obj = dt.states || {};
  const addState = () => {
    const raw = prompt("ID del estado de dieta (ej: vegetariano):");
    if (!raw) return;
    const id = raw.trim().toLowerCase().replace(/[^a-z0-9_]/g, "_");
    if (dStates[id]) return alert("Ya existe.");
    set(["diet", "states", id], { min: { vitamins: 10 }, effects: ["REGENERATION:0"] });
  };
  const nutrientRows = (id: string, kind: "min" | "max", cur: Obj = {}) => (
    <div className="space-y-1">
      <div className="text-[9px] font-black uppercase text-ink-3">{kind === "min" ? "Mínimo requerido" : "Máximo permitido"}</div>
      {NUTRIENTS.map((n) => (
        <div key={n} className="flex items-center gap-2">
          <span className="w-20 text-[10px] font-bold" style={{ color: NUTRI_COLOR[n] }}>{NUTRI_LABEL[n]}</span>
          <input type="number" min={0} value={cur[n] ?? ""} placeholder="—" onChange={(e) => set(["diet", "states", id, kind, n], e.target.value === "" ? undefined : parseFloat(e.target.value))} className="w-20 bg-black/20 border border-line rounded px-2 py-1 text-xs text-ink outline-none" />
          {cur[n] != null && <div className="h-1.5 rounded" style={{ width: `${Math.min(100, cur[n] * 2)}px`, background: NUTRI_COLOR[n] }} />}
        </div>
      ))}
    </div>
  );
  const dietTab = (
    <div className="space-y-8">
      <div className="flex gap-6 flex-wrap">
        {toggle("Dieta activada", ["diet", "enabled"], dt.enabled)}
        {toggle("Aplicar efectos de poción (desactívalo con puente RPXHealth)", ["diet", "potion-effects"], dt["potion-effects"])}
      </div>
      <div className="grid grid-cols-4 gap-3">
        <Field label="Vida media (min online)">{num(["diet", "half-life-minutes"], dt["half-life-minutes"], 5, 1)}</Field>
        <Field label="Escala por bocado">{num(["diet", "per-bite-scale"], dt["per-bite-scale"], 0.1, 0)}</Field>
        <Field label="Comprobar cada (s)">{num(["diet", "check-interval-seconds"], dt["check-interval-seconds"], 5, 5)}</Field>
      </div>
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h4 className="eyebrow">Estados de dieta (se evalúan en orden: gana el primero que cumpla)</h4>
          <button onClick={addState} className="flex items-center gap-1 text-[10px] font-black text-blue-400 uppercase"><Plus className="w-3 h-3" /> Estado</button>
        </div>
        <div className="grid grid-cols-2 gap-4">
          {Object.entries(dStates).map(([id, s]: [string, any], idx) => (
            <div key={id} className="bg-surface-0 border border-line rounded-md p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-black uppercase text-emerald-400"><span className="text-ink-3 mr-2">{idx + 1}.</span>{id}</span>
                <button onClick={() => set(["diet", "states", id], undefined)} className="text-ink-3 hover:text-red-500"><Trash2 className="w-4 h-4" /></button>
              </div>
              <div className="grid grid-cols-2 gap-4">{nutrientRows(id, "min", s.min)}{nutrientRows(id, "max", s.max)}</div>
              <Field label="Total mínimo comido (opcional)"><input type="number" min={0} value={s["min-total"] ?? ""} placeholder="—" onChange={(e) => set(["diet", "states", id, "min-total"], e.target.value === "" ? undefined : parseFloat(e.target.value))} className={inputCls} /></Field>
              <Field label="Efectos de poción (TIPO:nivel, separados por coma)">
                <input value={(s.effects || []).join(", ")} onChange={(e) => set(["diet", "states", id, "effects"], e.target.value.split(",").map((x) => x.trim()).filter(Boolean))} className={inputCls} placeholder="STRENGTH:0, REGENERATION:0" />
              </Field>
              <div className="flex gap-1 flex-wrap">{(s.effects || []).map((e: string) => <span key={e} className="text-[9px] font-bold bg-emerald-500/10 text-emerald-300 border border-emerald-500/20 rounded px-1.5 py-0.5">{e}</span>)}</div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex gap-1 bg-surface-0 p-1 rounded-[8px] border border-line w-fit">
          <button onClick={() => setTab("quality")} className="tab" data-active={tab === "quality"}><Sparkles className="w-3.5 h-3.5 inline mr-1.5" />Calidad</button>
          <button onClick={() => setTab("cooking")} className="tab" data-active={tab === "cooking"}><ChefHat className="w-3.5 h-3.5 inline mr-1.5" />Cocina y niveles</button>
          <button onClick={() => setTab("diet")} className="tab" data-active={tab === "diet"}><Apple className="w-3.5 h-3.5 inline mr-1.5" />Dieta</button>
        </div>
        <p className="text-[9px] text-ink-3 flex items-center gap-1.5 max-w-[520px]"><Info className="w-3.5 h-3.5 shrink-0" />Al editar, xFoods/config.yml se reescribe sin sus comentarios. Si no tocas nada, sale idéntico.</p>
      </div>
      {!hasData && (
        <div className="border border-dashed border-line rounded-md p-8 text-center space-y-1">
          <p className="text-[12px] text-ink">No hay xFoods/config.yml cargado.</p>
          <p className="text-[10px] text-ink-3">Importa «Servidor a Web» (Bridge) o sube la carpeta plugins/ con xFoods. Con los valores por defecto del plugin se editarán igualmente al cambiar algo.</p>
        </div>
      )}
      {tab === "quality" && qualityTab}
      {tab === "cooking" && cookingTab}
      {tab === "diet" && dietTab}
    </div>
  );
}
