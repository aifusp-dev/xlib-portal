"use client";

import { useState, type ComponentType } from "react";
import {
  Trash2, ChevronUp, ChevronDown, Plus, Filter, Timer, ToggleLeft, ArrowUpRight, ArrowDownRight,
  Terminal, Cpu, KeyRound, Volume2, Sparkles, FlaskConical, MessageSquare, Captions, Heading, Gift,
  PackageMinus, Box, Coins, Wand2, Variable, MousePointerClick, Zap,
} from "lucide-react";
import CommandActionRow from "@/components/CommandActionRow";
import AutocompleteInput from "@/components/AutocompleteInput";
import Field from "@/components/Field";
import { SOUNDS, PARTICLES, POTION_EFFECTS } from "@/lib/minecraft";

/**
 * Espejo 1:1 del YAML que lee org.aifusp.dev.xLib.actions.ItemActionsLoader — sin capa de traducción, se serializa tal cual.
 * Un paso es un objeto con UNA clave que dice qué es (`sound`, `set-model`, `condition`...). Los pasos de una clave
 * desconocida se conservan tal cual (nodo "Paso sin editor") para no perder datos al guardar.
 */
export type RawActionStep = Record<string, unknown>;
export type ItemActionsConfig = Record<string, RawActionStep[]>;

type Group = "control" | "state" | "effect" | "item" | "system";
type Obj = Record<string, unknown>;

interface FieldSpec {
  /** Clave dentro del objeto del paso; "" = el valor del paso es el propio escalar. */
  key: string;
  label: string;
  type: "text" | "number" | "bool";
  placeholder?: string;
  options?: string[];
  min?: number;
  step?: number | "any";
  defaultValue?: string | number | boolean;
  wide?: boolean;
}

interface KindDef {
  kind: string;
  label: string;
  group: Group;
  icon: ComponentType<{ className?: string }>;
  /** Corta el resto de pasos si no se cumple (condición / cooldown): se pinta como "puerta". */
  gate?: boolean;
  hint: string;
  empty: () => unknown;
  fields?: FieldSpec[];
  summary: (v: unknown) => string;
}

const GROUPS: { id: Group; label: string; tone: string; dot: string }[] = [
  { id: "control", label: "Control", tone: "text-amber-400 border-amber-500/40 bg-amber-500/10", dot: "bg-amber-400" },
  { id: "state", label: "Estado del ítem", tone: "text-pink-400 border-pink-500/40 bg-pink-500/10", dot: "bg-pink-400" },
  { id: "item", label: "Apariencia y objeto", tone: "text-violet-400 border-violet-500/40 bg-violet-500/10", dot: "bg-violet-400" },
  { id: "effect", label: "Efectos y avisos", tone: "text-sky-400 border-sky-500/40 bg-sky-500/10", dot: "bg-sky-400" },
  { id: "system", label: "Sistema", tone: "text-emerald-400 border-emerald-500/40 bg-emerald-500/10", dot: "bg-emerald-400" },
];
const groupOf = (g: Group) => GROUPS.find((x) => x.id === g)!;

const obj = (v: unknown): Obj => (v && typeof v === "object" && !Array.isArray(v) ? (v as Obj) : {});
const str = (v: unknown, d = "…") => (v === undefined || v === null || v === "" ? d : String(v));

