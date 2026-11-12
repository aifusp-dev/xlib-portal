import yaml from 'js-yaml';
import JSZip from 'jszip';

export interface StudioFile {
  name: string;
  content: string | ArrayBuffer | Blob;
  type: 'texture' | 'model' | 'config' | 'raw';
  inferredPath: string;
}

export type ConfigEntry = { config: Record<string, unknown>, folder?: string, recipe?: CraftRecipeConfig | null };

/**
 * Receta de crafteo (mesa vanilla) de un macetero o una estación, editada visualmente en el grid
 * de {@link CraftingGridEditor}. Espejo en TypeScript del esquema YAML que lee
 * {@code org.aifusp.dev.xLib.crafting.CraftingRecipeLoader} en el plugin: "shape" es un array de
 * 1 a 3 líneas de igual longitud (espacio = hueco vacío), "ingredients" mapea cada símbolo a un
 * ref "namespace:key" (o "vanilla:MATERIAL"). Solo se soporta el modo shaped desde el Studio — el
 * motor también entiende "ingredients-list" (shapeless) pero eso hay que escribirlo a mano.
 */
export interface CraftRecipeConfig {
  shape: string[];
  ingredients: Record<string, string>;
}

/** Ausencia de receta = el ítem no es crafteable, solo se consigue por comando. */
export const isCraftable = (recipe: CraftRecipeConfig | null | undefined): boolean =>
  !!recipe && recipe.shape.length > 0 && Object.keys(recipe.ingredients).length > 0;

/** Id de resultado tal y como lo resuelve CustomItemFactories en el plugin: sin la carpeta. */
export const craftResultRef = (kind: 'pod' | 'machine', id: string): string =>
  kind === 'pod' ? `xfoodscrops:pod:${leafId(id)}` : `xfoods:machine:${leafId(id)}`;

/** Clave namespaced de un evento de sonido de ItemsAdder, tal y como lo reproduce SoundUtils.playRandom en xLib. */
export const soundKeyRef = (namespace: string, soundId: string): string => `${namespace}:${soundId}`;

const AUDIO_EXTENSIONS_NEEDING_CONVERSION = ['.mp3', '.wav', '.m4a', '.flac'];

export const needsAudioConversion = (fileName: string): boolean =>
  AUDIO_EXTENSIONS_NEEDING_CONVERSION.some((ext) => fileName.toLowerCase().endsWith(ext));

/**
 * Sube un fichero de audio no-.ogg (mp3, wav...) al endpoint de conversión del Studio, que lo
 * pasa por ffmpeg y lo devuelve como .ogg mono — mismo formato que espera ItemsAdder/xBoomBox.
 * Usado por IASoundsEditor y BoomboxSongsEditor para que no haga falta convertir el audio a mano
 * antes de subirlo.
 */
export const convertAudioToMonoOgg = async (file: File): Promise<ArrayBuffer> => {
  const formData = new FormData();
  formData.append('file', file);
  const res = await fetch('/api/studio/convert-audio', { method: 'POST', body: formData });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error || `No se ha podido convertir "${file.name}" a .ogg`);
  }
  return res.arrayBuffer();
};

/**
 * Espejo en TypeScript de xFoods/drops.yml (mob-drops + block-drops), leído por
 * MobDropListener/BlockDropListener. Cada ref de ítem acepta "namespace:key" completo o un id
 * suelto (tratado como "xfoods:<id>" por el plugin).
 *
 * `present` distingue "el proyecto nunca tuvo drops.yml" de "lo tiene pero está vacío/desactivado":
 * sin este flag, generateZIP no podría saber si debe escribir el fichero o no, y cualquier
 * proyecto importado sin drops.yml habría hecho que un roundtrip por el Studio lo creara de la
 * nada (inofensivo) o, peor, que sincronizarlo pisara un drops.yml real del servidor con uno vacío
 * si algún día se generase incondicionalmente.
 */
export interface MobDropsConfig {
  enabled: boolean;
  /** ENTITY -> MATERIAL -> ref del ítem. */
  replacements: Record<string, Record<string, string>>;
}
export interface BlockDropEntry {
  item: string;
  chance: number;
  amount?: number;
}
export interface BlockDropsConfig {
  enabled: boolean;
  /** MATERIAL -> lista de posibles drops extra. */
  drops: Record<string, BlockDropEntry[]>;
}
export interface DropsConfig {
  present: boolean;
  mobDrops: MobDropsConfig;
  blockDrops: BlockDropsConfig;
}
export const emptyDropsConfig = (): DropsConfig => ({
  present: false,
  mobDrops: { enabled: false, replacements: {} },
  blockDrops: { enabled: false, drops: {} },
});

/**
 * Un fichero del proyecto que el Studio reconoce como suyo pero para el que todavía no hay
 * editor (categories.yml, market.yml, config.yml...). Se guarda tal cual y se vuelve a escribir
 * sin tocarlo, para que pasar el proyecto por el Studio nunca pierda nada.
 */
export interface PassthroughFile {
  /** Ruta relativa a plugins/, p.ej. "xFoods/categories.yml". */
  path: string;
  content: string;
}

/**
 * Espejo en TypeScript de {@code org.aifusp.xholograms.model.HologramTemplate}: el CONTENIDO de
 * un hologram (texto, tamaño del hitbox de click, permiso, comandos), sin ninguna ubicación — la
 * misma plantilla se coloca en el mundo tantas veces como se quiera con
 * {@code /xholograms create <id>}, cada colocación guarda solo dónde está y su propio "param"
 * (sustituye {@code %param%} en los comandos de abajo). Por eso este tipo no lleva `folder` ni
 * `recipe` como {@link ConfigEntry}: no comparte nada de la forma de comida/ítem (sin material,
 * sin ItemsAdder), así que vive en su propia sección del Studio en vez de reutilizar esa.
 */
