"use client";

import { useMemo, useState } from "react";
import { Hammer, Factory, Sigma, Info } from "lucide-react";
import WorkshopRecipes from "@/components/WorkshopRecipes";
import WorkshopStations from "@/components/WorkshopStations";
import WorkshopFormula from "@/components/WorkshopFormula";
import { loadDoc, saveDoc, parseIngredient } from "@/lib/workshop";
import type { PassthroughFile, StudioFile } from "@/lib/studio";

interface Props {
  extraFiles: PassthroughFile[];
  mutateExtra: (fn: (files: PassthroughFile[]) => PassthroughFile[]) => void;
  refOptions: string[];
  modelOptions: string[];
  rawFiles: StudioFile[];
  namespace: string;
}

type Tab = "recipes" | "stations" | "formula";

/** Taller de armas y estaciones de xItems: recetas del banco, estaciones y fórmula de probabilidad. */
export default function WorkshopEditor({ extraFiles, mutateExtra, refOptions, modelOptions, rawFiles, namespace }: Props) {
  const [tab, setTab] = useState<Tab>("recipes");
  const recipesDoc = useMemo(() => loadDoc(extraFiles, "recipes"), [extraFiles]);
  const stationsDoc = useMemo(() => loadDoc(extraFiles, "stations"), [extraFiles]);
  const settings = useMemo(() => loadDoc(extraFiles, "settings"), [extraFiles]);
  const recipes = recipesDoc.recipes || {};
  const stations = stationsDoc.stations || {};

  const recipeCount = useMemo(() => {
    const c: Record<string, number> = {};
    for (const r of Object.values<any>(recipes)) if (r?.station) c[r.station] = (c[r.station] || 0) + 1;
    return c;
  }, [recipes]);

  // refs ya usados en las recetas (armas de WeaponMechanics, piezas, munición...) también se sugieren
  const allRefs = useMemo(() => {
    const set = new Set(refOptions);
    for (const r of Object.values<any>(recipes)) {
      if (r?.result) set.add(String(r.result));
      for (const raw of [...(r?.ingredients || []), ...(r?.tools || []), ...(r?.properties?.parts || [])]) set.add(parseIngredient(String(raw)).ref);
    }
    return [...set];
  }, [refOptions, recipes]);

  const hasData = Object.keys(recipes).length + Object.keys(stations).length > 0 || extraFiles.some((f) => f.path === "xItems/workshop.yml");

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex gap-1 bg-surface-0 p-1 rounded-[8px] border border-line w-fit">
          <button onClick={() => setTab("recipes")} className="tab" data-active={tab === "recipes"}><Hammer className="w-3.5 h-3.5 inline mr-1.5" />Recetas <span className="tab-count">{Object.keys(recipes).length}</span></button>
          <button onClick={() => setTab("stations")} className="tab" data-active={tab === "stations"}><Factory className="w-3.5 h-3.5 inline mr-1.5" />Estaciones <span className="tab-count">{Object.keys(stations).length}</span></button>
          <button onClick={() => setTab("formula")} className="tab" data-active={tab === "formula"}><Sigma className="w-3.5 h-3.5 inline mr-1.5" />Probabilidad y dificultad</button>
        </div>
        <p className="text-[9px] text-ink-3 flex items-center gap-1.5 max-w-[520px]"><Info className="w-3.5 h-3.5 shrink-0" />
          Al editar, el fichero correspondiente (recetas, estaciones o workshop.yml) se reescribe sin sus comentarios. Si no tocas nada, sale idéntico.</p>
      </div>

      {!hasData && (
        <div className="border border-dashed border-line rounded-md p-8 text-center space-y-1">
          <p className="text-[12px] text-ink">No hay datos del taller cargados.</p>
          <p className="text-[10px] text-ink-3">Importa «Servidor a Web» (Bridge) con xItems instalado, o sube una carpeta plugins/ que incluya xItems/recipes.yml, stations.yml y workshop.yml.</p>
        </div>
      )}

      {tab === "recipes" && (
        <WorkshopRecipes recipes={recipes} stations={stations} settings={settings}
          onChange={(next) => mutateExtra((files) => saveDoc(files, "recipes", { ...recipesDoc, recipes: next }))}
          refOptions={allRefs} modelOptions={modelOptions} rawFiles={rawFiles} namespace={namespace} />
      )}
      {tab === "stations" && (
        <WorkshopStations stations={stations} recipeCount={recipeCount}
          onChange={(next) => mutateExtra((files) => saveDoc(files, "stations", { ...stationsDoc, stations: next }))} />
      )}
      {tab === "formula" && (
        <WorkshopFormula settings={settings} onChange={(next) => mutateExtra((files) => saveDoc(files, "settings", next))} />
      )}
    </div>
  );
}
