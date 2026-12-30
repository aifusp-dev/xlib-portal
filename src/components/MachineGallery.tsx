"use client";

import { useMemo, useState } from "react";
import { Search, Snowflake, ChefHat } from "lucide-react";
import FoodThumb from "@/components/FoodThumb";
import { resolveFoodModel, stripFormat, firstColor } from "@/lib/foodModels";
import type { StudioFile } from "@/lib/studio";

type Obj = Record<string, any>;
interface Props {
  machines: Record<string, { config: Obj; folder?: string }>;
  iaIndex: Map<string, Obj>;
  rawFiles: StudioFile[];
  onSelect: (id: string) => void;
  onCreate: () => void;
}

/** Galería de estaciones de cocina: modelo, nombre, nº de recetas y si es nevera. */
export default function MachineGallery({ machines, iaIndex, rawFiles, onSelect, onCreate }: Props) {
  const [q, setQ] = useState("");
  const list = useMemo(() => Object.entries(machines).filter(([id, m]) =>
    !q || id.toLowerCase().includes(q.toLowerCase()) || stripFormat(m.config["display-name"]).toLowerCase().includes(q.toLowerCase())), [machines, q]);
  return (
    <div className="space-y-5">
      <div className="flex items-center gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-ink-3" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={`Buscar entre ${Object.keys(machines).length} estaciones…`} className="input pl-9" />
        </div>
        <button onClick={onCreate} className="btn btn-primary">+ Nueva estación</button>
      </div>
      <div className="grid grid-cols-[repeat(auto-fill,minmax(200px,1fr))] gap-4">
        {list.map(([id, m]) => {
          const cfg = m.config || {};
          const fridge = !!cfg["is-refrigerator"];
          const recipes = Object.keys(cfg.recipes || {}).length;
          const color = firstColor(cfg["display-name"]);
          return (
            <button key={id} onClick={() => onSelect(id)} className="group text-left bg-surface-0 border border-line rounded-md overflow-hidden hover:border-accent/50 hover:-translate-y-0.5 transition-all">
              <div className="h-36 bg-black/30" style={color ? { backgroundImage: `radial-gradient(circle at 50% 60%, ${color}22, transparent 70%)` } : undefined}>
                <FoodThumb mcPath={resolveFoodModel(id, cfg, iaIndex)} rawFiles={rawFiles} fallback={cfg.item?.material} />
              </div>
              <div className="p-3 space-y-1.5">
                <div className="text-[12px] font-bold truncate" style={color ? { color } : undefined}>{stripFormat(cfg["display-name"]) || id}</div>
                <div className="flex items-center gap-2 text-[10px] text-ink-3">
                  {fridge ? <span className="flex items-center gap-1 text-sky-300"><Snowflake className="w-3 h-3" />nevera</span>
                          : <span className="flex items-center gap-1"><ChefHat className="w-3 h-3" />{recipes} receta(s)</span>}
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
