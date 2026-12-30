"use client";

import { useState, useRef, useEffect, useMemo } from "react";
import { 
  Upload, 
  FileCode, 
  Download, 
  Plus, 
  FolderSearch,
  Package,
  Binary,
  Settings2,
  Info,
  Flame,
  Trash2,
  Clock,
  FolderOpen,
  ChevronDown,
  ChevronRight,
  Maximize2,
  Zap,
  Copy,
  Search,
  Cloud,
  Rocket,
  ChefHat,
  Sprout,
  Loader2,
  CheckCircle2,
  Flower2,
  Cpu,
  Hammer,
  Pencil,
  AlertTriangle
} from "lucide-react";
import { cn } from "@/lib/utils";
import { generateZIP, parseUploadedFiles, emptyState, EcosystemState, ConfigEntry, stringifyYaml, sanitizePath, isInternalNamespace, XFOODS_NAMESPACE, leafId, StudioFile, PluginEditor, mapFor } from "@/lib/studio";
import PublishModal from "@/components/PublishModal";
import { extractPresetBundle, mergePresetIntoState, PresetItemRef } from "@/lib/preset-bundle";
import { saveSnapshot, loadSnapshot, clearSnapshot } from "@/lib/studio-snapshot";
import { exportEcosystem } from "@/lib/export";
import SyncModal from "@/components/SyncModal";
import OrphanFilesModal from "@/components/OrphanFilesModal";
import { Model3DViewer } from "@/components/Model3DViewer";
import VisualPreview from "@/components/VisualPreview";
import FoodGallery from "@/components/FoodGallery";
import FoodHero from "@/components/FoodHero";
import MachineGallery from "@/components/MachineGallery";
import { buildIaIndex, resolveFoodModel, resolveRef } from "@/lib/foodModels";
import jsyaml from "js-yaml";
import AutocompleteInput from "@/components/AutocompleteInput";
import { MATERIALS, SOUNDS, PARTICLES } from "@/lib/minecraft";
import CropStagesEditor from "@/components/CropStagesEditor";
import MachineRecipesEditor from "@/components/MachineRecipesEditor";
import CraftingGridEditor from "@/components/CraftingGridEditor";
import DropsEditor from "@/components/DropsEditor";
import ItemActionsEditor, { ItemActionsConfig } from "@/components/ItemActionsEditor";
import ItemAppearancePanel from "@/components/ItemAppearancePanel";
import WorkshopEditor from "@/components/WorkshopEditor";
import FoodSettingsEditor from "@/components/FoodSettingsEditor";
import { loadDoc } from "@/lib/workshop";
import { listItemModels, resolveItemModel } from "@/lib/itemModels";
import InitialStateEditor, { InitialStateConfig } from "@/components/InitialStateEditor";
import HologramTemplatesEditor from "@/components/HologramTemplatesEditor";
import IASoundsEditor from "@/components/IASoundsEditor";
import BoomboxSongsEditor from "@/components/BoomboxSongsEditor";
import HologramPlacementsEditor from "@/components/HologramPlacementsEditor";
import PotionEffectsEditor, { PotionConfig } from "@/components/PotionEffectsEditor";
import CommandActionRow from "@/components/CommandActionRow";

// --- TYPES ---
interface IAItemConfig {
  resource?: {
    generate?: boolean;
    model_path?: string;
    textures?: string[];
  };
}

// --- COMPONENTS ---

/**
 * Secciones del Studio que editan ficheros de plugin (todo menos ItemsAdder).
 * Cada una se corresponde con una carpeta real del servidor.
 */
/**
 * Secciones de la barra superior. El color identifica, pero vive en un punto de 6px:
 * teñir seis botones enteros hacía que compitieran entre sí y que nada destacara.
 */
const SECCIONES = [
  { id: 'xfoods',     label: 'Comidas',       color: 'var(--color-sec-foods)',      desc: 'Ítems consumibles e ingredientes de xFoods' },
  { id: 'xmachines',  label: 'Estaciones',    color: 'var(--color-sec-machines)',   desc: 'Máquinas de cocina y sus recetas' },
  { id: 'xcrops',     label: 'Cultivos',      color: 'var(--color-sec-crops)',      desc: 'Especies cultivables y sus fases' },
  { id: 'xpods',      label: 'Maceteros',     color: 'var(--color-sec-pods)',       desc: 'Modificadores de crecimiento y plagas' },
  { id: 'xautomation',label: 'Automatización',color: 'var(--color-sec-automation)', desc: 'Regadores, lámparas, recolectores' },
  { id: 'ia',         label: 'ItemsAdder',    color: 'var(--color-sec-ia)',         desc: 'Modelos 3D y texturas' },
  { id: 'xdrops',     label: 'Drops',         color: 'var(--color-sec-drops)',      desc: 'Sustituciones de drops de mobs y bonus al romper bloques' },
  { id: 'xitems',     label: 'xCrops',        color: 'var(--color-sec-items)',      desc: 'Ítems 100% en YAML de xFoodsCrops: material, lore y sus acciones (triggers, estado, comandos)' },
  { id: 'xfooditems', label: 'xFoods',        color: 'var(--color-sec-items)',      desc: 'Ítems 100% en YAML de xFoods: papeles de receta y similares (mismo esquema que xCrops)' },
  { id: 'xitemsplugin', label: 'xItems',      color: 'var(--color-sec-items)',      desc: 'Ítems del plugin standalone xItems: sin mecánica de dominio, mismo esquema (también editable con /xitems editor en el juego)' },
  { id: 'xcooking', label: 'Cocina y dieta', color: 'var(--color-sec-foods)', desc: 'Calidad de la comida, niveles de cocina, dificultad y estados de dieta (xFoods/config.yml)' },
  { id: 'xworkshop', label: 'xItems - Estaciones', color: 'var(--color-sec-items)', desc: 'Banco de armero y estaciones de xItems: recetas, minijuegos, probabilidad y dificultad' },
  { id: 'xholograms', label: 'Hologramas',    color: 'var(--color-sec-items)',      desc: 'Plantillas de xHolograms: texto, tamaño de click y comandos (%param% por colocación)' },
  { id: 'xboombox',   label: 'Boombox',       color: 'var(--color-sec-items)',      desc: 'Canciones de xBoomBox: sube el .ogg y los metadatos del disco' },
] as const;

/**
 * Agrupación de la barra superior: antes cada uno de los 10 editores era su propio botón de
 * primer nivel (saturado). Ahora se agrupan por plugin dueño — xFoods incluye también xCrops,
 * ya que vive dentro del mismo plugin xFoodsCrops — y "Items" (los ítems 100% en YAML de xLib,
 * antes repartidos como "Ítems (xFoods)"/"Ítems (xCrops)") pasa a ser su propia sección de primer
 * nivel, al mismo nivel que xFoods. Un grupo con un solo miembro (ItemsAdder, Hologramas) se
 * comporta exactamente igual que antes; uno con varios muestra una fila de sub-pestañas debajo.
 */
const GROUPS = [
  {
    id: 'xfoods-group', label: 'xFoods', color: 'var(--color-sec-foods)',
    desc: 'Comidas, estaciones, drops, cultivos, maceteros y automatización (xFoods + xFoodsCrops)',
    members: ['xfoods', 'xmachines', 'xdrops', 'xcrops', 'xpods', 'xautomation', 'xcooking'] as const,
  },
  {
    id: 'items-group', label: 'xItems', color: 'var(--color-sec-items)',
    desc: 'Ítems 100% en YAML (xLib): los de xFoods, los de xCrops y los del propio xItems',
    members: ['xfooditems', 'xitems', 'xitemsplugin'] as const,
  },
  {
    id: 'ia-group', label: 'ItemsAdder', color: 'var(--color-sec-ia)',
    desc: 'Modelos 3D y texturas',
    members: ['ia'] as const,
  },
  {
    id: 'workshop-group', label: 'xItems - Estaciones', color: 'var(--color-sec-items)',
    desc: 'Banco de armero y estaciones de xItems (recetas, minijuegos, probabilidad)',
    members: ['xworkshop'] as const,
  },
  {
    id: 'holograms-group', label: 'Hologramas', color: 'var(--color-sec-items)',
    desc: 'Plantillas de xHolograms',
    members: ['xholograms'] as const,
  },
  {
    id: 'boombox-group', label: 'Boombox', color: 'var(--color-sec-items)',
    desc: 'Canciones de xBoomBox',
    members: ['xboombox'] as const,
  },
] as const;

/** Tipos de MachineConfiguration.MachineType que acepta xFoodsCrops. */
const AUTOMATION_TYPES = ['AUTO_WATERER', 'SMART_LIGHT', 'AUTO_FERTILIZER_ORGANIC',
  'AUTO_FERTILIZER_CHEMICAL', 'AUTO_HARVESTER', 'AUTO_PESTICIDE'] as const;

/**
 * Ids de ItemActions.register(...) ya registrados en Java por xFoodsCrops (ver
 * registerItemActions() en xFoodsCrops.java) — el Studio no puede leer el código Java para
 * descubrirlos solo, así que se mantiene esta lista a mano. Un ítem puede referenciar cualquier
 * otro id igualmente escribiéndolo a mano, esto es solo la sugerencia del autocompletado.
 */
const KNOWN_ITEM_ACTIONS = ['xfoodscrops:sickle_bonus_seed', 'xfoodscrops:lucky_roll'];

/**
 * Ids de HologramActions.register(...) ya registrados en Java por algún plugin (ver
 * org.aifusp.xholograms.actions.HologramActions) — igual que KNOWN_ITEM_ACTIONS, el Studio no
 * puede descubrirlos solo. Vacía por ahora: añade aquí el id en cuanto un plugin real (ej.
 * RPXClockIn con "rpxclockin:clock_in") registre el suyo.
 */
const KNOWN_HOLOGRAM_ACTIONS: string[] = [];

/**
 * Roles de textura por cara que necesita cada directional_mode de ItemsAdder
 * (wiki.itemsadder.com/adding-content/blocks/directional-blocks). Agrupados por rol en vez de
 * exponer las 6 caras sueltas siempre: en LOG/FURNACE/DROPPER varias caras comparten textura
 * (ej. las 4 caras laterales de un tronco), así que el usuario solo sube una imagen por rol y
 * syncDirectionalBlockResource() la reparte a las caras que le tocan.
 */
const DIRECTIONAL_FACE_ROLES: Record<string, { key: string; label: string; faces: string[] }[]> = {
    LOG: [
        { key: 'top', label: 'Tapa (arriba/abajo)', faces: ['up', 'down'] },
        { key: 'side', label: 'Corteza (lados)', faces: ['north', 'south', 'east', 'west'] },
    ],
    FURNACE: [
        { key: 'front', label: 'Frente', faces: ['north'] },
        { key: 'side', label: 'Lados', faces: ['south', 'east', 'west'] },
        { key: 'top', label: 'Arriba/Abajo', faces: ['up', 'down'] },
    ],
    DROPPER: [
        { key: 'front', label: 'Frente', faces: ['north'] },
        { key: 'side', label: 'Lados', faces: ['south', 'east', 'west'] },
        { key: 'top', label: 'Arriba/Abajo', faces: ['up', 'down'] },
    ],
    ALL: [
        { key: 'north', label: 'Norte', faces: ['north'] },
        { key: 'south', label: 'Sur', faces: ['south'] },
        { key: 'east', label: 'Este', faces: ['east'] },
        { key: 'west', label: 'Oeste', faces: ['west'] },
        { key: 'up', label: 'Arriba', faces: ['up'] },
        { key: 'down', label: 'Abajo', faces: ['down'] },
    ],
};

/** Ruta en disco de la textura subida para un rol de cara de un bloque direccional. */
const directionalFaceTexturePath = (ns: string, sid: string, roleKey: string) =>
    `plugins/ItemsAdder/contents/${ns}/resourcepack/${ns}/textures/block/${sid}_${roleKey}.png`;

/**
 * Orden de caras que ItemsAdder espera en resource.textures para un bloque direccional
 * (wiki.itemsadder.com/adding-content/blocks/directional-blocks: "ALL requiere 6 texturas, una
 * por cara: down, east, north, south, up, west").
 */
const DIRECTIONAL_FACE_ORDER = ['down', 'east', 'north', 'south', 'up', 'west'] as const;

/**
 * La primera versión de esto generaba un model.json "block/cube" con 6 claves de textura,
 * asumiendo (por el bytecode de itemsadder/m/sm.class) que resource.getTextures().size() >= 6
 * se resolvía contra el texture map del modelo. FALSO: probado en vivo contra el server real
 * (LoomiRP/CT101) el 2026-09-19 — hasta 'craved_stripped_dark_oak_log', que ya tenía ese
 * model.json con 6 claves reales desde antes, seguía dando "Not enough textures for directional
 * block" al reload. getTextures() solo mira la lista plana resource.textures (null o <6 = warn),
 * sin resolver el model_path en absoluto. La solución real, confirmada por el log tras el fix
 * ("Created 2 directional items ... Directional states: 6", sin warning): resource.textures debe
 * ser una lista de exactamente 6 entradas en el orden de DIRECTIONAL_FACE_ORDER, con
 * generate:true y SIN model_path (que quedaba ignorado para este chequeo de todos modos).
 */
function syncDirectionalBlockResource(newState: EcosystemState, fullKey: string, sid: string) {
    const ns = fullKey.split('/')[0];
    const config = newState.iaBlocks[fullKey] as Record<string, unknown> | undefined;
    const items = config?.items as Record<string, unknown> | undefined;
    const item = items?.[sid] as Record<string, unknown> | undefined;
    const behaviours = item?.behaviours as Record<string, unknown> | undefined;
    const block = behaviours?.block as Record<string, unknown> | undefined;
    const placedModel = block?.placed_model as Record<string, unknown> | undefined;
    const mode = placedModel?.directional_mode as string | undefined;
    const roles = mode ? DIRECTIONAL_FACE_ROLES[mode] : undefined;
    if (!item || !roles) return;

    const resource = (item.resource ?? (item.resource = {})) as Record<string, unknown>;
    const fallbackTex = `${ns}:block/${sid}`;

    const faceTextures: Record<string, string> = {};
    roles.forEach(role => {
        const has = newState.rawFiles.some(f => f.inferredPath === directionalFaceTexturePath(ns, sid, role.key));
        const texRef = has ? `${ns}:block/${sid}_${role.key}` : fallbackTex;
        role.faces.forEach(face => { faceTextures[face] = texRef; });
    });

    resource.generate = true;
    resource.textures = DIRECTIONAL_FACE_ORDER.map(face => faceTextures[face]);
    delete resource.model_path;

    // Limpia el model.json huérfano si el bloque venía de la versión anterior de este fix.
    const modelInferredPath = `plugins/ItemsAdder/contents/${ns}/resourcepack/${ns}/models/block/${sid}.json`;
    const existingIdx = newState.rawFiles.findIndex(f => f.inferredPath === modelInferredPath);
    if (existingIdx !== -1) newState.rawFiles.splice(existingIdx, 1);
}

/** Resuelve una referencia "ns:ruta" (o solo "ruta", con el namespace por defecto) a su inferredPath real de disco. */
const resolveIaResourceRef = (ref: string, defaultNs: string, kind: 'models' | 'textures', ext: string) => {
    const [ns, relPath] = ref.includes(':') ? ref.split(':') : [defaultNs, ref];
    return `plugins/ItemsAdder/contents/${ns}/resourcepack/${ns}/${kind}/${relPath}.${ext}`;
};

/**
 * Recoge los inferredPath de rawFiles (modelo .json + sus texturas, o la textura plana si el
 * ítem no tiene modelo 3D) que quedan huérfanos al borrar un ítem/bloque/mueble de ItemsAdder.
 * Mismo criterio de resolución de rutas que VisualPreview (model_path con prioridad sobre
 * textures[0]). No comprueba si otro ítem reutiliza la misma textura/modelo — un borrado puede
 * dejar sin assets a un ítem hermano que apuntara al mismo fichero a propósito.
 */
const collectIaRawFilePaths = (resource: Record<string, any> | undefined, defaultNs: string, rawFiles: StudioFile[]): string[] => {
    if (!resource) return [];
    const paths: string[] = [];

    if (resource.model_path) {
        const modelPath = resolveIaResourceRef(resource.model_path, defaultNs, 'models', 'json');
        paths.push(modelPath);
        const modelFile = rawFiles.find(f => f.inferredPath === modelPath);
        if (modelFile) {
            try {
                const model = JSON.parse(new TextDecoder().decode(modelFile.content as ArrayBuffer));
                Object.values(model.textures || {}).forEach((texRef: any) => {
                    if (typeof texRef === 'string') paths.push(resolveIaResourceRef(texRef, defaultNs, 'textures', 'png'));
                });
            } catch (e) {
                console.error("No se pudo leer el modelo para borrar sus texturas asociadas", e);
            }
        }
    } else if (Array.isArray(resource.textures)) {
        resource.textures.forEach((texRef: unknown) => {
            if (typeof texRef === 'string') paths.push(resolveIaResourceRef(texRef, defaultNs, 'textures', 'png'));
        });
    }

    return paths;
};

/**
 * Tras renombrar un ítem de xFoods/xCrops/Estaciones, mueve su entrada de ItemsAdder vinculada
 * (ver isIAEnabled) de la clave vieja a la nueva. El YAML de IA de estos ítems vive en su propio
 * fichero nombrado por el leaf id (fullKey = "<XFOODS_NAMESPACE>/<leaf>"); sin este movimiento,
 * tras renombrar quedaba archivado bajo el leaf viejo y la integración se veía "apagada" (el
 * lookup de isIAEnabled es por leaf id del ítem actual).
 */
const moveLinkedIaEntry = (state: EcosystemState, oldLeaf: string, newLeaf: string) => {
    (['iaItems', 'iaFurnitures'] as const).forEach(mapKey => {
        const oldFullKey = `${XFOODS_NAMESPACE}/${oldLeaf}`;
        const fileConfig = state[mapKey][oldFullKey] as any;
        const itemsMap = fileConfig?.items;
        if (!itemsMap?.[oldLeaf]) return;

        itemsMap[newLeaf] = itemsMap[oldLeaf];
        delete itemsMap[oldLeaf];
        state[mapKey][`${XFOODS_NAMESPACE}/${newLeaf}`] = fileConfig;
        delete state[mapKey][oldFullKey];
    });
};

