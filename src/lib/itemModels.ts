import type { StudioFile } from "@/lib/studio";

/**
 * Resuelve un `item-model` ("ns:id", el componente item_model de Minecraft 1.21.4+) a la ruta de modelo que
 * entiende {@link VisualPreview}. Un item-model apunta a una *definición de ítem* (`assets/<ns>/items/<id>.json`)
 * que a su vez referencia un modelo (`{"model":{"type":"minecraft:model","model":"ns:item/x"}}`).
 * Si el pack no trae la definición, se asume el modelo `ns:item/<id>`.
 */
export function resolveItemModel(itemModel: string | undefined | null, rawFiles: StudioFile[], defaultNs: string): string | null {
  if (!itemModel) return null;
  const [ns, id] = itemModel.includes(":") ? itemModel.split(":") : [defaultNs, itemModel];
  const def = rawFiles.find((f) => f.inferredPath.endsWith(`resourcepack/${ns}/items/${id}.json`));
  if (def) {
    try {
      const text = typeof def.content === "string" ? def.content : new TextDecoder().decode(def.content as ArrayBuffer);
      const m = JSON.parse(text)?.model;
      if (m?.model) return String(m.model);
    } catch { /* definición ilegible: se usa el fallback */ }
  }
  return `${ns}:item/${id}`;
}

/** Ids de item-model disponibles en el pack cargado (para autocompletar): "ns:id" por cada `items/<id>.json`. */
export function listItemModels(rawFiles: StudioFile[]): string[] {
  const out = new Set<string>();
  for (const f of rawFiles) {
    const m = f.inferredPath.match(/resourcepack\/([^/]+)\/items\/([^/]+)\.json$/);
    if (m) out.add(`${m[1]}:${m[2]}`);
  }
  return [...out].sort();
}
