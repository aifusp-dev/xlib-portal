import yaml from "js-yaml";
import { stringifyYaml, type PassthroughFile } from "@/lib/studio";

/**
 * Taller de xItems: banco de armero, recetas de estación y fórmula de probabilidad. Los tres ficheros viajan en el
 * Studio como {@link PassthroughFile} (tal cual, con comentarios); el editor del taller los parsea al vuelo y, solo
 * al EDITAR uno, lo reescribe (sin comentarios). Mientras no se toque, el pack sale idéntico.
 */
export const WORKSHOP_PATHS = {
  recipes: "xItems/recipes.yml",
  stations: "xItems/stations.yml",
  settings: "xItems/workshop.yml",
} as const;

export type WorkshopFile = keyof typeof WORKSHOP_PATHS;
type Obj = Record<string, any>;

export const loadDoc = (files: PassthroughFile[], which: WorkshopFile): Obj => {
  const f = files.find((x) => x.path === WORKSHOP_PATHS[which]);
  if (!f) return {};
  try {
    const parsed = yaml.load(f.content);
    return parsed && typeof parsed === "object" ? (parsed as Obj) : {};
  } catch {
    return {};
  }
};

/** Devuelve una copia de `files` con el documento sustituido (o creado). */
export const saveDoc = (files: PassthroughFile[], which: WorkshopFile, data: Obj): PassthroughFile[] => {
  const path = WORKSHOP_PATHS[which];
  const content = stringifyYaml(data);
  const exists = files.some((f) => f.path === path);
  return exists ? files.map((f) => (f.path === path ? { ...f, content } : f)) : [...files, { path, content }];
};

/** "minecraft:copper_ingot:2" → { ref: "minecraft:copper_ingot", amount: 2 }. Un ref con solo namespace:id vale 1. */
export const parseIngredient = (raw: string): { ref: string; amount: number } => {
  const parts = String(raw).split(":");
  const last = parts[parts.length - 1];
  if (parts.length >= 3 && /^\d+$/.test(last)) return { ref: parts.slice(0, -1).join(":"), amount: parseInt(last, 10) };
  return { ref: String(raw), amount: 1 };
};
export const buildIngredient = (ref: string, amount: number): string => `${ref}:${Math.max(1, amount)}`;

/** Nombre corto legible de un ref ("xitems:canon_ak47" → "canon ak47"). */
export const shortRef = (ref: string): string => ref.replace(/^[a-z0-9_]+:/i, "").replace(/^(ammo|item|machine|seed|pod):/i, "").replace(/_/g, " ");

export interface Formula {
  "weight-base": number;
  "weight-minigame": number;
  "weight-tool": number;
  "min-chance": number;
  "max-chance": number;
}

export const DEFAULT_FORMULA: Formula = {
  "weight-base": 0.15, "weight-minigame": 0.6, "weight-tool": 0.25, "min-chance": 0.05, "max-chance": 0.98,
};

export const DEFAULT_DIFFICULTIES: Record<string, { offset: number; xp: number; label: string }> = {
  trivial: { offset: 0.305, xp: 4, label: "&aTrivial" },
  facil: { offset: 0.205, xp: 8, label: "&2Fácil" },
  normal: { offset: 0.055, xp: 15, label: "&eNormal" },
  dificil: { offset: -0.095, xp: 25, label: "&6Difícil" },
  experto: { offset: -0.245, xp: 40, label: "&cExperto" },
};

/** Espejo de org.aifusp.xitems.workshop.WorkshopMath.chance (sin el bonus de nivel de armero ni de calidad de piezas). */
export function chance(f: Formula, successBase: number, minigameScore: number, toolQuality: number, difficulty: number, offset: number): number {
  const raw = f["weight-base"] * successBase + f["weight-minigame"] * minigameScore + f["weight-tool"] * toolQuality - difficulty + offset;
  return Math.max(f["min-chance"], Math.min(f["max-chance"], raw));
}

/** Quita el código de color de una etiqueta ("&aTrivial" → "Trivial") y devuelve su color CSS aproximado. */
export const MC_COLORS: Record<string, string> = {
  "0": "#000000", "1": "#0000aa", "2": "#00aa00", "3": "#00aaaa", "4": "#aa0000", "5": "#aa00aa", "6": "#ffaa00", "7": "#aaaaaa",
  "8": "#555555", "9": "#5555ff", a: "#55ff55", b: "#55ffff", c: "#ff5555", d: "#ff55ff", e: "#ffff55", f: "#ffffff",
};
export const stripColor = (s: string): string => String(s ?? "").replace(/&[0-9a-fk-or]/gi, "");
export const colorOf = (s: string): string => {
  const m = String(s ?? "").match(/&([0-9a-f])/i);
  return m ? MC_COLORS[m[1].toLowerCase()] : "#cbd5e1";
};

export const MINIGAMES = ["oscillation", "mash", "clicker", "reaction"] as const;
export const MINIGAME_LABELS: Record<string, string> = {
  oscillation: "Oscilación (pulsar en la zona)", mash: "Machacar (pulsar rápido)", clicker: "Clicker (pulsar N veces)", reaction: "Reacción (pulsar a tiempo)",
};