const KINDS: KindDef[] = [
  {
    kind: "condition", label: "Condición", group: "control", icon: Filter, gate: true,
    hint: "Si el estado no tiene el valor indicado, se corta el resto de pasos de este trigger.",
    empty: () => ({ key: "", equals: true, default: false }),
    fields: [
      { key: "key", label: "Clave de estado", type: "text", placeholder: "open" },
      { key: "equals", label: "Debe valer true", type: "bool", defaultValue: true },
      { key: "default", label: "Valor si aún no existe", type: "bool", defaultValue: false },
    ],
    summary: (v) => `solo si «${str(obj(v).key)}» es ${obj(v).equals === false ? "false" : "true"}`,
  },
  {
    kind: "cooldown", label: "Enfriamiento", group: "control", icon: Timer, gate: true,
    hint: "Corta el resto de pasos si no ha pasado el tiempo desde el último uso válido de esta misma clave. Se guarda en el propio ítem.",
    empty: () => ({ key: "cooldown", seconds: 5 }),
    fields: [
      { key: "key", label: "Clave", type: "text", placeholder: "cooldown" },
      { key: "seconds", label: "Segundos", type: "number", min: 0, step: "any" },
    ],
    summary: (v) => `espera ${str(obj(v).seconds, "0")} s entre usos`,
  },
  {
    kind: "set", label: "Fijar valor", group: "state", icon: Variable,
    hint: "Guarda un número o un true/false en el estado del ítem.",
    empty: () => ({ key: "", value: false }),
    summary: (v) => `${str(obj(v).key)} ← ${str(obj(v).value)}`,
  },
  {
    kind: "toggle", label: "Alternar", group: "state", icon: ToggleLeft,
    hint: "Invierte un interruptor del estado (true ⇄ false).",
    empty: () => ({ key: "", default: false }),
    fields: [
      { key: "key", label: "Clave de estado", type: "text", placeholder: "enabled" },
      { key: "default", label: "Empieza encendido", type: "bool", defaultValue: false },
    ],
    summary: (v) => `alterna «${str(obj(v).key)}»`,
  },
  {
    kind: "increment", label: "Sumar", group: "state", icon: ArrowUpRight,
    hint: "Suma a un contador del estado.",
    empty: () => ({ key: "", amount: 1 }),
    fields: [
      { key: "key", label: "Clave de estado", type: "text", placeholder: "counter" },
      { key: "amount", label: "Cantidad", type: "number", min: 1, defaultValue: 1 },
    ],
    summary: (v) => `${str(obj(v).key)} + ${str(obj(v).amount, "1")}`,
  },
  {
    kind: "decrement", label: "Restar", group: "state", icon: ArrowDownRight,
    hint: "Resta de un contador del estado.",
    empty: () => ({ key: "", amount: 1 }),
    fields: [
      { key: "key", label: "Clave de estado", type: "text", placeholder: "counter" },
      { key: "amount", label: "Cantidad", type: "number", min: 1, defaultValue: 1 },
    ],
    summary: (v) => `${str(obj(v).key)} − ${str(obj(v).amount, "1")}`,
  },
  {
    kind: "set-model", label: "Cambiar modelo", group: "item", icon: Box,
    hint: "Cambia el item_model de ESTE ítem (mismo ítem, mismo estado): abierto/cerrado, encendido/apagado… Necesita un modelo en el resourcepack.",
    empty: () => "",
    fields: [{ key: "", label: "item-model (namespace:id)", type: "text", placeholder: "xworkshop:paraguas_abierto", wide: true }],
    summary: (v) => `modelo → ${str(v)}`,
  },
  {
    kind: "consume", label: "Gastar 1 unidad", group: "item", icon: PackageMinus,
    hint: "Quita 1 unidad del ítem usado — para objetos de un solo uso.",
    empty: () => true,
    summary: () => "−1 del ítem usado",
  },
  {
    kind: "give-item", label: "Dar ítem", group: "item", icon: Gift,
    hint: "Entrega un ítem (id de ítem custom o Material vanilla) al jugador.",
    empty: () => ({ id: "", amount: 1 }),
    fields: [
      { key: "id", label: "Ítem", type: "text", placeholder: "xitems:lima  ·  DIAMOND" },
      { key: "amount", label: "Cantidad", type: "number", min: 1, defaultValue: 1 },
    ],
    summary: (v) => `${str(obj(v).amount, "1")}× ${str(obj(v).id)}`,
  },
  {
    kind: "sound", label: "Sonido", group: "effect", icon: Volume2,
    hint: "Reproduce un sonido solo al jugador. Acepta el nombre de Bukkit (ENTITY_BAT_TAKEOFF) o una clave (entity.bat.takeoff, o un sonido de resourcepack).",
    empty: () => ({ name: "", volume: 1, pitch: 1 }),
    fields: [
      { key: "name", label: "Sonido", type: "text", options: SOUNDS, placeholder: "ENTITY_BAT_TAKEOFF", wide: true },
      { key: "volume", label: "Volumen", type: "number", min: 0, step: "any", defaultValue: 1 },
      { key: "pitch", label: "Tono", type: "number", min: 0, step: "any", defaultValue: 1 },
    ],
    summary: (v) => str(obj(v).name),
  },
  {
    kind: "particle", label: "Partículas", group: "effect", icon: Sparkles,
    hint: "Genera partículas alrededor del jugador.",
    empty: () => ({ name: "", count: 10 }),
    fields: [
      { key: "name", label: "Partícula", type: "text", options: PARTICLES, placeholder: "HAPPY_VILLAGER", wide: true },
      { key: "count", label: "Cantidad", type: "number", min: 1, defaultValue: 10 },
      { key: "offset-x", label: "Dispersión X", type: "number", step: "any", defaultValue: 0.3 },
      { key: "offset-y", label: "Dispersión Y", type: "number", step: "any", defaultValue: 0.3 },
      { key: "offset-z", label: "Dispersión Z", type: "number", step: "any", defaultValue: 0.3 },
    ],
    summary: (v) => `${str(obj(v).count, "10")}× ${str(obj(v).name)}`,
  },
  {
    kind: "potion-effect", label: "Efecto de poción", group: "effect", icon: FlaskConical,
    hint: "Aplica un efecto al jugador. No se quita solo al cambiar de estado: dura lo que digan los segundos.",
    empty: () => ({ type: "", seconds: 5, amplifier: 0 }),
    fields: [
      { key: "type", label: "Efecto", type: "text", options: POTION_EFFECTS, placeholder: "SLOW_FALLING", wide: true },
      { key: "seconds", label: "Segundos", type: "number", min: 0, step: "any", defaultValue: 5 },
      { key: "amplifier", label: "Nivel (0 = I)", type: "number", min: 0, defaultValue: 0 },
    ],
    summary: (v) => `${str(obj(v).type)} ${str(obj(v).seconds, "5")} s`,
  },
  {
    kind: "message", label: "Mensaje en chat", group: "effect", icon: MessageSquare,
    hint: "Mensaje de chat al jugador (admite colores &a y MiniMessage).",
    empty: () => "",
    fields: [{ key: "", label: "Texto", type: "text", placeholder: "&aHecho", wide: true }],
    summary: (v) => str(v),
  },
  {
    kind: "actionbar", label: "Barra de acción", group: "effect", icon: Captions,
    hint: "Texto sobre la barra de objetos.",
    empty: () => "",
    fields: [{ key: "", label: "Texto", type: "text", placeholder: "&bParaguas abierto", wide: true }],
    summary: (v) => str(v),
  },
  {
    kind: "title", label: "Título", group: "effect", icon: Heading,
    hint: "Título y subtítulo a pantalla completa.",
    empty: () => ({ title: "", subtitle: "" }),
    fields: [
      { key: "title", label: "Título", type: "text" },
      { key: "subtitle", label: "Subtítulo", type: "text" },
      { key: "fade-in", label: "Entrada (ticks)", type: "number", min: 0, defaultValue: 10 },
      { key: "stay", label: "Duración (ticks)", type: "number", min: 0, defaultValue: 40 },
      { key: "fade-out", label: "Salida (ticks)", type: "number", min: 0, defaultValue: 10 },
    ],
    summary: (v) => str(obj(v).title),
  },
  {
    kind: "economy-give", label: "Dar dinero", group: "system", icon: Coins,
    hint: "Ingresa dinero en la cuenta del jugador (vía el plugin de economía).",
    empty: () => 10,
    fields: [{ key: "", label: "Cantidad", type: "number", min: 0, step: "any" }],
    summary: (v) => `+${str(v, "0")} $`,
  },
  {
    kind: "economy-take", label: "Cobrar dinero", group: "system", icon: Coins,
    hint: "Retira dinero de la cuenta del jugador.",
    empty: () => 10,
    fields: [{ key: "", label: "Cantidad", type: "number", min: 0, step: "any" }],
    summary: (v) => `−${str(v, "0")} $`,
  },
  {
    kind: "commands", label: "Comandos", group: "system", icon: Terminal,
    hint: "Ejecuta comandos de consola o del jugador.",
    empty: () => [""],
    summary: (v) => `${Array.isArray(v) ? v.length : 0} comando(s)`,
  },
  {
    kind: "action", label: "Acción Java", group: "system", icon: Cpu,
    hint: "Id de una acción ya registrada en Java por algún plugin (ver ItemActions.register).",
    empty: () => "",
    summary: (v) => str(v),
  },
  {
    kind: "grant-permission", label: "Dar permiso", group: "system", icon: KeyRound,
    hint: "Da este permiso al jugador (vía LuckPerms). No manda ningún mensaje: añade uno aparte para avisar.",
    empty: () => "",
    fields: [{ key: "", label: "Permiso", type: "text", placeholder: "xfoods.recipe.cachopo", wide: true }],
    summary: (v) => str(v),
  },
];

