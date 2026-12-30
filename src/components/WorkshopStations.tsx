"use client";

import { Plus, Trash2, Hammer, Briefcase } from "lucide-react";
import Field from "@/components/Field";
import { MINIGAMES, MINIGAME_LABELS, stripColor, colorOf } from "@/lib/workshop";

type Obj = Record<string, any>;
interface Props {
  stations: Obj;                // clave `stations` de stations.yml
  recipeCount: Record<string, number>;
  onChange: (next: Obj) => void;
}

const inputCls = "w-full bg-black/20 border border-line rounded-lg px-3 py-2 text-xs text-ink outline-none focus:border-accent/50";

export default function WorkshopStations({ stations, recipeCount, onChange }: Props) {
  const ids = Object.keys(stations);
  const mutate = (id: string, fn: (s: Obj) => void) => { const next = structuredClone(stations); next[id] = next[id] || {}; fn(next[id]); onChange(next); };
  const add = () => { let n = 1; while (stations[`estacion_${n}`]) n++; onChange({ ...stations, [`estacion_${n}`]: { name: "&7Nueva estación", gui_size: 27, minigame: "oscillation" } }); };
  const remove = (id: string) => { const next = { ...stations }; delete next[id]; onChange(next); };

  return (
    <div className="space-y-5">
      <div className="flex justify-between items-center">
        <span className="text-[10px] text-ink-2 uppercase font-black tracking-widest">{ids.length} estación(es)</span>
        <button onClick={add} className="flex items-center gap-1.5 bg-accent text-accent-ink rounded-md px-3 py-1.5 text-[10px] font-black uppercase"><Plus className="w-3.5 h-3.5" /> Estación</button>
      </div>
      <div className="grid grid-cols-2 gap-5">
        {ids.map((id) => {
          const s = stations[id] || {};
          const bench = s.mode === "bench";
          return (
            <div key={id} className="bg-surface-0 border border-line-strong rounded-md overflow-hidden">
              <div className="bg-white/5 px-5 py-3 flex items-center justify-between border-b border-line">
                <div className="flex items-center gap-2 min-w-0">
                  <Hammer className="w-4 h-4 text-orange-400 shrink-0" />
                  <span className="text-[11px] font-black text-ink uppercase tracking-wide">{id}</span>
                  <span className="text-[10px] font-bold truncate" style={{ color: colorOf(s.name) }}>{stripColor(s.name || "")}</span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-[9px] font-bold text-ink-3">{recipeCount[id] || 0} receta(s)</span>
                  <button onClick={() => remove(id)} className="text-ink-3 hover:text-red-500"><Trash2 className="w-3.5 h-3.5" /></button>
                </div>
              </div>
              <div className="p-5 space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <Field label="Nombre (admite &colores)"><input value={s.name || ""} onChange={(e) => mutate(id, (x) => { x.name = e.target.value; })} className={inputCls} /></Field>
                  <Field label="Trabajo requerido">
                    <div className="relative"><Briefcase className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-ink-3" />
                      <input value={s.required_job || ""} placeholder="(cualquiera)" onChange={(e) => mutate(id, (x) => { if (e.target.value) x.required_job = e.target.value; else delete x.required_job; })} className={`${inputCls} pl-8`} />
                    </div>
                  </Field>
                  <Field label="Minijuego por defecto">
                    <select value={s.minigame || "oscillation"} onChange={(e) => mutate(id, (x) => { x.minigame = e.target.value; })} className={inputCls}>
                      {MINIGAMES.map((m) => <option key={m} value={m} className="bg-surface-1 text-ink">{MINIGAME_LABELS[m]}</option>)}
                    </select>
                  </Field>
                  <Field label="Filas del inventario">
                    <select value={s.gui_size || 27} onChange={(e) => mutate(id, (x) => { x.gui_size = parseInt(e.target.value); })} className={inputCls}>
                      {[9, 18, 27, 36, 45, 54].map((n) => <option key={n} value={n} className="bg-surface-1 text-ink">{n / 9} filas ({n})</option>)}
                    </select>
                  </Field>
                </div>

                <label className="flex items-center gap-2 cursor-pointer w-fit">
                  <input type="checkbox" checked={bench} onChange={(e) => mutate(id, (x) => { if (e.target.checked) { x.mode = "bench"; x.display = x.display || { enabled: true, scale: 0.4, pitch: 90, origin: { x: 0, y: 1.05, z: 0 }, spacing: 0.35, columns: 3, rows: 2 }; } else delete x.mode; })} />
                  <span className="text-[9px] text-ink-2 uppercase font-bold">Mesa física (los ítems se colocan encima)</span>
                </label>

                {bench && (
                  <div className="space-y-3">
                    <Field label="Mueble de ItemsAdder">
                      <input value={s.furniture || ""} placeholder="rpxgangs:arms_factory" onChange={(e) => mutate(id, (x) => { if (e.target.value) x.furniture = e.target.value; else delete x.furniture; })} className={inputCls} />
                    </Field>
                    <BenchLayout display={s.display || {}} onChange={(d) => mutate(id, (x) => { x.display = d; })} />
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/** Vista cenital de la mesa con los huecos donde se colocan los ítems (columns × rows, separados por `spacing`). */
function BenchLayout({ display, onChange }: { display: Obj; onChange: (d: Obj) => void }) {
  const cols = Math.max(1, display.columns ?? 3), rows = Math.max(1, display.rows ?? 2);
  const spacing = display.spacing ?? 0.35, scale = display.scale ?? 0.4;
  const set = (k: string, v: unknown) => onChange({ ...display, [k]: v });
  const setOrigin = (k: "x" | "y" | "z", v: number) => onChange({ ...display, origin: { x: 0, y: 1.05, z: 0, ...(display.origin || {}), [k]: v } });
  const SIZE = 180, block = SIZE / 1.5;        // 1 bloque = 120 px dentro de un lienzo de 1.5 bloques
  const ox = display.origin?.x ?? 0, oz = display.origin?.z ?? 0;
  const slots = Array.from({ length: cols * rows }, (_, i) => ({
    x: ((i % cols) - (cols - 1) / 2) * spacing + ox,
    z: (Math.floor(i / cols) - (rows - 1) / 2) * spacing + oz,
  }));
  return (
    <div className="grid grid-cols-[190px_1fr] gap-4">
      <div className="relative bg-black/30 border border-line rounded-md" style={{ width: SIZE + 10, height: SIZE + 10 }}>
        <div className="absolute border border-orange-500/40 bg-orange-500/5 rounded-sm" style={{ left: 5 + (SIZE - block) / 2, top: 5 + (SIZE - block) / 2, width: block, height: block }} title="Bloque base de la mesa" />
        {slots.map((sl, i) => (
          <div key={i} className="absolute rounded-sm bg-sky-400/70 border border-sky-200/60"
            style={{ width: Math.max(8, scale * block * 0.5), height: Math.max(8, scale * block * 0.5), left: 5 + SIZE / 2 + sl.x * block - Math.max(8, scale * block * 0.5) / 2, top: 5 + SIZE / 2 + sl.z * block - Math.max(8, scale * block * 0.5) / 2 }} />
        ))}
        <span className="absolute bottom-1 right-1.5 text-[8px] text-ink-3">frente ↓</span>
      </div>
      <div className="grid grid-cols-3 gap-2 content-start">
        <Field label="Columnas"><input type="number" min={1} max={6} value={cols} onChange={(e) => set("columns", parseInt(e.target.value) || 1)} className={inputCls} /></Field>
        <Field label="Filas"><input type="number" min={1} max={6} value={rows} onChange={(e) => set("rows", parseInt(e.target.value) || 1)} className={inputCls} /></Field>
        <Field label="Separación"><input type="number" step="0.05" min={0.1} value={spacing} onChange={(e) => set("spacing", parseFloat(e.target.value) || 0.35)} className={inputCls} /></Field>
        <Field label="Tamaño ítem"><input type="number" step="0.05" min={0.1} value={scale} onChange={(e) => set("scale", parseFloat(e.target.value) || 0.4)} className={inputCls} /></Field>
        <Field label="Origen X"><input type="number" step="0.05" value={ox} onChange={(e) => setOrigin("x", parseFloat(e.target.value) || 0)} className={inputCls} /></Field>
        <Field label="Origen Z"><input type="number" step="0.05" value={oz} onChange={(e) => setOrigin("z", parseFloat(e.target.value) || 0)} className={inputCls} /></Field>
        <Field label="Altura (Y)"><input type="number" step="0.05" value={display.origin?.y ?? 1.05} onChange={(e) => setOrigin("y", parseFloat(e.target.value) || 0)} className={inputCls} /></Field>
        <Field label="Inclinación"><select value={display.pitch ?? 90} onChange={(e) => set("pitch", parseInt(e.target.value))} className={inputCls}><option value={90} className="bg-surface-1 text-ink">Tumbado (90°)</option><option value={0} className="bg-surface-1 text-ink">De pie (0°)</option></select></Field>
        <label className="flex items-center gap-2 pt-5 cursor-pointer"><input type="checkbox" checked={display.enabled !== false} onChange={(e) => set("enabled", e.target.checked)} /><span className="text-[9px] text-ink-2 uppercase font-bold">Mostrar ítems</span></label>
      </div>
    </div>
  );
}
