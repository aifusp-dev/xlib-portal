"use client";

import { useMemo, useState } from "react";
import { Plus, Trash2, Copy, Search, Wrench, Hammer, Gauge, ArrowRight, X, Sparkles, Swords } from "lucide-react";
import AutocompleteInput from "@/components/AutocompleteInput";
import VisualPreview from "@/components/VisualPreview";
import Field from "@/components/Field";
import { resolveItemModel } from "@/lib/itemModels";
import {
  parseIngredient, buildIngredient, shortRef, chance, DEFAULT_FORMULA, DEFAULT_DIFFICULTIES, MINIGAMES, MINIGAME_LABELS,
  colorOf, stripColor, type Formula,
} from "@/lib/workshop";
import type { StudioFile } from "@/lib/studio";

type Obj = Record<string, any>;

interface Props {
  recipes: Obj;                      // recipes.yml → clave `recipes`
  stations: Obj;                     // stations.yml → clave `stations`
  settings: Obj;                     // workshop.yml completo
  onChange: (next: Obj) => void;     // recibe el objeto `recipes` completo
  refOptions: string[];
  modelOptions: string[];
  rawFiles: StudioFile[];
  namespace: string;
}

const inputCls = "w-full bg-black/20 border border-line rounded-lg px-3 py-2 text-xs text-ink outline-none focus:border-accent/50";
const QUALITY_STATES = [
  { key: "perfecto", label: "Perfecto" }, { key: "bueno", label: "Bueno" },
  { key: "un_poco_rasgado", label: "Un poco rasgado" }, { key: "deplorable", label: "Deplorable" },
];

