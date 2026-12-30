"use client";

import { ArrowRight, Clock, Flame, Gamepad2, Lock, Skull } from "lucide-react";
import FoodThumb from "@/components/FoodThumb";
import type { StudioFile } from "@/lib/studio";

type Obj = Record<string, any>;
type Resolve = (ref: string) => { mcPath: string | null; label: string; known: boolean };
const DIFF_COLOR: Record<string, string> = { trivial: "#22c55e", easy: "#84cc16", normal: "#eab308", hard: "#f97316", expert: "#ef4444" };

const Tile = ({ r, amount, rawFiles, ring }: { r: ReturnType<Resolve>; amount?: number; rawFiles: StudioFile[]; ring?: string }) => (
  <div className="flex flex-col items-center gap-1 w-[76px]">
    <div className="relative w-[68px] h-[68px] rounded-md bg-black/30 border" style={{ borderColor: ring || "var(--color-line)" }}>
      <FoodThumb mcPath={r.mcPath} rawFiles={rawFiles} fallback={r.mcPath ? undefined : r.label} />
      {amount != null && amount > 1 && <span className="absolute bottom-0.5 right-1 text-[11px] font-black text-white" style={{ textShadow: "0 0 3px #000, 0 0 3px #000" }}>{amount}</span>}
    </div>
    <span className="text-[9px] text-ink-2 text-center leading-tight line-clamp-2">{r.label}</span>
  </div>
);

/** Una receta de máquina dibujada como [ingredientes] → [resultado], con tiempo, dificultad, nivel y minijuego. */
export default function RecipeFlow({ recipe, resolve, rawFiles }: { recipe: Obj; resolve: Resolve; rawFiles: StudioFile[] }) {
  const inputs = Object.values<any>(recipe.inputs || {}).filter((i) => i?.id);
  const out = recipe.output?.id ? recipe.output : null;
  const diff = String(recipe.difficulty || "normal");
  const secs = Number(recipe.time || 0) / 20;
  return (
    <div className="flex items-center gap-3 flex-wrap bg-black/20 border border-line rounded-md p-4">
      <div className="flex gap-2 flex-wrap">
        {inputs.length ? inputs.map((i, k) => <Tile key={k} r={resolve(i.id)} amount={i.amount} rawFiles={rawFiles} />)
          : <span className="text-[10px] text-ink-3 italic">sin ingredientes</span>}
      </div>
      <div className="flex flex-col items-center gap-1 px-2 min-w-[96px]">
        <div className="flex items-center gap-1 text-[10px] font-bold text-ink-2"><Clock className="w-3 h-3" />{secs.toFixed(secs % 1 ? 1 : 0)} s</div>
        <ArrowRight className="w-7 h-7 text-orange-400" />
        <div className="flex gap-1 flex-wrap justify-center">
          <span className="text-[9px] font-black uppercase px-1.5 py-0.5 rounded" style={{ background: (DIFF_COLOR[diff] || "#888") + "22", color: DIFF_COLOR[diff] || "#888" }}>{diff}</span>
          {recipe["required-level"] > 1 && <span className="text-[9px] font-black px-1.5 py-0.5 rounded bg-sky-500/15 text-sky-300 flex items-center gap-0.5"><Lock className="w-2.5 h-2.5" />nv {recipe["required-level"]}</span>}
          {recipe["use-minigame"] && <span className="text-[9px] font-black px-1.5 py-0.5 rounded bg-violet-500/15 text-violet-300 flex items-center gap-0.5"><Gamepad2 className="w-2.5 h-2.5" />minijuego</span>}
          {recipe["fail-chance"] > 0 && <span className="text-[9px] font-black px-1.5 py-0.5 rounded bg-red-500/15 text-red-300 flex items-center gap-0.5"><Skull className="w-2.5 h-2.5" />{Math.round(recipe["fail-chance"] * 100)} %</span>}
        </div>
      </div>
      {out ? <Tile r={resolve(out.id)} amount={out.amount} rawFiles={rawFiles} ring="#fb923c" /> : <span className="text-[10px] text-ink-3 italic">sin resultado</span>}
      {recipe["burnt-id"] && recipe["burn-time"] > 0 && (
        <div className="ml-auto flex items-center gap-2 pl-4 border-l border-line">
          <Flame className="w-4 h-4 text-red-400" />
          <div className="text-[9px] text-ink-3 leading-tight">si espera {Math.round(recipe["burn-time"] / 20)} s<br />se quema en</div>
          <Tile r={resolve(recipe["burnt-id"])} rawFiles={rawFiles} ring="#ef4444" />
        </div>
      )}
    </div>
  );
}