const TRIGGERS: { key: string; label: string }[] = [
  { key: "right-click-air", label: "Click derecho al aire" },
  { key: "right-click-block", label: "Click derecho a un bloque" },
  { key: "left-click-air", label: "Click izquierdo al aire" },
  { key: "left-click-block", label: "Click izquierdo a un bloque" },
  { key: "shift-right-click-air", label: "Shift + click derecho al aire" },
  { key: "shift-right-click-block", label: "Shift + click derecho a un bloque" },
  { key: "shift-left-click-air", label: "Shift + click izquierdo al aire" },
  { key: "shift-left-click-block", label: "Shift + click izquierdo a un bloque" },
  { key: "right-click-entity", label: "Click derecho a una entidad" },
  { key: "shift-right-click-entity", label: "Shift + click derecho a una entidad" },
  { key: "left-click-entity", label: "Golpear una entidad" },
  { key: "shift-left-click-entity", label: "Shift + golpear una entidad" },
];

export const triggerLabel = (key: string) => TRIGGERS.find((t) => t.key === key)?.label || key;

/** Clave que identifica el tipo de un paso; null si el loader no la conoce (se conserva sin tocar). */
export function stepKindOf(step: RawActionStep): string | null {
  for (const k of KINDS) if (k.kind in step) return k.kind;
  return null;
}

