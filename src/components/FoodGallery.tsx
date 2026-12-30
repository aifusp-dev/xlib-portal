"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Search, Package, Utensils, Wheat, Box } from "lucide-react";
import { cn } from "@/lib/utils";
import { buildIaIndex, resolveFoodModel, flatTextureUrl, stripFormat, firstColor } from "@/lib/foodModels";
import { modelThumb } from "@/lib/modelThumb";
import type { StudioFile } from "@/lib/studio";

type Obj = Record<string, any>;
interface Props {
  foods: Record<string, { config: Obj; folder?: string }>;
  iaItems: Record<string, Obj>;
  rawFiles: StudioFile[];
  onSelect: (id: string) => void;
  onCreate: () => void;
}

/** Imagen de una comida: miniatura 3D renderizada al hacerse visible; si el modelo es plano, su textura. */
function FoodThumb({ mcPath, rawFiles }: { mcPath: string | null; rawFiles: StudioFile[] }) {
  const ref = useRef<HTMLDivElement>(null);
  const [src, setSrc] = useState<string | null>(null);
  const [resolved, setResolved] = useState(false);
  const flat = useMemo(() => flatTextureUrl(mcPath, rawFiles), [mcPath, rawFiles]);
  useEffect(() => {
    const el = ref.current;
    if (!el || !mcPath) return;
    let dead = false;
    const io = new IntersectionObserver((entries) => {
      if (!entries[0].isIntersecting) return;
      io.disconnect();
      modelThumb(mcPath, rawFiles).then((u) => { if (dead) return; if (u) setSrc(u); setResolved(true); });
    }, { rootMargin: "200px" });
    io.observe(el);
    return () => { dead = true; io.disconnect(); };
  }, [mcPath, rawFiles]);
  const url = src || (resolved ? flat : null);
  return (
    <div ref={ref} className="w-full h-full flex items-center justify-center">
      {url ? <img src={url} alt="" className={cn("max-h-[85%] max-w-[85%] object-contain image-pixelated group-hover:scale-110 transition-transform",)} />
           : <Package className="w-7 h-7 text-ink-3" />}
    </div>
  );
}

type Kind = "all" | "meal" | "ingredient";

/** Galería de comidas: tarjetas con la textura de ItemsAdder, hambre, tipo y carpeta. Sin WebGL (el 3D se ve al abrir la ficha). */
export default function FoodGallery({ foods, iaItems, rawFiles, onSelect, onCreate }: Props) {
  const [q, setQ] = useState("");
  const [kind, setKind] = useState<Kind>("all");
  const [folder, setFolder] = useState<string>("");
  const iaIndex = useMemo(() => buildIaIndex(iaItems), [iaItems]);

  const entries = useMemo(() => Object.entries(foods).map(([id, f]) => ({
    id, cfg: f.config || {}, folder: f.folder || "Raíz",
    meal: (f.config as any)?.stats?.consumable ?? true,
  })), [foods]);
  const folders = useMemo(() => {
    const c: Record<string, number> = {};
    for (const e of entries) c[e.folder] = (c[e.folder] || 0) + 1;
    return Object.entries(c).sort((a, b) => b[1] - a[1]);
  }, [entries]);
  const shown = entries.filter((e) =>
    (kind === "all" || (kind === "meal") === e.meal) && (!folder || e.folder === folder) &&
    (!q || e.id.toLowerCase().includes(q.toLowerCase()) || stripFormat(e.cfg["display-name"]).toLowerCase().includes(q.toLowerCase())));

  const chip = (active: boolean) => cn("px-3 py-1.5 text-[10px] font-bold uppercase rounded-lg border transition-colors", active ? "bg-accent/15 border-accent/40 text-accent" : "border-line text-ink-2 hover:text-ink");

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-3 flex-wrap">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-ink-3" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={`Buscar entre ${entries.length} comidas…`} className="input pl-9" />
        </div>
        <button onClick={() => setKind("all")} className={chip(kind === "all")}>Todas</button>
        <button onClick={() => setKind("meal")} className={chip(kind === "meal")}><Utensils className="w-3 h-3 inline mr-1" />Comidas</button>
        <button onClick={() => setKind("ingredient")} className={chip(kind === "ingredient")}><Wheat className="w-3 h-3 inline mr-1" />Ingredientes</button>
        <button onClick={onCreate} className="btn btn-primary">+ Nueva comida</button>
      </div>
      <div className="flex gap-1.5 flex-wrap">
        <button onClick={() => setFolder("")} className={chip(!folder)}>Todas las carpetas</button>
        {folders.map(([f, n]) => <button key={f} onClick={() => setFolder(f === folder ? "" : f)} className={chip(folder === f)}>{f} <span className="opacity-60">{n}</span></button>)}
      </div>
      <p className="text-[10px] text-ink-3">{shown.length} resultado(s). Pulsa una tarjeta para abrir su ficha.</p>
      <div className="grid grid-cols-[repeat(auto-fill,minmax(150px,1fr))] gap-3">
        {shown.map((e) => {
          const mcPath = resolveFoodModel(e.id, e.cfg, iaIndex);
          const hunger = Number(e.cfg.stats?.["food-level"] || 0);
          const color = firstColor(e.cfg["display-name"]);
          return (
            <button key={e.id} onClick={() => onSelect(e.id)} className="group text-left bg-surface-0 border border-line rounded-md overflow-hidden hover:border-accent/50 hover:-translate-y-0.5 transition-all">
              <div className="h-24 bg-black/30 flex items-center justify-center relative" style={color ? { backgroundImage: `radial-gradient(circle at 50% 60%, ${color}22, transparent 70%)` } : undefined}>
                <FoodThumb mcPath={mcPath} rawFiles={rawFiles} />
                <span className={cn("absolute top-1.5 right-1.5 badge", e.meal ? "badge-ok" : "badge-muted")}>{e.meal ? "comida" : "ingr."}</span>
                {!mcPath && e.cfg.item?.material && <span className="absolute bottom-1 left-1.5 text-[8px] font-mono text-ink-3">{e.cfg.item.material}</span>}
              </div>
              <div className="p-2.5 space-y-1">
                <div className="text-[11px] font-bold truncate" style={color ? { color } : undefined}>{stripFormat(e.cfg["display-name"]) || e.id.split("/").pop()}</div>
                <div className="flex items-center justify-between text-[9px] text-ink-3">
                  <span className="truncate">{e.folder}</span>
                  {e.meal && hunger > 0 && <span className="shrink-0">🍗 {hunger / 2}</span>}
                </div>
              </div>
            </button>
          );
        })}
      </div>
      {shown.length === 0 && <div className="border border-dashed border-line rounded-md p-10 text-center text-[11px] text-ink-3"><Box className="w-6 h-6 mx-auto mb-2 opacity-50" />Ninguna comida coincide con el filtro.</div>}
    </div>
  );
}
