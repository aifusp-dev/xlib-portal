"use client";

import { Drumstick, Droplets, Clock, Zap, HeartPulse, Layers } from "lucide-react";
import { stripFormat, firstColor } from "@/lib/foodModels";

type Obj = Record<string, any>;
const NUTRI: [string, string, string][] = [["proteins", "Proteínas", "#ef4444"], ["carbs", "Carbohidratos", "#f59e0b"], ["sugars", "Azúcares", "#ec4899"], ["vitamins", "Vitaminas", "#22c55e"]];
const Q_STATES: [string, string, string, number][] = [["poor", "Pobre", "#aaa", 0], ["good", "Buena", "#00aa00", 0.3], ["delicious", "Deliciosa", "#55ff55", 0.6], ["masterpiece", "Obra maestra", "#ffaa00", 0.85]];

/** Resumen visual de una comida: nombre, hambre en muslos, saturación, nutrición, efectos, caducidad y calidad. */
export default function FoodHero({ config, quality }: { config: Obj; quality?: Obj }) {
  const s: Obj = config.stats || {};
  const consumable = s.consumable ?? true;
  const hunger = Number(s["food-level"] || 0), sat = Number(s.saturation || 0);
  const nut: Obj = config.nutrition || {};
  const maxNut = Math.max(10, ...NUTRI.map(([k]) => Number(nut[k] || 0)));
  const potions: any[] = config.effects?.potion?.["on-eat"] || [];
  const expiry = Number(s["expiry-minutes"] || 0);
  const color = firstColor(config["display-name"]);
  const lore: string[] = Array.isArray(config.lore) ? config.lore : [];
  const sm = quality?.["stat-multiplier"] || { min: 0.75, max: 1.3 };
  const qOn = quality?.enabled !== false && config.quality?.enabled !== false;
  const states = quality?.states ? Object.entries<any>(quality.states).map(([id, v]) => ({ id, min: Number(v.min) || 0, color: v.color })).sort((a, b) => a.min - b.min) : null;
  const mult = (min: number, next: number) => (sm.min ?? 0.75) + ((sm.max ?? 1.3) - (sm.min ?? 0.75)) * ((min + next) / 2);
  const q = Q_STATES.map(([id, label, c, min], i) => {
    const st = states?.find((x) => x.id === id);
    const lo = st ? st.min : min;
    const hi = i + 1 < Q_STATES.length ? (states?.find((x) => x.id === Q_STATES[i + 1][0])?.min ?? Q_STATES[i + 1][3]) : 1;
    return { id, label, c, m: mult(lo, hi) };
  });

  const drums = Array.from({ length: 10 }, (_, i) => {
    const filled = hunger - i * 2;
    return filled >= 2 ? 1 : filled === 1 ? 0.5 : 0;
  });

  return (
    <div className="bg-surface-0 border border-line rounded-md p-5 space-y-5">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <div className="text-xl font-semibold tracking-tight" style={color ? { color } : undefined}>{stripFormat(config["display-name"]) || "Sin nombre"}</div>
          <div className="flex gap-2 mt-1.5 flex-wrap">
            <span className={consumable ? "badge badge-ok" : "badge badge-muted"}>{consumable ? "Comida" : "Ingrediente"}</span>
            {s.bites > 1 && <span className="badge badge-muted"><Layers className="w-3 h-3 inline mr-1" />{s.bites} mordiscos</span>}
            {expiry > 0 && <span className="badge badge-muted"><Clock className="w-3 h-3 inline mr-1" />caduca en {expiry} min</span>}
            {config.integration?.["disease-id"] && <span className="badge" style={{ background: "#ef444422", color: "#f87171" }}><HeartPulse className="w-3 h-3 inline mr-1" />{config.integration["disease-id"]} {Math.round((config.integration["disease-chance"] || 0) * 100)} %</span>}
          </div>
        </div>
        {lore.length > 0 && (
          <div className="bg-black/50 border border-[#2a0a4a] rounded px-3 py-2 text-[11px] leading-snug min-w-[200px] max-w-[300px]" style={{ fontFamily: "ui-monospace, monospace" }}>
            {lore.map((l, i) => <div key={i} style={{ color: firstColor(l) || "#aaa", minHeight: "1em" }}>{stripFormat(l)}</div>)}
          </div>
        )}
      </div>

      {consumable && (
        <div className="grid grid-cols-2 gap-6">
          <div className="space-y-2">
            <div className="text-[9px] font-black uppercase tracking-widest text-ink-3">Hambre y saturación</div>
            <div className="flex gap-0.5">
              {drums.map((f, i) => <Drumstick key={i} className="w-5 h-5" style={{ color: "#c2410c", opacity: f === 1 ? 1 : f === 0.5 ? 0.55 : 0.15 }} />)}
            </div>
            <div className="flex items-center gap-2 text-[10px] text-ink-2"><Droplets className="w-3.5 h-3.5 text-amber-400" />
              <div className="h-1.5 rounded bg-amber-400" style={{ width: `${Math.min(100, sat * 8)}px` }} /> saturación {sat}
            </div>
          </div>
          <div className="space-y-1.5">
            <div className="text-[9px] font-black uppercase tracking-widest text-ink-3">Nutrición</div>
            {NUTRI.map(([k, label, c]) => (
              <div key={k} className="flex items-center gap-2 text-[10px]">
                <span className="w-24 font-bold" style={{ color: c }}>{label}</span>
                <div className="flex-1 h-1.5 bg-black/30 rounded"><div className="h-full rounded" style={{ width: `${(Number(nut[k] || 0) / maxNut) * 100}%`, background: c }} /></div>
                <span className="w-6 text-right text-ink-3">{nut[k] ?? 0}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {potions.length > 0 && (
        <div className="flex items-center gap-2 flex-wrap">
          <Zap className="w-3.5 h-3.5 text-pink-400" />
          {potions.map((p, i) => <span key={i} className="text-[10px] font-bold bg-pink-500/10 text-pink-300 border border-pink-500/20 rounded px-2 py-0.5">{String(p.type)} {Number(p.amplifier || 0) + 1} · {p.duration}s</span>)}
        </div>
      )}

      {consumable && qOn && (
        <div className="space-y-1.5">
          <div className="text-[9px] font-black uppercase tracking-widest text-ink-3">Según su calidad (hambre al comerla)</div>
          <div className="grid grid-cols-4 gap-2">
            {q.map((x) => (
              <div key={x.id} className="rounded border border-line bg-black/20 p-2 text-center" style={{ borderTopColor: x.c, borderTopWidth: 2 }}>
                <div className="text-[10px] font-black uppercase" style={{ color: x.c }}>{x.label}</div>
                <div className="text-sm font-bold text-ink">{(hunger * x.m).toFixed(1)}</div>
                <div className="text-[9px] text-ink-3">×{x.m.toFixed(2)}</div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