/**
 * Igual que moveLinkedIaEntry pero duplicando la entrada en vez de moverla, para Duplicar: sin
 * esto, clonar un ítem con integración IA activada producía una copia con un leaf nuevo que no
 * apuntaba a ninguna entrada de ItemsAdder existente, así que la copia perdía por completo el
 * modelo/textura (isIAEnabled se calcula por leaf, y el leaf del clon nunca coincide con nada).
 */
const cloneLinkedIaEntry = (state: EcosystemState, oldLeaf: string, newLeaf: string) => {
    (['iaItems', 'iaFurnitures'] as const).forEach(mapKey => {
        const oldFullKey = `${XFOODS_NAMESPACE}/${oldLeaf}`;
        const fileConfig = state[mapKey][oldFullKey] as any;
        const itemsMap = fileConfig?.items;
        if (!itemsMap?.[oldLeaf]) return;

        state[mapKey][`${XFOODS_NAMESPACE}/${newLeaf}`] = {
            ...fileConfig,
            items: { [newLeaf]: JSON.parse(JSON.stringify(itemsMap[oldLeaf])) },
        };
    });
};

// ItemsAdder no tiene sección de nivel superior "blocks"/"furnitures": todo vive bajo "items"
// (confirmado decompilando ItemsAdder_4.0.17.jar, ver comentario en updateField más abajo).
// Las tres categorías de la UI (Ítems/Bloques/Muebles) son solo mapas internos del Studio para
// organizar la edición; el YAML que se exporta siempre usa "items".
const currentIAKeyName = "items";