const inputCls = "w-full bg-black/20 border border-line rounded-lg px-3 py-2 text-xs text-ink outline-none focus:border-accent/50";

/* ───────────────────────── Plantillas ───────────────────────── */

interface Template {
  id: string;
  label: string;
  desc: string;
  apply: (a: ItemActionsConfig, ensureState?: (key: string, value: boolean | number) => void) => void;
}

const TEMPLATES: Template[] = [
  {
    id: "toggle-model", label: "Abrir / cerrar con 2 modelos",
    desc: "Click derecho abre, shift + click derecho cierra, cambiando el modelo. Para paraguas, linternas, puertas de bolsillo…",
    apply: (a, ensure) => {
      ensure?.("open", false);
      for (const sfx of ["air", "block"]) {
        a[`right-click-${sfx}`] = [
          { condition: { key: "open", equals: false } },
          { set: { key: "open", value: true } },
          { "set-model": "namespace:modelo_abierto" },
          { sound: { name: "ENTITY_BAT_TAKEOFF", volume: 0.8, pitch: 1.4 } },
          { actionbar: "&bAbierto" },
        ];
        a[`shift-right-click-${sfx}`] = [
          { condition: { key: "open", equals: true } },
          { set: { key: "open", value: false } },
          { "set-model": "namespace:modelo_cerrado" },
          { sound: { name: "ITEM_ARMOR_EQUIP_LEATHER", volume: 0.8, pitch: 1.2 } },
          { actionbar: "&7Cerrado" },
        ];
      }
    },
  },
  {
    id: "single-use", label: "Un solo uso",
    desc: "Click derecho: efecto + sonido y el ítem se gasta.",
    apply: (a) => {
      a["right-click-air"] = [
        { sound: { name: "ENTITY_PLAYER_LEVELUP", volume: 1, pitch: 1.2 } },
        { particle: { name: "HAPPY_VILLAGER", count: 15 } },
        { consume: true },
      ];
    },
  },
  {
    id: "cooldown", label: "Con enfriamiento",
    desc: "Click derecho: solo cada 30 s, con aviso.",
    apply: (a) => {
      a["right-click-air"] = [
        { cooldown: { key: "uso", seconds: 30 } },
        { sound: { name: "ENTITY_PLAYER_LEVELUP", volume: 1, pitch: 1.2 } },
        { actionbar: "&a¡Listo!" },
      ];
    },
  },
];