export default function WorkshopRecipes({ recipes, stations, settings, onChange, refOptions, modelOptions, rawFiles, namespace }: Props) {
  const [selected, setSelected] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [stationFilter, setStationFilter] = useState<string>("all");

  const stationIds = Object.keys(stations);
  const ids = Object.keys(recipes);
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return ids.filter((id) => {
      const r = recipes[id] || {};
      if (stationFilter !== "all" && r.station !== stationFilter) return false;
      return !q || id.toLowerCase().includes(q) || String(r.result || "").toLowerCase().includes(q) || String(r.properties?.display_name || "").toLowerCase().includes(q);
    });
  }, [ids, recipes, query, stationFilter]);

  const grouped = useMemo(() => {
    const g: Record<string, string[]> = {};
    for (const id of filtered) (g[recipes[id]?.station || "—"] ||= []).push(id);
    return g;
  }, [filtered, recipes]);

  const mutateRecipe = (id: string, fn: (r: Obj) => void) => {
    const next = structuredClone(recipes);
    next[id] = next[id] || {};
    fn(next[id]);
    onChange(next);
  };
  const addRecipe = () => {
    let n = 1; while (recipes[`nueva_receta_${n}`]) n++;
    const id = `nueva_receta_${n}`;
    onChange({ ...recipes, [id]: { station: stationFilter !== "all" ? stationFilter : stationIds[0] || "", result: "", amount: 1, ingredients: [], crafting_time: 0 } });
    setSelected(id);
  };
  const cloneRecipe = (id: string) => {
    let n = 1; while (recipes[`${id}_copia${n}`]) n++;
    const nid = `${id}_copia${n}`;
    onChange({ ...recipes, [nid]: structuredClone(recipes[id]) });
    setSelected(nid);
  };
  const removeRecipe = (id: string) => {
    const next = { ...recipes }; delete next[id]; onChange(next);
    if (selected === id) setSelected(null);
  };
  const renameRecipe = (id: string, to: string) => {
    const nid = to.trim().replace(/[^a-z0-9_]/gi, "_");
    if (!nid || nid === id || recipes[nid]) return;
    const next: Obj = {};
    for (const [k, v] of Object.entries(recipes)) next[k === id ? nid : k] = v;
    onChange(next);
    setSelected(nid);
  };

  const rec = selected ? recipes[selected] : null;

  return (
    <div className="grid grid-cols-[300px_1fr] gap-6 min-h-[560px]">
      {/* Lista */}
      <div className="space-y-3">
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-ink-3" />
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Buscar receta…" className={`${inputCls} pl-8`} />
          </div>
          <button onClick={addRecipe} className="bg-accent text-accent-ink rounded-md px-3 font-bold hover:opacity-90" title="Nueva receta"><Plus className="w-4 h-4" /></button>
        </div>
        <div className="flex gap-1.5 flex-wrap">
          {["all", ...stationIds].map((s) => (
            <button key={s} onClick={() => setStationFilter(s)}
              className={`text-[9px] font-black uppercase px-2 py-1 rounded-md border transition-colors ${stationFilter === s ? "bg-accent/15 text-accent border-accent/40" : "border-line text-ink-3 hover:text-ink"}`}>
              {s === "all" ? `Todas ${ids.length}` : s}
            </button>
          ))}
        </div>
        <div className="space-y-4 max-h-[70vh] overflow-y-auto pr-1">
          {Object.entries(grouped).map(([station, list]) => (
            <div key={station}>
              <div className="text-[9px] font-black uppercase tracking-widest text-ink-3 mb-1.5 flex items-center gap-1.5"><Hammer className="w-3 h-3" /> {station} <span className="text-ink-3/70">{list.length}</span></div>
              <div className="space-y-1">
                {list.map((id) => {
                  const r = recipes[id];
                  const diff = r.properties?.difficulty_level;
                  const lvl = (settings["difficulty-levels"] || DEFAULT_DIFFICULTIES)[diff];
                  return (
                    <button key={id} onClick={() => setSelected(id)}
                      className={`w-full text-left rounded-md border px-3 py-2 transition-colors ${selected === id ? "border-accent/50 bg-accent/10" : "border-line bg-black/20 hover:border-line-strong"}`}>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-bold text-ink truncate">{r.properties?.display_name ? stripColor(r.properties.display_name) : id}</span>
                        {lvl && <span className="text-[8px] font-black uppercase shrink-0" style={{ color: colorOf(lvl.label) }}>{stripColor(lvl.label)}</span>}
                      </div>
                      <div className="text-[9px] text-ink-3 truncate">{id} → {shortRef(String(r.result || "?"))} ×{r.amount ?? 1}</div>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
          {filtered.length === 0 && <p className="text-[10px] text-ink-3 italic">Ninguna receta coincide.</p>}
        </div>
      </div>

      {/* Detalle */}
      <div>
        {!rec || !selected ? (
          <div className="h-full border border-dashed border-line rounded-md flex flex-col items-center justify-center gap-2 text-ink-3">
            <Hammer className="w-7 h-7" /><p className="text-[11px]">Elige una receta o crea una nueva.</p>
          </div>
        ) : (
          <RecipeDetail
            id={selected} rec={rec} stationIds={stationIds} settings={settings} refOptions={refOptions} modelOptions={modelOptions}
            rawFiles={rawFiles} namespace={namespace}
            mutate={(fn) => mutateRecipe(selected, fn)}
            onRename={(to) => renameRecipe(selected, to)} onClone={() => cloneRecipe(selected)} onRemove={() => removeRecipe(selected)}
          />
        )}
      </div>
    </div>
  );
}

/* ───────────────────────────── Detalle ───────────────────────────── */

function RecipeDetail({ id, rec, stationIds, settings, refOptions, modelOptions, rawFiles, namespace, mutate, onRename, onClone, onRemove }: {
  id: string; rec: Obj; stationIds: string[]; settings: Obj; refOptions: string[]; modelOptions: string[]; rawFiles: StudioFile[]; namespace: string;
  mutate: (fn: (r: Obj) => void) => void; onRename: (to: string) => void; onClone: () => void; onRemove: () => void;
}) {
  const props: Obj = rec.properties || {};
  const ingredients: string[] = Array.isArray(rec.ingredients) ? rec.ingredients : [];
  const tools: string[] = Array.isArray(rec.tools) ? rec.tools : [];
  const stages: string[] = Array.isArray(rec.stages) ? rec.stages : [];
  const active = "success_base" in props;
  const isDisassembly = props.disassemble === true;

  const setProp = (k: string, v: unknown) => mutate((r) => {
    r.properties = r.properties || {};
    if (v === undefined || v === "" || (typeof v === "number" && Number.isNaN(v))) delete r.properties[k]; else r.properties[k] = v;
    if (Object.keys(r.properties).length === 0) delete r.properties;
  });
  const setList = (key: "ingredients" | "tools" | "stages", list: string[]) => mutate((r) => { if (list.length) r[key] = list; else delete r[key]; });

  const levels: Obj = settings["difficulty-levels"] || DEFAULT_DIFFICULTIES;
  const formula: Formula = { ...DEFAULT_FORMULA, ...(settings.formula || {}) };

  return (
    <div className="space-y-7">
      {/* Cabecera */}
      <div className="flex items-start justify-between gap-4 border-b border-line pb-4">
        <div className="flex-1 space-y-1">
          <div className="text-[9px] font-black uppercase tracking-widest text-ink-3">Identificador de la receta</div>
          <input defaultValue={id} key={id} onBlur={(e) => onRename(e.target.value)} className="bg-transparent text-xl font-bold text-ink outline-none border-b border-transparent focus:border-accent/50 w-full" />
        </div>
        <div className="flex gap-2">
          <button onClick={onClone} className="flex items-center gap-1.5 text-[10px] font-bold text-ink-2 border border-line rounded-md px-3 py-1.5 hover:text-ink"><Copy className="w-3.5 h-3.5" /> Clonar</button>
          <button onClick={onRemove} className="flex items-center gap-1.5 text-[10px] font-bold text-red-400 border border-red-500/30 rounded-md px-3 py-1.5 hover:bg-red-500/10"><Trash2 className="w-3.5 h-3.5" /> Borrar</button>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-4">
        <Field label="Estación">
          <select value={rec.station || ""} onChange={(e) => mutate((r) => { r.station = e.target.value; })} className={inputCls}>
            {!stationIds.includes(rec.station) && <option value={rec.station || ""}>{rec.station || "(sin estación)"}</option>}
            {stationIds.map((s) => <option key={s} value={s} className="bg-surface-1 text-ink">{s}</option>)}
          </select>
        </Field>
        <Field label="Nombre visible">
          <input value={props.display_name || ""} onChange={(e) => setProp("display_name", e.target.value)} placeholder="AK-47" className={inputCls} />
        </Field>
        <Field label="Tiempo de crafteo (s)">
          <input type="number" min={0} value={rec.crafting_time ?? 0} onChange={(e) => mutate((r) => { r.crafting_time = parseInt(e.target.value) || 0; })} className={inputCls} />
        </Field>
      </div>

      {/* Banco visual: ingredientes → resultado */}
      <section className="space-y-3">
        <SectionTitle icon={<Hammer className="w-4 h-4" />} title="Banco de trabajo" tone="text-orange-400" />
        <div className="bg-surface-0 border border-line rounded-md p-5">
          <div className="flex items-stretch gap-4 flex-wrap">
            <div className="flex-1 min-w-[320px] space-y-2">
              <div className="text-[9px] font-black uppercase tracking-widest text-ink-3">Ingredientes (se consumen)</div>
              {ingredients.map((raw, i) => {
                const ing = parseIngredient(raw);
                return (
                  <RefRow key={i} ref_={ing.ref} amount={ing.amount} options={refOptions}
                    onRef={(v) => setList("ingredients", ingredients.map((x, j) => (j === i ? buildIngredient(v, ing.amount) : x)))}
                    onAmount={(n) => setList("ingredients", ingredients.map((x, j) => (j === i ? buildIngredient(ing.ref, n) : x)))}
                    onRemove={() => setList("ingredients", ingredients.filter((_, j) => j !== i))}
                    weight={props.quality_weights?.[ing.ref]} />
                );
              })}
              <button onClick={() => setList("ingredients", [...ingredients, "minecraft:iron_ingot:1"])} className="text-[10px] font-black text-blue-400 uppercase flex items-center gap-1"><Plus className="w-3 h-3" /> Ingrediente</button>

              <div className="text-[9px] font-black uppercase tracking-widest text-ink-3 pt-3 flex items-center gap-1.5"><Wrench className="w-3 h-3" /> Herramientas (se desgastan)</div>
              {tools.map((raw, i) => {
                const t = parseIngredient(raw);
                return (
                  <RefRow key={i} ref_={t.ref} amount={t.amount} options={refOptions} tool
                    onRef={(v) => setList("tools", tools.map((x, j) => (j === i ? buildIngredient(v, t.amount) : x)))}
                    onAmount={(n) => setList("tools", tools.map((x, j) => (j === i ? buildIngredient(t.ref, n) : x)))}
                    onRemove={() => setList("tools", tools.filter((_, j) => j !== i))} />
                );
              })}
              <button onClick={() => setList("tools", [...tools, "xitems:destornillador:1"])} className="text-[10px] font-black text-blue-400 uppercase flex items-center gap-1"><Plus className="w-3 h-3" /> Herramienta</button>
            </div>

            <div className="flex items-center"><ArrowRight className="w-6 h-6 text-orange-400" /></div>

            <div className="w-[260px] space-y-2">
              <div className="text-[9px] font-black uppercase tracking-widest text-ink-3">{isDisassembly ? "Marcador de desmontaje" : "Resultado"}</div>
              <AutocompleteInput value={String(rec.result || "")} onChange={(v) => mutate((r) => { r.result = v; })} options={refOptions} placeholder="weaponmechanics:AK_47" className={inputCls} />
              <Field label="Cantidad">
                <input type="number" min={1} value={rec.amount ?? 1} onChange={(e) => mutate((r) => { r.amount = Math.max(1, parseInt(e.target.value) || 1); })} className={inputCls} />
              </Field>
              <label className="flex items-center gap-2 cursor-pointer pt-1">
                <input type="checkbox" checked={isDisassembly} onChange={(e) => setProp("disassemble", e.target.checked ? true : undefined)} />
                <span className="text-[9px] text-ink-2 uppercase font-bold">Receta de desmontaje</span>
              </label>
              {isDisassembly && (
                <Field label="Piezas que devuelve">
                  <textarea rows={4} className={inputCls} value={(props.parts || []).join("\n")}
                    onChange={(e) => setProp("parts", e.target.value.split("\n").map((s) => s.trim()).filter(Boolean))} placeholder="xitems:canon_ak47" />
                </Field>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Minijuego */}
      <section className="space-y-3">
        <SectionTitle icon={<Swords className="w-4 h-4" />} title="Fases del minijuego" tone="text-sky-400" />
        <div className="flex gap-3 items-center flex-wrap">
          {stages.map((s, i) => (
            <div key={i} className="flex items-center gap-1.5 bg-black/20 border border-line rounded-md pl-3 pr-1.5 py-1.5">
              <span className="text-[9px] font-black text-ink-3">{i + 1}</span>
              <select value={s} onChange={(e) => setList("stages", stages.map((x, j) => (j === i ? e.target.value : x)))} className="bg-transparent text-[11px] font-bold text-ink outline-none">
                {MINIGAMES.map((m) => <option key={m} value={m} className="bg-surface-1 text-ink">{m}</option>)}
              </select>
              <button onClick={() => setList("stages", stages.filter((_, j) => j !== i))} className="text-ink-3 hover:text-red-500"><X className="w-3.5 h-3.5" /></button>
            </div>
          ))}
          <button onClick={() => setList("stages", [...stages, stages[stages.length - 1] || "oscillation"])} className="text-[10px] font-black text-blue-400 uppercase flex items-center gap-1"><Plus className="w-3 h-3" /> Fase</button>
          <div className="w-[140px]">
            <Field label="Pausa entre fases (ticks)">
              <input type="number" min={0} value={rec.stage_delay ?? ""} placeholder="40" onChange={(e) => mutate((r) => { if (e.target.value === "") delete r.stage_delay; else r.stage_delay = parseInt(e.target.value) || 0; })} className={inputCls} />
            </Field>
          </div>
        </div>
        <p className="text-[9px] text-ink-3 italic">{stages.length ? stages.map((s) => MINIGAME_LABELS[s] || s).join("  →  ") : "Sin fases: usa el minijuego por defecto de la estación."}</p>
      </section>

      {/* Probabilidad */}
      <section className="space-y-3">
        <SectionTitle icon={<Gauge className="w-4 h-4" />} title="Probabilidad y fallos" tone="text-emerald-400" />
        <label className="flex items-center gap-3 cursor-pointer w-fit">
          <input type="checkbox" checked={active} onChange={(e) => setProp("success_base", e.target.checked ? 0.5 : undefined)} />
          <span className="eyebrow">Esta receta puede fallar (usa el taller)</span>
        </label>
        {active && (
          <ChanceBlock props={props} setProp={setProp} levels={levels} formula={formula} />
        )}
      </section>

      {/* Calidad */}
      {active && (
        <section className="space-y-3">
          <SectionTitle icon={<Sparkles className="w-4 h-4" />} title="Calidad del resultado" tone="text-violet-400" />
          <p className="text-[10px] text-ink-3">La calidad media de las piezas (ponderada) mueve la probabilidad y la vida del arma. Cada estado puede mostrar un modelo distinto.</p>
          <div className="grid grid-cols-4 gap-3">
            {QUALITY_STATES.map((s) => {
              const v = props.quality_variants?.[s.key]?.["item-model"] || "";
              return (
                <div key={s.key} className="bg-surface-0 border border-line rounded-md p-3 space-y-2">
                  <div className="text-[9px] font-black uppercase tracking-widest text-ink-2">{s.label}</div>
                  <VisualPreview mcPath={resolveItemModel(v, rawFiles, namespace)} rawFiles={rawFiles} namespace={namespace} />
                  <AutocompleteInput value={v} options={modelOptions} placeholder="(modelo base)" className={inputCls}
                    onChange={(val) => mutate((r) => {
                      r.properties = r.properties || {};
                      const qv = { ...(r.properties.quality_variants || {}) };
                      if (val) qv[s.key] = { ...(qv[s.key] || {}), "item-model": val }; else delete qv[s.key];
                      if (Object.keys(qv).length) r.properties.quality_variants = qv; else delete r.properties.quality_variants;
                    })} />
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}

function ChanceBlock({ props, setProp, levels, formula }: { props: Obj; setProp: (k: string, v: unknown) => void; levels: Obj; formula: Formula }) {
  const [score, setScore] = useState(0.7);
  const [toolQ, setToolQ] = useState(0.4);
  const sb = typeof props.success_base === "number" ? props.success_base : 0.5;
  const level = props.difficulty_level && levels[props.difficulty_level] ? props.difficulty_level : Object.keys(levels)[2] || "normal";
  const offset = Number(levels[level]?.offset ?? 0);
  const diff = typeof props.difficulty === "number" ? props.difficulty : 0;
  const p = (s: number) => chance(formula, sb, s, toolQ, diff, offset);
  const failures = { clean: 6, broken_part: 3, severe: 1, ...(props.failures || {}) } as Record<string, number>;
  const total = failures.clean + failures.broken_part + failures.severe || 1;
  const pct = (n: number) => Math.round(n * 100);

  return (
    <div className="grid grid-cols-2 gap-6">
      <div className="space-y-4">
        <Field label={`Probabilidad base (success_base): ${pct(sb)} %`}>
          <input type="range" min={0} max={1} step={0.05} value={sb} onChange={(e) => setProp("success_base", parseFloat(e.target.value))} className="w-full" />
        </Field>
        <Field label="Dificultad">
          <div className="flex gap-1.5 flex-wrap">
            {Object.entries(levels).map(([k, v]: [string, any]) => (
              <button key={k} onClick={() => setProp("difficulty_level", k)}
                className={`text-[10px] font-black uppercase px-3 py-1.5 rounded-md border transition ${level === k ? "bg-black/40" : "opacity-60 hover:opacity-100"}`}
                style={{ borderColor: level === k ? colorOf(v.label) : undefined, color: colorOf(v.label) }}>
                {stripColor(v.label || k)}
              </button>
            ))}
          </div>
        </Field>
        <div className="grid grid-cols-3 gap-3">
          <Field label="Desgaste herramienta"><input type="number" min={0} value={props.tool_wear ?? ""} placeholder="1" onChange={(e) => setProp("tool_wear", e.target.value === "" ? undefined : parseInt(e.target.value))} className={inputCls} /></Field>
          <Field label="XP al fabricar"><input type="number" min={0} value={props.xp ?? ""} placeholder={String(levels[level]?.xp ?? "")} onChange={(e) => setProp("xp", e.target.value === "" ? undefined : parseInt(e.target.value))} className={inputCls} /></Field>
          <Field label="Resta fija (difficulty)"><input type="number" step="0.01" value={props.difficulty ?? ""} placeholder="0" onChange={(e) => setProp("difficulty", e.target.value === "" ? undefined : parseFloat(e.target.value))} className={inputCls} /></Field>
        </div>
        <div className="space-y-2">
          <div className="text-[9px] font-bold text-ink-3 uppercase">Pesos de los fallos</div>
          {(["clean", "broken_part", "severe"] as const).map((k) => (
            <div key={k} className="grid grid-cols-[110px_1fr_36px] items-center gap-3">
              <span className="text-[10px] text-ink-2">{k === "clean" ? "Limpio" : k === "broken_part" ? "Pieza rota" : "Se pierde todo"}</span>
              <input type="range" min={0} max={10} step={1} value={failures[k]} onChange={(e) => setProp("failures", { ...failures, [k]: parseInt(e.target.value) })} />
              <span className="text-[10px] text-ink-3 text-right">{pct(failures[k] / total)}%</span>
            </div>
          ))}
        </div>
      </div>

      {/* Medidor */}
      <div className="bg-surface-0 border border-line rounded-md p-5 space-y-4">
        <div className="text-[9px] font-black uppercase tracking-widest text-ink-3">Simulador de éxito</div>
        <div className="flex items-end gap-3">
          <span className="text-5xl font-black tabular-nums" style={{ color: p(score) > 0.66 ? "#34d399" : p(score) > 0.4 ? "#fbbf24" : "#f87171" }}>{pct(p(score))}%</span>
          <span className="text-[10px] text-ink-3 pb-2">de éxito con estos valores</span>
        </div>
        <Field label={`Puntuación en el minijuego: ${pct(score)} %`}>
          <input type="range" min={0} max={1} step={0.05} value={score} onChange={(e) => setScore(parseFloat(e.target.value))} className="w-full" />
        </Field>
        <Field label={`Calidad de la herramienta: ${pct(toolQ)} %`}>
          <input type="range" min={0} max={1} step={0.05} value={toolQ} onChange={(e) => setToolQ(parseFloat(e.target.value))} className="w-full" />
        </Field>
        <ChanceCurve p={p} score={score} />
        <p className="text-[9px] text-ink-3 italic">No incluye el bonus de nivel de armero ni la calidad de las piezas, que suben la cifra real.</p>
      </div>
    </div>
  );
}

function ChanceCurve({ p, score }: { p: (s: number) => number; score: number }) {
  const W = 300, H = 90;
  const pts = Array.from({ length: 21 }, (_, i) => { const s = i / 20; return `${(s * W).toFixed(1)},${(H - p(s) * H).toFixed(1)}`; }).join(" ");
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-24 bg-black/20 rounded-md border border-line" preserveAspectRatio="none">
      {[0.25, 0.5, 0.75].map((y) => <line key={y} x1={0} x2={W} y1={H - y * H} y2={H - y * H} stroke="currentColor" className="text-line" strokeDasharray="3 3" />)}
      <polyline points={pts} fill="none" stroke="#34d399" strokeWidth={2} vectorEffect="non-scaling-stroke" />
      <line x1={score * W} x2={score * W} y1={0} y2={H} stroke="#38bdf8" strokeWidth={1.5} vectorEffect="non-scaling-stroke" />
      <circle cx={score * W} cy={H - p(score) * H} r={3.5} fill="#38bdf8" />
    </svg>
  );
}

function RefRow({ ref_, amount, options, onRef, onAmount, onRemove, tool, weight }: {
  ref_: string; amount: number; options: string[]; tool?: boolean; weight?: number;
  onRef: (v: string) => void; onAmount: (n: number) => void; onRemove: () => void;
}) {
  return (
    <div className="flex items-center gap-2">
      <div className={`w-8 h-8 rounded-md border flex items-center justify-center shrink-0 ${tool ? "border-sky-500/40 bg-sky-500/10 text-sky-400" : "border-orange-500/30 bg-orange-500/10 text-orange-400"}`}>
        {tool ? <Wrench className="w-4 h-4" /> : <span className="text-[10px] font-black">{amount}×</span>}
      </div>
      <div className="flex-1 min-w-0">
        <AutocompleteInput value={ref_} onChange={onRef} options={options} placeholder="minecraft:iron_ingot" className={inputCls} />
      </div>
      {!tool && <input type="number" min={1} value={amount} onChange={(e) => onAmount(parseInt(e.target.value) || 1)} className="w-16 bg-black/20 border border-line rounded-lg px-2 py-2 text-xs text-ink outline-none text-center" />}
      {weight !== undefined && <span className="text-[9px] text-violet-400 font-bold" title="Peso en la calidad">q×{weight}</span>}
      <button onClick={onRemove} className="text-ink-3 hover:text-red-500"><Trash2 className="w-3.5 h-3.5" /></button>
    </div>
  );
}

function SectionTitle({ icon, title, tone }: { icon: React.ReactNode; title: string; tone: string }) {
  return <div className={`section-head ${tone}`}>{icon}<h4 className="section-title">{title}</h4></div>;
}