// --- MAIN PAGE ---
export default function StudioWorkspace() {
  const [projectState, setProjectState] = useState<EcosystemState | null>(null);
  const [activeEditor, setActiveEditor] = useState<PluginEditor | 'ia' | 'xdrops' | 'xholograms' | 'xboombox' | 'xworkshop' | 'xcooking'>('xfoods');
  const [hologramSubTab, setHologramSubTab] = useState<'templates' | 'placements'>('templates');
  const [activeCategory, setActiveCategory] = useState<string>("items"); 
  const [selectedItem, setSelectedItem] = useState<string | null>(null);
  const [selectedNamespace, setSelectedNamespace] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [openFolders, setOpenFolders] = useState<Record<string, boolean>>({});
  const [activePreview, setActivePreview] = useState<'plugin' | 'ia'>('plugin');
  const [isSyncModalOpen, setIsSyncModalOpen] = useState(false);
  const [isPublishModalOpen, setIsPublishModalOpen] = useState(false);
  const [isOrphanModalOpen, setIsOrphanModalOpen] = useState(false);
  const [isAutoImporting, setIsAutoImporting] = useState(false);
  const [isInstallingPreset, setIsInstallingPreset] = useState(false);
  const [mounted, setMounted] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const iaFileInputRef = useRef<HTMLInputElement>(null);
  // Recuerda qué ?token= ya se intentó importar en esta pestaña, para que el efecto de abajo no
  // reimporte en bucle si isAutoImporting vuelve a false antes de que el replaceState (100ms
  // después de importar) termine de limpiar el token de la URL.
  const importedTokenRef = useRef<string | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Autoguardado con debounce: reserializar rawFiles (potencialmente varios MB en base64) en
  // cada tecla sería notable, así que se espera a una pausa de escritura antes de persistir.
  useEffect(() => {
    // Ojo: projectState empieza en null hasta que el efecto de rehidratación de abajo (o un
    // ?token=/?installPreset=) lo rellena. Limpiar el snapshot aquí solo porque todavía es null
    // en este render borraría el snapshot de la sesión anterior antes de poder leerlo. Cerrar sí
    // limpia explícitamente (ver el botón "Cerrar").
    if (!mounted || !projectState) return;
    const timeout = setTimeout(() => saveSnapshot(projectState), 800);
    return () => clearTimeout(timeout);
  }, [mounted, projectState]);

  // Recupera el snapshot al montar — cubre tanto un refresco accidental como (el caso que nos
  // reportaron) volver de /discover tras perder projectState por ser una navegación de página
  // completa. Se salta a propósito si viene un ?token=: ese flujo ya reemplaza el proyecto
  // entero y no debe competir con un snapshot antiguo por quién "gana".
  useEffect(() => {
    if (!mounted || projectState) return;
    const params = new URLSearchParams(window.location.search);
    if (params.get('token')) return;
    const snapshot = loadSnapshot();
    if (snapshot) setProjectState(snapshot);
  }, [mounted, projectState]);

  const availableNamespaces = useMemo(() => {
    if (!projectState) return [];
    const nss = new Set<string>();
    Object.keys(projectState.iaItems).forEach(k => nss.add(k.split('/')[0]));
    Object.keys(projectState.iaBlocks).forEach(k => nss.add(k.split('/')[0]));
    Object.keys(projectState.iaFurnitures).forEach(k => nss.add(k.split('/')[0]));
    return Array.from(nss).filter(n => !isInternalNamespace(n)).sort();
  }, [projectState]);

  useEffect(() => {
    if (availableNamespaces.length > 0 && !selectedNamespace) {
        setSelectedNamespace(availableNamespaces[0]);
    }
  }, [availableNamespaces, selectedNamespace]);

  const handleSyncToBridge = async () => {
    if (!projectState) return null;
    const blob = await generateZIP(projectState);
    const formData = new FormData();
    formData.append('file', blob, 'sync.zip');

    const res = await fetch('/api/sync/publish', {
        method: 'POST',
        body: formData
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Error al publicar');
    return data.token;
  };

  const handleImportFromBridge = async (token: string) => {
    const res = await fetch(`/api/sync/download/${token}`);
    if (!res.ok) throw new Error('Token invalid');
    const blob = await res.blob();
    const JSZip = (await import('jszip')).default;
    const zip = await JSZip.loadAsync(blob);
    const files: File[] = [];
    for (const [path, zipEntry] of Object.entries(zip.files)) {
        if (zipEntry.dir) continue;
        const buffer = await zipEntry.async('arraybuffer');
        files.push(new File([buffer], path, { type: 'application/octet-stream' }));
    }
    const state = await parseUploadedFiles(files);
    setProjectState(state);
    return state;
  };

  /** Devuelve un mensaje de error, o null si se publicó bien. Ver PublishModal. */
  const handlePublish = async (title: string, description: string, items: PresetItemRef[]): Promise<string | null> => {
    if (!projectState || items.length === 0) return 'Nada seleccionado.';
    try {
        const blob = await extractPresetBundle(projectState, items);
        const formData = new FormData();
        formData.append('file', blob, 'preset.zip');
        formData.append('title', title);
        formData.append('description', description);
        // items[0] es siempre el ítem principal (el que estaba seleccionado al pulsar
        // "Publicar"): manda el titular pluginEditor/itemId de la tarjeta en Descubrir.
        formData.append('pluginEditor', items[0].editor);
        formData.append('itemId', items[0].itemId);
        formData.append('items', JSON.stringify(items));

        const res = await fetch('/api/discover/submit', { method: 'POST', body: formData });
        if (res.status === 401) return 'Tienes que iniciar sesión con Google para publicar. Ábrelo en otra pestaña: /login';
        if (!res.ok) {
            const data = await res.json().catch(() => null);
            return data?.error || 'Error al publicar.';
        }
        return null;
    } catch (err) {
        console.error('[Discover] Publish failed', err);
        return 'Error inesperado al preparar el paquete.';
    }
  };

  useEffect(() => {
    if (!mounted) return;
    const params = new URLSearchParams(window.location.search);
    const token = params.get('token');
    // Un ?token= nuevo siempre sustituye el proyecto ya cargado en la pestaña (por ejemplo, tras
    // un segundo /xlib upload en la misma sesión del navegador) — antes solo importaba si
    // projectState estaba vacío, así que reabrir el link con una pestaña del Studio ya abierta se
    // quedaba mirando en silencio el proyecto viejo sin ningún aviso de error. El guard por
    // importedTokenRef (en vez de projectState) evita reimportar el mismo token dos veces si
    // isAutoImporting vuelve a false antes de que el replaceState de más abajo limpie la URL.
    if (token && !isAutoImporting && importedTokenRef.current !== token) {
        importedTokenRef.current = token;
        setIsAutoImporting(true);
        handleImportFromBridge(token)
            .then((state) => {
                setProjectState(state);
                setTimeout(() => {
                    window.history.replaceState({}, '', window.location.pathname);
                }, 100);
            })
            .catch(err => {
                console.error("[Bridge] Auto-import failed", err);
                alert("Error al importar: El token no existe o ha expirado.");
                window.history.replaceState({}, '', window.location.pathname);
            })
            .finally(() => setIsAutoImporting(false));
    }
  }, [projectState, isAutoImporting, mounted]);

  /**
   * Instalar desde Descubrir: a diferencia de ?token= (que reemplaza el proyecto entero),
   * ?installPreset=<id> MERGEA el preset dentro del proyecto actual (o uno vacío si no había
   * ninguno abierto), preguntando por cada id que ya exista. Nunca escribe nada en un servidor:
   * solo en el EcosystemState de esta pestaña, igual que subir una carpeta a mano.
   */
  useEffect(() => {
    if (!mounted || isAutoImporting || isInstallingPreset) return;
    const params = new URLSearchParams(window.location.search);
    const presetId = params.get('installPreset');
    if (!presetId) return;

    setIsInstallingPreset(true);
    (async () => {
        const res = await fetch(`/api/discover/${presetId}/install`, { method: 'POST' });

        if (res.status === 401) {
            window.location.href = `/login?next=${encodeURIComponent(window.location.pathname + window.location.search)}`;
            return;
        }
        if (!res.ok) {
            const data = await res.json().catch(() => null);
            alert(data?.error || 'No se pudo instalar esa config.');
            window.history.replaceState({}, '', window.location.pathname);
            setIsInstallingPreset(false);
            return;
        }

        const blob = await res.blob();
        const JSZip = (await import('jszip')).default;
        const zip = await JSZip.loadAsync(blob);
        const files: File[] = [];
        for (const [path, zipEntry] of Object.entries(zip.files)) {
            if (zipEntry.dir) continue;
            const buffer = await zipEntry.async('arraybuffer');
            files.push(new File([buffer], path, { type: 'application/octet-stream' }));
        }
        const incoming = await parseUploadedFiles(files);

        setProjectState((current) => {
            const base = current ?? emptyState();
            return mergePresetIntoState(base, incoming, (category, id) =>
                window.confirm(`Ya tienes "${id}" en "${category}". ¿Sobrescribirlo con el que estás instalando?\n\nCancelar = mantener el tuyo.`)
                    ? 'overwrite' : 'skip'
            );
        });

        window.history.replaceState({}, '', window.location.pathname);
        setIsInstallingPreset(false);
        alert('¡Config instalada! Ya la tienes en tu proyecto — exporta o sincroniza cuando quieras.');
    })();
  }, [mounted, isAutoImporting, isInstallingPreset]);

  const handleFolderUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files) return;
    try {
      const state = await parseUploadedFiles(e.target.files);
      setProjectState(state);
    } catch (err) {
      console.error("Import failed", err);
    }
  };

  const updateField = (path: string, value: any, iaFullKey?: string) => {
    if (!projectState || !selectedItem) return;
    const newState = { ...projectState };
    
    if (activeEditor === 'ia' && iaFullKey) {
        let targetMap: any;
        if (activeCategory === 'items') targetMap = newState.iaItems;
        else if (activeCategory === 'blocks') targetMap = newState.iaBlocks;
        else targetMap = newState.iaFurnitures;

        const config = targetMap[iaFullKey];
        if (!config) return;

        const keys = path.split('.');
        let current: any = config;
        for (let i = 0; i < keys.length - 1; i++) {
            if (!current[keys[i]]) current[keys[i]] = {};
            current = current[keys[i]];
        }
        current[keys[keys.length - 1]] = value;
    } 
    else {
        // mapFor cubre las 5 secciones de plugin; antes esto era un ternario a mano que solo
        // distinguía xfoods/xcrops y mandaba xpods y xautomation al mapa de machines, así que
        // cualquier edición de un macetero o una máquina de automatización mutaba (o intentaba
        // mutar) una entrada inexistente en newState.machines.
        const entry = mapFor(newState, activeEditor as PluginEditor)[selectedItem];

        if (path === 'folder') {
            entry.folder = value;
        } else if (path === 'ia-toggle') {
            const item = entry.config;
            if (value) {
                // Las Estaciones pueden vincularse como Ítem (modelo 3D solo en mano/inventario,
                // se coloca como el material de vanilla) o como Mueble (el modelo 3D también se
                // ve colocado, vía el sistema de furniture de ItemsAdder). El resto de secciones
                // solo conocen "Ítem": value siempre llega como true para ellas.
                const isFurniture = value === 'furniture';

                // xFoods (comidas y máquinas) usa el bloque "item"; xFoodsCrops (semillas) usa "seed".
                if (!(item as any).item && activeEditor !== 'xcrops') (item as any).item = {};
                if (!(item as any).seed && activeEditor === 'xcrops') (item as any).seed = {};

                const target = activeEditor === 'xcrops' ? (item as any).seed : (item as any).item;
                const subfolder = activeEditor === 'xfoods' ? 'food' : (activeEditor === 'xcrops' ? 'crops' : 'machines');

                // El id del plugin es el nombre del fichero SIN su carpeta: una comida en
                // foods/consumibles/hamburguesa_cerdo.yml se registra como "hamburguesa_cerdo".
                // Usar la clave completa metía la carpeta en el id de ItemsAdder ("/" no es
                // válido en un nombre de ítem) y generaba un itemsadder-id que el plugin no
                // resuelve.
                const itemId = leafId(selectedItem);

                (target as Record<string, unknown>)['itemsadder-id'] = `${XFOODS_NAMESPACE}:${itemId}`;

                const fullKey = `${XFOODS_NAMESPACE}/${itemId}`;
                const material = (target as Record<string, string>)?.material || "PAPER";
                const displayName = (item as any)['display-name'];

                // Cambiar de Ítem a Mueble (o viceversa) no debe dejar el registro anterior
                // huérfano en el otro mapa: solo uno de los dos debe existir a la vez.
                delete newState.iaItems[fullKey];
                delete newState.iaFurnitures[fullKey];

                if (isFurniture) {
                    newState.iaFurnitures[fullKey] = {
                        info: { namespace: XFOODS_NAMESPACE },
                        // ItemsAdder no tiene sección de nivel superior "furniture"/"furnitures": todo
                        // vive bajo "items", y lo que lo hace mueble es el bloque behaviours.furniture
                        // de cada entrada. Confirmado decompilando ItemsAdder_4.0.17.jar (el Converter
                        // interno solo conoce y reordena la clave "items").
                        items: {
                            [itemId]: {
                                enabled: true,
                                display_name: displayName || "Nuevo Mueble",
                                permission: `${XFOODS_NAMESPACE}.furniture.${itemId}`,
                                resource: {
                                    material,
                                    generate: true,
                                    model_path: `${XFOODS_NAMESPACE}:furniture/${subfolder}/${itemId}`
                                },
                                // Esquema real de ItemsAdder (docs oficiales, wiki.itemsadder.com/adding-content/furnitures):
                                // "entity" es una propiedad PLANA de behaviours.furniture (valores en minúscula:
                                // armor_stand/item_frame/item_display/glow_item_frame, por defecto armor_stand si
                                // se omite), no una sección anidada "armor_stand: {...}" ni una clave inventada
                                // "furniture_type". small/solid/hitbox también van planos, como hermanos de entity.
                                behaviours: {
                                    furniture: {
                                        entity: "armor_stand",
                                        small: true,
                                        hitbox: { length: 1, width: 1, height: 1 }
                                    }
                                }
                            }
                        }
                    };
                } else {
                    newState.iaItems[fullKey] = {
                        info: { namespace: XFOODS_NAMESPACE },
                        items: {
                            [itemId]: {
                                enabled: true,
                                display_name: displayName || "Nuevo Ítem",
                                permission: `${XFOODS_NAMESPACE}.${itemId}`,
                                resource: {
                                    material,
                                    generate: true,
                                    textures: [`${XFOODS_NAMESPACE}:item/${subfolder}/${itemId}`]
                                }
                            }
                        }
                    };
                }
            } else {
                if (activeEditor !== 'xcrops' && (item as any).item) delete (item as any).item['itemsadder-id'];
                if (activeEditor === 'xcrops' && (item as any).seed) delete (item as any).seed['itemsadder-id'];
                delete newState.iaItems[`${XFOODS_NAMESPACE}/${leafId(selectedItem)}`];
                delete newState.iaFurnitures[`${XFOODS_NAMESPACE}/${leafId(selectedItem)}`];
            }
        } else {
            const keys = path.split('.');
            let current: any = entry;
            for (let i = 0; i < keys.length - 1; i++) {
                if (!current[keys[i]]) current[keys[i]] = {};
                current = current[keys[i]];
            }
            if (keys[keys.length-1] === 'lore' && typeof value === 'string') {
                current[keys[keys.length-1]] = value.split('\n');
            } else {
                current[keys[keys.length-1]] = value;
            }

            // Cuando el ítem está vinculado a ItemsAdder, el material que manda de verdad es el
            // del config de IA: el plugin construye el ítem desde ItemsAdder e ignora el material
            // de la comida. El material se copiaba al activar la integración pero no se propagaba
            // después, así que cambiarlo en el editor no tenía ningún efecto en el juego.
            // El vínculo puede ser un Ítem o un Mueble de ItemsAdder (solo las Estaciones ofrecen
            // Mueble); solo uno de los dos mapas tiene la entrada en cada momento.
            const iaFullKeySync = `${XFOODS_NAMESPACE}/${leafId(selectedItem)}`;
            const linkedIaItem: any = (newState.iaItems[iaFullKeySync] as any)?.items?.[leafId(selectedItem)];
            const linkedIaFurniture: any = (newState.iaFurnitures[iaFullKeySync] as any)?.items?.[leafId(selectedItem)];
            const linkedIa = linkedIaItem || linkedIaFurniture;

            const esMaterial = path === 'config.item.material' || path === 'config.seed.material';
            if (esMaterial && linkedIa) {
                linkedIa.resource = linkedIa.resource || {};
                linkedIa.resource.material = value;
            }

            // El nombre visible también vive en los dos sitios; mantenerlos sincronizados evita
            // que el ítem/mueble de ItemsAdder se quede con el nombre viejo.
            if (path === 'config.display-name' && linkedIa) {
                linkedIa.display_name = value;
            }
        }
    }
    setProjectState(newState);
  };

  // Permite a los editores de recetas/etapas (que tienen listas dinámicas: añadir/quitar
  // ingredientes, requisitos, etc.) mutar directamente el config del ítem seleccionado,
  // sin tener que pasar por el sistema de rutas plano de updateField().
  /** Para el taller: los ficheros de xItems (recipes/stations/workshop.yml) viajan como extraFiles. */
  const mutateExtraFiles = (fn: (files: EcosystemState['extraFiles']) => EcosystemState['extraFiles']) => {
    if (!projectState) return;
    setProjectState({ ...projectState, extraFiles: fn(projectState.extraFiles) });
  };

  const itemModelOptions = useMemo(() => (projectState ? listItemModels(projectState.rawFiles) : []), [projectState?.rawFiles]);

  const mutateSelectedConfig = (mutator: (config: any) => void) => {
    if (!projectState || !selectedItem) return;
    const newState = { ...projectState };
    const entry = mapFor(newState, activeEditor as PluginEditor)[selectedItem];
    if (!entry) return;
    mutator(entry.config);
    setProjectState(newState);
  };

  /** Igual que mutateSelectedConfig pero da acceso al ConfigEntry entero (para el campo `recipe`,
   * hermano de `config`, que usa CraftingGridEditor). */
  const mutateSelectedEntry = (mutator: (entry: ConfigEntry) => void) => {
    if (!projectState || !selectedItem) return;
    const newState = { ...projectState };
    const entry = mapFor(newState, activeEditor as PluginEditor)[selectedItem];
    if (!entry) return;
    mutator(entry);
    setProjectState(newState);
  };

  /** Para DropsEditor: no hay selectedItem, drops.yml es un único fichero global. */
  const mutateDrops = (mutator: (drops: EcosystemState['drops']) => void) => {
    if (!projectState) return;
    const newState = { ...projectState, drops: { ...projectState.drops } };
    mutator(newState.drops);
    setProjectState(newState);
  };

  /** Para HologramTemplatesEditor: no hay selectedItem, es su propia sección con su propia lista. */
  const mutateHolograms = (mutator: (holograms: EcosystemState['holograms']) => void) => {
    if (!projectState) return;
    const newState = { ...projectState, holograms: { ...projectState.holograms } };
    mutator(newState.holograms);
    setProjectState(newState);
  };

  /**
   * Para IASoundsEditor: metadatos de sounds.json (el .ogg en sí viaja por mutateRawFiles).
   * Forma funcional (setProjectState(prev => ...)) a propósito: al subir un sonido,
   * IASoundsEditor llama a mutateRawFiles y luego a mutateIaSounds seguidos, en el mismo tick.
   * Con la forma no funcional (setProjectState({...projectState, ...})) ambas leían el mismo
   * projectState "stale" (el de cuando se renderizó el componente), así que la segunda llamada
   * pisaba silenciosamente el cambio de la primera -- el .ogg subido desaparecía de rawFiles y
   * solo sobrevivía la entrada de iaSounds (síntoma: "Falta el .ogg" en la fila igual después de
   * subirlo).
   */
  const mutateIaSounds = (mutator: (sounds: EcosystemState['iaSounds']) => void) => {
    setProjectState(prev => {
      if (!prev) return prev;
      const newSounds = { ...prev.iaSounds };
      mutator(newSounds);
      return { ...prev, iaSounds: newSounds };
    });
  };

  /** Para IASoundsEditor: upsert/borrado de un rawFile por inferredPath, sin pasar por handleIAFileUpload (que exige un ítem seleccionado). Forma funcional por el mismo motivo que mutateIaSounds. */
  const mutateRawFiles = (updater: (rawFiles: EcosystemState['rawFiles']) => EcosystemState['rawFiles']) => {
    setProjectState(prev => prev ? { ...prev, rawFiles: updater(prev.rawFiles) } : prev);
  };

  /** Para HologramPlacementsEditor: igual que mutateHolograms, pero sobre las colocaciones en el mundo. */
  const mutateHologramPlacements = (mutator: (placements: EcosystemState['hologramPlacements']) => void) => {
    if (!projectState) return;
    const newState = { ...projectState, hologramPlacements: { ...projectState.hologramPlacements } };
    mutator(newState.hologramPlacements);
    setProjectState(newState);
  };

  /**
   * Para BoomboxSongsEditor: al añadir una canción se llama seguido a mutateRawFiles,
   * mutateIaSounds y mutateSongs en el mismo tick (el .ogg, el sounds.json y el metadato de la
   * canción nacen juntos) — forma funcional obligatoria por el mismo motivo documentado en
   * mutateIaSounds, si no la del medio pisaría el projectState "stale" de la primera.
   */
  const mutateSongs = (mutator: (songs: EcosystemState['songs']) => void) => {
    setProjectState(prev => {
      if (!prev) return prev;
      const newSongs = { ...prev.songs };
      mutator(newSongs);
      return { ...prev, songs: newSongs };
    });
  };

  const handleCreateNew = () => {
    if (!projectState) return;
    const timestamp = Date.now();
    const newState = { ...projectState };
    if (activeEditor === 'ia') {
        const id = prompt("ID del objeto ItemsAdder:");
        if (!id || !selectedNamespace) return;
        const sid = sanitizePath(id);
        const targetFileId = activeCategory === 'furnitures' ? "created_furnitures" : (activeCategory === 'blocks' ? "created_blocks" : "created_items");
        const fullKey = `${selectedNamespace}/${targetFileId}`;

        // "furnitures"/"blocks" son solo el nombre de la pestaña/categoría en la UI: ItemsAdder
        // registra muebles y bloques bajo la misma clave "items" que todo lo demás (ver nota en
        // currentIAKeyName más abajo).
        const keyName = "items";

        let targetMap: any;
        if (activeCategory === 'items') targetMap = newState.iaItems;
        else if (activeCategory === 'blocks') targetMap = newState.iaBlocks;
        else targetMap = newState.iaFurnitures;

        if (!targetMap[fullKey]) {
            targetMap[fullKey] = { 
                info: { namespace: selectedNamespace }, 
                [keyName]: {} 
            };
        }
        if (!targetMap[fullKey][keyName]) targetMap[fullKey][keyName] = {};

        targetMap[fullKey][keyName][sid] = activeCategory === 'furnitures' ? {
            enabled: true,
            display_name: id,
            permission: `${selectedNamespace}.furniture.${sid}`,
            // Sin model_path: hasta que se suba un modelo propio desde el panel de Recursos
            // (handleIAFileUpload, que sí rellena model_path y pone generate:false), la furniture
            // se queda con generate:true a secas — igual que "blocks" arriba. Poner aquí un
            // model_path que apunta a un fichero que todavía no existe es lo que hacía que
            // ItemsAdder fallara al arrancar con "Model file ... not found in any pack" en cuanto
            // se creaba el objeto, antes incluso de subir ningún archivo.
            resource: { material: "PAPER", generate: true },
            behaviours: {
                furniture: {
                    entity: "armor_stand",
                    small: true,
                    hitbox: { length: 1, width: 1, height: 1 }
                }
            }
        } : (activeCategory === 'blocks' ? {
            enabled: true,
            display_name: id,
            permission: `${selectedNamespace}.block.${sid}`,
            // PAPER, no un bloque vanilla: ItemsAdder avisa que usar un material colocable
            // (STONE, DIRT...) como base produce un bloque "glitched" al colocarlo.
            resource: { material: "PAPER", generate: true, textures: [`${selectedNamespace}:block/${sid}`] },
            // Esquema real de bloques de ItemsAdder (wiki.itemsadder.com/adding-content/blocks):
            // todo vive bajo behaviours.block, no bajo "specific_properties" (eso no es un campo
            // real de la API). REAL_NOTE es el tipo recomendado por defecto: bloque 100% real,
            // sin lag, hasta 750 bloques custom en total.
            behaviours: {
                block: {
                    placed_model: { type: "REAL_NOTE" },
                    hardness: 1.5,
                    drop_when_mined: true,
                }
            }
        } : {
            enabled: true,
            display_name: id, 
            resource: { material: "PAPER", generate: true, textures: [`${selectedNamespace}:item/${sid}`] } 
        });
        setProjectState(newState);
        setSelectedItem(sid);
    } else {
        const targetMap = mapFor(newState, activeEditor as PluginEditor);
        const raw = prompt("Id (así se llamará el fichero, y es el id que usa el plugin):", `nuevo_${timestamp}`);
        if (!raw) return;
        const id = sanitizePath(raw);
        if (!id) return;
        if (targetMap[id]) { alert("Ya existe un elemento con ese id."); return; }

        if (activeEditor === 'xfoods') newState.foods[id] = { config: { "display-name": "Nueva Comida", stats: { "food-level": 4, saturation: 2.0, bites: 1, consumable: true }, item: { material: "PORKCHOP" } }, folder: "" };
        else if (activeEditor === 'xcrops') newState.crops[id] = { config: { "display-name": "Nuevo Cultivo", seed: { material: "WHEAT_SEEDS" }, growth: { stages: {} } }, folder: "" };
        else if (activeEditor === 'xpods') newState.pods[id] = { config: { "display-name": "&fNuevo Macetero", item: { material: "FLOWER_POT" }, modifiers: { "growth-speed": 1.0, "nutrient-rate": 1.0, yield: 1.0 }, probabilities: { "pest-chance": 0.05 } }, folder: "" };
        else if (activeEditor === 'xautomation') newState.cropMachines[id] = { config: { "display-name": "&bNueva Máquina", type: "AUTO_WATERER", range: 5, item: { material: "DISPENSER" }, fuel: { "consume-per-action": 1 }, "storage-slots": 9 }, folder: "" };
        else if (activeEditor === 'xitems') newState.items[id] = { config: { "display-name": "&fNuevo Ítem", material: "STICK", "custom-model-data": 0, lore: [], "initial-state": {}, actions: {} }, folder: "" };
        else if (activeEditor === 'xfooditems') newState.foodItems[id] = { config: { "display-name": "&fNuevo Ítem", material: "STICK", "custom-model-data": 0, lore: [], "initial-state": {}, actions: {} }, folder: "" };
        else if (activeEditor === 'xitemsplugin') newState.xItemsPlugin[id] = { config: { "display-name": "&fNuevo Ítem", material: "STICK", "custom-model-data": 0, lore: [], "initial-state": {}, actions: {} }, folder: "" };
        else newState.machines[id] = { config: { "display-name": "Nueva Estación", recipes: {} }, folder: "" };
        setProjectState(newState);
        setSelectedItem(id);
    }
  };

  /**
   * Cambia el id (= nombre de fichero) de un elemento ya creado, conservando su config/folder/recipe.
   * Solo se pide el nombre "hoja" (sin subcarpeta) — si el elemento vivía dentro de una subcarpeta,
   * se mantiene, solo cambia el nombre de fichero dentro de ella.
   */
  const handleRenameItem = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!projectState) return;

    // El botón de detalle (no el de la lista) también se muestra editando ItemsAdder
    // directamente: ahí la estructura es fullKey+items, no el mapa genérico de mapFor.
    if (activeEditor === 'ia') {
        if (!selectedData) return;
        const raw = prompt("Nuevo id:", id);
        if (!raw) return;
        const newId = sanitizePath(raw);
        if (!newId || newId === id) return;

        const newState = { ...projectState };
        const { fullKey } = selectedData as { fullKey: string };
        const targetMap = activeCategory === 'items' ? newState.iaItems : (activeCategory === 'blocks' ? newState.iaBlocks : newState.iaFurnitures);
        const fileConfig = targetMap[fullKey] as any;
        const itemsMap = fileConfig?.[currentIAKeyName];
        if (!itemsMap?.[id]) return;
        if (itemsMap[newId]) { alert("Ya existe un elemento con ese id."); return; }

        itemsMap[newId] = itemsMap[id];
        delete itemsMap[id];
        setProjectState(newState);
        if (selectedItem === id) setSelectedItem(newId);
        return;
    }

    const raw = prompt("Nuevo id:", leafId(id));
    if (!raw) return;
    const newLeaf = sanitizePath(raw);
    if (!newLeaf) return;

    const newState = { ...projectState };
    const currentMap = mapFor(newState, activeEditor as PluginEditor);
    const entry = currentMap[id];
    if (!entry) return;
    const newId = entry.folder ? `${entry.folder}/${newLeaf}` : newLeaf;
    if (newId === id) return;
    if (currentMap[newId]) { alert("Ya existe un elemento con ese id."); return; }

    const oldLeaf = leafId(id);
    if (oldLeaf !== newLeaf) moveLinkedIaEntry(newState, oldLeaf, newLeaf);

    delete currentMap[id];
    currentMap[newId] = entry;
    setProjectState(newState);
    if (selectedItem === id) setSelectedItem(newId);
  };

  const handleCloneItem = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!projectState) return;
    const newState = { ...projectState };

    if (activeEditor === 'ia') {
        if (!selectedData) return;
        const { fullKey } = selectedData as { fullKey: string };
        const targetMap = activeCategory === 'items' ? newState.iaItems : (activeCategory === 'blocks' ? newState.iaBlocks : newState.iaFurnitures);
        const fileConfig = targetMap[fullKey] as any;
        const itemsMap = fileConfig?.[currentIAKeyName];
        if (!itemsMap?.[id]) return;
        let finalId = sanitizePath(`${id}_copy`);
        let counter = 1;
        while (itemsMap[finalId]) { finalId = sanitizePath(`${id}_copy_${counter++}`); }
        itemsMap[finalId] = JSON.parse(JSON.stringify(itemsMap[id]));
        setProjectState(newState);
        setSelectedItem(finalId);
        return;
    }

    const currentMap = mapFor(newState, activeEditor as PluginEditor);
    const originalEntry = currentMap[id];
    if (!originalEntry) return;
    let finalId = sanitizePath(`${id}_copy`);
    let counter = 1;
    while (currentMap[finalId]) { finalId = sanitizePath(`${id}_copy_${counter++}`); }
    const copy = JSON.parse(JSON.stringify(originalEntry));
    currentMap[finalId] = copy;

    cloneLinkedIaEntry(newState, leafId(id), leafId(finalId));

    setProjectState(newState);
    setSelectedItem(finalId);
  };

  /**
   * Borra el elemento seleccionado. A diferencia de Clonar/Renombrar (que solo tocan el mapa
   * genérico vía mapFor), esto también cubre `activeEditor === 'ia'` -- editado directamente
   * desde la pestaña ItemsAdder, con su propia estructura fullKey+items -- y, para los ítems de
   * xFoods/xCrops/Estaciones con la integración IA activada, borra en cascada tanto la entrada
   * IA vinculada como el modelo .json/textura .png que esa entrada referenciaba (ver
   * collectIaRawFilePaths). Sin esto esos ficheros quedaban huérfanos en rawFiles para siempre.
   */
  const handleDeleteItem = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!projectState) return;
    if (!confirm(`¿Borrar "${leafId(id)}"? Si tiene modelo/textura de ItemsAdder asociados, también se borran. No se puede deshacer.`)) return;

    const newState = { ...projectState };
    const pathsToRemove = new Set<string>();

    if (activeEditor === 'ia') {
        if (!selectedData) return;
        const { fullKey, data } = selectedData as { fullKey: string, data: any };
        const targetMap = activeCategory === 'items' ? newState.iaItems : (activeCategory === 'blocks' ? newState.iaBlocks : newState.iaFurnitures);
        const fileConfig = targetMap[fullKey] as any;
        const itemsMap = fileConfig?.[currentIAKeyName];
        if (!itemsMap?.[id]) return;

        collectIaRawFilePaths(data.resource, selectedNamespace || projectState.projectName, newState.rawFiles)
            .forEach(p => pathsToRemove.add(p));

        delete itemsMap[id];
        if (Object.keys(itemsMap).length === 0) delete targetMap[fullKey];
    } else {
        const currentMap = mapFor(newState, activeEditor as PluginEditor);
        const entry = currentMap[id];
        if (!entry) return;

        if (isIAEnabled && linkedIaEntry) {
            const linkedFullKey = `${XFOODS_NAMESPACE}/${leafId(id)}`;
            const linkedMap = iaKind === 'furniture' ? newState.iaFurnitures : newState.iaItems;
            const fileConfig = linkedMap[linkedFullKey] as any;
            const itemsMap = fileConfig?.[currentIAKeyName];

            collectIaRawFilePaths(linkedIaEntry.resource, XFOODS_NAMESPACE, newState.rawFiles)
                .forEach(p => pathsToRemove.add(p));

            if (itemsMap?.[leafId(id)]) {
                delete itemsMap[leafId(id)];
                if (Object.keys(itemsMap).length === 0) delete linkedMap[linkedFullKey];
            }
        }

        delete currentMap[id];
    }

    if (pathsToRemove.size > 0) {
        newState.rawFiles = newState.rawFiles.filter(f => !pathsToRemove.has(f.inferredPath));
    }

    setProjectState(newState);
    if (selectedItem === id) setSelectedItem(null);
  };

  /**
   * rawFiles que ningún ítem/bloque/mueble/sonido/canción referencia ya. Mismo criterio de
   * resolución que collectIaRawFilePaths (model_path+sus texturas, o textures[0] si no hay
   * modelo propio), recorrido sobre TODAS las entradas de iaItems/iaBlocks/iaFurnitures, más los
   * .ogg de sonidos custom (iaSounds) y canciones de xBoomBox (songs), que no cuelgan de ningún
   * resource.* sino que se derivan 1:1 de su propia clave.
   */
  const referencedRawFilePaths = useMemo(() => {
    const refs = new Set<string>();
    if (!projectState) return refs;

    (['iaItems', 'iaBlocks', 'iaFurnitures'] as const).forEach(mapKey => {
        Object.entries(projectState[mapKey]).forEach(([fullKey, fileConfig]) => {
            const ns = fullKey.split('/')[0];
            const itemsMap = (fileConfig as any)?.[currentIAKeyName] || {};
            Object.values(itemsMap).forEach((entry: any) => {
                collectIaRawFilePaths(entry?.resource, ns, projectState.rawFiles).forEach(p => refs.add(p));
            });
        });
    });

    Object.keys(projectState.iaSounds).forEach(fullId => {
        const slashIdx = fullId.indexOf('/');
        if (slashIdx === -1) return;
        const ns = fullId.slice(0, slashIdx);
        const soundId = fullId.slice(slashIdx + 1);
        refs.add(`plugins/ItemsAdder/contents/${ns}/resourcepack/${ns}/sounds/${soundId}.ogg`);
    });

    // xBoomBox siempre vive en su propio namespace fijo (ver BoomboxSongsEditor.NAMESPACE).
    Object.keys(projectState.songs).forEach(songId => {
        refs.add(`plugins/ItemsAdder/contents/xboombox/resourcepack/xboombox/sounds/${songId}.ogg`);
    });

    return refs;
  }, [projectState]);

  const orphanRawFiles = useMemo(() => {
    if (!projectState) return [];
    return projectState.rawFiles.filter(f => !referencedRawFilePaths.has(f.inferredPath));
  }, [projectState, referencedRawFilePaths]);

  const handleDeleteOrphanFiles = (paths: string[]) => {
    const pathSet = new Set(paths);
    setProjectState(prev => prev ? { ...prev, rawFiles: prev.rawFiles.filter(f => !pathSet.has(f.inferredPath)) } : prev);
  };

  const filteredItems = useMemo(() => {
    if (!projectState || activeEditor === 'xdrops' || activeEditor === 'xholograms' || activeEditor === 'xboombox' || activeEditor === 'xworkshop' || activeEditor === 'xcooking') return [];
    if (activeEditor === 'ia') {
        if (!selectedNamespace) return [];
        const result: [string, any][] = [];
        let targetMap: any;
        const keyName = "items";
        if (activeCategory === 'items') targetMap = projectState.iaItems;
        else if (activeCategory === 'blocks') targetMap = projectState.iaBlocks;
        else targetMap = projectState.iaFurnitures;
        Object.entries(targetMap).forEach(([fullKey, config]: [string, any]) => {
            if (fullKey.startsWith(`${selectedNamespace}/`)) {
                const subMap = config[keyName] || {};
                Object.entries(subMap).forEach(([id, data]) => {
                    if (!searchTerm || id.toLowerCase().includes(searchTerm.toLowerCase())) result.push([id, { fullKey, data }]);
                });
            }
        });
        return result;
    } else {
        const targetMap = mapFor(projectState, activeEditor as PluginEditor);
        return Object.entries(targetMap).filter(([id]) => !searchTerm || id.toLowerCase().includes(searchTerm.toLowerCase()));
    }
  }, [projectState, activeEditor, activeCategory, selectedNamespace, searchTerm]);

  const selectedData = useMemo(() => {
    if (!selectedItem || !projectState || activeEditor === 'xdrops' || activeEditor === 'xholograms' || activeEditor === 'xboombox' || activeEditor === 'xworkshop' || activeEditor === 'xcooking') return null;
    if (activeEditor === 'ia') return filteredItems.find(([id]) => id === selectedItem)?.[1];
    return mapFor(projectState, activeEditor as PluginEditor)[selectedItem];
  }, [selectedItem, filteredItems, activeEditor, projectState]);

  const groupedX = useMemo(() => {
    if (!projectState || activeEditor === 'ia' || activeEditor === 'xdrops' || activeEditor === 'xholograms' || activeEditor === 'xboombox' || activeEditor === 'xworkshop' || activeEditor === 'xcooking') return {};
    const targetMap = mapFor(projectState, activeEditor as PluginEditor);
    const groups: Record<string, string[]> = {};
    Object.entries(targetMap).forEach(([id, data]) => {
        if (searchTerm && !id.toLowerCase().includes(searchTerm.toLowerCase())) return;
        const folder = data.folder || "Raíz";
        if (!groups[folder]) groups[folder] = [];
        groups[folder].push(id);
    });
    return groups;
  }, [projectState, activeEditor, searchTerm]);

  const handleIAFileUpload = async (e: any) => {
    let filesList: File[] = [];
    if (e.dataTransfer) {
      e.preventDefault();
      e.stopPropagation();
      filesList = Array.from(e.dataTransfer.files as FileList);
    } else if (e.target && e.target.files) {
      filesList = Array.from(e.target.files);
    }

    if (filesList.length === 0 || !projectState || !selectedItem) return;

    // La sección de xFoods/xCrops/Estaciones sube archivos directamente al ítem de ItemsAdder
    // que quedó vinculado al activar el switch "ItemsAdder" para ese ítem.
    const isFoodContext = activeEditor === 'xfoods' || activeEditor === 'xcrops' || activeEditor === 'xmachines';

    if (isFoodContext) {
        if (!isIAEnabled) {
            alert("Activa primero la integración con ItemsAdder para este ítem.");
            return;
        }
    } else if (!selectedNamespace || !selectedData) {
        return;
    }

    // Solo las Estaciones pueden estar vinculadas a un Mueble en vez de a un Ítem.
    const machineIsFurniture = activeEditor === 'xmachines' && iaKind === 'furniture';

    const newState = { ...projectState };
    // Comidas y cultivos van siempre a su propio namespace; lo creado desde la pestaña de
    // ItemsAdder respeta el namespace elegido en el desplegable.
    const ns = isFoodContext ? XFOODS_NAMESPACE : (selectedNamespace as string);
    const fullKey = isFoodContext ? `${XFOODS_NAMESPACE}/${leafId(selectedItem)}` : (selectedData as any).fullKey;
    const keyName = isFoodContext ? "items" : currentIAKeyName;
    const targetMap: Record<string, any> = isFoodContext
        ? (machineIsFurniture ? newState.iaFurnitures : newState.iaItems)
        : (activeCategory === 'items' ? newState.iaItems : (activeCategory === 'blocks' ? newState.iaBlocks : newState.iaFurnitures));

    // Dentro del YAML de ItemsAdder el ítem se llama por su hoja, no por la ruta del fichero.
    const entryItemId = isFoodContext ? leafId(selectedItem) : selectedItem;

    const iaEntry = targetMap[fullKey];
    if (!iaEntry || !iaEntry[keyName] || !iaEntry[keyName][entryItemId]) return;

    const subfolder = isFoodContext
        ? (activeEditor === 'xfoods' ? 'food' : (activeEditor === 'xcrops' ? 'crops' : 'machines'))
        : (activeCategory === 'furnitures' ? 'furniture' : (activeCategory === 'blocks' ? 'block' : 'item'));
    const modelFolder = isFoodContext
        ? (machineIsFurniture ? `furniture/${subfolder}` : `item/${subfolder}`)
        : subfolder;

    // Helper to add or replace raw file
    const upsertRawFile = (name: string, content: ArrayBuffer, inferredPath: string) => {
        const existingIdx = newState.rawFiles.findIndex(f => f.inferredPath === inferredPath);
        const newFile: StudioFile = { name, content, type: 'raw', inferredPath };
        if (existingIdx !== -1) {
            newState.rawFiles[existingIdx] = newFile;
        } else {
            newState.rawFiles.push(newFile);
        }
    };

    // El nombre del ítem manda: tanto la textura como el modelo se renombran a este nombre
    const modelName = sanitizePath(entryItemId);

    // Mapa de nombre de textura original (referenciado en el JSON) -> nuevo nombre basado en el ID del ítem
    const textureRenameMap: Record<string, string> = {};
    /** Nombres finales de textura que el modelo espera encontrar como .png. */
    let texturasEsperadas = new Set<string>();
    /** Texturas subidas en esta operación, por si el ítem no tiene modelo propio. */
    const texturasSubidas: string[] = [];
    /** Nombres finales que sí hemos recibido, para avisar de los que falten. */
    const texturasRecibidas = new Set<string>();
    const resource = iaEntry[keyName][entryItemId].resource = iaEntry[keyName][entryItemId].resource || {};
    let hasModelJson = false;

    for (const file of filesList) {
      if (file.name.endsWith('.json')) {
        let buffer = await file.arrayBuffer();
        const sanitizedFileName = `${modelName}.json`;
        try {
            const text = new TextDecoder().decode(buffer);
            const model = JSON.parse(text);
            if (model.textures) {
                const textureKeys = Object.keys(model.textures);
                const nombreBase = (v: unknown) =>
                    sanitizePath(String(v).split('/').pop() || String(v)).replace('.png', '');

                // Se cuentan las IMÁGENES distintas, no las claves. Blockbench casi siempre
                // añade una clave "particle" que apunta a la misma textura que otra slot: con
                // el conteo por claves eso parecían "varias texturas" y el modelo pasaba a
                // referenciar "<item>_<original>", mientras que el PNG se guardaba como
                // "<item>". El modelo cargaba, pero sin textura.
                const imagenesDistintas = new Set(Object.values(model.textures).map(nombreBase));
                const usarSufijo = imagenesDistintas.size > 1;

                textureKeys.forEach(key => {
                    const originalName = nombreBase(model.textures[key]);
                    const newName = usarSufijo ? `${modelName}_${originalName}` : modelName;
                    textureRenameMap[originalName] = newName;
                    model.textures[key] = `${ns}:${modelFolder}/${newName}`;
                });

                texturasEsperadas = new Set(Object.values(textureRenameMap));
                buffer = new TextEncoder().encode(JSON.stringify(model, null, 2)).buffer;
            }
        } catch (err) { console.error("Error processing JSON model", err); }

        const targetPath = `plugins/ItemsAdder/contents/${ns}/resourcepack/${ns}/models/${modelFolder}/${sanitizedFileName}`;
        upsertRawFile(sanitizedFileName, buffer, targetPath);

        resource.model_path = `${ns}:${modelFolder}/${modelName}`;
        resource.generate = false;
        hasModelJson = true;
      }
    }

    for (const file of filesList) {
      if (file.name.endsWith('.png')) {
        const buffer = await file.arrayBuffer();
        const originalName = sanitizePath(file.name).replace('.png', '');
        // Si el modelo solo usa una imagen, cualquier PNG que se suba es esa imagen, se llame
        // como se llame en disco. Con varias hay que emparejar por nombre.
        const newName = textureRenameMap[originalName]
            || (texturasEsperadas.size <= 1 ? modelName : originalName);
        texturasRecibidas.add(newName);
        const finalFileName = `${newName}.png`;
        const targetPath = `plugins/ItemsAdder/contents/${ns}/resourcepack/${ns}/textures/${modelFolder}/${finalFileName}`;
        upsertRawFile(finalFileName, buffer, targetPath);
        texturasSubidas.push(`${ns}:${modelFolder}/${newName}`);
      }
    }

    // 'generate' se decide al final, mirando si el ítem TIENE modelo propio, no si venía uno en
    // esta subida concreta. Antes se decidía dentro del bucle de PNG con una variable local: al
    // subir la textura en un paso aparte (o al re-subirla para corregirla) volvía a poner
    // generate: true y pisaba el model_path ya guardado. Con generate: true ItemsAdder fabrica
    // un modelo plano 2D desde la textura e ignora el modelo de Blockbench, así que el ítem se
    // veía completamente distinto.
    if (resource.model_path) {
        resource.generate = false;
        // Con un modelo propio, las texturas salen de dentro del .json. Dejar aquí una lista
        // suelta es, en el mejor caso, redundante, y ambigua para ItemsAdder.
        delete resource.textures;
    } else if (texturasSubidas.length > 0) {
        resource.generate = true;
        resource.textures = [texturasSubidas[0]];
    }
    setProjectState(newState);

    // El fallo más difícil de diagnosticar es que el modelo cargue sin textura, así que si
    // alguna de las que referencia no ha llegado, se dice claramente cuál falta.
    const faltan = [...texturasEsperadas].filter(t => !texturasRecibidas.has(t));
    if (faltan.length > 0) {
        alert(`Archivos vinculados, pero el modelo referencia texturas que no has subido:\n\n`
            + faltan.map(t => `  · ${t}.png`).join('\n')
            + `\n\nSin ellas el modelo se verá sin textura.`);
    } else {
        alert('¡Archivos vinculados!');
    }
  };

  /**
   * Cambia el tipo de entidad del Mueble de una Estación vinculada. "entity" es una propiedad
   * plana de behaviours.furniture (armor_stand/item_frame/item_display/glow_item_frame, en
   * minúsculas) — no una clave inventada "furniture_type" ni una sección anidada por tipo.
   * Solo tiene sentido cuando la Estación está vinculada como Mueble (linkedIaFurnitureEntry).
   */
  const updateLinkedFurnitureType = (newEntity: string) => {
    if (!projectState || !selectedItem) return;
    const fullKey = `${XFOODS_NAMESPACE}/${leafId(selectedItem)}`;
    const newState = { ...projectState };
    const config = newState.iaFurnitures[fullKey] as Record<string, any>;
    const item = config?.items?.[leafId(selectedItem)];
    if (!item) return;

    if (!item.behaviours) item.behaviours = {};
    if (!item.behaviours.furniture) item.behaviours.furniture = {};
    item.behaviours.furniture.entity = newEntity;

    // "small" solo es relevante para armor_stand (ajusta el tamaño del modelo en Blockbench).
    if (newEntity === 'armor_stand') {
        item.behaviours.furniture.small = true;
    } else {
        delete item.behaviours.furniture.small;
    }
    setProjectState(newState);
  };

  /**
   * Cambia un campo plano o de hitbox de behaviours.furniture del Mueble de una Estación
   * vinculada — p.ej. "solid" o "hitbox.height". Es lo que hace que ItemsAdder genere (y
   * limpie solo al romperlo) los bloques BARRIER que cubren el hitbox, en vez de tener que
   * generarlos a mano desde el plugin: MachineFurnitureListener ya resuelve la máquina por la
   * entidad, no por el bloque, así que cualquier click sobre esos BARRIER llega igual.
   */
  const updateLinkedFurnitureField = (path: string, value: unknown) => {
    if (!projectState || !selectedItem) return;
    const fullKey = `${XFOODS_NAMESPACE}/${leafId(selectedItem)}`;
    const newState = { ...projectState };
    const config = newState.iaFurnitures[fullKey] as Record<string, any>;
    const item = config?.items?.[leafId(selectedItem)];
    if (!item) return;

    if (!item.behaviours) item.behaviours = {};
    if (!item.behaviours.furniture) item.behaviours.furniture = {};

    const keys = path.split('.');
    let current: any = item.behaviours.furniture;
    for (let i = 0; i < keys.length - 1; i++) {
        if (!current[keys[i]]) current[keys[i]] = {};
        current = current[keys[i]];
    }
    current[keys[keys.length - 1]] = value;

    setProjectState(newState);
  };

  // Ids tal y como los registra el plugin (sin carpeta): es lo que hay que escribir en las
  // recetas, en harvest.xfoods-id y en el combustible de las máquinas.
  const foodIdOptions = useMemo(
    () => Array.from(new Set(Object.keys(projectState?.foods ?? {}).map(leafId))).sort(),
    [projectState]
  );

  /**
   * Sugerencias para las celdas de CraftingGridEditor/DropsEditor: materiales vanilla tal cual
   * (se interpretan como "vanilla:X" al escribirlos) más los ids de comidas, semillas, maceteros
   * y estaciones ya en formato de ref completo ("xfoods:harina", "xfoodscrops:seed:lettuce",
   * "xfoodscrops:pod:clay_pot"...), para poder usar cualquiera de ellos como ingrediente/drop sin
   * salir del Studio. Las semillas (xcrops/species) faltaban aquí — el ref funcionaba igual si se
   * escribía a mano, pero no salía sugerido en el desplegable.
   */
  const craftIngredientOptions = useMemo(() => {
    const foodRefs = foodIdOptions.map((id) => `xfoods:${id}`);
    const seedRefs = Object.keys(projectState?.crops ?? {}).map((id) => `xfoodscrops:seed:${leafId(id)}`);
    const podRefs = Object.keys(projectState?.pods ?? {}).map((id) => `xfoodscrops:pod:${leafId(id)}`);
    const machineRefs = Object.keys(projectState?.machines ?? {}).map((id) => `xfoods:machine:${leafId(id)}`);
    const customItemRefs = Object.keys(projectState?.items ?? {}).map((id) => `xfoodscrops:item:${leafId(id)}`);
    const foodItemRefs = Object.keys(projectState?.foodItems ?? {}).map((id) => `xfoods:item:${leafId(id)}`);
    return [...MATERIALS, ...foodRefs, ...seedRefs, ...podRefs, ...machineRefs, ...customItemRefs, ...foodItemRefs];
  }, [foodIdOptions, projectState]);

  const foodIaIndex = useMemo(() => buildIaIndex(projectState?.iaItems ?? {}, projectState?.iaFurnitures ?? {}), [projectState?.iaItems, projectState?.iaFurnitures]);
  const foodQuality = useMemo(() => {
    const f = projectState?.extraFiles.find((x) => x.path === 'xFoods/config.yml');
    if (!f) return undefined;
    try { return (jsyaml.load(f.content) as any)?.quality; } catch { return undefined; }
  }, [projectState?.extraFiles]);

  const linkedIaItemEntry = selectedItem && projectState
    ? (projectState.iaItems[`${XFOODS_NAMESPACE}/${leafId(selectedItem)}`] as any)?.items?.[leafId(selectedItem)]
    : undefined;
  const linkedIaFurnitureEntry = selectedItem && projectState
    ? (projectState.iaFurnitures[`${XFOODS_NAMESPACE}/${leafId(selectedItem)}`] as any)?.items?.[leafId(selectedItem)]
    : undefined;
  const linkedIaEntry = linkedIaItemEntry || linkedIaFurnitureEntry;
  const isIAEnabled = !!linkedIaEntry;
  /** Solo las Estaciones distinguen Ítem de Mueble; el resto de secciones siempre son "item". */
  const iaKind: 'item' | 'furniture' | null = linkedIaItemEntry ? 'item' : (linkedIaFurnitureEntry ? 'furniture' : null);

  if (!mounted) return null;

  if (isAutoImporting || isInstallingPreset) {
    return (
        <div className="h-screen flex flex-col items-center justify-center space-y-6 bg-surface-0">
            <div className="relative"><div className="w-24 h-24 border-4 border-accent/20 border-t-accent rounded-full animate-spin" /><Cloud className="absolute inset-0 m-auto w-8 h-8 text-accent animate-pulse" /></div>
            <h2 className="text-lg font-medium text-ink">{isInstallingPreset ? 'Instalando config de Descubrir...' : 'Sincronizando...'}</h2>
        </div>
    );
  }

  if (!projectState) {
    return (
      <div className="max-w-4xl mx-auto py-20 text-center space-y-12 animate-in fade-in zoom-in-95 duration-700">
        <div className="space-y-4">
          <div className="bg-accent/10 p-6 rounded-full w-fit mx-auto border border-accent/20"><Settings2 className="w-16 h-16 text-accent" /></div>
          <h1 className="text-3xl font-semibold text-ink tracking-tight">Studio Workspace</h1>
          <p className="text-ink-2 text-sm max-w-md mx-auto">IA • XFOODS • XCROPS</p>
        </div>
        <div className="grid grid-cols-2 gap-8">
            <div onClick={() => fileInputRef.current?.click()} className="border-2 border-dashed border-line rounded-lg p-16 hover:border-accent/10 hover:bg-accent/5 transition-all cursor-pointer group">
                <input type="file" ref={fileInputRef} onChange={handleFolderUpload} className="hidden" {...({ webkitdirectory: "", directory: "" } as any)} />
                <Upload className="w-12 h-12 text-ink-2 mx-auto mb-6 group-hover:text-accent transition-colors" />
                <p className="text-ink font-medium text-base">Subir Carpeta</p>
            </div>
            <div onClick={() => setIsSyncModalOpen(true)} className="border-2 border-dashed border-blue-500/20 rounded-lg p-16 hover:border-blue-500/10 hover:bg-blue-500/5 transition-all cursor-pointer group">
                <Cloud className="w-12 h-12 text-ink-2 mx-auto mb-6 group-hover:text-blue-400 transition-colors" />
                <p className="text-ink font-medium text-base">xLib Bridge</p>
            </div>
        </div>
        <SyncModal isOpen={isSyncModalOpen} onClose={() => setIsSyncModalOpen(false)} onSync={handleSyncToBridge} onImport={handleImportFromBridge} />
      </div>
    );
  }

  const countFor = (id: string): number => {
    if (id === 'ia') return Object.keys(projectState.iaItems).length + Object.keys(projectState.iaBlocks).length + Object.keys(projectState.iaFurnitures).length;
    if (id === 'xdrops') return Object.keys(projectState.drops.mobDrops.replacements).length + Object.keys(projectState.drops.blockDrops.drops).length;
    if (id === 'xcooking') return projectState.extraFiles.some((f) => f.path === 'xFoods/config.yml') ? 3 : 0;
    if (id === 'xworkshop') return Object.keys(loadDoc(projectState.extraFiles, 'recipes').recipes || {}).length;
    if (id === 'xholograms') return Object.keys(projectState.holograms).length;
    if (id === 'xboombox') return Object.keys(projectState.songs).length;
    return Object.keys(mapFor(projectState, id as PluginEditor)).length;
  };

  const selectEditor = (id: string) => {
    setActiveEditor(id as PluginEditor | 'ia' | 'xdrops' | 'xholograms' | 'xboombox' | 'xworkshop' | 'xcooking');
    setSelectedItem(null);
  };

  const activeGroup = GROUPS.find(g => (g.members as readonly string[]).includes(activeEditor))!;

  return (
    <div className="h-full flex flex-col space-y-6 animate-in slide-in-from-bottom-4 duration-500">
      <header className="panel px-5 py-3.5 flex justify-between items-center gap-6">
        <div className="flex items-center gap-4">
            <div className="flex flex-col gap-1.5">
                <div className="flex items-center gap-0.5 bg-surface-0 p-1 rounded-[8px] border border-line">
                    {GROUPS.map(group => {
                        const activa = (group.members as readonly string[]).includes(activeEditor);
                        const n = group.members.reduce((sum, id) => sum + countFor(id), 0);
                        return (
                            <button key={group.id} onClick={() => { if (!activa) selectEditor(group.members[0]); }}
                                    className="tab" data-active={activa} title={group.desc}>
                                <span className="tab-dot" style={{ background: activa ? group.color : 'var(--color-ink-3)' }} />
                                {group.label}
                                <span className="tab-count">{n}</span>
                            </button>
                        );
                    })}
                </div>
                {activeGroup.members.length > 1 && (
                    <div className="flex items-center gap-0.5 bg-surface-0/60 p-1 rounded-[8px] border border-line/60">
                        {activeGroup.members.map(id => {
                            const sec = SECCIONES.find(s => s.id === id)!;
                            const activa = activeEditor === id;
                            const n = countFor(id);
                            return (
                                <button key={id} onClick={() => selectEditor(id)}
                                        className="tab text-xs" data-active={activa} title={sec.desc}>
                                    <span className="tab-dot" style={{ background: activa ? sec.color : 'var(--color-ink-3)' }} />
                                    {sec.label}
                                    <span className="tab-count">{n}</span>
                                </button>
                            );
                        })}
                    </div>
                )}
            </div>
            {activeEditor === 'ia' && selectedNamespace && (
                <div className="flex flex-col border-l border-line pl-8">
                    <label className="eyebrow mb-1">Pack</label>
                    <select value={selectedNamespace} onChange={(e) => { setSelectedNamespace(e.target.value); setSelectedItem(null); }} className="bg-transparent text-[13px] font-semibold text-accent outline-none cursor-pointer">
                        {availableNamespaces.map(ns => <option key={ns} value={ns} className="bg-surface-1 text-ink">{ns}</option>)}
                    </select>
                </div>
            )}
        </div>
        <div className="flex gap-3">
          <a href="/discover" className="flex items-center gap-2 bg-accent/10 text-accent px-6 py-2.5 rounded-md font-bold hover:bg-accent/20 transition-all border border-accent/20"><Rocket className="w-4 h-4" /> Descubrir</a>
          <button onClick={() => setIsSyncModalOpen(true)} className="flex items-center gap-2 bg-blue-500/10 text-blue-400 px-6 py-2.5 rounded-md font-bold hover:bg-blue-500/20 transition-all border border-blue-500/20"><Cloud className="w-4 h-4" /> Bridge</button>
          {orphanRawFiles.length > 0 && (
            <button onClick={() => setIsOrphanModalOpen(true)} className="flex items-center gap-2 bg-orange-500/10 text-orange-400 px-6 py-2.5 rounded-md font-bold hover:bg-orange-500/20 transition-all border border-orange-500/20">
                <AlertTriangle className="w-4 h-4" /> Recursos Sueltos <span className="bg-orange-400/20 text-[10px] px-1.5 py-0.5 rounded-full">{orphanRawFiles.length}</span>
            </button>
          )}
          <button onClick={() => { setProjectState(null); setSelectedItem(null); clearSnapshot(); }} className="btn btn-ghost">Cerrar</button>
          <button onClick={() => exportEcosystem(projectState)} className="flex items-center gap-2 bg-accent text-accent-ink px-8 py-2.5 rounded-md font-bold hover:opacity-90 transition-all shadow-lg shadow-accent/20"><Download className="w-4 h-4" /> ZIP</button>
        </div>
      </header>

      {activeEditor === 'xcooking' ? (
      <div className="flex-1 panel overflow-hidden p-6 overflow-y-auto">
        <FoodSettingsEditor extraFiles={projectState.extraFiles} mutateExtra={mutateExtraFiles} />
      </div>
      ) : activeEditor === 'xworkshop' ? (
      <div className="flex-1 panel overflow-hidden p-6 overflow-y-auto">
        <WorkshopEditor
          extraFiles={projectState.extraFiles}
          mutateExtra={mutateExtraFiles}
          refOptions={[...craftIngredientOptions, ...Object.keys(projectState.xItemsPlugin).map((id) => `xitems:${leafId(id)}`)]}
          modelOptions={itemModelOptions}
          rawFiles={projectState.rawFiles}
          namespace={selectedNamespace || projectState.projectName}
        />
      </div>
      ) : activeEditor === 'xdrops' ? (
      <div className="flex-1 panel overflow-hidden p-6">
        <DropsEditor drops={projectState.drops} mutate={mutateDrops} refOptions={craftIngredientOptions} />
      </div>
      ) : activeEditor === 'xholograms' ? (
      <div className="flex-1 panel overflow-hidden p-6 overflow-y-auto space-y-6">
        <div className="flex gap-1 bg-surface-0 p-1 rounded-[8px] border border-line w-fit">
          <button onClick={() => setHologramSubTab('templates')} className="tab" data-active={hologramSubTab === 'templates'}>Plantillas</button>
          <button onClick={() => setHologramSubTab('placements')} className="tab" data-active={hologramSubTab === 'placements'}>
            Colocaciones <span className="tab-count">{Object.keys(projectState.hologramPlacements).length}</span>
          </button>
        </div>
        {hologramSubTab === 'templates' ? (
          <HologramTemplatesEditor holograms={projectState.holograms} mutate={mutateHolograms} actionRefOptions={KNOWN_HOLOGRAM_ACTIONS} />
        ) : (
          <HologramPlacementsEditor
            placements={projectState.hologramPlacements}
            templates={projectState.holograms}
            mutate={mutateHologramPlacements}
          />
        )}
      </div>
      ) : activeEditor === 'xboombox' ? (
      <div className="flex-1 panel overflow-hidden p-6 overflow-y-auto space-y-6">
        <BoomboxSongsEditor
          songs={projectState.songs}
          mutateSongs={mutateSongs}
          mutateSounds={mutateIaSounds}
          rawFiles={projectState.rawFiles}
          mutateRawFiles={mutateRawFiles}
        />
      </div>
      ) : (activeEditor === 'ia' && activeCategory === 'sounds') ? (
      <div className="flex-1 panel overflow-hidden p-6 overflow-y-auto space-y-6">
        <div className="p-1 flex gap-2 overflow-x-auto scrollbar-hide bg-surface-0 rounded-[8px] border border-line w-fit">
          <button onClick={() => { setActiveCategory('items'); setSelectedItem(null); }} className="px-4 py-2 text-[10px] font-semibold uppercase rounded-lg transition-all flex-shrink-0 text-ink-2 hover:text-ink">Ítems</button>
          <button onClick={() => { setActiveCategory('blocks'); setSelectedItem(null); }} className="px-4 py-2 text-[10px] font-semibold uppercase rounded-lg transition-all flex-shrink-0 text-ink-2 hover:text-ink">Bloques</button>
          <button onClick={() => { setActiveCategory('furnitures'); setSelectedItem(null); }} className="px-4 py-2 text-[10px] font-semibold uppercase rounded-lg transition-all flex-shrink-0 text-ink-2 hover:text-ink">Muebles</button>
          <button onClick={() => { setActiveCategory('sounds'); setSelectedItem(null); }} className="px-4 py-2 text-[10px] font-semibold uppercase rounded-lg transition-all flex-shrink-0 bg-white/10 text-ink">Sonidos</button>
        </div>
        {selectedNamespace ? (
          <IASoundsEditor
            namespace={selectedNamespace}
            sounds={projectState.iaSounds}
            rawFiles={projectState.rawFiles}
            mutateSounds={mutateIaSounds}
            mutateRawFiles={mutateRawFiles}
          />
        ) : (
          <p className="hint">Elige un namespace arriba primero.</p>
        )}
      </div>
      ) : (
      <div className="flex-1 grid grid-cols-12 gap-6 overflow-hidden">
        <aside className="col-span-3 panel flex flex-col overflow-hidden">
           {activeEditor === 'ia' && (
               <div className="p-4 border-b border-line flex gap-2 overflow-x-auto scrollbar-hide">
                  <button onClick={() => { setActiveCategory('items'); setSelectedItem(null); }} className={cn("px-4 py-2 text-[10px] font-semibold uppercase rounded-lg transition-all flex-shrink-0", activeCategory === 'items' ? "bg-white/10 text-ink" : "text-ink-2 hover:text-ink")}>Ítems</button>
                  <button onClick={() => { setActiveCategory('blocks'); setSelectedItem(null); }} className={cn("px-4 py-2 text-[10px] font-semibold uppercase rounded-lg transition-all flex-shrink-0", activeCategory === 'blocks' ? "bg-white/10 text-ink" : "text-ink-2 hover:text-ink")}>Bloques</button>
                  <button onClick={() => { setActiveCategory('furnitures'); setSelectedItem(null); }} className={cn("px-4 py-2 text-[10px] font-semibold uppercase rounded-lg transition-all flex-shrink-0", activeCategory === 'furnitures' ? "bg-white/10 text-ink" : "text-ink-2 hover:text-ink")}>Muebles</button>
                  <button onClick={() => { setActiveCategory('sounds'); setSelectedItem(null); }} className={cn("px-4 py-2 text-[10px] font-semibold uppercase rounded-lg transition-all flex-shrink-0", "text-ink-2 hover:text-ink")}>Sonidos</button>
               </div>
           )}
           <div className="flex-1 overflow-y-auto p-4 space-y-4">
              <div className="flex gap-2">
                <div className="relative group flex-1">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-ink-3 group-focus-within:text-accent transition-colors" />
                    <input type="text" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} placeholder="Buscar..." className="input pl-9" />
                </div>
                <button onClick={handleCreateNew} className="btn btn-primary px-2.5"><Plus className="w-5 h-5" /></button>
              </div>
              <div className="space-y-1">
                {activeEditor === 'ia' ? (
                    filteredItems.map(([id, entry]) => (
                        <div key={id} onClick={() => setSelectedItem(id)} className="row" data-selected={selectedItem === id}>
                            <span className="truncate flex-1">{id}</span>
                            <span className="badge badge-muted">{entry.fullKey.split('/')[1]}</span>
                        </div>
                    ))
                ) : (
                    Object.entries(groupedX).map(([folder, items]) => (
                        <div key={folder} className="space-y-1">
                            <button onClick={() => setOpenFolders(prev => ({ ...prev, [folder]: !prev[folder] }))} className="w-full flex items-center justify-between px-2 py-1 hover:bg-white/5 rounded-lg transition-colors group">
                                <div className="flex items-center gap-2">{openFolders[folder] ? <ChevronDown className="w-3 h-3 text-ink-2" /> : <ChevronRight className="w-3 h-3 text-ink-2" />}<span className="eyebrow group-hover:text-ink-2">{folder}</span></div>
                            </button>
                            {(openFolders[folder] || folder === "Raíz") && (
                                <div className="space-y-0.5 ml-2 border-l border-line pl-2">
                                    {items.map(id => {
                                        const cfg: any = mapFor(projectState, activeEditor as PluginEditor)[id]?.config ?? {};
                                        const esComida = activeEditor === 'xfoods';
                                        const comestible = cfg.stats?.consumable ?? true;
                                        const conIA = !!projectState.iaItems[`${XFOODS_NAMESPACE}/${leafId(id)}`];
                                        return (
                                            <div key={id} onClick={() => setSelectedItem(id)} className="row group" data-selected={selectedItem === id}>
                                                <span className="truncate flex-1">{leafId(id)}</span>
                                                {esComida && (
                                                    <span className={cn("badge", comestible ? "badge-ok" : "badge-muted")}>
                                                        {comestible ? "comida" : "ingr."}
                                                    </span>
                                                )}
                                                {conIA && <span className="badge badge-ia">3D</span>}
                                                <button onClick={(e) => handleRenameItem(id, e)} title="Renombrar"
                                                        className="opacity-0 group-hover:opacity-100 p-1 hover:bg-white/10 rounded transition-all flex-none">
                                                    <Pencil className="w-3 h-3" />
                                                </button>
                                                <button onClick={(e) => handleCloneItem(id, e)} title="Duplicar"
                                                        className="opacity-0 group-hover:opacity-100 p-1 hover:bg-white/10 rounded transition-all flex-none">
                                                    <Copy className="w-3 h-3" />
                                                </button>
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                        </div>
                    ))
                )}
              </div>
           </div>
        </aside>

        {/* EDITOR */}
        <main className="col-span-6 panel overflow-y-auto p-6">
           {selectedItem && selectedData ? (
             <div className="animate-in fade-in slide-in-from-right-4 duration-300 space-y-10 pb-20">
                <div className="flex justify-between items-start border-b border-line pb-8">
                   <div className="flex gap-6 items-center flex-1">
                      <VisualPreview 
                        mcPath={(activeEditor === 'xfoods' || activeEditor === 'xmachines') ? (resolveFoodModel(String(selectedItem), selectedData.config, foodIaIndex) ?? selectedData.config.item?.material) : activeEditor === 'xitemsplugin' && selectedData.config['item-model'] ? resolveItemModel(selectedData.config['item-model'], projectState.rawFiles, selectedNamespace || projectState.projectName) : (activeEditor === 'ia' ? (selectedData.data.resource?.model_path || selectedData.data.resource?.textures?.[0]) : (activeEditor === 'xcrops' ? selectedData.config.seed?.material : ((activeEditor === 'xitems' || activeEditor === 'xfooditems' || activeEditor === 'xitemsplugin') ? selectedData.config.material : selectedData.config.item?.material)))}
                        rawFiles={projectState.rawFiles} 
                        namespace={activeEditor === 'ia' ? (selectedNamespace || projectState.projectName) : XFOODS_NAMESPACE}
                      />
                      <div className="space-y-1 flex-1">
                         <label className="eyebrow px-1">Identificador del Ítem</label>
                         <h3 className="text-2xl font-semibold text-ink tracking-tight">{selectedItem}</h3>
                      </div>
                   </div>
                   <div className="flex flex-col gap-2">
                        {(activeEditor === 'xfoods' || activeEditor === 'xmachines') && (
                            <button onClick={() => setSelectedItem(null)} className="btn btn-ghost">← Galería</button>
                        )}
                        {activeEditor !== 'ia' && (
                            <button onClick={() => setIsPublishModalOpen(true)} className="btn btn-ghost text-accent"><Rocket className="w-3 h-3"/> Publicar en Descubrir</button>
                        )}
                        <button onClick={(e) => handleCloneItem(selectedItem, e)} className="btn btn-ghost"><Copy className="w-3 h-3"/> Clonar</button>
                        <button onClick={(e) => handleDeleteItem(selectedItem, e)} className="btn btn-danger"><Trash2 className="w-3 h-3"/> Borrar</button>
                   </div>
                </div>

                <div className="space-y-8">
                    <div className="space-y-6">
                        <div className="section-head is-first text-accent"><Info /><h4 className="section-title">Ajustes Base</h4></div>
                        <div className={cn("grid gap-6", activeEditor === 'ia' ? "grid-cols-2" : "grid-cols-3")}>
                            <div className="space-y-2">
                                <label className="label">Nombre Display</label>
                                <input type="text" value={(activeEditor === 'ia' ? selectedData.data.display_name : selectedData.config['display-name']) || ''} onChange={(e) => updateField(activeEditor === 'ia' ? `${currentIAKeyName}.${selectedItem}.display_name` : 'config.display-name', e.target.value, activeEditor === 'ia' ? selectedData.fullKey : undefined)} className="input" />
                            </div>
                            <div className="space-y-2">
                                <label className="label">Material</label>
                                <AutocompleteInput
                                    value={(activeEditor === 'ia' ? selectedData.data.resource?.material : (activeEditor === 'xcrops' ? selectedData.config.seed?.material : ((activeEditor === 'xitems' || activeEditor === 'xfooditems' || activeEditor === 'xitemsplugin') ? selectedData.config.material : selectedData.config.item?.material))) || ''}
                                    onChange={(val) => updateField(activeEditor === 'ia' ? `${currentIAKeyName}.${selectedItem}.resource.material` : (activeEditor === 'xcrops' ? 'config.seed.material' : ((activeEditor === 'xitems' || activeEditor === 'xfooditems' || activeEditor === 'xitemsplugin') ? 'config.material' : 'config.item.material')), val, activeEditor === 'ia' ? selectedData.fullKey : undefined)}
                                    options={MATERIALS} strict placeholder="BREAD" className="input" />
                                {isIAEnabled && activeEditor !== 'ia' && (
                                    <p className="text-[10px] text-ink-2">Se aplica también al ítem de ItemsAdder, que es el que manda mientras la integración esté activa.</p>
                                )}
                            </div>
                            {(activeEditor === 'xfoods' || activeEditor === 'xcrops' || activeEditor === 'xmachines' || activeEditor === 'xitems' || activeEditor === 'xfooditems' || activeEditor === 'xitemsplugin') && (
                                <div className="space-y-2">
                                    <label className="label">Custom Model Data</label>
                                    <input type="number" value={(activeEditor === 'xcrops' ? selectedData.config.seed?.['custom-model-data'] : ((activeEditor === 'xitems' || activeEditor === 'xfooditems' || activeEditor === 'xitemsplugin') ? selectedData.config['custom-model-data'] : selectedData.config.item?.['custom-model-data'])) || 0} onChange={(e) => updateField(activeEditor === 'xcrops' ? 'config.seed.custom-model-data' : ((activeEditor === 'xitems' || activeEditor === 'xfooditems' || activeEditor === 'xitemsplugin') ? 'config.custom-model-data' : 'config.item.custom-model-data'), parseInt(e.target.value))} className="input" />
                                </div>
                            )}
                        </div>
                    </div>

                    {activeEditor === 'xfoods' && (
                        <>
                        <FoodHero config={selectedData.config} quality={foodQuality} />
                        <div className="grid grid-cols-4 gap-4">
                            <div className="bg-surface-2 p-3 rounded-[6px] border border-line"><label className="label">Nivel Comida</label><input type="number" value={selectedData.config.stats?.['food-level'] || 0} onChange={(e) => updateField('config.stats.food-level', parseInt(e.target.value))} className="input" /></div>
                            <div className="bg-surface-2 p-3 rounded-[6px] border border-line"><label className="label">Saturación</label><input type="number" step="0.1" value={selectedData.config.stats?.saturation || 0} onChange={(e) => updateField('config.stats.saturation', parseFloat(e.target.value))} className="input" /></div>
                            <div className="bg-surface-2 p-3 rounded-[6px] border border-line"><label className="label">Mordiscos</label><input type="number" value={selectedData.config.stats?.bites || 1} onChange={(e) => updateField('config.stats.bites', parseInt(e.target.value))} className="input" /></div>
                            <div className="bg-surface-2 p-3 rounded-[6px] border border-line"><label className="label">Ticks Consumo</label><input type="number" value={selectedData.config.stats?.['consumption-ticks'] || 30} onChange={(e) => updateField('config.stats.consumption-ticks', parseInt(e.target.value))} className="input" /></div>
                        </div>
                        <div className="grid grid-cols-3 gap-4 items-start">
                            <div className="space-y-2 col-span-2">
                                <label className="label">¿Se puede comer?</label>
                                <button
                                    type="button"
                                    onClick={() => updateField('config.stats.consumable', !(selectedData.config.stats?.consumable ?? true))}
                                    className={cn("w-full rounded-md px-4 py-3 text-left text-sm font-bold border transition-colors",
                                        (selectedData.config.stats?.consumable ?? true)
                                            ? "bg-green-500/10 border-green-500/40 text-green-300"
                                            : "bg-surface-0 border-line text-ink-2")}>
                                    {(selectedData.config.stats?.consumable ?? true) ? "Sí — es una comida" : "No — es un ingrediente"}
                                </button>
                                <p className="hint">Los ingredientes (carne cruda, queso, lechuga…) deben ir en «No»: si no, el jugador se los come directamente en vez de usarlos en una máquina.</p>
                            </div>
                            <div className="space-y-2">
                                <label className="label">Máximo por pila</label>
                                <input type="number" min={1} max={99} value={selectedData.config.item?.['max-stack'] ?? 64} onChange={(e) => updateField('config.item.max-stack', parseInt(e.target.value))} className="input" />
                            </div>
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <label className="label">Sonido al comer</label>
                                <AutocompleteInput value={selectedData.config.effects?.sound || ''} onChange={(val) => updateField('config.effects.sound', val)} options={SOUNDS} strict placeholder="ENTITY_GENERIC_EAT" className="input" />
                            </div>
                            <div className="space-y-2">
                                <label className="label">Partícula</label>
                                <AutocompleteInput value={selectedData.config.effects?.particle || ''} onChange={(val) => updateField('config.effects.particle', val)} options={PARTICLES} strict placeholder="HAPPY_VILLAGER"
                                    hint={String(selectedData.config.effects?.particle || '') === 'VILLAGER_HAPPY' ? 'VILLAGER_HAPPY se renombró a HAPPY_VILLAGER en 1.20.5.' : undefined}
                                    className="input" />
                            </div>
                        </div>
                        <div className="grid grid-cols-4 gap-4">
                            {(['proteins','carbs','sugars','vitamins'] as const).map(k => (
                                <div key={k} className="bg-surface-2 p-3 rounded-[6px] border border-line">
                                    <label className="label">{k}</label>
                                    <input type="number" value={(selectedData.config.nutrition as any)?.[k] ?? 0} onChange={(e) => updateField(`config.nutrition.${k}`, parseInt(e.target.value))} className="input" />
                                </div>
                            ))}
                        </div>
                        <div className="space-y-2">
                            <label className="label">Lore</label>
                            <textarea rows={4} value={Array.isArray(selectedData.config.lore) ? selectedData.config.lore.join('\n') : ''} onChange={(e) => updateField('config.lore', e.target.value)} className="input" />
                        </div>
                        <div className="space-y-6">
                            <div className="section-head text-orange-400"><Clock /><h4 className="section-title">Expiración</h4></div>
                            <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-2"><label className="label">Minutos</label><input type="number" value={selectedData.config.stats?.['expiry-minutes'] || 0} onChange={(e) => updateField('config.stats.expiry-minutes', parseInt(e.target.value))} className="input" /></div>
                                <div className="space-y-2"><label className="label">ID al Caducar</label><AutocompleteInput value={selectedData.config.stats?.['expired-id'] || ''} onChange={(val) => updateField('config.stats.expired-id', val)} options={foodIdOptions} className="input" /></div>
                            </div>
                        </div>
                        <div className="space-y-6">
                            <div className="section-head text-red-400"><Binary /><h4 className="section-title">Integración RPXHealth</h4></div>
                            <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-2"><label className="label">ID Enfermedad</label><input type="text" value={selectedData.config.integration?.['disease-id'] || ''} onChange={(e) => updateField('config.integration.disease-id', e.target.value)} className="input" /></div>
                                <div className="space-y-2"><label className="label">Probabilidad</label><input type="number" step="0.01" value={selectedData.config.integration?.['disease-chance'] || 0} onChange={(e) => updateField('config.integration.disease-chance', parseFloat(e.target.value))} className="input" /></div>
                            </div>
                        </div>
                        <div className="space-y-6">
                            <div className="section-head text-pink-400"><Zap /><h4 className="section-title">Efectos de Poción (Subidón / Bajón)</h4></div>
                            <PotionEffectsEditor
                                potion={(selectedData.config.effects?.potion as PotionConfig) || {}}
                                mutate={(fn) => mutateSelectedConfig((cfg) => {
                                    if (!cfg.effects) cfg.effects = {};
                                    if (!cfg.effects.potion) cfg.effects.potion = {};
                                    fn(cfg.effects.potion);
                                })}
                            />
                        </div>
                        <div className="space-y-6">
                             <div className="section-head justify-between text-ok"><h4 className="section-title">Comandos</h4><button onClick={() => { const newState = {...projectState}; const food = (newState.foods[selectedItem as string].config as any); if(!food.commands) food.commands = []; (food.commands as any).push(""); setProjectState(newState); }} className="text-[10px] font-bold text-green-400">+ AÑADIR</button></div>
                             <p className="hint -mt-2">Para dar efectos de poción usa la sección de arriba. Usa esto solo para mensajes u otros comandos (dar ítems, dinero, teletransportar, etc.).</p>
                             <div className="space-y-2">{(Array.isArray(selectedData.config.commands) ? selectedData.config.commands : []).map((cmd: string, idx: number) => (
                                <CommandActionRow
                                    key={idx}
                                    value={cmd}
                                    onChange={(newRaw) => { const newState = {...projectState}; (newState.foods[selectedItem as string].config.commands as any)[idx] = newRaw; setProjectState(newState); }}
                                    onRemove={() => { const newState = {...projectState}; (newState.foods[selectedItem as string].config.commands as any).splice(idx, 1); setProjectState(newState); }}
                                />
                             ))}</div>
                        </div>
                        </>
                    )}

                    {activeEditor === 'xcrops' && (
                         <div className="space-y-8">
                             <div className="space-y-6">
                                <div className="section-head text-lime-400"><Sprout /><h4 className="section-title">Semilla</h4></div>
                                <div className="grid grid-cols-2 gap-4">
                                    <div className="space-y-2"><label className="label">Nombre de la Semilla</label><input type="text" value={selectedData.config.seed?.['display-name'] || ''} onChange={(e) => updateField('config.seed.display-name', e.target.value)} className="input" /></div>
                                    <div className="space-y-2"><label className="label">ItemsAdder ID (semilla)</label><input type="text" value={selectedData.config.seed?.['itemsadder-id'] || ''} onChange={(e) => updateField('config.seed.itemsadder-id', e.target.value)} placeholder="opcional" className="input" /></div>
                                </div>
                                <div className="space-y-2"><label className="label">Lore de la Semilla</label><textarea rows={3} value={Array.isArray(selectedData.config.seed?.lore) ? selectedData.config.seed.lore.join('\n') : ''} onChange={(e) => updateField('config.seed.lore', e.target.value)} className="input" /></div>
                                <div className="space-y-2">
                                    <label className="label">ID de Vínculo (requirements.seed-nbt)</label>
                                    <input type="text" value={selectedData.config.requirements?.['seed-nbt'] || ''} onChange={(e) => updateField('config.requirements.seed-nbt', e.target.value)} placeholder={selectedItem || ''} className="input" />
                                    <p className="hint">Lo natural es que coincida con el identificador &quot;{selectedItem}&quot;. El plugin resuelve la semilla por ambos, así que un valor distinto también funciona.</p>
                                </div>
                             </div>

                             <div className="space-y-6">
                                <div className="section-head text-green-400"><FolderSearch /><h4 className="section-title">Etapas de Crecimiento</h4></div>
                                <CropStagesEditor
                                    stages={(selectedData.config.growth?.stages as Record<string, any>) || {}}
                                    mutate={(fn) => mutateSelectedConfig((cfg) => {
                                        if (!cfg.growth) cfg.growth = {};
                                        if (!cfg.growth.stages) cfg.growth.stages = {};
                                        fn(cfg.growth.stages);
                                    })}
                                />
                             </div>

                             <div className="space-y-6">
                                <div className="section-head text-purple-400"><Clock /><h4 className="section-title">Marchitamiento y Visuales</h4></div>
                                <div className="grid grid-cols-2 gap-4">
                                    <div className="space-y-2"><label className="label">Marchita sin nutrientes tras (segundos)</label><input type="number" value={selectedData.config.growth?.['wither-time'] ?? 2400} onChange={(e) => updateField('config.growth.wither-time', parseInt(e.target.value))} className="input" /></div>
                                    <div className="space-y-2"><label className="label">Título del Holograma</label><input type="text" value={selectedData.config.visuals?.['hologram-title'] || ''} onChange={(e) => updateField('config.visuals.hologram-title', e.target.value)} placeholder="&fPlanta" className="input" /></div>
                                </div>
                             </div>

                             <div className="space-y-6">
                                <div className="section-head text-accent"><Sprout /><h4 className="section-title">Cosecha</h4></div>
                                <div className="grid grid-cols-3 gap-4">
                                    <div className="space-y-2 col-span-2"><label className="label">Ítem xFoods al Cosechar</label><AutocompleteInput value={selectedData.config.harvest?.['xfoods-id'] || ''} onChange={(val) => updateField('config.harvest.xfoods-id', val)} options={foodIdOptions} className="input" /></div>
                                    <div className="space-y-2"><label className="label">Cantidad</label><input type="number" min={1} value={selectedData.config.harvest?.amount ?? 1} onChange={(e) => updateField('config.harvest.amount', parseInt(e.target.value))} className="input" /></div>
                                </div>
                                <div className="space-y-2"><label className="label">Mensaje al Cosechar</label><input type="text" value={selectedData.config.harvest?.message || ''} onChange={(e) => updateField('config.harvest.message', e.target.value)} placeholder="&aCosechado." className="input" /></div>
                             </div>
                         </div>
                    )}

                    {activeEditor === 'xpods' && (
                        <div className="space-y-6">
                            <div className="section-head text-lime-400"><Flower2 /><h4 className="section-title">Modificadores del Macetero</h4></div>
                            <div className="grid grid-cols-3 gap-6">
                                <div className="space-y-2">
                                    <label className="label">Velocidad de crecimiento</label>
                                    <input type="number" step="0.05" min={0.05} value={(selectedData.config.modifiers as any)?.['growth-speed'] ?? 1.0} onChange={(e) => updateField('config.modifiers.growth-speed', parseFloat(e.target.value))} className="input" />
                                    <p className="hint">1.0 = duración tal cual la define la especie. 2.0 = el doble de rápido.</p>
                                </div>
                                <div className="space-y-2">
                                    <label className="label">Consumo de nutrientes</label>
                                    <input type="number" step="0.1" min={0} value={(selectedData.config.modifiers as any)?.['nutrient-rate'] ?? 1.0} onChange={(e) => updateField('config.modifiers.nutrient-rate', parseFloat(e.target.value))} className="input" />
                                    <p className="hint">Multiplica la pérdida de calidad por descuido. Menos de 1.0 = perdona.</p>
                                </div>
                                <div className="space-y-2">
                                    <label className="label">Multiplicador de cosecha</label>
                                    <input type="number" step="0.1" min={0.1} value={(selectedData.config.modifiers as any)?.yield ?? 1.0} onChange={(e) => updateField('config.modifiers.yield', parseFloat(e.target.value))} className="input" />
                                </div>
                            </div>
                            <div className="space-y-2 max-w-sm">
                                <label className="label">Probabilidad de plaga (por minuto)</label>
                                <input type="number" step="0.01" min={0} max={1} value={(selectedData.config.probabilities as any)?.['pest-chance'] ?? 0.05} onChange={(e) => updateField('config.probabilities.pest-chance', parseFloat(e.target.value))} className="input" />
                                <p className="hint">Entre 0.0 y 1.0. Con 0.05 la planta tiene un 5% de infectarse cada minuto.</p>
                            </div>

                            <div className="section-head text-orange-400"><Hammer /><h4 className="section-title">Crafteo</h4></div>
                            <CraftingGridEditor
                                recipe={selectedData.recipe}
                                onChange={(recipe) => mutateSelectedEntry((entry) => { entry.recipe = recipe; })}
                                refOptions={craftIngredientOptions}
                                resultLabel={String(selectedData.config['display-name'] || selectedItem)}
                            />
                        </div>
                    )}

                    {activeEditor === 'xautomation' && (
                        <div className="space-y-6">
                            <div className="section-head text-cyan-400"><Cpu /><h4 className="section-title">Máquina de Automatización</h4></div>
                            <div className="grid grid-cols-2 gap-6">
                                <div className="space-y-2">
                                    <label className="label">Tipo</label>
                                    <select value={(selectedData.config.type as string) || 'AUTO_WATERER'} onChange={(e) => updateField('config.type', e.target.value)} className="input">
                                        {AUTOMATION_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
                                    </select>
                                    {selectedData.config.type === 'SMART_LIGHT' && (selectedData.config.item as any)?.material !== 'REDSTONE_LAMP' && (
                                        <p className="hint text-danger">SMART_LIGHT solo funciona con material REDSTONE_LAMP: el plugin enciende y apaga el bloque, y solo sabe hacerlo con lámparas de redstone.</p>
                                    )}
                                </div>
                                <div className="space-y-2">
                                    <label className="label">Radio de acción (bloques)</label>
                                    <input type="number" min={1} value={(selectedData.config.range as number) ?? 5} onChange={(e) => updateField('config.range', parseInt(e.target.value))} className="input" />
                                </div>
                            </div>
                            <div className="grid grid-cols-3 gap-6">
                                <div className="space-y-2">
                                    <label className="label">Combustible: comida xFoods</label>
                                    <AutocompleteInput value={((selectedData.config.fuel as any)?.['xfoods-id']) || ''} onChange={(val) => updateField('config.fuel.xfoods-id', val)} options={foodIdOptions} className="input" />
                                </div>
                                <div className="space-y-2">
                                    <label className="label">…o material de vanilla</label>
                                    <AutocompleteInput value={((selectedData.config.fuel as any)?.material) || ''} onChange={(val) => updateField('config.fuel.material', val)} options={MATERIALS} strict placeholder="BONE_MEAL" className="input" />
                                </div>
                                <div className="space-y-2">
                                    <label className="label">Gasto por acción</label>
                                    <input type="number" min={1} value={((selectedData.config.fuel as any)?.['consume-per-action']) ?? 1} onChange={(e) => updateField('config.fuel.consume-per-action', parseInt(e.target.value))} className="input" />
                                </div>
                            </div>
                            <div className="space-y-2 max-w-xs">
                                <label className="label">Huecos de almacén</label>
                                <input type="number" min={1} value={(selectedData.config['storage-slots'] as number) ?? 9} onChange={(e) => updateField('config.storage-slots', parseInt(e.target.value))} className="input" />
                                <p className="hint">Lo usa el recolector para guardar la cosecha, y limita cuánto combustible cabe.</p>
                            </div>
                        </div>
                    )}

                    {(activeEditor === 'xitems' || activeEditor === 'xfooditems' || activeEditor === 'xitemsplugin') && (
                        <div className="space-y-6">
                            <div className="space-y-2">
                                <label className="label">Lore</label>
                                <textarea rows={3} value={Array.isArray(selectedData.config.lore) ? selectedData.config.lore.join('\n') : ''} onChange={(e) => updateField('config.lore', e.target.value)} className="input" placeholder={"Una línea por renglón"} />
                            </div>
                            <div className="section-head text-pink-400"><Zap /><h4 className="section-title">Estado inicial</h4></div>
                            <p className="hint -mt-4">Contadores/interruptores con los que nace cada unidad de este ítem (ver org.aifusp.dev.xLib.items.ItemState) — opcional, las acciones que los usan ya asumen su propio valor por defecto si no se pone nada aquí.</p>
                            <InitialStateEditor
                                state={(selectedData.config['initial-state'] as InitialStateConfig) || {}}
                                mutate={(fn) => mutateSelectedConfig((cfg) => {
                                    if (!cfg['initial-state']) cfg['initial-state'] = {};
                                    fn(cfg['initial-state'] as InitialStateConfig);
                                })}
                            />
                            <div className="section-head text-pink-400"><Zap /><h4 className="section-title">Acciones</h4></div>
                            <p className="hint -mt-4">Qué pasa al usar este ítem — sin esto es un ítem custom silencioso, sin comportamiento propio.</p>
                            <ItemActionsEditor
                                actions={(selectedData.config.actions as ItemActionsConfig) || {}}
                                actionRefOptions={KNOWN_ITEM_ACTIONS}
                                modelOptions={itemModelOptions}
                                ensureInitialState={(key, value) => mutateSelectedConfig((cfg) => {
                                    if (!cfg['initial-state']) cfg['initial-state'] = {};
                                    if (cfg['initial-state'][key] === undefined) cfg['initial-state'][key] = value;
                                })}
                                mutate={(fn) => mutateSelectedConfig((cfg) => {
                                    if (!cfg.actions) cfg.actions = {};
                                    fn(cfg.actions as ItemActionsConfig);
                                })}
                            />
                            {activeEditor === 'xitemsplugin' && (
                                <ItemAppearancePanel
                                    config={selectedData.config}
                                    mutate={mutateSelectedConfig}
                                    rawFiles={projectState.rawFiles}
                                    namespace={selectedNamespace || projectState.projectName}
                                    modelOptions={itemModelOptions}
                                />
                            )}
                        </div>
                    )}

                    {activeEditor === 'xmachines' && (
                         <div className="space-y-8">
                            <div>
                                <div className="section-head is-first text-lime-400"><Hammer /><h4 className="section-title">Cómo se consigue esta estación</h4></div>
                                <p className="hint mb-4">Receta de mesa de crafteo para obtener el ítem colocable. Sin esto, solo se consigue con /xfoods machine give.</p>
                                <CraftingGridEditor
                                    recipe={selectedData.recipe}
                                    onChange={(recipe) => mutateSelectedEntry((entry) => { entry.recipe = recipe; })}
                                    refOptions={craftIngredientOptions}
                                    resultLabel={String(selectedData.config['display-name'] || selectedItem)}
                                />
                            </div>
                            <div className="section-head text-orange-400"><Flame /><h4 className="section-title">Recetas de la Estación</h4></div>
                            <p className="hint -mt-4">Lo que la estación ya colocada cocina/procesa cuando un jugador la usa — distinto de la receta de arriba.</p>
                            <MachineRecipesEditor
                                config={selectedData.config as { 'is-refrigerator'?: boolean; recipes?: Record<string, any> }}
                                mutate={mutateSelectedConfig}
                                foodOptions={foodIdOptions}
                                resolve={(ref) => resolveRef(ref, projectState.foods, foodIaIndex, projectState.machines)}
                                rawFiles={projectState.rawFiles}
                            />
                         </div>
                    )}

                    {activeEditor === 'ia' && (
                        <div className="space-y-8">
                            <div
                                onDragOver={(e) => { e.preventDefault(); e.stopPropagation(); }}
                                onDrop={handleIAFileUpload}
                                className="bg-surface-0 p-8 rounded-lg border-2 border-dashed border-line space-y-6 transition-colors hover:border-accent/30"
                            >
                                <div className="flex justify-between items-center"><h4 className="eyebrow">Recursos <span className="text-ink-3 normal-case font-medium">(arrastra .png / .json aquí)</span></h4><button onClick={() => iaFileInputRef.current?.click()} className="badge badge-ia">Inyectar</button><input type="file" ref={iaFileInputRef} onChange={handleIAFileUpload} className="hidden" accept=".png,.json" multiple /></div>
                                <div className="space-y-4">
                                    <div className="space-y-2"><label className="label">Ruta Modelo</label><input type="text" value={selectedData.data.resource?.model_path || ''} onChange={(e) => updateField(`${currentIAKeyName}.${selectedItem}.resource.model_path`, e.target.value, selectedData.fullKey)} className="input" /></div>
                                    <label className="flex items-center gap-3 cursor-pointer"><div className="relative"><input type="checkbox" checked={selectedData.data.resource?.generate || false} onChange={(e) => updateField(`${currentIAKeyName}.${selectedItem}.resource.generate`, e.target.checked, selectedData.fullKey)} className="sr-only" /><div className={cn("w-8 h-4 rounded-full transition-colors", selectedData.data.resource?.generate ? "bg-green-500" : "bg-surface-2")}></div><div className={cn("absolute top-0.5 left-0.5 w-3 h-3 bg-white rounded-full transition-transform", selectedData.data.resource?.generate ? "translate-x-4" : "")}></div></div><span className="eyebrow">Auto-Gen 2D</span></label>
                                </div>
                            </div>

                            <div className="bg-surface-0 p-8 rounded-lg border border-line space-y-6">
                                <div className="section-head text-green-400"><CheckCircle2 /><h4 className="section-title">Estado y Permisos</h4></div>
                                <div className="grid grid-cols-2 gap-6">
                                    <div className="space-y-2">
                                        <label className="label">Permiso de Colocación</label>
                                        <input type="text" value={selectedData.data.permission || ''} onChange={(e) => updateField(`${currentIAKeyName}.${selectedItem}.permission`, e.target.value, selectedData.fullKey)} className="input" />
                                    </div>
                                    <div className="flex items-center h-full pt-6">
                                        <label className="flex items-center gap-3 cursor-pointer group/enabled">
                                            <div className="relative">
                                                <input type="checkbox" checked={selectedData.data.enabled ?? true} onChange={(e) => updateField(`${currentIAKeyName}.${selectedItem}.enabled`, e.target.checked, selectedData.fullKey)} className="sr-only" />
                                                <div className={cn("w-8 h-4 rounded-full transition-colors", (selectedData.data.enabled ?? true) ? "bg-green-500" : "bg-surface-2")}></div>
                                                <div className={cn("absolute top-0.5 left-0.5 w-3 h-3 bg-white rounded-full transition-transform", (selectedData.data.enabled ?? true) ? "translate-x-4" : "")}></div>
                                            </div>
                                            <span className="eyebrow">Habilitado</span>
                                        </label>
                                    </div>
                                </div>
                            </div>

                            {activeCategory === 'furnitures' && (
                                <>
                                <div className="grid grid-cols-2 gap-6">
                                    <div className="bg-surface-0 p-6 rounded-md border border-line space-y-4">
                                        <h4 className="section-title">Tipo de Mueble</h4>
                                        {/* "entity" es una propiedad PLANA de behaviours.furniture, en minúsculas
                                            (armor_stand/item_frame/item_display/glow_item_frame). No existe una
                                            clave "furniture_type" ni una sección anidada por tipo: ver docs
                                            oficiales en wiki.itemsadder.com/adding-content/furnitures/example. */}
                                        <select
                                            value={selectedData.data.behaviours?.furniture?.entity || 'armor_stand'}
                                            onChange={(e) => {
                                                const newEntity = e.target.value;
                                                const newState = { ...projectState } as EcosystemState;
                                                const config = newState.iaFurnitures[selectedData.fullKey] as Record<string, any>;
                                                const item = config.items[selectedItem as string];

                                                if (!item.behaviours) item.behaviours = { furniture: {} };
                                                item.behaviours.furniture.entity = newEntity;

                                                // "small" solo es relevante para armor_stand.
                                                if (newEntity === 'armor_stand') {
                                                    item.behaviours.furniture.small = true;
                                                } else {
                                                    delete item.behaviours.furniture.small;
                                                }
                                                setProjectState(newState);
                                            }}
                                            className="input"
                                        >
                                            <option value="armor_stand">armor_stand (Suelo/Cajas)</option>
                                            <option value="item_frame">item_frame (Pared/Planos)</option>
                                            <option value="glow_item_frame">glow_item_frame (Pared Brillante)</option>
                                            <option value="item_display">item_display (Libre, escalable/rotable)</option>
                                        </select>
                                    </div>
                                    <div className="bg-surface-0 p-6 rounded-md border border-line space-y-4">
                                        <h4 className="section-title">Hitbox (Colisión)</h4>
                                        <div className="grid grid-cols-3 gap-3">
                                            {['length', 'width', 'height'].map(dim => (
                                                <div key={dim} className="bg-black/20 p-2 rounded-lg border border-line">
                                                    <label className="label">{dim}</label>
                                                    <input type="number" step="0.1" value={selectedData.data.behaviours?.furniture?.hitbox?.[dim] || 1} onChange={(e) => updateField(`items.${selectedItem}.behaviours.furniture.hitbox.${dim}`, parseFloat(e.target.value), selectedData.fullKey)} className="input" />
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                </div>

                                <div className="grid grid-cols-2 gap-6">
                                    <div className="bg-surface-0 p-6 rounded-md border border-line space-y-4">
                                        <h4 className="section-title">Interacción</h4>
                                        <div className="space-y-4">
                                            <div className="space-y-1">
                                                <label className="label">Nivel Luz (0-15)</label>
                                                <input type="number" min="0" max="15" value={selectedData.data.behaviours?.furniture?.light_level || 0} onChange={(e) => updateField(`items.${selectedItem}.behaviours.furniture.light_level`, parseInt(e.target.value), selectedData.fullKey)} className="input" />
                                            </div>
                                            <label className="flex items-center gap-3 cursor-pointer">
                                                <input type="checkbox" checked={selectedData.data.behaviours?.furniture?.solid || false} onChange={(e) => updateField(`items.${selectedItem}.behaviours.furniture.solid`, e.target.checked, selectedData.fullKey)} className="rounded bg-black border-line-strong text-purple-400" />
                                                <span className="eyebrow">Sólido (hitbox de barreras)</span>
                                            </label>
                                        </div>
                                    </div>
                                    {selectedData.data.behaviours?.furniture?.entity === 'item_frame' && (
                                        <div className="bg-surface-0 p-6 rounded-md border border-line space-y-4">
                                            <h4 className="section-title">Colocable en</h4>
                                            <div className="grid grid-cols-3 gap-3">
                                                {['walls', 'ceiling', 'floor'].map(side => (
                                                    <label key={side} className="flex items-center gap-2 cursor-pointer group/opt">
                                                        <input
                                                            type="checkbox"
                                                            checked={selectedData.data.behaviours?.furniture?.placeable_on?.[side] ?? (side === 'walls')}
                                                            onChange={(e) => updateField(`items.${selectedItem}.behaviours.furniture.placeable_on.${side}`, e.target.checked, selectedData.fullKey)}
                                                            className="rounded bg-black border-line-strong text-purple-400"
                                                        />
                                                        <span className="label mb-0 group-hover/opt:text-ink transition-colors">{side}</span>
                                                    </label>
                                                ))}
                                            </div>
                                        </div>
                                    )}
                                </div>
                                </>
                            )}

                            {activeCategory === 'blocks' && (
                                <>
                                <div className="grid grid-cols-2 gap-6">
                                    <div className="bg-surface-0 p-6 rounded-md border border-line space-y-4">
                                        <h4 className="section-title">Tipo de Generación</h4>
                                        {/* behaviours.block.placed_model.type: cada tipo usa un bloque vanilla
                                            distinto por debajo, con su propio límite de bloques custom en total
                                            para todo el server (no solo este namespace). Ver
                                            wiki.itemsadder.com/adding-content/blocks. */}
                                        <select
                                            value={selectedData.data.behaviours?.block?.placed_model?.type || 'REAL_NOTE'}
                                            onChange={(e) => updateField(`items.${selectedItem}.behaviours.block.placed_model.type`, e.target.value, selectedData.fullKey)}
                                            className="input"
                                        >
                                            <option value="REAL_NOTE">REAL_NOTE (recomendado, hasta 750)</option>
                                            <option value="REAL">REAL (mushroom, hasta 191)</option>
                                            <option value="REAL_TRANSPARENT">REAL_TRANSPARENT (con transparencia, hasta 63)</option>
                                            <option value="REAL_WIRE">REAL_WIRE (tripwire, hasta 127)</option>
                                            <option value="TILE">TILE (spawner, ilimitado, no usar para menas)</option>
                                            <option value="FIRE">FIRE (bloque de fuego, hasta 14)</option>
                                        </select>
                                        <p className="hint">Todos los tipos son bloques 100% reales, sin lag ni entidades (salvo TILE, que retextura un spawner).</p>
                                    </div>
                                    <div className="bg-surface-0 p-6 rounded-md border border-line space-y-4">
                                        <h4 className="section-title">Rotación Direccional</h4>
                                        <p className="hint -mt-2">Ocupa 4-6 ids de bloque custom por cada bloque (uno por cara). Requiere IA 4.0.10+.</p>
                                        <select
                                            value={selectedData.data.behaviours?.block?.placed_model?.directional_mode || ''}
                                            onChange={(e) => {
                                                const v = e.target.value;
                                                const newState = { ...projectState } as EcosystemState;
                                                const config = newState.iaBlocks[selectedData.fullKey] as Record<string, unknown>;
                                                const items = config?.items as Record<string, unknown> | undefined;
                                                const item = items?.[selectedItem as string] as Record<string, unknown> | undefined;
                                                const behaviours = item?.behaviours as Record<string, unknown> | undefined;
                                                const block = behaviours?.block as Record<string, unknown> | undefined;
                                                const placedModel = block?.placed_model as Record<string, unknown> | undefined;
                                                if (placedModel) {
                                                    if (v) {
                                                        placedModel.directional_mode = v;
                                                        // Sin esto el bloque se queda con el resource de 1 sola textura de
                                                        // siempre y sale directamente roto ("Not enough textures for
                                                        // directional block") en cuanto ItemsAdder recarga.
                                                        syncDirectionalBlockResource(newState, selectedData.fullKey, selectedItem as string);
                                                    } else {
                                                        delete placedModel.directional_mode;
                                                    }
                                                }
                                                setProjectState(newState);
                                            }}
                                            className="input"
                                        >
                                            <option value="">Ninguna</option>
                                            <option value="ALL">ALL (como un tronco + dropper)</option>
                                            <option value="LOG">LOG (como un tronco vanilla)</option>
                                            <option value="FURNACE">FURNACE (como un horno vanilla)</option>
                                            <option value="DROPPER">DROPPER (como un dispensador)</option>
                                        </select>
                                        {(() => {
                                            const mode = selectedData.data.behaviours?.block?.placed_model?.directional_mode as string | undefined;
                                            const roles = mode ? DIRECTIONAL_FACE_ROLES[mode] : undefined;
                                            if (!roles || !projectState) return null;
                                            const ns = selectedData.fullKey.split('/')[0];
                                            const sid = selectedItem as string;
                                            return (
                                                <div className="space-y-2 pt-2 border-t border-line">
                                                    <p className="hint">Sube una textura por rol. El que dejes sin subir usa de momento la textura base del bloque, para que el modelo generado nunca se quede corto de caras.</p>
                                                    {roles.map(role => {
                                                        const uploaded = projectState.rawFiles.some(f => f.inferredPath === directionalFaceTexturePath(ns, sid, role.key));
                                                        return (
                                                            <label key={role.key} className="flex items-center justify-between gap-3 cursor-pointer">
                                                                <span className="label">{role.label}{uploaded ? " ✓" : ""}</span>
                                                                <input
                                                                    type="file"
                                                                    accept=".png"
                                                                    className="hidden"
                                                                    onChange={async (ev) => {
                                                                        const file = ev.target.files?.[0];
                                                                        if (!file || !projectState) return;
                                                                        const buffer = await file.arrayBuffer();
                                                                        const ns2 = { ...projectState } as EcosystemState;
                                                                        const inferredPath = directionalFaceTexturePath(ns, sid, role.key);
                                                                        const newFile: StudioFile = { name: `${sid}_${role.key}.png`, content: buffer, type: 'raw', inferredPath };
                                                                        const existingIdx = ns2.rawFiles.findIndex(f => f.inferredPath === inferredPath);
                                                                        if (existingIdx !== -1) ns2.rawFiles[existingIdx] = newFile; else ns2.rawFiles.push(newFile);
                                                                        syncDirectionalBlockResource(ns2, selectedData.fullKey, sid);
                                                                        setProjectState(ns2);
                                                                    }}
                                                                />
                                                                <span className="badge badge-ia">{uploaded ? "Cambiar" : "Subir"}</span>
                                                            </label>
                                                        );
                                                    })}
                                                </div>
                                            );
                                        })()}
                                    </div>
                                </div>

                                <div className="grid grid-cols-2 gap-6">
                                    <div className="bg-surface-0 p-6 rounded-md border border-line space-y-4">
                                        <h4 className="section-title">Resistencia</h4>
                                        <div className="grid grid-cols-2 gap-3">
                                            <div className="space-y-1">
                                                <label className="label">Dureza (-1 = instantáneo)</label>
                                                <input type="number" step="0.1" value={selectedData.data.behaviours?.block?.hardness ?? 1.5} onChange={(e) => updateField(`items.${selectedItem}.behaviours.block.hardness`, parseFloat(e.target.value), selectedData.fullKey)} className="input" />
                                            </div>
                                            <div className="space-y-1">
                                                <label className="label">Resist. Explosión</label>
                                                <input type="number" step="0.1" placeholder="auto (dureza x3)" value={selectedData.data.behaviours?.block?.blast_resistance ?? ''} onChange={(e) => updateField(`items.${selectedItem}.behaviours.block.blast_resistance`, e.target.value === '' ? undefined : parseFloat(e.target.value), selectedData.fullKey)} className="input" />
                                            </div>
                                        </div>
                                        <label className="flex items-center gap-3 cursor-pointer">
                                            <input type="checkbox" checked={selectedData.data.behaviours?.block?.no_explosion || false} onChange={(e) => updateField(`items.${selectedItem}.behaviours.block.no_explosion`, e.target.checked, selectedData.fullKey)} className="rounded bg-black border-line-strong text-purple-400" />
                                            <span className="eyebrow">Inmune a explosiones</span>
                                        </label>
                                    </div>
                                    <div className="bg-surface-0 p-6 rounded-md border border-line space-y-4">
                                        <h4 className="section-title">Drops</h4>
                                        <label className="flex items-center gap-3 cursor-pointer">
                                            <input type="checkbox" checked={selectedData.data.behaviours?.block?.drop_when_mined ?? true} onChange={(e) => updateField(`items.${selectedItem}.behaviours.block.drop_when_mined`, e.target.checked, selectedData.fullKey)} className="rounded bg-black border-line-strong text-purple-400" />
                                            <span className="eyebrow">Suelta el ítem al minar</span>
                                        </label>
                                        <p className="hint -mt-2">Desactívalo si le pones un loot custom en loots.yml, para evitar duplicar.</p>
                                        <label className="flex items-center gap-3 cursor-pointer">
                                            <input type="checkbox" checked={selectedData.data.behaviours?.block?.drop_on_shears || false} onChange={(e) => updateField(`items.${selectedItem}.behaviours.block.drop_on_shears`, e.target.checked, selectedData.fullKey)} className="rounded bg-black border-line-strong text-purple-400" />
                                            <span className="eyebrow">Suelta con tijeras</span>
                                        </label>
                                        <label className="flex items-center gap-3 cursor-pointer">
                                            <input type="checkbox" checked={selectedData.data.behaviours?.block?.drop_on_silk_touch ?? true} onChange={(e) => updateField(`items.${selectedItem}.behaviours.block.drop_on_silk_touch`, e.target.checked, selectedData.fullKey)} className="rounded bg-black border-line-strong text-purple-400" />
                                            <span className="eyebrow">Suelta con Toque de Seda</span>
                                        </label>
                                    </div>
                                </div>

                                <div className="grid grid-cols-2 gap-6">
                                    <div className="bg-surface-0 p-6 rounded-md border border-line space-y-4">
                                        <h4 className="section-title">Colocación</h4>
                                        <label className="flex items-center gap-3 cursor-pointer">
                                            <input type="checkbox" checked={selectedData.data.behaviours?.block?.placed_model?.placeable_on_water || false} onChange={(e) => updateField(`items.${selectedItem}.behaviours.block.placed_model.placeable_on_water`, e.target.checked, selectedData.fullKey)} className="rounded bg-black border-line-strong text-purple-400" />
                                            <span className="eyebrow">Colocable en agua</span>
                                        </label>
                                        <label className="flex items-center gap-3 cursor-pointer">
                                            <input type="checkbox" checked={selectedData.data.behaviours?.block?.placed_model?.placeable_on_lava || false} onChange={(e) => updateField(`items.${selectedItem}.behaviours.block.placed_model.placeable_on_lava`, e.target.checked, selectedData.fullKey)} className="rounded bg-black border-line-strong text-purple-400" />
                                            <span className="eyebrow">Colocable en lava</span>
                                        </label>
                                        <label className="flex items-center gap-3 cursor-pointer">
                                            <input type="checkbox" checked={selectedData.data.behaviours?.block?.placed_model?.shift_up || false} onChange={(e) => updateField(`items.${selectedItem}.behaviours.block.placed_model.shift_up`, e.target.checked, selectedData.fullKey)} className="rounded bg-black border-line-strong text-purple-400" />
                                            <span className="eyebrow">Colocado 1 bloque arriba (plantas altas)</span>
                                        </label>
                                        {selectedData.data.behaviours?.block?.placed_model?.type === 'REAL_WIRE' && (
                                            <label className="flex items-center gap-3 cursor-pointer">
                                                <input type="checkbox" checked={selectedData.data.behaviours?.block?.placed_model?.placeable_on_other_real_wire || false} onChange={(e) => updateField(`items.${selectedItem}.behaviours.block.placed_model.placeable_on_other_real_wire`, e.target.checked, selectedData.fullKey)} className="rounded bg-black border-line-strong text-purple-400" />
                                                <span className="eyebrow">Colocable sobre otro REAL_WIRE</span>
                                            </label>
                                        )}
                                    </div>
                                    <div className="bg-surface-0 p-6 rounded-md border border-line space-y-4">
                                        <h4 className="section-title">Sonido y Luz</h4>
                                        <div className="space-y-1">
                                            <label className="label">Nivel de Luz (0-15)</label>
                                            <input type="number" min="0" max="15" value={selectedData.data.behaviours?.block?.light_level || 0} onChange={(e) => updateField(`items.${selectedItem}.behaviours.block.light_level`, parseInt(e.target.value) || 0, selectedData.fullKey)} className="input" />
                                        </div>
                                        <div className="grid grid-cols-2 gap-3">
                                            <div className="space-y-1">
                                                <label className="label">Sonido al Romper</label>
                                                <input type="text" placeholder="BLOCK_STONE_BREAK" value={selectedData.data.behaviours?.block?.sound?.break?.name || ''} onChange={(e) => updateField(`items.${selectedItem}.behaviours.block.sound.break.name`, e.target.value, selectedData.fullKey)} className="input" />
                                            </div>
                                            <div className="space-y-1">
                                                <label className="label">Sonido al Colocar</label>
                                                <input type="text" placeholder="BLOCK_STONE_PLACE" value={selectedData.data.behaviours?.block?.sound?.place?.name || ''} onChange={(e) => updateField(`items.${selectedItem}.behaviours.block.sound.place.name`, e.target.value, selectedData.fullKey)} className="input" />
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                <div className="bg-surface-0 p-6 rounded-md border border-line space-y-4">
                                    <h4 className="section-title">Herramientas (una por línea)</h4>
                                    <p className="hint -mt-2">Coincide por nombre parcial: «PICKAXE» vale para cualquier picueta, «ruby_» para cualquier herramienta custom que empiece así.</p>
                                    <div className="grid grid-cols-2 gap-6">
                                        <div className="space-y-1">
                                            <label className="label">Whitelist (si se define, solo estas rompen el bloque)</label>
                                            <textarea
                                                value={(selectedData.data.behaviours?.block?.break_tools_whitelist || []).join('\n')}
                                                onChange={(e) => updateField(`items.${selectedItem}.behaviours.block.break_tools_whitelist`, e.target.value.split('\n').map((s: string) => s.trim()).filter(Boolean), selectedData.fullKey)}
                                                className="input h-20 font-mono text-[11px]"
                                                placeholder={"DIAMOND_PICKAXE\nPICKAXE"}
                                            />
                                        </div>
                                        <div className="space-y-1">
                                            <label className="label">Blacklist</label>
                                            <textarea
                                                value={(selectedData.data.behaviours?.block?.break_tools_blacklist || []).join('\n')}
                                                onChange={(e) => updateField(`items.${selectedItem}.behaviours.block.break_tools_blacklist`, e.target.value.split('\n').map((s: string) => s.trim()).filter(Boolean), selectedData.fullKey)}
                                                className="input h-20 font-mono text-[11px]"
                                                placeholder={"WOODEN_PICKAXE\nSTONE_PICKAXE"}
                                            />
                                        </div>
                                    </div>
                                </div>
                                </>
                            )}
                        </div>
                    )}
                </div>

                {(activeEditor === 'xfoods' || activeEditor === 'xcrops' || activeEditor === 'xmachines') && (
                <div className={cn("p-8 rounded-lg border transition-all space-y-6", isIAEnabled ? "bg-accent/5 border-accent/20" : "bg-white/2 border-line")}>
                    <div className="flex justify-between items-center">
                        <div className="flex items-center gap-3"><Settings2 className={cn("w-6 h-6", isIAEnabled ? "text-accent" : "text-ink-3")} /><div><h4 className="text-[13px] font-semibold text-ink">ItemsAdder</h4><p className="eyebrow">Modelos 3D y texturas</p></div></div>
                        {activeEditor === 'xmachines' ? (
                            <div className="flex gap-1 bg-black/20 p-1 rounded-lg border border-line">
                                <button type="button" onClick={() => updateField('ia-toggle', false)} className={cn("px-3 py-1.5 text-[10px] font-bold uppercase rounded-md transition-colors", !isIAEnabled ? "bg-white/10 text-ink" : "text-ink-2 hover:text-ink")}>Ninguno</button>
                                <button type="button" onClick={() => updateField('ia-toggle', true)} className={cn("px-3 py-1.5 text-[10px] font-bold uppercase rounded-md transition-colors", iaKind === 'item' ? "bg-accent/20 text-accent" : "text-ink-2 hover:text-ink")}>Ítem</button>
                                <button type="button" onClick={() => updateField('ia-toggle', 'furniture')} className={cn("px-3 py-1.5 text-[10px] font-bold uppercase rounded-md transition-colors", iaKind === 'furniture' ? "bg-accent/20 text-accent" : "text-ink-2 hover:text-ink")}>Mueble</button>
                            </div>
                        ) : (
                            <label className="switch"><input type="checkbox" checked={isIAEnabled} onChange={(e) => updateField('ia-toggle', e.target.checked)} /><span className="slider"></span></label>
                        )}
                    </div>
                    {activeEditor === 'xmachines' && isIAEnabled && (
                        <p className="text-[10px] text-ink-2 -mt-2">
                            {iaKind === 'furniture'
                                ? "Mueble: el modelo 3D también se ve colocado en el mundo. Se coloca y se rompe como un mueble de ItemsAdder, no como un bloque."
                                : "Ítem: el modelo 3D solo se ve sostenido/en el inventario. Colocada se ve como el Material de arriba — usa uno colocable si quieres poder plantarla en el mundo."}
                        </p>
                    )}
                    {activeEditor === 'xmachines' && iaKind === 'furniture' && (
                        <div className="space-y-4">
                            <div className="space-y-2">
                                <label className="label">Tipo de Mueble</label>
                                <select
                                    value={linkedIaFurnitureEntry?.behaviours?.furniture?.entity || 'armor_stand'}
                                    onChange={(e) => updateLinkedFurnitureType(e.target.value)}
                                    className="input"
                                >
                                    <option value="armor_stand">armor_stand (Suelo/Cajas)</option>
                                    <option value="item_frame">item_frame (Pared/Planos)</option>
                                    <option value="glow_item_frame">glow_item_frame (Pared Brillante)</option>
                                    <option value="item_display">item_display (Libre, escalable/rotable)</option>
                                </select>
                            </div>

                            <label className="flex items-center gap-3 cursor-pointer">
                                <input
                                    type="checkbox"
                                    checked={linkedIaFurnitureEntry?.behaviours?.furniture?.solid || false}
                                    onChange={(e) => updateLinkedFurnitureField('solid', e.target.checked)}
                                    className="rounded bg-black border-line-strong text-purple-400"
                                />
                                <div>
                                    <span className="eyebrow">Sólido (genera BARRIER)</span>
                                    <p className="text-[10px] text-ink-2">Bloquea el hueco con el hitbox de abajo, para que el jugador no lo atraviese y pueda interactuar con toda la altura del modelo, no solo con la entidad.</p>
                                </div>
                            </label>

                            <div className="space-y-2">
                                <label className="label">Hitbox (bloques)</label>
                                <div className="grid grid-cols-3 gap-3">
                                    {(['length', 'width', 'height'] as const).map((dim) => (
                                        <div key={dim} className="bg-black/20 p-2 rounded-lg border border-line">
                                            <label className="label">{dim}</label>
                                            <input
                                                type="number" min="1" step="1"
                                                value={linkedIaFurnitureEntry?.behaviours?.furniture?.hitbox?.[dim] || 1}
                                                onChange={(e) => updateLinkedFurnitureField(`hitbox.${dim}`, parseInt(e.target.value) || 1)}
                                                className="input"
                                            />
                                        </div>
                                    ))}
                                </div>
                                {linkedIaFurnitureEntry?.behaviours?.furniture?.entity === 'item_frame' &&
                                 linkedIaFurnitureEntry?.behaviours?.furniture?.hitbox?.length !== linkedIaFurnitureEntry?.behaviours?.furniture?.hitbox?.width && (
                                    <p className="text-[10px] text-accent">item_frame solo admite length = width en ItemsAdder. Usa armor_stand o item_display si necesitas un hitbox rectangular.</p>
                                )}
                            </div>
                        </div>
                    )}
                    {isIAEnabled && (
                        <div
                            onClick={() => iaFileInputRef.current?.click()}
                            onDragOver={(e) => { e.preventDefault(); e.stopPropagation(); }}
                            onDrop={handleIAFileUpload}
                            className="border-2 border-dashed border-accent/20 rounded-md p-10 text-center hover:border-accent/40 hover:bg-accent/5 transition-all group cursor-pointer relative"
                        >
                            <input type="file" ref={iaFileInputRef} onChange={handleIAFileUpload} className="hidden" accept=".png,.json" multiple />
                            <div className="bg-accent/10 p-4 rounded-full w-fit mx-auto mb-4 group-hover:scale-110 transition-transform"><Upload className="w-8 h-8 text-accent" /></div>
                            <h4 className="text-ink font-bold text-sm">Cargar Modelo / Textura / JSON</h4>
                            <p className="hint mt-2">
                                Arrastra o haz clic para subir .png / .json <br/>
                                <span className="text-accent/50">se auto-configura para "{selectedItem}"</span>
                            </p>
                            {linkedIaEntry?.resource?.model_path && (
                                <p className="mt-4 text-[10px] font-mono text-green-400 truncate">{linkedIaEntry.resource.model_path}</p>
                            )}
                        </div>
                    )}
                </div>
                )}
             </div>
           ) : activeEditor === 'xmachines' ? (
             <MachineGallery machines={projectState.machines} iaIndex={foodIaIndex} rawFiles={projectState.rawFiles} onSelect={(id) => setSelectedItem(id)} onCreate={handleCreateNew} />
           ) : activeEditor === 'xfoods' ? (
             <FoodGallery foods={projectState.foods} iaItems={projectState.iaItems} rawFiles={projectState.rawFiles} onSelect={(id) => setSelectedItem(id)} onCreate={handleCreateNew} />
           ) : (
             <div className="h-full flex flex-col items-center justify-center text-center space-y-6 opacity-30 grayscale scale-95 transition-all py-20"><div className="bg-white/5 p-10 rounded-full border border-line animate-pulse"><Package className="w-20 h-20 text-ink-3" /></div><div className="space-y-2"><h3 className="text-lg font-medium text-ink-2">Selecciona un elemento</h3><p className="text-[13px] text-ink-3">Explora las categorías para iniciar la edición profesional.</p></div></div>
           )}
        </main>

        <section className="col-span-3 panel overflow-hidden flex flex-col lg:sticky lg:top-0 h-fit max-h-[90vh]">
           <div className="bg-surface-1 px-4 py-3 border-b border-line flex items-center justify-between"><div className="flex items-center gap-2"><Binary className="w-4 h-4 text-accent" /><span className="hint">Live Code</span></div><div className="flex gap-2"><button onClick={() => setActivePreview('plugin')} className={cn("text-[9px] font-semibold px-2 py-0.5 rounded border transition-all", activePreview === 'plugin' ? "text-accent bg-accent/10 border-accent/20" : "text-ink-3 border-transparent")}>PLUGIN</button><button disabled={!isIAEnabled && activeEditor !== 'ia'} onClick={() => setActivePreview('ia')} className={cn("text-[9px] font-semibold px-2 py-0.5 rounded border transition-all disabled:opacity-0", activePreview === 'ia' ? "text-blue-400 bg-blue-400/10 border-blue-400/20" : "text-ink-3 border-transparent")}>IA</button></div></div>
           <div className="flex-1 p-6 overflow-auto font-mono text-[12px] text-blue-200 leading-relaxed scrollbar-hide">
               <pre className="whitespace-pre-wrap break-words">
                   {selectedItem && selectedData ? (
                       activePreview === 'plugin' ? stringifyYaml(activeEditor === 'ia' ? selectedData.data : selectedData.config) : 
                       (activeEditor === 'ia' ? stringifyYaml(
                           activeCategory === 'items' ? projectState.iaItems[selectedData.fullKey] : 
                           (activeCategory === 'blocks' ? projectState.iaBlocks[selectedData.fullKey] : projectState.iaFurnitures[selectedData.fullKey])
                       ) : (projectState.iaItems[`${XFOODS_NAMESPACE}/${leafId(selectedItem)}`] ? stringifyYaml(projectState.iaItems[`${XFOODS_NAMESPACE}/${leafId(selectedItem)}`]) : "# No hay config de IA"))
                   ) : "# Selecciona un ítem..."}
               </pre>
           </div>
           <div className="p-4 bg-surface-1 border-t border-line"><button onClick={() => { if (selectedItem && selectedData) { const yaml = activePreview === 'plugin' ? stringifyYaml(activeEditor === 'ia' ? selectedData.data : selectedData.config) : stringifyYaml(projectState.iaItems[`${XFOODS_NAMESPACE}/${leafId(selectedItem)}`]); navigator.clipboard.writeText(yaml || ""); alert("Copiado"); } }} className="btn btn-ghost w-full">Copiar Código</button></div>
        </section>
      </div>
      )}

      <SyncModal isOpen={isSyncModalOpen} onClose={() => setIsSyncModalOpen(false)} onSync={handleSyncToBridge} onImport={handleImportFromBridge} />
      <OrphanFilesModal isOpen={isOrphanModalOpen} onClose={() => setIsOrphanModalOpen(false)} orphanFiles={orphanRawFiles} onDeleteSelected={handleDeleteOrphanFiles} />
      {selectedItem && activeEditor !== 'ia' && (
        <PublishModal
          isOpen={isPublishModalOpen}
          onClose={() => setIsPublishModalOpen(false)}
          projectState={projectState!}
          primaryEditor={activeEditor as PluginEditor}
          primaryItemId={selectedItem}
          onPublish={handlePublish}
        />
      )}
    </div>
  );
}