/* ───────────────────────── Componente ───────────────────────── */

interface ItemActionsEditorProps {
  actions: ItemActionsConfig;
  mutate: (fn: (actions: ItemActionsConfig) => void) => void;
  /** Sugerencias de ids de acción Java ya registrados por algún plugin (ver ItemActions.register en Java). */
  actionRefOptions?: string[];
  /** Sugerencias de item-model ("ns:id") del resourcepack cargado, para el paso "Cambiar modelo". */
  modelOptions?: string[];
  /** Para que las plantillas puedan declarar el estado inicial que necesitan (p. ej. open=false). */
  ensureInitialState?: (key: string, value: boolean | number) => void;
}

export default function ItemActionsEditor({ actions, mutate, actionRefOptions = [], modelOptions = [], ensureInitialState }: ItemActionsEditorProps) {
  const activeTriggers = Object.keys(actions || {});
  const availableTriggers = TRIGGERS.filter((t) => !activeTriggers.includes(t.key));
  const [open, setOpen] = useState<Set<string>>(new Set());
  const [palette, setPalette] = useState<string | null>(null);

  const toggleOpen = (id: string, force?: boolean) =>
    setOpen((prev) => {
      const next = new Set(prev);
      const want = force ?? !next.has(id);
      if (want) next.add(id); else next.delete(id);
      return next;
    });

  const addTrigger = (key: string) => mutate((a) => { a[key] = []; });
  const removeTrigger = (key: string) => mutate((a) => { delete a[key]; });
  const addStep = (trigger: string, kind: KindDef) => {
    const idx = (actions[trigger] || []).length;
    mutate((a) => { a[trigger] = [...(a[trigger] || []), { [kind.kind]: kind.empty() }]; });
    toggleOpen(`${trigger}:${idx}`, true);
    setPalette(null);
  };
  const removeStep = (trigger: string, i: number) =>
    mutate((a) => { a[trigger] = (a[trigger] || []).filter((_, idx) => idx !== i); });
  const moveStep = (trigger: string, i: number, dir: -1 | 1) =>
    mutate((a) => {
      const list = [...(a[trigger] || [])];
      const j = i + dir;
      if (j < 0 || j >= list.length) return;
      [list[i], list[j]] = [list[j], list[i]];
      a[trigger] = list;
      // el panel abierto sigue al paso que se mueve
    });
  const setStep = (trigger: string, i: number, step: RawActionStep) =>
    mutate((a) => {
      const list = [...(a[trigger] || [])];
      list[i] = step;
      a[trigger] = list;
    });

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center gap-3 flex-wrap">
        <span className="text-[10px] text-ink-2 uppercase font-black tracking-widest">{activeTriggers.length} trigger(s)</span>
        <div className="flex gap-2 items-center">
          <select
            value=""
            onChange={(e) => {
              const t = TEMPLATES.find((x) => x.id === e.target.value);
              if (t) mutate((a) => t.apply(a, ensureInitialState));
            }}
            className="bg-violet-500/10 text-violet-400 border border-violet-500/20 rounded-lg px-3 py-1.5 text-[10px] font-black uppercase outline-none cursor-pointer"
            title="Sustituye los triggers que use la plantilla"
          >
            <option value="" className="bg-surface-1 text-ink">✦ Plantilla…</option>
            {TEMPLATES.map((t) => <option key={t.id} value={t.id} className="bg-surface-1 text-ink">{t.label}</option>)}
          </select>
          {availableTriggers.length > 0 && (
            <select
              value=""
              onChange={(e) => { if (e.target.value) addTrigger(e.target.value); }}
              className="bg-orange-500/10 text-orange-400 border border-orange-500/20 rounded-lg px-3 py-1.5 text-[10px] font-black uppercase outline-none cursor-pointer"
            >
              <option value="" className="bg-surface-1 text-ink">+ Trigger</option>
              {availableTriggers.map((t) => <option key={t.key} value={t.key} className="bg-surface-1 text-ink">{t.label}</option>)}
            </select>
          )}
        </div>
      </div>

      <div className="space-y-5">
        {activeTriggers.map((triggerKey) => {
          const steps = actions[triggerKey] || [];
          return (
            <div key={triggerKey} className="bg-surface-0 rounded-md border border-line-strong overflow-hidden">
              <div className="bg-white/5 px-5 py-3 flex justify-between items-center border-b border-line">
                <span className="flex items-center gap-2 text-[11px] font-black text-orange-400 uppercase tracking-widest">
                  <MousePointerClick className="w-3.5 h-3.5" /> {triggerLabel(triggerKey)}
                  <span className="text-ink-3 font-bold normal-case tracking-normal">· {steps.length} paso(s)</span>
                </span>
                <button onClick={() => removeTrigger(triggerKey)} className="text-ink-3 hover:text-red-500 transition-colors" title="Quitar trigger">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>

              <div className="p-5">
                {/* Línea de flujo: un nodo por paso, unidos por un raíl vertical */}
                <ol className="relative">
                  {steps.map((step, i) => {
                    const id = `${triggerKey}:${i}`;
                    return (
                      <StepNode
                        key={id}
                        step={step}
                        isFirst={i === 0}
                        isLast={i === steps.length - 1}
                        expanded={open.has(id)}
                        onToggle={() => toggleOpen(id)}
                        onChange={(s) => setStep(triggerKey, i, s)}
                        onRemove={() => removeStep(triggerKey, i)}
                        onMove={(d) => moveStep(triggerKey, i, d)}
                        actionRefOptions={actionRefOptions}
                        modelOptions={modelOptions}
                      />
                    );
                  })}
                  {steps.length === 0 && <li className="text-[10px] text-ink-3 italic pl-8 pb-3">Sin pasos todavía.</li>}
                </ol>

                {palette === triggerKey ? (
                  <div className="mt-3 border border-line rounded-md bg-black/20 p-3 space-y-3">
                    {GROUPS.map((g) => (
                      <div key={g.id}>
                        <div className="text-[9px] font-black uppercase tracking-widest text-ink-3 mb-1.5 flex items-center gap-1.5">
                          <span className={`w-1.5 h-1.5 rounded-full ${g.dot}`} /> {g.label}
                        </div>
                        <div className="flex gap-1.5 flex-wrap">
                          {KINDS.filter((k) => k.group === g.id).map((k) => (
                            <button key={k.kind} onClick={() => addStep(triggerKey, k)} title={k.hint}
                              className={`flex items-center gap-1.5 text-[10px] font-bold px-2.5 py-1.5 rounded-md border ${g.tone} hover:brightness-125 transition`}>
                              <k.icon className="w-3.5 h-3.5" /> {k.label}
                            </button>
                          ))}
                        </div>
                      </div>
                    ))}
                    <button onClick={() => setPalette(null)} className="text-[9px] font-black uppercase text-ink-3 hover:text-ink transition-colors">Cerrar</button>
                  </div>
                ) : (
                  <button onClick={() => setPalette(triggerKey)}
                    className="mt-3 flex items-center gap-1.5 text-[10px] font-black uppercase text-blue-400 hover:text-blue-300 bg-blue-500/10 px-3 py-1.5 rounded-md transition-colors">
                    <Plus className="w-3.5 h-3.5" /> Añadir paso
                  </button>
                )}
              </div>
            </div>
          );
        })}
        {activeTriggers.length === 0 && (
          <div className="border border-dashed border-line rounded-md p-6 text-center space-y-2">
            <Zap className="w-5 h-5 text-ink-3 mx-auto" />
            <p className="text-[11px] text-ink-3">Este ítem no hace nada al usarlo. Añade un trigger o parte de una plantilla.</p>
          </div>
        )}
      </div>
    </div>
  );
}

