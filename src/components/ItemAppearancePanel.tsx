"use client";

import { ArrowRight, Box, Gauge, Sparkles, GitFork } from "lucide-react";
import AutocompleteInput from "@/components/AutocompleteInput";
import VisualPreview from "@/components/VisualPreview";
import Field from "@/components/Field";
import { resolveItemModel } from "@/lib/itemModels";
import { triggerLabel } from "@/components/ItemActionsEditor";
import type { StudioFile } from "@/lib/studio";

type Obj = Record<string, any>;

interface Props {
  config: Obj;
  mutate: (fn: (cfg: Obj) => void) => void;
  rawFiles: StudioFile[];
  namespace: string;
  modelOptions: string[];
}

const inputCls = "w-full bg-black/20 border border-line rounded-lg px-3 py-2 text-xs text-ink outline-none focus:border-accent/50";

/** Estados de calidad de xLib (claves de ItemQuality.stateKey), de mejor a peor. */
const QUALITY_STATES: { key: string; label: string; tone: string }[] = [
  { key: "perfecto", label: "Perfecto", tone: "text-emerald-400" },
  { key: "bueno", label: "Bueno", tone: "text-lime-400" },
  { key: "un_poco_rasgado", label: "Un poco rasgado", tone: "text-amber-400" },
  { key: "deplorable", label: "Deplorable", tone: "text-red-400" },
];

/* ───────────── Máquina de estados derivada de las acciones ───────────── */

interface Edge { from: boolean; to: boolean; trigger: string; model?: string }
interface Machine { key: string; edges: Edge[]; initial: boolean; modelByState: Record<string, string | undefined> }

/**
 * Lee las acciones y reconstruye el grafo de estados de cada interruptor booleano: una `condition` sobre una clave +
 * un `set` de la misma clave (+ un `set-model` opcional) es una transición. Solo entiende el patrón lineal que
 * genera el editor/plantilla; lo demás se ignora (no es un validador, es una ayuda visual).
 */
export function deriveMachines(config: Obj): Machine[] {
  const actions: Obj = config.actions || {};
  const byKey = new Map<string, Edge[]>();
  for (const [trigger, steps] of Object.entries<any>(actions)) {
    if (!Array.isArray(steps)) continue;
    let cond: { key: string; equals: boolean } | null = null;
    let setTo: { key: string; value: boolean } | null = null;
    let model: string | undefined;
    for (const st of steps) {
      if (st?.condition?.key) cond = { key: st.condition.key, equals: st.condition.equals !== false };
      if (st?.set && typeof st.set.value === "boolean") setTo = { key: st.set.key, value: st.set.value };
      if (typeof st?.["set-model"] === "string") model = st["set-model"];
    }
    if (cond && setTo && cond.key === setTo.key && cond.equals !== setTo.value) {
      const list = byKey.get(cond.key) || [];
      // right-click-air y right-click-block hacen lo mismo: se funden en una sola flecha
      const same = list.find((e) => e.from === cond!.equals && e.to === setTo!.value && e.model === model);
      if (same) { if (!same.trigger.includes(triggerLabel(trigger))) same.trigger += ` / ${triggerLabel(trigger)}`; }
      else list.push({ from: cond.equals, to: setTo.value, trigger: triggerLabel(trigger), model });
      byKey.set(cond.key, list);
    }
  }
  return [...byKey.entries()].map(([key, edges]) => {
    const initial = config["initial-state"]?.[key] === true;
    const modelByState: Record<string, string | undefined> = {};
    for (const e of edges) if (e.model) modelByState[String(e.to)] = e.model;
    // el estado inicial usa el item-model base si ninguna transición lo fija
    if (modelByState[String(initial)] === undefined) modelByState[String(initial)] = config["item-model"];
    return { key, edges, initial, modelByState };
  });
}