export interface HologramTemplateConfig {
  lines: string[];
  /**
   * Páginas EXTRA además de `lines` (que es siempre la página principal, la que ve todo el
   * mundo por defecto). Si hay alguna, click derecho/izquierdo pasan a navegar entre páginas
   * (además de seguir ejecutando los comandos de abajo) — cada página solo la ve, de forma
   * privada, el jugador que la pida (ver {@code HologramPlacementManager#turnPage} en el plugin).
   */
  pages: string[][];
  width: number;
  height: number;
  scale: number;
  /** Permiso para VER el hologram (no solo para usar sus acciones) — vacío = cualquiera lo ve. */
  permission: string;
  rightClickCommands: string[];
  leftClickCommands: string[];
}

export const emptyHologramTemplate = (): HologramTemplateConfig => ({
  lines: ['&b&lNuevo hologram'],
  pages: [],
  width: 1.5,
  height: 1.5,
  scale: 1.0,
  permission: '',
  rightClickCommands: [],
  leftClickCommands: [],
});

/**
 * Espejo de una canción de xBoomBox ({@code org.aifusp.dev.xLib.audio.Song}, leída por
 * {@code SongLoader} desde {@code xBoomBox/songs/<id>.yml}). `soundId` es la clave namespaced
 * completa ("xboombox:midnight_drive") de un evento de sonido ya registrado en
 * {@code state.iaSounds} — el .ogg en sí viaja por {@code rawFiles}, igual que cualquier sonido de
 * ItemsAdder (ver {@link soundKeyRef}/IASoundsEditor). Namespace fijo "xboombox": a diferencia de
 * items/foods, esta sección no es multi-namespace, así que BoomboxSongsEditor no necesita selector.
 */
export interface SongConfig {
  displayName: string;
  artist: string;
  duration: string;
  soundId: string;
}

/**
 * Espejo de {@code org.aifusp.xholograms.model.HologramPlacement}: UNA colocación concreta en el
 * mundo de una {@link HologramTemplateConfig} — dónde está y su propio `param`. A diferencia de
 * las plantillas, estas nunca se CREAN desde el Studio (solo nacen en el juego con
 * {@code /xholograms create}): aquí solo se edita posición/param/plantilla o se borran. `uuid` es
 * de solo lectura, viaja tal cual para que el plugin pueda seguir encontrando la entidad real.
 */
export interface HologramPlacementConfig {
  template: string;
  world: string;
  x: number;
  y: number;
  z: number;
  uuid: string;
  param: string;
}

export interface EcosystemState {
  projectName: string;
  foods: Record<string, ConfigEntry>;
  crops: Record<string, ConfigEntry>;
  iaItems: Record<string, Record<string, unknown>>;
  iaBlocks: Record<string, Record<string, unknown>>;
  iaFurnitures: Record<string, Record<string, unknown>>;
  /**
   * Eventos de sonido custom de ItemsAdder (assets/<ns>/sounds.json), clave "<namespace>/<soundId>".
   * El binario en sí (.ogg) vive en {@link rawFiles} como cualquier textura/modelo — aquí solo el
   * metadato de qué claves de sonido existen y a qué fichero(s) namespaced apuntan.
   */
  iaSounds: Record<string, { sounds: string[] }>;
  machines: Record<string, ConfigEntry>;
  /** Maceteros de xFoodsCrops (pods/*.yml). */
  pods: Record<string, ConfigEntry>;
  /** Máquinas de automatización de xFoodsCrops (machines/*.yml). */
  cropMachines: Record<string, ConfigEntry>;
  /**
   * Ítems 100% definidos en YAML de xFoodsCrops (items/*.yml): material/nombre/lore +
   * `config.actions` (triggers -> pasos, ver org.aifusp.dev.xLib.actions). A diferencia de
   * pods/foods/machines, aquí "actions" no tiene contraparte en Java — el YAML es la única
   * fuente de verdad, así que se guarda tal cual dentro de `config` (como cualquier otro campo
   * anidado, p.ej. modifiers en los pods) y se serializa sin ninguna traducción especial.
   */
  items: Record<string, ConfigEntry>;
  /**
   * Ítems 100% definidos en YAML de xFoods (items/*.yml) — mismo esquema que {@link items}
   * (xFoodsCrops), carpeta y plugin de destino aparte porque cada uno tiene su propio
   * CustomItemManager en Java. Ejemplo típico: "papeles de receta" (grant-permission).
   */
  foodItems: Record<string, ConfigEntry>;
  /**
   * Ítems del plugin standalone xItems (items/*.yml) — mismo esquema que {@link items}/
   * {@link foodItems}, pero sin ningún plugin de dominio detrás: aquí el ítem no significa nada
   * hasta que se le cuelga una acción (mensaje, sonido, dar otro ítem...). También editable desde
   * el editor GUI in-game del propio plugin (`/xitems editor`) — ambos caminos escriben/leen el
   * mismo YAML, así que son intercambiables.
   */
  xItemsPlugin: Record<string, ConfigEntry>;
  /** xFoods/drops.yml: mob-drops + block-drops. */
  drops: DropsConfig;
  /** Plantillas de xHolograms (xHolograms/templates/*.yml) — ver {@link HologramTemplateConfig}. */
  holograms: Record<string, HologramTemplateConfig>;
  /** Colocaciones en el mundo (xHolograms/placements.yml) — ver {@link HologramPlacementConfig}. */
  hologramPlacements: Record<string, HologramPlacementConfig>;
  /** Canciones de xBoomBox (xBoomBox/songs/*.yml) — ver {@link SongConfig}. */
  songs: Record<string, SongConfig>;
  /** Ficheros reconocidos sin editor propio; se conservan intactos. */
  extraFiles: PassthroughFile[];
  rawFiles: StudioFile[];
}