/* ───────────────────────── Nodo de paso ───────────────────────── */

function StepNode({
  step, isFirst, isLast, expanded, onToggle, onChange, onRemove, onMove, actionRefOptions, modelOptions,
}: {
  step: RawActionStep;
  isFirst: boolean;
  isLast: boolean;
  expanded: boolean;
  onToggle: () => void;
  onChange: (s: RawActionStep) => void;
  onRemove: () => void;
  onMove: (dir: -1 | 1) => void;
  actionRefOptions: string[];
  modelOptions: string[];
}) {
  const kindKey = stepKindOf(step);
  const def = KINDS.find((k) => k.kind === kindKey);
  const g = def ? groupOf(def.group) : null;
  const Icon = def?.icon ?? Wand2;
  const value = def ? step[def.kind] : step;

  const setValue = (v: unknown) => onChange({ [def!.kind]: v });

  return (
    <li className="relative pl-9 pb-3 last:pb-0">
      {/* raíl */}
      <span className={`absolute left-[13px] w-px bg-line-strong ${isFirst ? "top-4" : "top-0"} ${isLast ? "h-4" : "bottom-0"}`} />
      <span className={`absolute left-[7px] top-2.5 w-3.5 h-3.5 rounded-full border-2 border-surface-0 ${g?.dot ?? "bg-ink-3"} ${def?.gate ? "ring-2 ring-amber-400/40" : ""}`} />

      <div className={`rounded-md border ${def?.gate ? "border-dashed border-amber-500/40" : "border-line"} bg-black/20`}>
        <div className="flex items-center gap-2 px-3 py-2">
          <button onClick={onToggle} className="flex-1 flex items-center gap-2.5 text-left min-w-0">
            <Icon className={`w-4 h-4 shrink-0 ${g ? g.tone.split(" ")[0] : "text-ink-3"}`} />
            <span className="text-[11px] font-black text-ink uppercase tracking-wide shrink-0">{def?.label ?? "Paso sin editor"}</span>
            <span className="text-[11px] text-ink-2 truncate">{def ? def.summary(value) : JSON.stringify(step)}</span>
            {def?.gate && <span className="text-[8px] font-black uppercase text-amber-400 bg-amber-500/10 px-1.5 py-0.5 rounded shrink-0">puerta</span>}
          </button>
          <button onClick={() => onMove(-1)} disabled={isFirst} className="text-ink-3 hover:text-ink disabled:opacity-20 transition-colors" title="Subir"><ChevronUp className="w-4 h-4" /></button>
          <button onClick={() => onMove(1)} disabled={isLast} className="text-ink-3 hover:text-ink disabled:opacity-20 transition-colors" title="Bajar"><ChevronDown className="w-4 h-4" /></button>
          <button onClick={onRemove} className="text-ink-3 hover:text-red-500 transition-colors" title="Quitar paso"><Trash2 className="w-3.5 h-3.5" /></button>
        </div>

        {expanded && (
          <div className="border-t border-line px-3 py-3 space-y-3">
            {!def && (
              <p className="text-[10px] text-ink-3 italic">
                El editor visual no conoce este paso. Se conserva tal cual en el YAML y no se pierde al guardar.
              </p>
            )}
            {def && (
              <StepFields def={def} value={value} setValue={setValue} actionRefOptions={actionRefOptions} modelOptions={modelOptions} />
            )}
            {def && <p className="text-[9px] text-ink-3 italic">{def.hint}</p>}
          </div>
        )}
      </div>
    </li>
  );
}

