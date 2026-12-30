import type { StudioFile } from "@/lib/studio";

type Obj = Record<string, any>;

/** "&6Hola", "<gradient:gold:yellow><bold>Hola" → "Hola". */
export const stripFormat = (s: unknown): string => String(s ?? "").replace(/<[^>]+>/g, "").replace(/[&§][0-9a-fk-or]/gi, "").trim();

const MC: Record<string, string> = { "0": "#000", "1": "#00a", "2": "#0a0", "3": "#0aa", "4": "#a00", "5": "#a0a", "6": "#fa0", "7": "#aaa", "8": "#777", "9": "#55f", a: "#5f5", b: "#5ff", c: "#f55", d: "#f5f", e: "#ff5", f: "#fff" };
/** Primer color &x de un texto (o el primero de un <gradient:a:b>), para teñir el nombre. */
export const firstColor = (s: unknown): string | undefined => {
  const t = String(s ?? "");
  const m = t.match(/[&§]([0-9a-f])/i);
  if (m) return MC[m[1].toLowerCase()];
  const g = t.match(/<gradient:([a-z_#0-9]+)/i);
  if (g) return NAMED[g[1].toLowerCase()] || (g[1].startsWith("#") ? g[1] : undefined);
  return undefined;
};
const NAMED: Record<string, string> = { gold: "#fa0", yellow: "#ff5", red: "#f55", green: "#5f5", aqua: "#5ff", blue: "#55f", white: "#fff", gray: "#aaa", light_purple: "#f5f", dark_red: "#a00", dark_green: "#0a0" };

/** Mapa "ns:item" → recurso de ItemsAdder (model_path/textures) de todos los ítems cargados. */
export const buildIaIndex = (...sources: Record<string, Obj>[]): Map<string, Obj> => {
  const idx = new Map<string, Obj>();
  for (const [key, doc] of sources.flatMap((x) => Object.entries(x))) {
    const ns = (doc as any)?.info?.namespace || key.split("/")[0];
    for (const [id, it] of Object.entries<any>((doc as any)?.items || {})) if (it?.resource) idx.set(`${ns}:${id}`, it.resource);
  }
  return idx;
};

/** Qué modelo/textura de ItemsAdder representa a esta comida ("ns:ruta" para VisualPreview), o null. */
export const resolveFoodModel = (id: string, config: Obj, iaIndex: Map<string, Obj>, defaultNs = "xfoods"): string | null => {
  const leaf = id.split("/").pop() || id;
  const linked: string | undefined = config?.item?.["itemsadder-id"] || config?.["itemsadder-id"];
  const candidates = [linked, `${defaultNs}:${leaf}`].filter(Boolean) as string[];
  for (const c of candidates) {
    const r = iaIndex.get(c);
    if (!r) continue;
    const ns = c.split(":")[0];
    const path = r.model_path || (Array.isArray(r.textures) ? r.textures[0] : undefined);
    if (path) return String(path).includes(":") ? String(path) : `${ns}:${path}`;
  }
  return null;
};

// Índice sufijo→archivo por identidad de rawFiles, para no recorrer miles de ficheros por tarjeta.
const fileIndex = new WeakMap<StudioFile[], Map<string, StudioFile>>();
const indexOf = (files: StudioFile[]) => {
  let m = fileIndex.get(files);
  if (!m) {
    m = new Map();
    for (const f of files) { const i = f.inferredPath.indexOf("resourcepack/"); if (i >= 0) m.set(f.inferredPath.slice(i + 13), f); }
    fileIndex.set(files, m);
  }
  return m;
};
const urlCache = new WeakMap<StudioFile, string>();
const urlOf = (f: StudioFile): string => {
  let u = urlCache.get(f);
  if (!u) { u = URL.createObjectURL(new Blob([f.content as BlobPart])); urlCache.set(f, u); }
  return u;
};

/** Textura PNG plana de un "ns:ruta" de modelo o textura (sin WebGL: sirve para galerías con cientos de tarjetas). */
export const flatTextureUrl = (mcPath: string | null, rawFiles: StudioFile[], defaultNs = "xfoods"): string | null => {
  if (!mcPath) return null;
  const idx = indexOf(rawFiles);
  const [ns, path] = mcPath.includes(":") ? mcPath.split(":") : [defaultNs, mcPath];
  const direct = idx.get(`${ns}/textures/${path}.png`);
  if (direct) return urlOf(direct);
  const model = idx.get(`${ns}/models/${path}.json`);
  if (model) {
    try {
      const j = JSON.parse(new TextDecoder().decode(model.content as ArrayBuffer));
      const tex: Obj = j.textures || {};
      const first = tex.layer0 || Object.entries(tex).find(([k]) => k !== "particle")?.[1] || tex.particle;
      if (first) {
        const [tns, tp] = String(first).includes(":") ? String(first).split(":") : [ns, String(first)];
        const f = idx.get(`${tns}/textures/${tp}.png`);
        if (f) return urlOf(f);
      }
    } catch { /* modelo ilegible: sin imagen */ }
  }
  return null;
};

/** Resuelve un ref de receta ("xfoods:harina", "xfoods:machine:griddle", "WHEAT") a su modelo y nombre legibles. */
export const resolveRef = (ref: string, foods: Record<string, { config: Obj }>, iaIndex: Map<string, Obj>, machines: Record<string, { config: Obj }> = {}):
  { mcPath: string | null; label: string; known: boolean } => {
  const raw = String(ref || "");
  const m = raw.match(/^xfoods:(?:(machine|item):)?(.+)$/i);
  if (!m) return { mcPath: null, label: raw.replace(/^vanilla:/i, "").toLowerCase().replace(/_/g, " "), known: false };
  const leaf = m[2];
  const pool = m[1] === "machine" ? machines : foods;
  const id = Object.keys(pool).find((k) => (k.split("/").pop() || k) === leaf);
  if (!id) return { mcPath: null, label: leaf.replace(/_/g, " "), known: false };
  const cfg = pool[id].config;
  return { mcPath: resolveFoodModel(id, cfg, iaIndex), label: stripFormat(cfg["display-name"]) || leaf, known: true };
};