/** Estado vacío. Centralizado para que añadir una sección nueva no se olvide en ningún sitio. */
export const emptyState = (): EcosystemState => ({
  projectName: 'xLib',
  foods: {},
  crops: {},
  iaItems: {},
  iaBlocks: {},
  iaFurnitures: {},
  iaSounds: {},
  machines: {},
  pods: {},
  cropMachines: {},
  items: {},
  foodItems: {},
  xItemsPlugin: {},
  drops: emptyDropsConfig(),
  holograms: {},
  hologramPlacements: {},
  songs: {},
  extraFiles: [],
  rawFiles: []
});

export type PluginEditor = 'xfoods' | 'xcrops' | 'xmachines' | 'xpods' | 'xautomation' | 'xitems' | 'xfooditems' | 'xitemsplugin';

export const EDITOR_MAPS: Record<PluginEditor, keyof Pick<EcosystemState, 'foods' | 'crops' | 'machines' | 'pods' | 'cropMachines' | 'items' | 'foodItems' | 'xItemsPlugin'>> = {
  xfoods: 'foods',
  xcrops: 'crops',
  xmachines: 'machines',
  xpods: 'pods',
  xautomation: 'cropMachines',
  xitems: 'items',
  xfooditems: 'foodItems',
  xitemsplugin: 'xItemsPlugin',
};

/** Nombre legible de cada sección, para Descubrir/Moderar/el selector de paquete al publicar. */
export const EDITOR_LABELS: Record<PluginEditor, string> = {
  xfoods: 'Comida (xFoods)',
  xcrops: 'Cultivo (xCrops)',
  xmachines: 'Estación (xFoods)',
  xpods: 'Macetero (xCrops)',
  xautomation: 'Automatización (xCrops)',
  xitems: 'Ítem custom (xCrops)',
  xfooditems: 'Ítem custom (xFoods)',
  xitemsplugin: 'Ítem custom (xItems)',
};

/**
 * Devuelve el mapa de configuraciones de la sección activa.
 * Antes esto era un ternario anidado repetido en cinco sitios, y añadir una sección obligaba a
 * acordarse de tocarlos todos: por eso los maceteros y la automatización nunca llegaron a
 * aparecer en el Studio.
 */
export const mapFor = (state: EcosystemState, editor: PluginEditor): Record<string, ConfigEntry> =>
  state[EDITOR_MAPS[editor]] as Record<string, ConfigEntry>;

/**
 * El Studio guarda internamente cada raw file (textura/modelo/sonido de ItemsAdder) bajo
 * "resourcepack/<ns>/..." — la misma convención (sin guion bajo, sin nivel "assets/") que
 * ItemsAdder escanea de verdad en el server real. Antes el Studio inventaba su propia carpeta
 * "resource_pack/assets/<ns>/..." y la remapeaba a esta en el único punto de escritura a disco
 * (ver git history de toItemsAdderDiskPath) — eso dejaba huérfanos permanentes en
 * ItemsAdder/contents/<ns>/resource_pack/ en cada server real (nunca se limpiaban solos, y
 * encima el Studio comparaba rutas contra esa carpeta inventada, así que el preview siempre
 * mostraba la versión vieja aunque se resubiera la real). Ahora no hace falta ningún remapeo:
 * inferredPath ya es la ruta real de disco.
 */