function StepFields({
  def, value, setValue, actionRefOptions, modelOptions,
}: {
  def: KindDef;
  value: unknown;
  setValue: (v: unknown) => void;
  actionRefOptions: string[];
  modelOptions: string[];
}) {
  if (def.kind === "commands") {
    const list = Array.isArray(value) ? (value as string[]) : [""];
    return (
      <div className="space-y-2">
        {list.map((c, i) => (
          <CommandActionRow
            key={i}
            value={c}
            onChange={(raw) => { const l = [...list]; l[i] = raw; setValue(l); }}
            onRemove={() => { const l = list.filter((_, idx) => idx !== i); setValue(l.length ? l : [""]); }}
          />
        ))}
        <button onClick={() => setValue([...list, ""])} className="text-[9px] font-black text-blue-400 uppercase hover:text-blue-300 transition-colors">+ Comando</button>
      </div>
    );
  }

  if (def.kind === "action") {
    return (
      <AutocompleteInput value={String(value ?? "")} onChange={setValue} options={actionRefOptions} placeholder="xfoodscrops:lucky_roll" className={inputCls} />
    );
  }

  if (def.kind === "set") return <SetFields value={obj(value)} setValue={setValue} />;

  const fields = def.fields ?? [];
  if (fields.length === 0) return null;

  const scalar = fields.length === 1 && fields[0].key === "";
  const o = scalar ? {} : obj(value);
  const get = (f: FieldSpec) => (scalar ? value : o[f.key]);
  const put = (f: FieldSpec, v: unknown) => {
    if (scalar) { setValue(v); return; }
    const next: Obj = { ...o };
    if (v === undefined || v === "" || (typeof v === "number" && Number.isNaN(v))) delete next[f.key]; else next[f.key] = v;
    setValue(next);
  };

  return (
    <div className="grid grid-cols-2 gap-3">
      {fields.map((f) => {
        const cur = get(f);
        const options = f.key === "" && def.kind === "set-model" ? modelOptions : f.options;
        return (
          <div key={f.key || "v"} className={f.wide ? "col-span-2" : ""}>
            {f.type === "bool" ? (
              <label className="flex items-center gap-2 pt-5 cursor-pointer">
                <input type="checkbox" checked={typeof cur === "boolean" ? cur : Boolean(f.defaultValue)} onChange={(e) => put(f, e.target.checked)} />
                <span className="text-[9px] text-ink-2 uppercase font-bold">{f.label}</span>
              </label>
            ) : (
              <Field label={f.label}>
                {f.type === "number" ? (
                  <input type="number" min={f.min} step={f.step} value={cur === undefined ? "" : Number(cur)}
                    placeholder={f.defaultValue !== undefined ? String(f.defaultValue) : undefined}
                    onChange={(e) => put(f, e.target.value === "" ? undefined : parseFloat(e.target.value))} className={inputCls} />
                ) : options && options.length > 0 ? (
                  <AutocompleteInput value={String(cur ?? "")} onChange={(v) => put(f, v)} options={options} placeholder={f.placeholder} className={inputCls} />
                ) : (
                  <input type="text" value={String(cur ?? "")} placeholder={f.placeholder} onChange={(e) => put(f, e.target.value)} className={inputCls} />
                )}
              </Field>
            )}
          </div>
        );
      })}
    </div>
  );
}