export default function ItemAppearancePanel({ config, mutate, rawFiles, namespace, modelOptions }: Props) {
  const machines = deriveMachines(config);
  const preview = (model?: string) => resolveItemModel(model, rawFiles, namespace);
  const quality: Obj | undefined = config.quality;
  const variants: Obj = quality?.variants || {};

  const setTop = (key: string, v: unknown) =>
    mutate((c) => { if (v === undefined || v === "" || v === 0 || (typeof v === "number" && Number.isNaN(v))) delete c[key]; else c[key] = v; });

  const setVariant = (state: string, field: "item-model" | "custom-model-data", v: string | number | undefined) =>
    mutate((c) => {
      c.quality = c.quality || { min: 0, max: 1, variants: {} };
      c.quality.variants = c.quality.variants || {};
      const cur = { ...(c.quality.variants[state] || {}) };
      if (v === undefined || v === "" || (typeof v === "number" && Number.isNaN(v))) delete cur[field]; else cur[field] = v;
      if (Object.keys(cur).length === 0) delete c.quality.variants[state]; else c.quality.variants[state] = cur;
    });

  return (
    <div className="space-y-8">
      {/* Apariencia base */}
      <section className="space-y-3">
        <div className="section-head text-violet-400"><Box /><h4 className="section-title">Apariencia (item-model)</h4></div>
        <p className="hint -mt-4">
          Modelo del resourcepack con el que nace el ítem (componente <code>item_model</code>). Es independiente del custom-model-data de arriba y
          es lo que cambian los pasos «Cambiar modelo» de las acciones.
        </p>
        <div className="flex gap-5 items-start">
          <div className="flex-1">
            <Field label="item-model (namespace:id)">
              <AutocompleteInput
                value={String(config["item-model"] || "")}
                onChange={(v) => setTop("item-model", v)}
                options={modelOptions}
                placeholder="xworkshop:paraguas_cerrado"
                className={inputCls}
              />
            </Field>
          </div>
          <VisualPreview mcPath={preview(config["item-model"])} rawFiles={rawFiles} namespace={namespace} />
        </div>
      </section>

      {/* Máquina de estados */}
      {machines.length > 0 && (
        <section className="space-y-3">
          <div className="section-head text-pink-400"><GitFork /><h4 className="section-title">Estados del ítem</h4></div>
          <p className="hint -mt-4">Reconstruido a partir de las acciones: así cambia el ítem según lo que haga el jugador.</p>
          {machines.map((m) => (
            <div key={m.key} className="bg-surface-0 border border-line rounded-md p-5 space-y-3">
              <div className="text-[10px] font-black uppercase tracking-widest text-ink-2">
                Interruptor <code className="text-pink-400 normal-case">{m.key}</code>
              </div>
              <div className="flex items-stretch gap-3 flex-wrap">
                {[false, true].map((value, idx) => (
                  <div key={String(value)} className="flex items-center gap-3">
                    {idx === 1 && (
                      <div className="flex flex-col gap-2 items-center justify-center min-w-[140px]">
                        {m.edges.filter((e) => !e.from && e.to).map((e, i) => (
                          <EdgeLabel key={i} text={e.trigger} dir="right" />
                        ))}
                        {m.edges.filter((e) => e.from && !e.to).map((e, i) => (
                          <EdgeLabel key={i} text={e.trigger} dir="left" />
                        ))}
                      </div>
                    )}
                    <StateCard
                      title={`${m.key} = ${value}`}
                      initial={m.initial === value}
                      model={m.modelByState[String(value)]}
                      preview={<VisualPreview mcPath={preview(m.modelByState[String(value)])} rawFiles={rawFiles} namespace={namespace} />}
                    />
                  </div>
                ))}
              </div>
            </div>
          ))}
        </section>
      )}

      {/* Durabilidad */}
      <section className="space-y-3">
        <div className="section-head text-orange-400"><Gauge /><h4 className="section-title">Durabilidad como herramienta</h4></div>
        <p className="hint -mt-4">Usos antes de romperse cuando una receta lo consume como herramienta (0 = sin desgaste). Se muestra como barra de durabilidad.</p>
        <div className="max-w-[200px]">
          <input type="number" min={0} value={config["tool-durability"] ?? 0}
            onChange={(e) => setTop("tool-durability", parseInt(e.target.value) || 0)} className={inputCls} />
        </div>
      </section>

      {/* Calidad */}
      <section className="space-y-3">
        <div className="section-head text-emerald-400"><Sparkles /><h4 className="section-title">Calidad y aspecto por estado</h4></div>
        <p className="hint -mt-4">
          Con calidad activa, cada unidad nace con una calidad 0–1 y lleva el modelo de su estado (Perfecto → Deplorable). Los estados sin modelo
          usan la apariencia base.
        </p>
        <label className="flex items-center gap-3 cursor-pointer w-fit">
          <input type="checkbox" checked={!!quality}
            onChange={(e) => mutate((c) => { if (e.target.checked) c.quality = { min: 0, max: 1, variants: {} }; else delete c.quality; })} />
          <span className="eyebrow">Este ítem tiene calidad</span>
        </label>

        {quality && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4 max-w-[420px]">
              <Field label="Calidad mínima (0–1)">
                <input type="number" min={0} max={1} step="0.05" value={quality.min ?? 0}
                  onChange={(e) => mutate((c) => { c.quality.min = parseFloat(e.target.value) || 0; })} className={inputCls} />
              </Field>
              <Field label="Calidad máxima (0–1)">
                <input type="number" min={0} max={1} step="0.05" value={quality.max ?? 1}
                  onChange={(e) => mutate((c) => { c.quality.max = parseFloat(e.target.value) || 0; })} className={inputCls} />
              </Field>
            </div>
            <div className="grid grid-cols-2 gap-4">
              {QUALITY_STATES.map((s) => {
                const v = variants[s.key] || {};
                return (
                  <div key={s.key} className="bg-surface-0 border border-line rounded-md p-4 flex gap-4">
                    <VisualPreview mcPath={preview(v["item-model"] ?? config["item-model"])} rawFiles={rawFiles} namespace={namespace} />
                    <div className="flex-1 space-y-2 min-w-0">
                      <div className={`text-[10px] font-black uppercase tracking-widest ${s.tone}`}>{s.label}</div>
                      <Field label="item-model">
                        <AutocompleteInput value={String(v["item-model"] || "")} onChange={(val) => setVariant(s.key, "item-model", val)}
                          options={modelOptions} placeholder="(base)" className={inputCls} />
                      </Field>
                      <Field label="custom-model-data">
                        <input type="number" value={v["custom-model-data"] ?? ""} placeholder="—"
                          onChange={(e) => setVariant(s.key, "custom-model-data", e.target.value === "" ? undefined : parseInt(e.target.value))} className={inputCls} />
                      </Field>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}

function EdgeLabel({ text, dir }: { text: string; dir: "left" | "right" }) {
  return (
    <div className="flex flex-col items-center gap-0.5">
      <span className="text-[9px] font-bold text-ink-2 text-center max-w-[170px] leading-tight">{text}</span>
      <ArrowRight className={`w-5 h-5 text-pink-400 ${dir === "left" ? "rotate-180" : ""}`} />
    </div>
  );
}

function StateCard({ title, initial, model, preview }: { title: string; initial: boolean; model?: string; preview: React.ReactNode }) {
  return (
    <div className={`rounded-md border p-3 space-y-2 ${initial ? "border-pink-500/50 bg-pink-500/5" : "border-line bg-black/20"}`}>
      <div className="flex items-center justify-between gap-2">
        <code className="text-[10px] font-bold text-ink">{title}</code>
        {initial && <span className="text-[8px] font-black uppercase text-pink-400 bg-pink-500/10 px-1.5 py-0.5 rounded">inicial</span>}
      </div>
      {preview}
      <div className="text-[9px] text-ink-3 break-all max-w-[128px]">{model || "sin modelo"}</div>
    </div>
  );
}