export const generateZIP = async (state: EcosystemState): Promise<Blob> => {
  const zip = new JSZip();
  const defaultNs = state.projectName || 'xLib';
  
  // 1. Pack xFoods
  Object.entries(state.foods).forEach(([id, data]) => {
    zip.file(`xFoods/foods/${id}.yml`, stringifyYaml(data.config));
  });

  // 2. Pack xCrops
  Object.entries(state.crops).forEach(([id, data]) => {
    zip.file(`xFoodsCrops/species/${id}.yml`, stringifyYaml(data.config));
  });

  // 3. Pack Machines (cocina)
  Object.entries(state.machines).forEach(([id, data]) => {
    zip.file(`xFoods/machines/${id}.yml`, stringifyYaml(data.config));
  });

  // 3b. Pack maceteros y máquinas de automatización de xCrops.
  // Antes no se empaquetaban: subir el proyecto al Studio y volver a exportarlo perdía los
  // 3 maceteros y las 6 máquinas de automatización sin ningún aviso.
  Object.entries(state.pods).forEach(([id, data]) => {
    zip.file(`xFoodsCrops/pods/${id}.yml`, stringifyYaml(data.config));
  });
  Object.entries(state.cropMachines).forEach(([id, data]) => {
    zip.file(`xFoodsCrops/machines/${id}.yml`, stringifyYaml(data.config));
  });
  // Ítems 100% en YAML (ver la nota en EcosystemState.items): "actions" viaja dentro de
  // data.config como cualquier otro campo, sin traducción especial.
  Object.entries(state.items).forEach(([id, data]) => {
    zip.file(`xFoodsCrops/items/${id}.yml`, stringifyYaml(data.config));
  });
  Object.entries(state.foodItems).forEach(([id, data]) => {
    zip.file(`xFoods/items/${id}.yml`, stringifyYaml(data.config));
  });
  Object.entries(state.xItemsPlugin).forEach(([id, data]) => {
    zip.file(`xItems/items/${id}.yml`, stringifyYaml(data.config));
  });

  // 3d. Recetas de crafteo (mesa vanilla) de maceteros y estaciones, editadas visualmente en el
  // Studio. Van en su propia carpeta ("recipes/"), separada de "pods/"/"machines/" porque así
  // las lee org.aifusp.dev.xLib.crafting.RecipeManager en cada plugin. Un macetero/estación sin
  // receta (isCraftable == false) simplemente no escribe fichero: no es crafteable, solo se
  // consigue por comando, que es el estado por defecto.
  Object.entries(state.pods).forEach(([id, data]) => {
    if (!isCraftable(data.recipe)) return;
    zip.file(`xFoodsCrops/recipes/${leafId(id)}.yml`, stringifyYaml({
      result: craftResultRef('pod', id),
      shape: data.recipe!.shape,
      ingredients: data.recipe!.ingredients,
    }));
  });
  Object.entries(state.machines).forEach(([id, data]) => {
    if (!isCraftable(data.recipe)) return;
    zip.file(`xFoods/recipes/${leafId(id)}.yml`, stringifyYaml({
      result: craftResultRef('machine', id),
      shape: data.recipe!.shape,
      ingredients: data.recipe!.ingredients,
    }));
  });

  // 3e. drops.yml (xFoods): solo se escribe si el proyecto lo trajo importado o el usuario ya
  // tocó la pestaña Drops — ver el comentario en DropsConfig sobre por qué hace falta el flag.
  if (state.drops.present) {
    zip.file('xFoods/drops.yml', stringifyYaml({
      'mob-drops': {
        enabled: state.drops.mobDrops.enabled,
        replacements: state.drops.mobDrops.replacements,
      },
      'block-drops': {
        enabled: state.drops.blockDrops.enabled,
        drops: state.drops.blockDrops.drops,
      },
    }));
  }

  // 3f. Plantillas de xHolograms — sin ubicación, esa vive solo en el mundo (placements.yml del
  // propio plugin, no editable desde aquí).
  Object.entries(state.holograms).forEach(([id, tpl]) => {
    zip.file(`xHolograms/templates/${id}.yml`, stringifyYaml({
      lines: tpl.lines,
      ...(tpl.pages.length > 0 ? { pages: tpl.pages } : {}),
      width: tpl.width,
      height: tpl.height,
      scale: tpl.scale,
      permission: tpl.permission,
      actions: {
        'right-click': tpl.rightClickCommands,
        'left-click': tpl.leftClickCommands,
      },
    }));
  });

  // 3g. Colocaciones en el mundo (xHolograms/placements.yml): un único fichero, no uno por id
  // como las plantillas — mismo formato que escribe/lee HologramPlacementManager.java. Solo se
  // escribe si hay alguna, para no crear el fichero de la nada en un proyecto que nunca colocó
  // ningún hologram.
  if (Object.keys(state.hologramPlacements).length > 0) {
    const placementsYaml: Record<string, unknown> = {};
    Object.entries(state.hologramPlacements).forEach(([id, p]) => {
      placementsYaml[id] = { template: p.template, world: p.world, x: p.x, y: p.y, z: p.z, uuid: p.uuid, param: p.param };
    });
    zip.file('xHolograms/placements.yml', stringifyYaml({ placements: placementsYaml }));
  }

  // 3h. Canciones de xBoomBox (xBoomBox/songs/<id>.yml) — un fichero por canción, mismo esquema
  // que lee SongLoader.java. El .ogg y el sounds.json del namespace "xboombox" ya se escriben
  // solos más abajo (secciones 4/5) porque BoomboxSongsEditor registra cada sonido subido en
  // state.iaSounds/state.rawFiles exactamente igual que IASoundsEditor.
  Object.entries(state.songs).forEach(([id, song]) => {
    zip.file(`xBoomBox/songs/${id}.yml`, stringifyYaml({
      'display-name': song.displayName,
      artist: song.artist,
      duration: song.duration,
      'sound-id': song.soundId,
    }));
  });

  // 3c. Ficheros sin editor propio (categories.yml, market.yml, config.yml...): se devuelven
  // exactamente como entraron, comentarios incluidos.
  state.extraFiles.forEach(file => {
    zip.file(file.path, file.content);
  });

  // 4. Pack ItemsAdder (MODULAR STRUCTURE)
  // General configs - Key is "namespace/fileId"
  Object.entries(state.iaItems).forEach(([fullId, data]) => {
    const parts = fullId.split('/');
    if (parts.length > 1) {
        const ns = parts[0];
        const fileId = parts.slice(1).join('/');
        zip.file(`ItemsAdder/contents/${ns}/configs/${fileId}.yml`, stringifyYaml(data));
    } else {
        zip.file(`ItemsAdder/contents/${defaultNs}/configs/${fullId}.yml`, stringifyYaml(data));
    }
  });

  // Blocks
  Object.entries(state.iaBlocks).forEach(([fullId, data]) => {
    const parts = fullId.split('/');
    if (parts.length > 1) {
        const ns = parts[0];
        const fileId = parts.slice(1).join('/');
        zip.file(`ItemsAdder/contents/${ns}/configs/blocks/${fileId}.yml`, stringifyYaml(data));
    } else {
        zip.file(`ItemsAdder/contents/${defaultNs}/configs/blocks/${fullId}.yml`, stringifyYaml(data));
    }
  });

  // Furnitures
  Object.entries(state.iaFurnitures).forEach(([fullId, data]) => {
    const parts = fullId.split('/');
    if (parts.length > 1) {
        const ns = parts[0];
        const fileId = parts.slice(1).join('/');
        zip.file(`ItemsAdder/contents/${ns}/configs/furnitures/${fileId}.yml`, stringifyYaml(data));
    } else {
        zip.file(`ItemsAdder/contents/${defaultNs}/configs/furnitures/${fullId}.yml`, stringifyYaml(data));
    }
  });

  // Sounds.json — un fichero por namespace, agrupando todas las entradas de state.iaSounds cuya
  // clave empieza por "<ns>/". El .ogg de cada sonido va aparte, en rawFiles (sección 5).
  const soundsByNamespace: Record<string, Record<string, { sounds: string[] }>> = {};
  Object.entries(state.iaSounds).forEach(([fullId, def]) => {
    const slashIdx = fullId.indexOf('/');
    if (slashIdx === -1) return;
    const ns = fullId.slice(0, slashIdx);
    const soundId = fullId.slice(slashIdx + 1);
    (soundsByNamespace[ns] ??= {})[soundId] = def;
  });
  Object.entries(soundsByNamespace).forEach(([ns, sounds]) => {
    const diskPath = `ItemsAdder/contents/${ns}/resourcepack/${ns}/sounds.json`;
    zip.file(diskPath, JSON.stringify(sounds, null, 2));
  });

  // 5. Pack original raw files (textures/models) with final JSON remapping
  state.rawFiles.forEach(file => {
    const cleanPath = file.inferredPath.replace(/^plugins\//, '');
    let finalContent: string | ArrayBuffer | Blob = file.content;

    // IF JSON model, perform final texture remapping
    if (file.name.endsWith('.json')) {
      try {
        const text = new TextDecoder().decode(file.content as ArrayBuffer);
        const model = JSON.parse(text);
        
        if (model.textures) {
          Object.keys(model.textures).forEach(key => {
            const texPath = model.textures[key] as string;
            // Extract just the filename and sanitize it
            const fileName = sanitizePath(texPath.split('/').pop() || texPath);
            
            // Find where this texture actually is in our project
            const actualTexFile = state.rawFiles.find(f => 
              f.name.toLowerCase() === `${fileName}.png` || 
              f.name.toLowerCase() === fileName
            );

            if (actualTexFile) {
                // Extract subfolder and namespace from actual file path
                // (plugins/ItemsAdder/contents/<ns>/resourcepack/<ns>/textures/<subfolder>/<file>)
                const parts = actualTexFile.inferredPath.split('/');
                const contentsIdx = parts.indexOf('contents');
                if (contentsIdx !== -1 && parts.length > contentsIdx + 4) {
                    const ns = parts[contentsIdx + 1];
                    const texturesIdx = parts.indexOf('textures', contentsIdx);
                    if (texturesIdx !== -1) {
                        // Extract everything AFTER "textures" up to the filename
                        const actualSubfolder = parts.slice(texturesIdx + 1, -1).join('/');
                        model.textures[key] = `${ns}:${actualSubfolder}/${fileName}`;
                    }
                }
            }
          });
          finalContent = new TextEncoder().encode(JSON.stringify(model, null, 2)).buffer;
        }
      } catch (e) {
        console.error("Failed final remapping for", file.name, e);
      }
    }

    zip.file(cleanPath, finalContent);
  });
  
  return await zip.generateAsync({ type: 'blob' });
};

export const parseUploadedFiles = async (files: FileList | File[] | any[]): Promise<EcosystemState> => {
  const state: EcosystemState = emptyState();

  // Recetas de crafteo leídas de "recipes/*.yml", guardadas por leafId aparte porque el fichero
  // de la receta puede procesarse antes o después que el del pod/estación al que pertenece (el
  // orden de fileList no está garantizado). Se enganchan a su pod/estación en una segunda pasada,
  // cuando ya se sabe que todos los pods/estaciones están cargados.
  const pendingPodRecipes: Record<string, CraftRecipeConfig> = {};
  const pendingMachineRecipes: Record<string, CraftRecipeConfig> = {};

  const fileList = Array.from(files);

  // First pass: Detect project name (Namespace) - Just use the first valid ItemsAdder namespace found as default
  for (const file of fileList) {
    const path = (file as any).webkitRelativePath || file.name;
    const parts = path.split('/');
    const iaIdx = parts.indexOf('ItemsAdder');
    if (iaIdx !== -1 && parts[iaIdx + 1] === 'contents' && parts[iaIdx + 2] && !isInternalNamespace(parts[iaIdx + 2])) {
      state.projectName = sanitizePath(parts[iaIdx + 2]);
      break;
    }
  }

  // Second pass: Parse files
  for (const file of fileList) {
    const path = (file as any).webkitRelativePath || file.name;
    
    if (path.endsWith('.yml') || path.endsWith('.yaml')) {
      const content = await file.text();

      try {
          const docs = yaml.loadAll(content);
          const config = (docs.find(d => d && typeof d === 'object') || {}) as Record<string, unknown>;

          if (path.includes('xFoods/foods/')) {
            const relativePath = path.split('xFoods/foods/')[1];
            const fullId = sanitizePath(relativePath.replace(/\.ya?ml$/, ''));
            const folderPath = fullId.split('/').slice(0, -1).join('/');
            state.foods[fullId] = { config, folder: folderPath };
          } else if (path.includes('xFoods/machines/')) {
            const relativePath = path.split('xFoods/machines/')[1];
            const fullId = sanitizePath(relativePath.replace(/\.ya?ml$/, ''));
            const folderPath = fullId.split('/').slice(0, -1).join('/');
            state.machines[fullId] = { config, folder: folderPath };
          } else if (path.includes('xFoodsCrops/species/')) {
            const relativePath = path.split('xFoodsCrops/species/')[1];
            const fullId = sanitizePath(relativePath.replace(/\.ya?ml$/, ''));
            const folderPath = fullId.split('/').slice(0, -1).join('/');
            state.crops[fullId] = { config, folder: folderPath };
          } else if (path.includes('xFoodsCrops/pods/')) {
            const relativePath = path.split('xFoodsCrops/pods/')[1];
            const fullId = sanitizePath(relativePath.replace(/\.ya?ml$/, ''));
            state.pods[fullId] = { config, folder: fullId.split('/').slice(0, -1).join('/') };
          } else if (path.includes('xFoodsCrops/machines/')) {
            const relativePath = path.split('xFoodsCrops/machines/')[1];
            const fullId = sanitizePath(relativePath.replace(/\.ya?ml$/, ''));
            state.cropMachines[fullId] = { config, folder: fullId.split('/').slice(0, -1).join('/') };
          } else if (path.includes('xFoodsCrops/items/')) {
            const relativePath = path.split('xFoodsCrops/items/')[1];
            const fullId = sanitizePath(relativePath.replace(/\.ya?ml$/, ''));
            state.items[fullId] = { config, folder: fullId.split('/').slice(0, -1).join('/') };
          } else if (path.includes('xFoods/items/')) {
            const relativePath = path.split('xFoods/items/')[1];
            const fullId = sanitizePath(relativePath.replace(/\.ya?ml$/, ''));
            state.foodItems[fullId] = { config, folder: fullId.split('/').slice(0, -1).join('/') };
          } else if (path.includes('xItems/items/')) {
            const relativePath = path.split('xItems/items/')[1];
            const fullId = sanitizePath(relativePath.replace(/\.ya?ml$/, ''));
            state.xItemsPlugin[fullId] = { config, folder: fullId.split('/').slice(0, -1).join('/') };
          } else if (path.endsWith('xHolograms/placements.yml')) {
            state.hologramPlacements = parseHologramPlacements(config);
          } else if (path.includes('xHolograms/templates/')) {
            const relativePath = path.split('xHolograms/templates/')[1];
            const id = sanitizePath(relativePath.replace(/\.ya?ml$/, ''));
            state.holograms[id] = parseHologramTemplate(config);
          } else if (path.includes('xBoomBox/songs/')) {
            const relativePath = path.split('xBoomBox/songs/')[1];
            const id = sanitizePath(relativePath.replace(/\.ya?ml$/, ''));
            state.songs[id] = {
              displayName: typeof config['display-name'] === 'string' ? config['display-name'] : id,
              artist: typeof config.artist === 'string' ? config.artist : '',
              duration: typeof config.duration === 'string' ? config.duration : '0:00',
              soundId: typeof config['sound-id'] === 'string' ? config['sound-id'] : '',
            };
          } else if (path.endsWith('xFoods/drops.yml')) {
            state.drops = parseDropsConfig(config);
          } else if (path.includes('xFoodsCrops/recipes/')) {
            const relativePath = path.split('xFoodsCrops/recipes/')[1];
            const recipe = parseCraftRecipe(config);
            if (recipe) pendingPodRecipes[sanitizePath(relativePath.replace(/\.ya?ml$/, ''))] = recipe;
          } else if (path.includes('xFoods/recipes/')) {
            const relativePath = path.split('xFoods/recipes/')[1];
            const recipe = parseCraftRecipe(config);
            if (recipe) pendingMachineRecipes[sanitizePath(relativePath.replace(/\.ya?ml$/, ''))] = recipe;
          } else if (path.includes('ItemsAdder/contents/')) {
            const iaPath = path.split('ItemsAdder/contents/')[1];
            const iaParts = iaPath.split('/');
            const namespace = sanitizePath(iaParts[0]);
            
            // Skip internal namespace
            if (isInternalNamespace(namespace)) continue;

            if (iaParts.length > 1 && iaParts[1] === 'configs') {
              const relativeIdPath = iaParts.slice(2).join('/');
              const fileId = sanitizePath(relativeIdPath.replace(/\.ya?ml$/, ''));
              const fullKey = `${namespace}/${fileId}`;
              
              if (path.includes('/configs/blocks/')) {
                state.iaBlocks[fullKey.replace('blocks/', '')] = config;
              } else if (path.includes('/configs/furnitures/')) {
                state.iaFurnitures[fullKey.replace('furnitures/', '')] = config;
              } else {
                state.iaItems[fullKey] = config;
              }
            }
          } else {
            // Red de seguridad: cualquier otro .yml de xFoods/xFoodsCrops (categories.yml,
            // market.yml, config.yml y lo que venga en el futuro) se conserva tal cual.
            // Sin esto, un fichero sin editor propio desaparecía al reexportar el proyecto.
            const relPath = pluginRelativePath(path);
            if (relPath) {
              state.extraFiles.push({ path: relPath, content });
            }
          }
      } catch (e) {
          console.error("Error parsing YAML file:", path, e);
      }
    } else if (path.endsWith('sounds.json') && path.includes('ItemsAdder/contents/')) {
      // Metadatos de eventos de sonido custom -> state.iaSounds (como iaItems/iaBlocks para las
      // .yml de configs/), NO a rawFiles: si cayera en rawFiles, generateZIP lo reescribiría tal
      // cual sin fusionar los sonidos que se suban/borren desde la pestaña Sonidos del Studio.
      try {
        const content = await file.text();
        const iaPath = path.split('ItemsAdder/contents/')[1];
        const ns = sanitizePath(iaPath.split('/')[0]);
        if (!isInternalNamespace(ns)) {
          const parsed = JSON.parse(content) as Record<string, { sounds?: string[] }>;
          Object.entries(parsed).forEach(([soundId, def]) => {
            state.iaSounds[`${ns}/${sanitizePath(soundId)}`] = { sounds: def?.sounds ?? [] };
          });
        }
      } catch (e) {
        console.error("Error parsing sounds.json:", path, e);
      }
    } else if (path.match(/\.(png|json|ogg)$/i)) {
      if (path.includes('ItemsAdder/contents/')) {
        const buffer = await file.arrayBuffer();
        const iaPath = path.split('ItemsAdder/contents/')[1];
        const iaParts = iaPath.split('/');
        const ns = sanitizePath(iaParts[0]);
        if (isInternalNamespace(ns)) continue;

        const relativeToNamespace = sanitizePath(iaParts.slice(1).join('/'));
        // Compat con restos de la vieja convención inventada por el Studio
        // ("resource_pack/assets/<ns>/...", ya retirada — ver el comentario de generateZIP más
        // arriba): si un ZIP viejo todavía trae esa carpeta, se normaliza a la real de disco
        // ("resourcepack/<ns>/...", sin tocar si ya viene así).
        const normalizedPath = relativeToNamespace.replace(/^resource_pack\/assets\//, 'resourcepack/');

        state.rawFiles.push({
          name: sanitizePath(file.name),
          content: buffer,
          type: 'raw',
          inferredPath: `plugins/ItemsAdder/contents/${ns}/${normalizedPath}`
        });
      }
    }
  }

  // Engancha cada receta pendiente al pod/estación cuyo leafId coincide con el nombre del
  // fichero de receta (result: no se usa para el match porque nada garantiza que el admin no lo
  // haya tocado a mano; el nombre de fichero es la misma identidad que usa el plugin).
  const attachRecipes = (map: Record<string, ConfigEntry>, recipes: Record<string, CraftRecipeConfig>) => {
    Object.keys(map).forEach((fullId) => {
      const recipe = recipes[leafId(fullId)];
      if (recipe) map[fullId].recipe = recipe;
    });
  };
  attachRecipes(state.pods, pendingPodRecipes);
  attachRecipes(state.machines, pendingMachineRecipes);

  return state;
};

/**
 * Lee un fichero de receta ya parseado a objeto. Solo entiende el modo "shaped" (shape +
 * ingredients) que produce {@link CraftingGridEditor} — una receta "ingredients-list" (shapeless)
 * escrita a mano por fuera del Studio se conserva en el servidor pero no se puede editar aquí, así
 * que se ignora en vez de intentar representarla a medias.
 */
/** Lee una plantilla de xHolograms/templates/*.yml ya parseada a objeto. Campos ausentes caen a los mismos valores por defecto que {@code HologramTemplateLoader.java}. */
const parseHologramTemplate = (config: Record<string, unknown>): HologramTemplateConfig => {
  const actions = (config.actions as Record<string, unknown>) || {};
  const rightClick = actions['right-click'];
  const leftClick = actions['left-click'];
  const rawPages = Array.isArray(config.pages) ? config.pages : [];
  const pages: string[][] = rawPages
    .filter((p): p is unknown[] => Array.isArray(p))
    .map((p) => p.map(String));

  return {
    lines: Array.isArray(config.lines) ? config.lines.map(String) : [],
    pages,
    width: typeof config.width === 'number' ? config.width : 1.5,
    height: typeof config.height === 'number' ? config.height : 1.5,
    scale: typeof config.scale === 'number' ? config.scale : 1.0,
    permission: typeof config.permission === 'string' ? config.permission : '',
    rightClickCommands: Array.isArray(rightClick) ? rightClick.map(String) : [],
    leftClickCommands: Array.isArray(leftClick) ? leftClick.map(String) : [],
  };
};

/** Lee xHolograms/placements.yml ya parseado a objeto. Entradas sin `template`/`world`/`uuid` válidos se descartan (no abortan el resto). */
const parseHologramPlacements = (config: Record<string, unknown>): Record<string, HologramPlacementConfig> => {
  const result: Record<string, HologramPlacementConfig> = {};
  const section = config.placements as Record<string, unknown> | undefined;
  if (!section || typeof section !== 'object') return result;

  for (const [id, raw] of Object.entries(section)) {
    if (!raw || typeof raw !== 'object') continue;
    const entry = raw as Record<string, unknown>;
    if (typeof entry.template !== 'string' || typeof entry.world !== 'string' || typeof entry.uuid !== 'string') continue;

    result[id] = {
      template: entry.template,
      world: entry.world,
      x: typeof entry.x === 'number' ? entry.x : 0,
      y: typeof entry.y === 'number' ? entry.y : 0,
      z: typeof entry.z === 'number' ? entry.z : 0,
      uuid: entry.uuid,
      param: typeof entry.param === 'string' ? entry.param : '',
    };
  }
  return result;
};

/** Lee xFoods/drops.yml ya parseado a objeto. Entradas malformadas se descartan, no abortan todo el fichero. */
const parseDropsConfig = (config: Record<string, unknown>): DropsConfig => {
  const result = emptyDropsConfig();
  result.present = true;

  const mob = config['mob-drops'] as Record<string, unknown> | undefined;
  if (mob) {
    result.mobDrops.enabled = !!mob.enabled;
    const rep = mob.replacements as Record<string, Record<string, string>> | undefined;
    if (rep && typeof rep === 'object') result.mobDrops.replacements = rep;
  }

  const block = config['block-drops'] as Record<string, unknown> | undefined;
  if (block) {
    result.blockDrops.enabled = !!block.enabled;
    const drops = block.drops as Record<string, unknown> | undefined;
    if (drops && typeof drops === 'object') {
      const cleaned: Record<string, BlockDropEntry[]> = {};
      for (const [material, entries] of Object.entries(drops)) {
        if (!Array.isArray(entries)) continue;
        const rules: BlockDropEntry[] = [];
        for (const entry of entries) {
          if (!entry || typeof entry !== 'object' || typeof (entry as any).item !== 'string') continue;
          rules.push({
            item: (entry as any).item,
            chance: typeof (entry as any).chance === 'number' ? (entry as any).chance : 1,
            amount: typeof (entry as any).amount === 'number' ? (entry as any).amount : undefined,
          });
        }
        if (rules.length > 0) cleaned[material] = rules;
      }
      result.blockDrops.drops = cleaned;
    }
  }

  return result;
};

const parseCraftRecipe = (config: Record<string, unknown>): CraftRecipeConfig | null => {
  const shape = config.shape;
  const ingredients = config.ingredients;
  if (!Array.isArray(shape) || shape.length === 0) return null;
  if (typeof ingredients !== 'object' || ingredients === null) return null;
  return {
    shape: shape.map(String),
    ingredients: ingredients as Record<string, string>,
  };
};

/**
 * Devuelve la ruta relativa a plugins/ de un fichero de xFoods o xFoodsCrops, o null si el
 * fichero no pertenece a ninguno de los dos.
 *
 * plugin.yml se descarta a propósito: vive dentro del JAR y no debe acabar nunca en
 * plugins/xFoods/, o el sync lo dejaría suelto en la carpeta de datos.
 */
const pluginRelativePath = (path: string): string | null => {
  // xFoodsCrops va primero: "xFoods" es un prefijo suyo y si no, todo xFoodsCrops
  // se detectaría como xFoods.
  for (const plugin of ['xFoodsCrops', 'xFoods', 'xHolograms', 'xItems']) {
    const marker = `${plugin}/`;
    const idx = path.indexOf(marker);
    if (idx === -1) continue;

    const rel = path.slice(idx);
    const fileName = rel.split('/').pop() || '';

    if (fileName === 'plugin.yml') return null;
    if (RUNTIME_STATE_FILES.has(fileName)) return null;

    return rel;
  }
  return null;
};

/**
 * Ficheros que el plugin escribe solo, con el estado vivo del servidor (máquinas colocadas,
 * maceteros plantados, precios actuales). Nunca deben viajar en un pack del Studio: reimportarlos
 * sobrescribiría el estado real de la partida con una foto vieja.
 */
const RUNTIME_STATE_FILES = new Set([
  'active_machines.yml',
  'pods_data.yml',
  'automation_data.yml',
  'market_prices.yml',
]);

export const stringifyYaml = (obj: Record<string, unknown> | unknown) => {
  return yaml.dump(obj, { indent: 2, lineWidth: -1, noRefs: true });
};

/**
 * Namespaces internos de ItemsAdder, que nunca deben aparecer en el Studio ni viajar en un pack.
 *
 * La carpeta real se llama "_iainternal", con UN guion bajo. El código filtraba "__iainternal"
 * con dos, así que el filtro no coincidía nunca y el namespace interno acababa listado en el
 * desplegable de la web. Se compara de forma tolerante para que dé igual el número de guiones
 * o las mayúsculas.
 */
/**
 * Namespace de ItemsAdder al que van SIEMPRE los ítems generados desde las secciones de xFoods
 * y xCrops, independientemente del pack que se haya detectado al importar el proyecto.
 *
 * Antes se usaba el namespace autodetectado (el primero que apareciera en la carpeta, p.ej.
 * "rpx"), así que los modelos de las comidas acababan mezclados dentro del pack de otro plugin.
 * Los ítems creados a mano desde la pestaña de ItemsAdder siguen yendo al namespace elegido en
 * el desplegable.
 *
 * En minúsculas porque ItemsAdder trata los namespaces como rutas de carpeta.
 */
export const XFOODS_NAMESPACE = 'xfoods';

/**
 * Identidad real de una comida, cultivo o máquina: el nombre del fichero sin su carpeta.
 *
 * En el Studio la clave incluye la subcarpeta ("consumibles/hamburguesa_cerdo") porque hace falta
 * para volver a escribir el fichero en su sitio. Pero el plugin NO usa la carpeta: FoodManager
 * hace {@code file.getName().replace(".yml","")}, así que su id es solo "hamburguesa_cerdo", y es
 * ese el que aparece en las recetas ({@code xfoods:hamburguesa_cerdo}) y en las cosechas.
 *
 * Usar la clave completa como identidad generaba ids que el plugin no resuelve, y nombres de ítem
 * de ItemsAdder con "/" dentro, que no son válidos.
 */
export const leafId = (fullId: string): string => {
  const parts = fullId.split('/');
  return parts[parts.length - 1] || fullId;
};

export const isInternalNamespace = (namespace: string | undefined | null): boolean => {
  if (!namespace) return false;
  return namespace.toLowerCase().replace(/^_+/, '') === 'iainternal';
};

export const sanitizePath = (path: string) => {
    return path.toLowerCase()
               .replace(/\s+/g, '_')
               .replace(/[^a-z0-9/._:-]/g, '');
};