function SetFields({ value, setValue }: { value: Obj; setValue: (v: unknown) => void }) {
  const isBool = typeof value.value === "boolean";
  const key = String(value.key ?? "");
  return (
    <div className="grid grid-cols-[1fr_auto_1fr] gap-3 items-end">
      <Field label="Clave de estado">
        <input type="text" value={key} onChange={(e) => setValue({ key: e.target.value, value: value.value ?? 0 })} placeholder="open" className={inputCls} />
      </Field>
      <label className="flex items-center gap-2 pb-2 cursor-pointer whitespace-nowrap">
        <input type="checkbox" checked={isBool} onChange={(e) => setValue({ key, value: e.target.checked ? false : 0 })} />
        <span className="text-[9px] text-ink-2 uppercase font-bold">Booleano</span>
      </label>
      {isBool ? (
        <select value={String(value.value)} onChange={(e) => setValue({ key, value: e.target.value === "true" })} className={inputCls}>
          <option value="true" className="bg-surface-1 text-ink">true</option>
          <option value="false" className="bg-surface-1 text-ink">false</option>
        </select>
      ) : (
        <input type="number" value={typeof value.value === "number" ? value.value : 0} onChange={(e) => setValue({ key, value: parseInt(e.target.value) || 0 })} className={inputCls} />
      )}
    </div>
  );
}
