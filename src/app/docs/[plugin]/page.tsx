"use client";

import { use, useState } from "react";
import { Copy, Check, ChevronRight, Info, AlertTriangle, Lightbulb, Terminal, Zap, Package, Code2, Settings, BookOpen, AlertCircle } from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";

/* ─── types ─────────────────────────────────────────────────── */
interface Command { cmd: string; perm: string; desc: string }
interface TocEntry { id: string; label: string }
interface Callout  { type: "info" | "tip" | "warn" | "danger"; text: string }
interface CodeBlock { lang: string; code: string }

type Block =
  | { kind: "p";       text: string }
  | { kind: "h3";      id: string; text: string }
  | { kind: "callout"; callout: Callout }
  | { kind: "code";    block: CodeBlock }
  | { kind: "ul";      items: string[] }
  | { kind: "commands"; list: Command[] };

interface Section { id: string; title: string; blocks: Block[] }
interface DocData {
  title: string;
  category: string;
  version: string;
  badge?: string;
  desc: string;
  toc: TocEntry[];
  sections: Section[];
  prev?: { label: string; href: string };
  next?: { label: string; href: string };
}

/* ─── small components ───────────────────────────────────────── */
function Callout({ type, text }: Callout) {
  const styles = {
    info:   { bg: "bg-blue-950/40",   border: "border-blue-500/40",   icon: Info,          label: "Información", lc: "text-blue-400" },
    tip:    { bg: "bg-emerald-950/40", border: "border-emerald-500/40", icon: Lightbulb,     label: "Consejo",     lc: "text-emerald-400" },
    warn:   { bg: "bg-amber-950/40",   border: "border-amber-500/40",  icon: AlertTriangle, label: "Atención",    lc: "text-amber-400" },
    danger: { bg: "bg-red-950/40",     border: "border-red-500/40",    icon: AlertCircle,   label: "Importante",  lc: "text-red-400" },
  }[type];
  const Icon = styles.icon;
  return (
    <div className={cn("flex gap-3 p-4 rounded-md border my-5", styles.bg, styles.border)}>
      <Icon className={cn("w-4 h-4 mt-0.5 shrink-0", styles.lc)} />
      <div>
        <p className={cn("text-xs font-bold uppercase tracking-wider mb-1", styles.lc)}>{styles.label}</p>
        <p className="text-sm text-ink leading-relaxed">{text}</p>
      </div>
    </div>
  );
}

function CodeBlock({ lang, code }: CodeBlock) {
  const [copied, setCopied] = useState(false);
  function copy() {
    navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }
  return (
    <div className="rounded-md border border-line-strong overflow-hidden my-5 bg-[#0d1117]">
      <div className="flex items-center justify-between px-4 py-2 bg-[#161b22] border-b border-line-strong">
        <span className="text-[11px] font-bold uppercase tracking-widest text-ink-2">{lang}</span>
        <button onClick={copy} className="flex items-center gap-1.5 text-[11px] text-ink-2 hover:text-ink transition-colors py-2 -my-2">
          {copied ? <Check className="w-3.5 h-3.5 text-green-400" /> : <Copy className="w-3.5 h-3.5" />}
          {copied ? "Copiado" : "Copiar"}
        </button>
      </div>
      <pre className="p-4 text-[13px] font-mono leading-relaxed text-ink overflow-x-auto"><code>{code}</code></pre>
    </div>
  );
}

function CommandsTable({ list }: { list: Command[] }) {
  return (
    <div className="rounded-md border border-line-strong overflow-hidden my-5">
      <table className="w-full text-sm">
        <thead className="bg-[#161b22] border-b border-line-strong">
          <tr>
            {["Comando", "Permiso", "Descripción"].map(h => (
              <th key={h} className="px-4 py-2.5 text-left text-[11px] font-bold uppercase tracking-widest text-ink-2">{h}</th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {list.map((c, i) => (
            <tr key={i} className="hover:bg-surface-1 transition-colors">
              <td className="px-4 py-3 font-mono text-[13px] text-accent font-semibold whitespace-nowrap">{c.cmd}</td>
              <td className="px-4 py-3"><span className="text-[11px] font-mono bg-blue-950/60 text-blue-300 border border-blue-500/30 px-2 py-0.5 rounded">{c.perm}</span></td>
              <td className="px-4 py-3 text-ink-2 text-sm">{c.desc}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function renderBlock(block: Block, i: number) {
  switch (block.kind) {
    case "p":        return <p key={i} className="text-ink-2 leading-7 text-[15px] mb-4">{block.text}</p>;
    case "h3":       return <h3 key={i} id={block.id} className="text-base font-bold text-ink mt-6 mb-3 scroll-mt-20">{block.text}</h3>;
    case "callout":  return <Callout key={i} {...block.callout} />;
    case "code":     return <CodeBlock key={i} {...block.block} />;
    case "commands": return <CommandsTable key={i} list={block.list} />;
    case "ul":       return (
      <ul key={i} className="space-y-1.5 my-4 ml-1">
        {block.items.map((it, j) => (
          <li key={j} className="flex items-start gap-2.5 text-sm text-ink-2">
            <span className="mt-2 w-1 h-1 bg-accent/60 shrink-0" />
            {it}
          </li>
        ))}
      </ul>
    );
  }
}

/* ─── docs data ─────────────────────────────────────────────── */
const docs: Record<string, DocData> = {
  // ── keep non-RPX entries ──────────────────────────────────────
  xlib: {
    title: "xLib Shared",
    category: "Librería Core",
    version: "2.0",
    badge: "Core",
    desc: "Librería base que centraliza dependencias compartidas y utilidades para todos los plugins del ecosistema aifusp.dev.",
    toc: [
      { id: "intro",    label: "¿Qué es xLib?" },
      { id: "install",  label: "Instalación" },
      { id: "features", label: "Características" },
      { id: "dev",      label: "Para Desarrolladores" },
    ],
    sections: [
      {
        id: "intro", title: "¿Qué es xLib?",
        blocks: [
          { kind: "p", text: "xLib es la columna vertebral de todos los plugins desarrollados por aifusp.dev. Su objetivo principal es centralizar dependencias (ACF, InventoryFramework, NBTAPI, Adventure, HikariCP) en un único jar, evitando conflictos de ClassLoader y reduciendo el consumo de RAM del servidor." },
          { kind: "callout", callout: { type: "warn", text: "Todos los plugins del ecosistema requieren xLib instalado. Debe cargarse antes que el resto de plugins (la 'x' inicial garantiza orden alfabético)." } },
        ],
      },
      {
        id: "install", title: "Instalación",
        blocks: [
          { kind: "ul", items: [
            "Descarga xLib.jar desde el panel de tu servidor.",
            "Colócalo en la carpeta /plugins/ de tu servidor Spigot/Paper.",
            "Reinicia el servidor — xLib no requiere configuración adicional.",
          ]},
          { kind: "callout", callout: { type: "info", text: "Compatible con Paper 1.20+ y Spigot 1.20+. Requiere Java 17 o superior." } },
        ],
      },
      {
        id: "features", title: "Características",
        blocks: [
          { kind: "h3", id: "textutils", text: "TextUtils" },
          { kind: "p",  text: "Soporte completo para MiniMessage, Legacy codes y gradientes RGB en un único método." },
          { kind: "code", block: { lang: "java", code: `// MiniMessage
player.sendMessage(TextUtils.parse("<gradient:gold:yellow>¡Bienvenido!</gradient>"));

// Legacy directo
player.sendMessage(TextUtils.parseToLegacy("&aVerde &b→ &cRojo"));` } },
          { kind: "h3", id: "db", text: "Gestor de Base de Datos" },
          { kind: "p",  text: "Pool de conexiones HikariCP listo para SQLite y MySQL. Los plugins solo necesitan extender el manager sin configurar drivers." },
          { kind: "code", block: { lang: "java", code: `public class MyDatabaseManager extends XLibDatabaseManager {
    public MyDatabaseManager(JavaPlugin plugin) {
        super(plugin); // Lee config.yml automáticamente
    }
}` } },
        ],
      },
      {
        id: "dev", title: "Para Desarrolladores",
        blocks: [
          { kind: "p", text: "Añade xLib como dependencia de compilación usando compileOnly (no la incluyas en tu shadowJar)." },
          { kind: "code", block: { lang: "groovy", code: `// build.gradle
dependencies {
    compileOnly 'org.aifusp.dev:xLib:2.0'
}` } },
          { kind: "callout", callout: { type: "tip", text: "Declara xLib en tu plugin.yml como 'depend: [xLib]' para que Bukkit garantice el orden de carga." } },
        ],
      },
    ],
    next: { label: "xPhone", href: "/docs/xphone" },
  },

  xphone: {
    title: "xPhone",
    category: "Plugins Standalone",
    version: "1.0",
    badge: "Standalone",
    desc: "Plugin de smartphone roleplay con sistema de SIM, apps modulares, mensajes, llamadas y red social xBird.",
    toc: [
      { id: "intro",    label: "Introducción" },
      { id: "sim",      label: "SIM Cards" },
      { id: "apps",     label: "Sistema de Apps" },
      { id: "commands", label: "Comandos" },
      { id: "api",      label: "API — Crear Apps" },
    ],
    sections: [
      {
        id: "intro", title: "Introducción",
        blocks: [
          { kind: "p", text: "xPhone transforma un ítem de Minecraft en un smartphone funcional para servidores de roleplay. Cada teléfono necesita una SIM card activa para operar; sin ella, las funciones de red (mensajes, llamadas, xBird) quedan desactivadas." },
          { kind: "ul", items: [
            "Interfaz springboard (pantalla principal con iconos de apps)",
            "Sistema de contactos por número de SIM",
            "Mensajes SMS y llamadas con soporte de VoiceChat",
            "Red social xBird (tweets de hasta 280 caracteres)",
            "App Store para cargar apps de terceros como JARs externos",
            "Soporte PlaceholderAPI (%xphone_number%, etc.)",
          ]},
        ],
      },
      {
        id: "sim", title: "SIM Cards",
        blocks: [
          { kind: "p", text: "Cada SIM card tiene un número único de 4-7 dígitos generado aleatoriamente y almacenado en base de datos. Un jugador puede tener múltiples SIMs pero solo una activa a la vez en la mano." },
          { kind: "callout", callout: { type: "info", text: "El número de SIM es la identidad del jugador en xPhone. Compártelo para recibir mensajes o aparecer en la red xBird." } },
          { kind: "h3", id: "sim-profile", text: "Perfil de SIM" },
          { kind: "p", text: "Cada SIM tiene un perfil personalizable: nombre para mostrar (DisplayName) y biografía (Bio). Ambos son visibles para otros jugadores en xBird y al recibir mensajes." },
        ],
      },
      {
        id: "apps", title: "Sistema de Apps",
        blocks: [
          { kind: "p", text: "xPhone tiene un sistema de apps modular. Las apps nativas se registran al arrancar el plugin; terceros pueden registrar sus propias apps desde cualquier plugin usando la AppRegistry." },
          { kind: "h3", id: "apps-native", text: "Apps Nativas" },
          { kind: "ul", items: [
            "Contacts — gestión de la agenda de contactos",
            "Messages — hilo de SMS por número",
            "xBird — red social (timeline, publicar, seguir)",
            "Meet People — descubrir jugadores online con SIM activa",
            "Settings — ajustes del teléfono (idioma, notificaciones)",
            "App Store — tienda/instalador de apps externas",
          ]},
          { kind: "callout", callout: { type: "tip", text: "xBird integra VoiceChat si el plugin SimpleVoiceChat está instalado, permitiendo llamadas de audio en tiempo real." } },
        ],
      },
      {
        id: "commands", title: "Comandos",
        blocks: [
          { kind: "commands", list: [
            { cmd: "/phone",            perm: "xphone.use",   desc: "Muestra ayuda del comando base." },
            { cmd: "/phone give",       perm: "xphone.admin", desc: "Entrega un teléfono al jugador." },
            { cmd: "/phone givesim",    perm: "xphone.admin", desc: "Genera y entrega una SIM card nueva." },
            { cmd: "/phone reload",     perm: "xphone.admin", desc: "Recarga apps y configuración." },
            { cmd: "/phone post <msg>", perm: "xphone.use",   desc: "Publica en xBird (máx 280 chars)." },
            { cmd: "/phone sms <nº> <msg>", perm: "xphone.use", desc: "Envía un SMS a otro número." },
            { cmd: "/phone addcontact <nº> <nombre>", perm: "xphone.use", desc: "Añade un contacto a la agenda." },
            { cmd: "/phone setname <nombre>", perm: "xphone.use", desc: "Cambia el nombre del perfil SIM." },
            { cmd: "/phone setbio <texto>",   perm: "xphone.use", desc: "Cambia la bio del perfil SIM." },
          ]},
        ],
      },
      {
        id: "api", title: "API — Crear Apps",
        blocks: [
          { kind: "p", text: "Cualquier plugin puede registrar una PhoneApp en xPhone. Solo necesita implementar la interfaz PhoneApp y registrarla al arrancar." },
          { kind: "code", block: { lang: "java", code: `public class MiApp implements PhoneApp {

    @Override
    public String getId()    { return "mi_app"; }
    @Override
    public String getName()  { return "Mi App"; }
    @Override
    public Material getIcon() { return Material.EMERALD; }

    @Override
    public void onOpen(Player player, int simNumber) {
        // Abrir tu GUI aquí
    }
}

// En tu onEnable():
xPhoneAPI api = (xPhoneAPI) Bukkit.getPluginManager().getPlugin("xPhone");
api.getAppRegistry().registerApp(this, new MiApp());` } },
          { kind: "callout", callout: { type: "warn", text: "Declara xPhone como softdepend en tu plugin.yml si la app es opcional, o depend si es obligatoria." } },
        ],
      },
    ],
    prev: { label: "xLib",   href: "/docs/xlib"   },
    next: { label: "xAlbum", href: "/docs/xalbum" },
  },

  xalbum: {
    title: "xAlbum",
    category: "Plugins Standalone",
    version: "1.0",
    badge: "Standalone",
    desc: "Sistema de álbum de colección standalone. Los jugadores desbloquean entradas por descubrimiento o comandos de admin.",
    toc: [
      { id: "intro",    label: "Introducción" },
      { id: "config",   label: "Configuración" },
      { id: "commands", label: "Comandos" },
      { id: "api",      label: "API" },
    ],
    sections: [
      {
        id: "intro", title: "Introducción",
        blocks: [
          { kind: "p", text: "xAlbum añade un álbum de colección persistente para jugadores. Las entradas se organizan por categorías y pueden desbloquearse automáticamente (a través de listeners de descubrimiento) o manualmente con comandos de admin." },
          { kind: "ul", items: [
            "Categorías configurables en entries.yml",
            "Desbloqueo por evento (matar mob, recoger ítem, etc.) con DiscoveryListener",
            "Interfaz GUI por categorías con InventoryFramework",
            "Persistencia de progreso por UUID en SQLite vía xLib",
            "API pública para desbloquear entradas desde otros plugins",
          ]},
          { kind: "callout", callout: { type: "info", text: "xAlbum no depende de RPX ni de ningún otro plugin del ecosistema — solo de xLib." } },
        ],
      },
      {
        id: "config", title: "Configuración",
        blocks: [
          { kind: "p", text: "Las entradas se definen en entries.yml. Cada entrada tiene una categoría, nombre, descripción e ícono." },
          { kind: "code", block: { lang: "yaml", code: `# entries.yml
animales:crabo_ermitano:
  name: "Cangrejo Ermitaño"
  description: "Encontraste un cangrejo ermitaño en la playa."
  icon: TURTLE_EGG
  custom-model-data: 3401

fauna:lobo_negro:
  name: "Lobo Negro"
  description: "Avistaste un lobo negro en el bosque oscuro."
  icon: BONE
  custom-model-data: 0` } },
          { kind: "callout", callout: { type: "tip", text: "La clave de una entrada es 'categoria:id'. Usa este formato en los comandos de admin para referenciarla." } },
        ],
      },
      {
        id: "commands", title: "Comandos",
        blocks: [
          { kind: "commands", list: [
            { cmd: "/album",                   perm: "—",             desc: "Abre el álbum de colección (menú de categorías)." },
            { cmd: "/album give <jugador> <entrada>", perm: "xalbum.admin", desc: "Desbloquea manualmente una entrada para un jugador." },
            { cmd: "/album reload",            perm: "xalbum.admin", desc: "Recarga entries.yml sin reiniciar." },
          ]},
        ],
      },
      {
        id: "api", title: "API",
        blocks: [
          { kind: "p", text: "Desbloquea entradas desde cualquier plugin usando AlbumAPI." },
          { kind: "code", block: { lang: "java", code: `AlbumAPI api = AlbumAPI.getInstance();

// Desbloquear una entrada
boolean unlocked = api.unlock(player, "animales:crabo_ermitano");
if (unlocked) {
    player.sendMessage("§a¡Nueva entrada descubierta!");
}

// Comprobar si ya la tiene
boolean has = api.hasEntry(player.getUniqueId(), "animales:crabo_ermitano");` } },
        ],
      },
    ],
    prev: { label: "xPhone",    href: "/docs/xphone"    },
    next: { label: "Minedachi", href: "/docs/minedachi" },
  },

  minedachi: {
    title: "Minedachi",
    category: "Plugins Standalone",
    version: "0.1",
    badge: "Beta",
    desc: "Ciudad virtual estilo Tomodachi Life. Los jugadores tienen su propia parcela en un mundo generado, con relaciones y economía interna.",
    toc: [
      { id: "intro",   label: "Concepto" },
      { id: "world",   label: "Sistema de Mundo" },
      { id: "plots",   label: "Parcelas" },
      { id: "economy", label: "Economía" },
    ],
    sections: [
      {
        id: "intro", title: "Concepto",
        blocks: [
          { kind: "p", text: "Minedachi es un plugin inspirado en Tomodachi Life (Nintendo DS). Cada jugador habita una parcela en una ciudad compartida, puede relacionarse con otros ciudadanos y gestiona una economía interna independiente del servidor principal." },
          { kind: "ul", items: [
            "Cada jugador tiene un Tomodachi (personaje) con datos persistentes",
            "Mundo de ciudad generado con generator propio (isla plana + schemáticas)",
            "Parcelas (plots) asignadas y cargadas dinámicamente",
            "Sistema de relaciones entre ciudadanos (Relacion.java)",
            "Economía con múltiples divisas configurables",
            "Desinstalación automática de mundos inactivos",
          ]},
          { kind: "callout", callout: { type: "warn", text: "Minedachi está en fase Beta. La API y la estructura de datos pueden cambiar entre versiones." } },
        ],
      },
      {
        id: "world", title: "Sistema de Mundo",
        blocks: [
          { kind: "p", text: "El plugin genera o copia un mundo de ciudad al inicializarse. Usa FolderCopyCityWorldManager para duplicar una plantilla de mundo en lugar de generarla desde cero, lo que permite diseñar la ciudad en el editor." },
          { kind: "h3", id: "idle-unload", text: "Descarga por inactividad" },
          { kind: "p",  text: "El mundo se comprueba cada minuto. Si no hay jugadores activos en la ciudad, se descarga automáticamente para liberar memoria RAM." },
          { kind: "code", block: { lang: "java", code: `// Intervalo configurado en Minedachi.java
long checkIntervalTicks = 20L * 60; // cada 60 segundos
Bukkit.getScheduler().runTaskTimer(this,
    cityWorldManager::runIdleUnloadCheck,
    checkIntervalTicks, checkIntervalTicks);` } },
        ],
      },
      {
        id: "plots", title: "Parcelas",
        blocks: [
          { kind: "p", text: "Cada parcela tiene un anchor (coordenadas del origen), tamaño configurable en plot-config.yml y se le asigna a un jugador cuando entra al mundo por primera vez." },
          { kind: "code", block: { lang: "yaml", code: `# plot-config.yml
plot-size: 32
plot-height: 48
spawn-offset:
  x: 16
  z: 16` } },
          { kind: "callout", callout: { type: "tip", text: "Las schemáticas de las casas se colocan automáticamente al asignar una parcela usando SchematicService." } },
        ],
      },
      {
        id: "economy", title: "Economía",
        blocks: [
          { kind: "p", text: "Minedachi usa su propia divisa interna (definida en Currency.java) separada del vault del servidor principal. El coste de ampliar slots de parcela se calcula dinámicamente con SlotCostCalculator." },
          { kind: "code", block: { lang: "yaml", code: `# config.yml
economy:
  base-slot-cost: 500
  cost-multiplier: 1.5
  currency-name: "Monedas Mina"
  currency-symbol: "🪙"` } },
        ],
      },
    ],
    prev: { label: "xAlbum",   href: "/docs/xalbum" },
    next: { label: "xFoods Core", href: "/docs/xfoods" },
  },

  xfoods: {
    title: "xFoods Core",
    category: "xFoods Ecosystem",
    version: "1.0",
    badge: "Ecosystem",
    desc: "Comidas con mordiscos múltiples, caducidad en tiempo real, nutrición y máquinas de cocina con recetas de varios ingredientes y minijuego de precisión.",
    toc: [
      { id: "intro",     label: "Introducción" },
      { id: "install",   label: "Instalación" },
      { id: "commands",  label: "Comandos y permisos" },
      { id: "config",    label: "Configuración YAML" },
      { id: "bites",     label: "Mordiscos y nutrición" },
      { id: "expiry",    label: "Caducidad y nevera" },
      { id: "machines",  label: "Máquinas y recetas" },
      { id: "rpg",       label: "Recetas bloqueadas" },
      { id: "language",  label: "Idiomas" },
      { id: "drops",     label: "Drops de mobs" },
      { id: "itemsadder",label: "ItemsAdder" },
      { id: "default",   label: "Contenido incluido" },
      { id: "problems",  label: "Problemas frecuentes" },
    ],
    sections: [
      {
        id: "intro", title: "Introducción",
        blocks: [
          { kind: "p", text: "xFoods convierte la comida en una cadena de producción. Cada comida es un fichero YAML con su nombre, material, saciedad, nutrición, efectos y caducidad. Las máquinas son bloques que registras en el mundo y que transforman unos ítems en otros siguiendo recetas de varios ingredientes." },
          { kind: "p", text: "Lo que lo separa de un plugin de ítems personalizados normal es que la comida se estropea con el tiempo real, que las recetas pueden exigir un minijuego de precisión, y que el sistema está pensado para que cada ítem tenga una forma de conseguirse y un sitio donde gastarse." },
          { kind: "callout", callout: { type: "info", text: "xFoods funciona solo. xCrops es un addon opcional que añade el cultivo de los ingredientes y el mercado, y necesita xFoods instalado." } },
        ],
      },
      {
        id: "install", title: "Instalación",
        blocks: [
          { kind: "ul", items: [
            "Requiere xLib, que debe cargarse antes (la 'x' inicial garantiza el orden alfabético).",
            "Paper 1.21 o superior. Java 21.",
            "Coloca xLib.jar y xFoods.jar en /plugins/ y reinicia.",
            "En el primer arranque se extraen las comidas, máquinas e idiomas por defecto. Nunca se sobrescribe lo que ya exista.",
          ]},
          { kind: "h3", id: "optional", text: "Dependencias opcionales" },
          { kind: "ul", items: [
            "ItemsAdder — para modelos y texturas propias. Sin él, las comidas usan su material de respaldo.",
            "WorldGuard — se respeta automáticamente: las máquinas no responden donde el jugador no puede construir.",
          ]},
        ],
      },
      {
        id: "commands", title: "Comandos y permisos",
        blocks: [
          { kind: "commands", list: [
            { cmd: "/xfoods recipes",              perm: "xfoods.use",   desc: "Recetario: máquinas y sus recetas. Para jugadores." },
            { cmd: "/xfoods menu",                 perm: "xfoods.admin", desc: "Editor visual de comidas dentro del juego." },
            { cmd: "/xfoods give <id> [cantidad]", perm: "xfoods.admin", desc: "Entrega una comida personalizada." },
            { cmd: "/xfoods give item <id>",       perm: "xfoods.admin", desc: "Entrega un ítem 100% en YAML (papeles de receta y similares, ver items/*.yml)." },
            { cmd: "/xfoods machine create <tipo>",perm: "xfoods.admin", desc: "Convierte el bloque que miras en una máquina." },
            { cmd: "/xfoods machine remove",       perm: "xfoods.admin", desc: "Quita la máquina y te devuelve su contenido." },
            { cmd: "/xfoods reload",               perm: "xfoods.admin", desc: "Recarga comidas, máquinas, ítems e idiomas." },
          ]},
          { kind: "p", text: "El alias /foods hace lo mismo que /xfoods. El permiso xfoods.admin incluye xfoods.use, así que a un administrador le basta con el primero." },
          { kind: "callout", callout: { type: "warn", text: "Las máquinas de cocina no son ítems que se coloquen: se registran sobre un bloque ya existente con /xfoods machine create. Los maceteros y las máquinas de automatización de xCrops sí son ítems." } },
          { kind: "callout", callout: { type: "tip", text: "xfoods.use viene activado por defecto para todos. Si no quieres que los jugadores abran el recetario, quítaselo explícitamente en LuckPerms." } },
        ],
      },
      {
        id: "config", title: "Configuración YAML",
        blocks: [
          { kind: "p", text: "Un fichero por comida dentro de foods/. Puedes usar subcarpetas para organizarte: el plugin las recorre todas." },
          { kind: "callout", callout: { type: "danger", text: "El id de la comida es el nombre del fichero SIN la carpeta y sin la extensión. foods/consumibles/hamburguesa.yml tiene el id 'hamburguesa', no 'consumibles/hamburguesa'. Es el id que usan las recetas y el que necesita ItemsAdder, que no admite barras." } },
          { kind: "code", block: { lang: "yaml", code: `# foods/hamburguesa.yml — el id es el nombre del fichero
display-name: "Hamburguesa Premium"
lore:
  - "&7Con queso, lechuga y tomate."
item:
  material: BREAD
  custom-model-data: 101
  itemsadder-id: ""      # opcional, tiene prioridad sobre material
  max-stack: 16
stats:
  food-level: 10
  saturation: 5.0
  bites: 4               # mordiscos por unidad
  consumable: true       # false = ingrediente, no se puede comer
  consumption-ticks: 20
  expiry-minutes: 60     # 0 = no caduca nunca
  expired-id: "hamburguesa_podrida"
nutrition:
  proteins: 20
  carbs: 15
  sugars: 3
  vitamins: 5
effects:
  sound: ENTITY_GENERIC_EAT
  particle: HAPPY_VILLAGER   # ojo: NO VILLAGER_HAPPY, se renombró en 1.20.5
  potion:
    high-duration: 30        # segundos hasta el bajón (0 = sin bajón)
    on-eat:
      - { type: SPEED, amplifier: 0, duration: 20 }   # duration en SEGUNDOS
    on-crash:
      - { type: SLOWNESS, amplifier: 0, duration: 10 }
leftovers:
  material: AIR              # lo que queda al terminarla` } },
          { kind: "callout", callout: { type: "warn", text: "consumable: false es obligatorio en los ingredientes (carne cruda, queso, lechuga...). Si se deja en true, el jugador se los come de un click en vez de usarlos en una máquina." } },
          { kind: "p", text: "Un fichero = una comida. No se admiten varios documentos YAML separados por --- en el mismo fichero. Los ids de las recetas y de las cosechas admiten el prefijo xfoods: o van sin él, indistintamente." },
          { kind: "callout", callout: { type: "tip", text: "Si prefieres no escribir YAML, /xfoods menu abre un editor dentro del juego que genera el fichero por ti. Para configuraciones grandes está el Studio del portal." } },
        ],
      },
      {
        id: "bites", title: "Mordiscos y nutrición",
        blocks: [
          { kind: "p", text: "Una comida con varios bites no desaparece al primer uso: los mordiscos restantes se guardan en el NBT de ese ítem concreto y se avisa al jugador de cuántos le quedan. Al agotarlos aparece lo que hayas puesto en leftovers (un cuenco vacío, una botella, o AIR si no queda nada)." },
          { kind: "p", text: "Las cuatro estadísticas nutricionales (proteínas, carbohidratos, azúcares y vitaminas) se guardan por comida y las lee el módulo RPX Health si lo tienes instalado. Sin él quedan como información y no afectan al juego." },
        ],
      },
      {
        id: "expiry", title: "Caducidad y nevera",
        blocks: [
          { kind: "p", text: "Una comida con expiry-minutes lleva grabada la hora en que se creó. Al cumplirse ese tiempo se convierte en expired-id, esté donde esté: en el inventario, en un cofre o en el suelo. El reloj corre también con el servidor apagado, porque se compara con la hora real y no con ticks jugados." },
          { kind: "p", text: "La nevera es un tipo de máquina que congela ese reloj. Lo que metes dentro deja de caducar y vuelve a hacerlo en cuanto lo sacas." },
          { kind: "callout", callout: { type: "warn", text: "Si una comida caduca en un id que no existe ni como comida de xFoods ni como Material de Minecraft, se entrega ROTTEN_FLESH y se avisa por consola." } },
        ],
      },
      {
        id: "machines", title: "Máquinas y recetas",
        blocks: [
          { kind: "p", text: "Una máquina son dos cosas separadas: el tipo, que es un fichero en machines/ con sus recetas, y la máquina colocada, que es un bloque concreto del mundo que registras apuntando a ese tipo." },
          { kind: "ul", items: [
            "Coloca el bloque que quieras usar (un horno, un barril, lo que sea).",
            "Míralo y ejecuta /xfoods machine create <tipo>.",
            "Click derecho mete ingredientes; agacharse y click derecho los recupera.",
          ]},
          { kind: "code", block: { lang: "yaml", code: `# machines/plancha_hamburguesas.yml
display-name: "&6&lPlancha de Hamburguesas"

recipes:
  cocinar_cerdo:
    inputs:
      carne: { id: "xfoods:carne_cerdo_cruda", amount: 1 }
    output:  { id: "xfoods:carne_cerdo_cocinada", amount: 1 }
    time: 200                 # en TICKS: 200 = 10 s
    use-minigame: true
    burnt-id: "xfoods:carne_quemada"
    sounds:
      start:  "BLOCK_FIRE_AMBIENT"
      finish: "ENTITY_PLAYER_BURP"
    required-permission: "xfoods.recipe.cachopo"   # opcional, ver la sección "Recetas bloqueadas"` } },
          { kind: "callout", callout: { type: "danger", text: "La sección se llama 'inputs' en plural, aunque la receta tenga un solo ingrediente. Con 'input:' en singular la receta se ignora y se avisa por consola: sin ingredientes nunca se podría cocinar." } },
          { kind: "h3", id: "minigame", text: "El minijuego" },
          { kind: "p", text: "Con use-minigame activado aparece una barra que se mueve y hay que pulsar cuando esté en verde. Si se falla o se agota el tiempo sale el burnt-id en lugar del resultado. Solo se puede intentar una vez por cocinado." },
          { kind: "callout", callout: { type: "tip", text: "Define siempre burnt-id en las recetas con minijuego. Sin él, fallar no cuesta nada y el minijuego deja de tener sentido." } },
        ],
      },
      {
        id: "rpg", title: "Recetas bloqueadas",
        blocks: [
          { kind: "p", text: "Cualquier receta de máquina puede exigir un permiso con required-permission (vacío u omitido = abierta para todos). La forma normal de dárselo a un jugador es un \"papel de receta\": un ítem 100% en YAML (items/*.yml) cuya acción de click derecho es grant-permission, que se lo da vía LuckPerms." },
          { kind: "code", block: { lang: "yaml", code: `# items/receta_cachopo.yml
display-name: "&e&lReceta: Cachopo"
material: PAPER
lore:
  - "&7Clic derecho para aprender la receta."
actions:
  right-click-air:
    - grant-permission: "xfoods.recipe.cachopo"
    - commands:
        - "console: tell %player% Has desbloqueado la receta del Cachopo."` } },
          { kind: "p", text: "Entrega el papel con /xfoods give item receta_cachopo. grant-permission es un paso genérico del framework de acciones de xLib (org.aifusp.dev.xLib.actions), no algo propio de xFoods: cualquier ítem de cualquier plugin puede usarlo." },
          { kind: "callout", callout: { type: "tip", text: "grant-permission solo da el permiso, no manda ningún mensaje ni consume el papel — para el aviso al jugador añade un paso de commands justo después, como en el ejemplo." } },
          { kind: "callout", callout: { type: "warn", text: "Requiere LuckPerms instalado. Sin él, grant-permission no hace nada (se ignora en silencio) y ninguna receta con required-permission llegará a desbloquearse." } },
        ],
      },
      {
        id: "language", title: "Idiomas",
        blocks: [
          { kind: "p", text: "Todos los mensajes al jugador salen de lang/<código>.yml. Vienen incluidos inglés (por defecto) y español." },
          { kind: "code", block: { lang: "yaml", code: `# config.yml
language: en    # 'es' para español` } },
          { kind: "p", text: "Para traducir a otro idioma, copia lang/en.yml con otro nombre (por ejemplo lang/fr.yml) y pon ese código. Si borras una clave de tu fichero se usa la de en.yml, así que puedes dejar solo las líneas que quieras cambiar, y una actualización que añada mensajes nuevos no rompe tu traducción." },
          { kind: "p", text: "Los textos admiten códigos & (&a, &c, &l) y también MiniMessage (<gray>, <gradient:red:gold>). Lo que va entre llaves son marcadores que rellena el plugin: puedes moverlos de sitio, pero si borras uno se pierde ese dato." },
          { kind: "callout", callout: { type: "info", text: "Los mensajes de consola están siempre en inglés y no se traducen: es donde se diagnostican los problemas, y no conviene que un fallo de traducción oculte un aviso." } },
          { kind: "callout", callout: { type: "tip", text: "/xfoods reload recarga también los idiomas, así que cambiar 'language' no exige reiniciar el servidor." } },
        ],
      },
      {
        id: "drops", title: "Drops de mobs",
        blocks: [
          { kind: "p", text: "Las recetas piden los ingredientes por id de xFoods, y un ítem de vanilla no lleva ese id: una chuleta normal nunca encajaría como ingrediente. Por eso xFoods puede sustituir los drops de vanilla por sus equivalentes personalizados." },
          { kind: "code", block: { lang: "yaml", code: `# config.yml
mob-drops:
  enabled: true
  reemplazos:
    PIG:
      PORKCHOP: "carne_cerdo_cruda"
    COW:
      BEEF: "carne_vaca_cruda"` } },
        ],
      },
      {
        id: "itemsadder", title: "Integración con ItemsAdder",
        blocks: [
          { kind: "p", text: "Cualquier comida, semilla o máquina puede apuntar a un ítem de ItemsAdder con itemsadder-id. Cuando ItemsAdder está activo y el id existe, manda su modelo; si no, se usa el material configurado y se avisa por consola una sola vez." },
          { kind: "ul", items: [
            "Los assets se extraen a plugins/ItemsAdder/, que es la única carpeta que ese plugin lee.",
            "Después de añadir contenido hay que ejecutar /iazip y luego /ia reload.",
            "Hasta que no lo hagas, las comidas se ven con su material de respaldo.",
          ]},
        ],
      },
      {
        id: "default", title: "Contenido incluido",
        blocks: [
          { kind: "p", text: "El plugin viene con una cadena de producción cerrada para que se entienda cómo encaja todo. Es todo editable o borrable." },
          { kind: "h3", id: "def-machines", text: "5 máquinas de cocina" },
          { kind: "ul", items: [
            "Plancha de Hamburguesas — cuece la carne cruda de cerdo y de vaca. Con minijuego.",
            "Quesera Artesanal — cubo de leche en queso, 30 s.",
            "Destilador de Agua — cubo de agua en Esencia de Agua, que es lo que consume la regadera de xCrops.",
            "Cafetera Todo en Uno — muele 3 semillas de café y prepara las dos bebidas. La molienda y el Café Solo llevan minijuego.",
            "Mesa de Ensamblado — monta las dos hamburguesas a partir de sus 4 ingredientes.",
          ]},
          { kind: "h3", id: "def-foods", text: "17 comidas" },
          { kind: "p", text: "Tres crudos, cinco procesados, dos hamburguesas, dos cafés, la esencia de agua y los desechos de fallar los minijuegos. Cada ingrediente tiene una forma de conseguirse y una receta que lo consume: el ciclo cierra sin cabos sueltos." },
          { kind: "h3", id: "def-coffee", text: "Los dos cafés" },
          { kind: "p", text: "Parten del mismo café molido y están pensados como una elección, no como una escalera. Es el ejemplo de referencia de lo que se puede montar con el sistema de efectos en dos fases." },
          { kind: "ul", items: [
            "Café Solo — 1 molido, con minijuego. Un solo trago: Rapidez II y Prisa II durante 45 s, y después un bajón de Lentitud y Fatiga. Fallar el minijuego lo convierte en café quemado.",
            "Café Americano — 1 molido + 1 Esencia de Agua, sin minijuego, y salen 2 tazas. Rapidez I durante 120 s y sin bajón.",
          ]},
          { kind: "p", text: "El Solo pide puntería y puede salir quemado, pero da el efecto fuerte. El Americano gasta una Esencia de Agua de más y a cambio no tiene riesgo y saca el doble de unidades. En el mercado ambas rutas dejan un margen parecido, así que ninguna gana sola." },
          { kind: "callout", callout: { type: "tip", text: "El Café Solo es el único contenido por defecto que usa effects.potion.high-duration y on-crash. Cópialo si quieres una comida con subidón y bajón." } },
          { kind: "callout", callout: { type: "warn", text: "Las dos hamburguesas vienen con expiry-minutes: 3, que es un valor de prueba para ver la caducidad funcionando. Súbelo a 60 o más antes de abrir el servidor a jugadores." } },
        ],
      },
      {
        id: "problems", title: "Problemas frecuentes",
        blocks: [
          { kind: "h3", id: "p1", text: "La comida no se puede comer" },
          { kind: "p", text: "Comprueba que stats.consumable esté a true y que el material exista como ítem. Un material que solo existe como bloque no se puede sostener ni comer." },
          { kind: "h3", id: "p2", text: "La máquina no responde al click derecho" },
          { kind: "p", text: "Si estás en una región de WorldGuard donde no puedes construir, la máquina no responde a propósito. Fuera de eso, revisa que el bloque siga registrado: al romperlo se pierde el registro." },
          { kind: "h3", id: "p3", text: "La receta no se dispara" },
          { kind: "p", text: "Los ingredientes deben coincidir en id y cantidad exactas. Si metes de más, la máquina avisa y hay que agacharse y hacer click derecho para recuperarlos. Revisa también que la sección se llame 'inputs' en plural." },
          { kind: "h3", id: "p4", text: "Sale un ítem genérico en vez del mío" },
          { kind: "p", text: "Cuando una receta produce un id que no es ni comida de xFoods ni Material válido se entrega COAL como sustituto y se avisa por consola. Casi siempre es una errata en output.id." },
          { kind: "h3", id: "p5", text: "No se ven las partículas" },
          { kind: "p", text: "Comprueba el nombre de la partícula: varios se renombraron en 1.20.5. HAPPY_VILLAGER es correcto, VILLAGER_HAPPY ya no existe. Un nombre inválido se ignora y se avisa por consola una sola vez." },
          { kind: "callout", callout: { type: "tip", text: "Casi todos estos casos dejan un aviso claro en la consola al arrancar o al recargar. Mira el log antes de nada." } },
        ],
      },
    ],
    prev: { label: "Minedachi", href: "/docs/minedachi" },
    next: { label: "xCrops",   href: "/docs/xcrops" },
  },

  xcrops: {
    title: "xCrops Addon",
    category: "xFoods Ecosystem",
    version: "1.0",
    badge: "Addon",
    desc: "Módulo de agricultura avanzada para xFoods con ciclos visuales, cuidados y plagas.",
    toc: [
      { id: "intro",    label: "Introducción" },
      { id: "install",  label: "Instalación" },
      { id: "features", label: "Características" },
      { id: "cycle",    label: "El ciclo de cultivo" },
      { id: "config",   label: "Configurar una especie" },
      { id: "pods",     label: "Maceteros y Automatización" },
      { id: "tools",    label: "Herramientas y plagas" },
      { id: "market",   label: "Mercado de valores" },
      { id: "commands", label: "Comandos" },
      { id: "default",  label: "Contenido incluido" },
      { id: "problems", label: "Problemas frecuentes" },
    ],
    sections: [
      {
        id: "intro", title: "Introducción",
        blocks: [
          { kind: "p", text: "xCrops añade un sistema de agricultura realista donde las plantas tienen ciclos de vida visuales usando ItemDisplays, requieren cuidados específicos y pueden infectarse con plagas." },
          { kind: "callout", callout: { type: "warn", text: "xCrops requiere tanto xLib como xFoods Core instalados." } },
        ],
      },
      {
        id: "install", title: "Instalación",
        blocks: [
          { kind: "ul", items: [
            "Requiere xLib y xFoods, en ese orden.",
            "Coloca xFoodsCrops.jar en /plugins/ y reinicia.",
            "Se extraen las especies, maceteros, máquinas, el mercado y los idiomas por defecto. Nunca se sobrescribe lo que ya exista.",
          ]},
          { kind: "p", text: "El idioma se elige igual que en xFoods, con 'language' en config.yml y los ficheros de lang/. Vienen incluidos inglés y español, y /xfcrops admin reload los recarga sin reiniciar." },
          { kind: "callout", callout: { type: "danger", text: "El mercado necesita Vault Y un plugin de economía registrado (EssentialsX, CMI o similar). Vault por sí solo no basta: es solo la pasarela. Sin economía, /xfcrops market avisa y se cierra; el resto del plugin funciona igual." } },
        ],
      },
      {
        id: "features", title: "Características",
        blocks: [
          { kind: "ul", items: [
            "Fases visuales con ItemDisplays — el crecimiento se muestra bloque a bloque",
            "Necesidad de agua, luz solar y fertilizantes",
            "Fertilizantes químicos (crecimiento rápido) y orgánicos (mejor calidad)",
            "Sistema de plagas: se curan con pesticida a mano o con el Fumigador Automático",
            "Integración con las recetas de cocina de xFoods",
            "La calidad del cultivo determina la cosecha: del 40% del rendimiento con calidad 0 al 100% con calidad 1",
          ]},
        ],
      },
      {
        id: "cycle", title: "El ciclo de cultivo",
        blocks: [
          { kind: "ul", items: [
            "Coloca un macetero. Sobre él aparece un holograma con su estado.",
            "Click derecho con una semilla para plantar.",
            "La planta avanza por fases. El holograma dice el progreso, la calidad y qué le falta.",
            "Cuando pide algo (agua, abono, luz) hay que dárselo o la calidad baja.",
            "En estado LISTO, click derecho para cosechar.",
          ]},
          { kind: "p", text: "La calidad final multiplica la cosecha: va del 40% del rendimiento con calidad 0 al 100% con calidad 1. Es el incentivo para atender las plantas en vez de plantarlas y olvidarse." },
          { kind: "callout", callout: { type: "warn", text: "Una planta con una necesidad sin atender durante más de wither-time segundos se marchita y se pierde." } },
        ],
      },
      {
        id: "config", title: "Configurar una especie",
        blocks: [
          { kind: "p", text: "Cada especie es un fichero en species/. El id sale del nombre del fichero, y las fases se recorren en el orden en que aparecen: la última es la que queda LISTA para cosechar." },
          { kind: "code", block: { lang: "yaml", code: `# species/tomate.yml
display-name: "Tomate"
seed:
  material: BEETROOT_SEEDS
  display-name: "&cSemilla de Tomate"
requirements:
  seed-nbt: "tomate"     # lo natural es que coincida con el nombre del fichero
growth:
  wither-time: 2400      # segundos con una necesidad sin atender antes de morir
  stages:
    fase0:
      material: SHORT_GRASS
      scale: 0.5
      duration: 90       # segundos
      requirements:
        riego:
          type: NUTRIENT
          chance: 1.0
          nbt: "WATER"   # valor exacto: lo esperan la regadera y el autoregador
          display-name: "&bAgua"
    fase1:
      material: SWEET_BERRIES
      scale: 1.8
      duration: 0        # última fase = lista para cosechar
harvest:
  xfoods-id: "tomate"    # tiene que existir como comida en xFoods
  amount: 3` } },
          { kind: "callout", callout: { type: "warn", text: "El material de una fase tiene que existir como ÍTEM. Materiales que son solo bloque (SWEET_BERRY_BUSH, POTATOES, CAVE_VINES...) hacen que la planta no se pueda dibujar. Usa SWEET_BERRIES en vez de SWEET_BERRY_BUSH." } },
          { kind: "callout", callout: { type: "warn", text: "En un requisito de tipo LIGHT, poner light.max por debajo de 15 bloquea la planta a cielo abierto: de día la luz es 15 y el jugador no tiene forma de bajarla, porque la Lámpara de Cultivo solo la sube. Usa solo el mínimo salvo que el cultivo sea de interior a propósito." } },
          { kind: "p", text: "Los valores de nbt que reconoce la automatización son exactamente WATER (riego), organic (abono orgánico) y chemical (acelerante químico)." },
        ],
      },
      {
        id: "pods", title: "Maceteros y Automatización",
        blocks: [
          { kind: "p", text: "Los maceteros (pods/) definen los modificadores del cultivo, y las máquinas de automatización (machines/) riegan, abonan, iluminan, fumigan y cosechan solas dentro de su radio." },
          { kind: "code", block: { lang: "yaml", code: `# pods/macetero_hidroponico.yml
display-name: "&bMacetero Hidropónico"
item:
  material: DECORATED_POT
modifiers:
  growth-speed: 1.9      # 1.0 = duración tal cual la define la especie
  nutrient-rate: 2.4     # multiplica la pérdida de calidad por descuido
  yield: 1.2             # multiplica la cantidad cosechada
probabilities:
  pest-chance: 0.11      # probabilidad de plaga POR MINUTO (11%)` } },
          { kind: "callout", callout: { type: "info", text: "pest-chance es la probabilidad por minuto, entre 0.0 y 1.0. Con 0.05 la planta tiene un 5% de infectarse en un minuto dado." } },
          { kind: "callout", callout: { type: "warn", text: "Una máquina de tipo SMART_LIGHT solo funciona si su material es REDSTONE_LAMP: el plugin enciende y apaga el bloque, y solo sabe hacerlo con lámparas de redstone." } },
        ],
      },
      {
        id: "tools", title: "Herramientas y plagas",
        blocks: [
          { kind: "h3", id: "can", text: "Regadera de Cobre" },
          { kind: "p", text: "Riega a mano sin gastar un ítem por uso: tiene 1000 ml de capacidad y cada riego consume 50. Se recarga con Esencia de Agua, que sale del Destilador de Agua de xFoods. Agáchate y haz click derecho para abrir su panel de recarga; click derecho sobre un macetero para regar." },
          { kind: "h3", id: "sickle", text: "Hoz de Cosecha" },
          { kind: "p", text: "Cosechar con ella da un 40% de probabilidad de obtener además una semilla de lo que acabas de recoger. Es lo que permite que un cultivo se mantenga solo sin comprar semillas cada vez." },
          { kind: "h3", id: "pests", text: "Plagas y pesticida" },
          { kind: "p", text: "Una planta con plaga deja de crecer y de avanzar de fase: curarla es lo único útil que se puede hacer con ella. El holograma lo avisa con PLAGA DETECTADA. Click derecho con el pesticida industrial la limpia y gasta una unidad." },
          { kind: "callout", callout: { type: "tip", text: "El Fumigador Automático hace lo mismo en un radio de 5 bloques. El pesticida a mano es para arreglos puntuales o para cuando aún no tienes la máquina." } },
        ],
      },
      {
        id: "market", title: "Mercado de valores",
        blocks: [
          { kind: "p", text: "El mercado da precio a todo lo que produces, y ese precio se mueve solo: comprar lo sube, vender lo baja, cada 30 minutos se aplica una variación aleatoria y el precio tiende poco a poco a volver a su base." },
          { kind: "p", text: "El jugador siempre vende al 80% del precio actual. Ese 20% de diferencia es lo que impide comprar barato y revender caro en el mismo sitio, y lo que hace que produzcas en vez de especular." },
          { kind: "code", block: { lang: "yaml", code: `# market.yml
market-items:
  tomate:
    display-name: "&cTomate"
    base-price: 8.0
    min-price: 3.0        # suelo aunque todos vendan
    max-price: 20.0       # techo aunque todos compren
    demand-factor: 0.0015 # cuánto mueve el precio cada unidad
    volatility: 0.10      # variación aleatoria: hasta ±10%` } },
          { kind: "p", text: "El id es el de la comida en xFoods, sin la carpeta. La configuración incluida cubre 14 artículos que forman la cadena entera, con márgenes pensados para que la lección se vea sola: comprar carne cruda y venderla cocinada deja poco, montar la hamburguesa deja bastante más, y fallar el minijuego del café convierte 48 en 2." },
          { kind: "callout", callout: { type: "info", text: "La hamburguesa podrida no está en el mercado a propósito: si dejas que la comida caduque, la pierdes. Eso no se rescata vendiéndola." } },
        ],
      },
      {
        id: "commands", title: "Comandos",
        blocks: [
          { kind: "commands", list: [
            { cmd: "/xfcrops market",                  perm: "xfoodscrops.use",   desc: "Mercado de valores (requiere Vault y market.yml)." },
            { cmd: "/xfcrops admin givepod <id>",      perm: "xfoodscrops.admin", desc: "Entrega un macetero." },
            { cmd: "/xfcrops admin giveseed <id>",     perm: "xfoodscrops.admin", desc: "Entrega la semilla de una especie." },
            { cmd: "/xfcrops admin givemachine <id>",  perm: "xfoodscrops.admin", desc: "Entrega una máquina de automatización." },
            { cmd: "/xfcrops admin giveregadera",      perm: "xfoodscrops.admin", desc: "Entrega la Regadera de Cobre (riego manual)." },
            { cmd: "/xfcrops admin givehoz",           perm: "xfoodscrops.admin", desc: "Entrega la Hoz de Cosecha (40% de semilla extra)." },
            { cmd: "/xfcrops admin givepesticide",     perm: "xfoodscrops.admin", desc: "Entrega pesticida: click derecho sobre una planta con plaga." },
            { cmd: "/xfcrops admin giveorganic",       perm: "xfoodscrops.admin", desc: "Entrega fertilizante orgánico." },
            { cmd: "/xfcrops admin givechemical",      perm: "xfoodscrops.admin", desc: "Entrega acelerante químico." },
            { cmd: "/xfcrops admin list",              perm: "xfoodscrops.admin", desc: "Lista las especies cargadas." },
            { cmd: "/xfcrops admin reload",            perm: "xfoodscrops.admin", desc: "Recarga especies, máquinas y mercado." },
          ]},
          { kind: "callout", callout: { type: "info", text: "Alias del comando: /crops y /xfoods-crops. El alias /harvest se retiró antes del lanzamiento porque colisionaba con casi cualquier otro plugin de agricultura." } },
          { kind: "callout", callout: { type: "tip", text: "Los ítems que no caben en el inventario caen al suelo en vez de perderse, así que ningún comando de dar te borra el objeto por tener el inventario lleno." } },
        ],
      },
      {
        id: "default", title: "Contenido incluido",
        blocks: [
          { kind: "ul", items: [
            "3 especies — Lechuga (rápida, 2 de cosecha), Tomate (5 fases, exige sol directo, 3 de cosecha) y Cafeto (lento, 3 semillas por cosecha).",
            "3 maceteros — Barro (neutro), Invernadero (lento y seguro, x1.6 de cosecha) e Hidropónico (x1.9 de velocidad pero 11% de plaga por minuto).",
            "6 máquinas de automatización — Autoregador, dos dosificadores, Lámpara de Cultivo, Fumigador y Recolector.",
            "Regadera, Hoz, pesticida y dos fertilizantes.",
            "market.yml con 14 artículos.",
          ]},
          { kind: "p", text: "Las tres especies están pensadas para enseñar los tres tipos de requisito: la lechuga el abono, el tomate la luz y el cafeto la paciencia." },
          { kind: "h3", id: "def-fuel", text: "Qué consume cada máquina" },
          { kind: "ul", items: [
            "Autoregador — radio 5, consume Esencia de Agua.",
            "Dosificador de Abono — radio 5, consume BONE_MEAL.",
            "Dosificador Químico — radio 5, consume GLOWSTONE_DUST.",
            "Lámpara de Cultivo — radio 6, consume GLOWSTONE_DUST.",
            "Fumigador Automático — radio 5, consume SPIDER_EYE.",
            "Recolector Automático — radio 5, no consume nada.",
          ]},
          { kind: "callout", callout: { type: "warn", text: "Automatizar no sale gratis: cada máquina gasta su recurso por acción, y el Recolector recoge sin mirar la calidad. Atender a mano sigue rindiendo más por planta." } },
        ],
      },
      {
        id: "problems", title: "Problemas frecuentes",
        blocks: [
          { kind: "h3", id: "c1", text: "La planta no crece" },
          { kind: "p", text: "Mira el holograma: dice exactamente qué le falta. Las causas habituales son una plaga sin tratar o un requisito de luz que no se cumple. Recuerda que un light.max por debajo de 15 es imposible de cumplir a pleno sol." },
          { kind: "h3", id: "c2", text: "La automatización no atiende la planta" },
          { kind: "p", text: "El valor de nbt del requisito tiene que ser exactamente WATER, organic o chemical. Con cualquier otro valor la máquina no reconoce la necesidad como suya y la ignora." },
          { kind: "h3", id: "c3", text: "La Lámpara de Cultivo no enciende" },
          { kind: "p", text: "Una máquina SMART_LIGHT solo funciona sobre un bloque REDSTONE_LAMP: el plugin la enciende y la apaga, y solo sabe hacerlo con lámparas de redstone." },
          { kind: "h3", id: "c4", text: "La semilla no se planta" },
          { kind: "p", text: "Si la especie se borró o se renombró, la semilla vieja apunta a algo que ya no existe y el plugin avisa al jugador. Vuelve a darla con /xfcrops admin giveseed." },
          { kind: "h3", id: "c5", text: "La cosecha sale como un helecho genérico" },
          { kind: "p", text: "Significa que harvest.xfoods-id apunta a una comida que no existe en xFoods. Revisa que el id coincida con el nombre del fichero de la comida, sin la carpeta." },
          { kind: "h3", id: "c6", text: "Los maceteros de un mundo no aparecen" },
          { kind: "p", text: "Los maceteros en mundos aún no cargados se conservan y vuelven solos cuando el mundo carga. El arranque lo dice por consola indicando cuántos hay en esa situación." },
        ],
      },
    ],
    prev: { label: "xFoods Core", href: "/docs/xfoods" },
    next: { label: "RPX Core",    href: "/docs/rpx-core" },
  },

  "rpx-core": {
    title: "RPX Core",
    category: "RPX Suite",
    version: "1.1",
    badge: "Core",
    desc: "Núcleo del ecosistema de roleplay: personajes multi-slot, chat IC, empleos con JobCenter físico (sin comandos), mobiliario interactivo genérico, necesidades vitales, moderación básica y la API pública que usan los 15+ addons de RPX.",
    toc: [
      { id: "intro",       label: "Introducción" },
      { id: "personajes",  label: "Personajes y DNI" },
      { id: "chat",        label: "Chat e Interacciones IC" },
      { id: "empleos",     label: "Empleos y JobCenter" },
      { id: "furniture",   label: "Mobiliario Interactivo" },
      { id: "necesidades", label: "Necesidades Vitales" },
      { id: "moderacion",  label: "Moderación y Staff" },
      { id: "api",         label: "API para Addons" },
      { id: "commands",    label: "Comandos" },
      { id: "permisos",    label: "Permisos LuckPerms" },
    ],
    sections: [
      {
        id: "intro", title: "Introducción",
        blocks: [
          { kind: "p", text: "RPX Core es el cimiento de todo el ecosistema RPX (RPXEconomy, RPXHealth, RPXPolice, RPXGangs, RPXClockIn, RPXRealState, RPXCourt, RPXSimpleJobs, RPXModeration...). Gestiona ciudadanos (personajes), empleos con jerarquía de rangos, un framework genérico de mobiliario interactivo, necesidades vitales, moderación básica y una API pública (RPXAPI) que usan todos los módulos adicionales." },
          { kind: "callout", callout: { type: "warn", text: "Depende de xLib y LuckPerms (depend obligatorio en plugin.yml): sin ellos no arranca. Softdepend: PlaceholderAPI, ItemsAdder, WorldGuard, ProtocolLib, xPhone y voicechat (Simple Voice Chat) — ninguno es obligatorio, pero varias features (mobiliario, zonas de entorno, susurros) quedan desactivadas sin su softdepend correspondiente." } },
          { kind: "ul", items: [
            "Sistema multi-personaje por jugador, con solo uno activo a la vez.",
            "Login real fuera de este servidor (en el lobby de la red): al entrar aquí el jugador ya está autenticado, y va directo a verificación de Discord (si está activa) o al menú de selección de personaje.",
            "Empleos jerarquizados gestionados 100% por GUI, con un 'JobCenter' físico reciente: tablet de jefe, PDA de familias y app de xPhone, sin pasar por comandos.",
            "Framework de mobiliario interactivo reutilizado por RPXEconomy (cajero, datáfono, expendedora), RPXGangs y otros addons.",
            "API pública RPXAPI para que cualquier addon consulte el personaje activo sin acoplarse a CitizenManager directamente.",
          ]},
          { kind: "callout", callout: { type: "info", text: "Hay también un panel web de administración (RPXCore Studio, en studio.aifusp.dev) que permite editar config.yml y ciertos datos desde el navegador. Es una herramienta interna del equipo, no algo que un admin de servidor normal necesite tocar a mano — se configura una sola vez con /rpx studio setup <apiKey> <serviceUrl>." } },
        ],
      },
      {
        id: "personajes", title: "Personajes y DNI",
        blocks: [
          { kind: "p", text: "Cada jugador puede tener varios ciudadanos (personajes), pero solo uno activo a la vez. El modelo Citizen guarda el nombre IC (rolName), DNI, género, fecha de nacimiento y los empleos asignados. Cambiar de personaje activo dispara PlayerActiveCitizenChangeEvent, que restaura inventario y posición." },
          { kind: "h3", id: "slots", text: "Slots de personajes" },
          { kind: "p", text: "El límite por defecto es system.starter-characters en config.yml (1 de fábrica). Un jugador con un permiso rpx.chars.limit.<n> más alto que ese valor usa ese número en su lugar; rpx.chars.limit.unlimited o .max dan el máximo absoluto (21, el tamaño de la GUI de selección)." },
          { kind: "code", block: { lang: "text", code: "rpx.chars.limit.3          → 3 personajes (si supera starter-characters)\nrpx.chars.limit.unlimited  → 21 personajes (máximo de la GUI)\nrpx.chars.limit.max        → igual que unlimited" } },
          { kind: "callout", callout: { type: "tip", text: "No hace falta tocar LuckPerms a mano: /rpx setlimit <jugador> <1-21> (rpx.admin) limpia los nodos rpx.chars.limit.* existentes de ese jugador y añade el nuevo directamente vía la API de LuckPerms." } },
          { kind: "h3", id: "dni", text: "DNI físico" },
          { kind: "p", text: "/dni entrega un ítem con el NBT entero rpx_dni = id del ciudadano, para que otros módulos (RPXPolice, RPXCourt...) lo lean. No requiere ningún permiso de LuckPerms: solo tener un personaje activo." },
          { kind: "callout", callout: { type: "danger", text: "/dni show <id> es de uso interno y NO es un permiso configurable: antes cualquiera podía probar IDs secuenciales y ver el DNI de cualquiera (fix de seguridad de este cierre). Hoy solo funciona tras el botón clicable que manda DniInteractListener al mostrar un DNI a otro jugador, válido 2 minutos y de un solo uso." } },
        ],
      },
      {
        id: "chat", title: "Chat e Interacciones IC",
        blocks: [
          { kind: "p", text: "Cuatro comandos de chat roleplay, todos SIN permiso de LuckPerms (abiertos a cualquiera): /me y /do crean un holograma temporal encima del jugador; /ooc manda un mensaje de servidor entero con prefijo [OOC]; /entorno describe la escena a los jugadores dentro de un radio." },
          { kind: "callout", callout: { type: "info", text: "A diferencia de versiones anteriores de esta página: NO existen los nodos rpx.chat.me/.do/.ooc/.entorno ni rpx.citizen.use ni rpx.dni.use. Ninguna de las clases de estos comandos declara @CommandPermission — si quieres restringirlos, tendrás que envolverlos con un plugin de permisos de comandos externo, RPXCore no lo hace." } },
          { kind: "code", block: { lang: "yaml", code: "# config.yml\nroleplay-formatting:\n  me-format: \"&b&l* {message} *\"\n  do-format: \"&7&o(( {message} ))\"\n  entorno-format: \"&6[Entorno] &f{message}\"\n  entorno-radius: 35.0\n  entorno-duration-seconds: 300\n\nchat:\n  ooc-prefix: \"&8[&7OOC&8] &7\"" } },
          { kind: "p", text: "También hay tres mecánicas de interacción física entre ciudadanos cercanos, sin permiso: /susurrar <idCiudadano> (canal de voz privado vía Simple Voice Chat, con posibilidad de que alguien cercano intente escuchar a escondidas), /pulso <idCiudadano> (pulso con una barra en una GUI compartida en vivo) y /carrera <idCiudadano> (gana quien se aleje más en línea recta en un tiempo fijo)." },
          { kind: "callout", callout: { type: "tip", text: "/susurrar requiere el softdepend voicechat (Simple Voice Chat) instalado; sin él, el comando sigue existiendo pero el canal de voz privado no se establece." } },
        ],
      },
      {
        id: "empleos", title: "Empleos y JobCenter",
        blocks: [
          { kind: "p", text: "JobManager gestiona los Job (empresas/profesiones) y sus Rank (rangos). A diferencia de otras piezas de RPXCore, esto NO vive en un YAML editable: Job y Rank son filas de base de datos que se crean y editan enteramente desde /rpxjobs admin → GUI." },
          { kind: "ul", items: [
            "Job: id, displayName, grant (% de subvención del gobierno sobre la nómina) y autoPay (si la empresa paga sola las nóminas pendientes).",
            "Rank: id, displayName, jobId, rankLvl (nivel numérico, determina quién es 'el jefe') y salary. luckpermsGroup es opcional: vincula el rango a un grupo de LuckPerms, pero no es obligatorio ni es un permiso suelto.",
          ]},
          { kind: "callout", callout: { type: "warn", text: "No existe ningún jobs.yml. Si vienes de otra documentación o de memoria de una versión vieja, olvida ese fichero: todo (crear trabajo, rangos, subvención) se hace desde el menú de /rpxjobs admin." } },
          { kind: "h3", id: "jefe", text: "Quién es 'el jefe'" },
          { kind: "p", text: "No hay un flag isBoss en la base de datos: Employee.isBoss() es true para el empleado cuyo Rank tiene el rankLvl más alto registrado en ese Job. Si empatan dos rangos al mismo nivel máximo, ambos cuentan como jefe." },
          { kind: "h3", id: "jobcenter", text: "JobCenter sin comandos (tablet, PDA, app de xPhone)" },
          { kind: "p", text: "Fase reciente del roadmap: la gestión del día a día de una empresa ya no necesita pasar por /rpxjobs admin ni el permiso rpx.jobs.admin. Tres puntos de entrada físicos/digitales, todos vía el framework de acciones de ítem de xLib (sin NamespacedKey ni Listener propios):" },
          { kind: "ul", items: [
            "Tablet de jefe (BossTabletActions, acción rpxcore:boss_tablet_open): ítem físico (plantilla de xItems) que abre directamente JobMainMenu para el trabajo del jefe que lo usa — si tiene varios negocios, primero elige cuál. Desde ahí gestiona empleados, rangos, candidatos del JobCenter y (si es admin) la subvención.",
            "PDA de familias (FamilyPdaActions, rpxcore:family_pda_open): mismo patrón, abre MunicipalidadMenu para cualquier empleado del trabajo 'municipalidad' sin pasar por /municipalidad.",
            "App 'Trabajos' de xPhone (JobsApp, id rpx_jobs): modo 'Estado' (global, informativo: quién está de servicio en cada empresa ahora) y modo 'Mis trabajos' (fichar entrada/salida desde el móvil, igual que el menú de RPXClockIn pero sin pasar por él).",
          ]},
          { kind: "callout", callout: { type: "tip", text: "Las candidaturas al JobCenter se gestionan igual desde la tablet de jefe (botón 'Candidatos' de JobMainMenu → aceptar/rechazar) y desde /rpxjobs jobcenter del lado del empleado (ver currículum, postular, consultar mis solicitudes)." } },
          { kind: "callout", callout: { type: "warn", text: "Los ítems físicos (boss_tablet, family_pda) se definen en xItems, no en este repo. Según el propio CHANGELOG del cierre: compilan y se registran sin error, pero no se ha podido probar el flujo real con cliente/bot todavía — pruébalo tú mismo antes de darlo por sentado en producción." } },
          { kind: "p", text: "El registro civil (MunicipalidadMenu, también accesible con /municipalidad si tienes el trabajo 'municipalidad') permite casar a dos ciudadanos por DNI, inscribir hijos, quitar un hijo ya inscrito y anular matrimonios." },
        ],
      },
      {
        id: "furniture", title: "Mobiliario Interactivo",
        blocks: [
          { kind: "p", text: "FurnitureAction es la interfaz que cualquier addon implementa para dar comportamiento a un mueble colocado en el mundo. Solo onInteract es obligatorio; onPlace, onBreak, getRequiredJob y getStates tienen implementación por defecto." },
          { kind: "code", block: { lang: "java", code: "public interface FurnitureAction {\n    void onInteract(Player player, FurnitureInstance instance);\n    default Map<String, String> getStates() { return Collections.emptyMap(); }\n    default void onPlace(Player player, FurnitureInstance instance) {}\n    default void onBreak(Player player, FurnitureInstance instance) {}\n    default String getRequiredJob() { return null; }\n}" } },
          { kind: "p", text: "Un addon solo llama a FurnitureManager.registerAction(\"namespace:id\", new MiAction()) en su onEnable(). RPXEconomy la usa para el cajero automático, el datáfono y la máquina expendedora; RPXGangs para cofres/paneles de banda. RPXCore nunca depende del addon: solo expone el registro." },
          { kind: "callout", callout: { type: "warn", text: "El listener que detecta la colocación/rotura de muebles (FurnitureListener) solo se registra si ItemsAdder está instalado (RPXCore.java). El código tiene una ruta de fallback vanilla (un bloque normal cuyo ítem lleva el NBT rpxcore:rpx_furniture_id), pero en la práctica, sin ItemsAdder encendido, esa ruta nunca se ejecuta porque el propio listener no arranca. Hoy el framework de mobiliario requiere ItemsAdder de verdad, pese al fallback en el código." } },
          { kind: "h3", id: "furniture-yaml", text: "Mueble sin escribir Java" },
          { kind: "p", text: "Desde la fase 1.3.0 se puede definir un mueble nuevo en furniture-types/<id>.yml sin ninguna clase Java, reusando el mismo esquema actions: que ya usan los ítems de xItems." },
          { kind: "code", block: { lang: "yaml", code: "# plugins/RPXCore/furniture-types/rpx_inodoro.yml\nrequired-job: null          # null = cualquiera puede usarlo\nhologram-text: \"lang:furniture.toilet.hologram\"  # o texto literal sin el prefijo lang:\nactions:\n  right-click-air:\n    - action: \"rpxcore:toilet_reset_needs\"" } },
          { kind: "h3", id: "furniture-states", text: "Estados visuales" },
          { kind: "p", text: "FurnitureAction.getStates() declara un mapa stateId → id de ItemsAdder del mueble 'hermano' que lo representa en ese estado. FurnitureManager.setFurnitureState(instance, stateId) sustituye el modelo colocado por el de ese hermano (vía CustomFurniture.replaceFurniture() de ItemsAdder) y persiste el estado para que sobreviva a un reinicio sin tener que reaplicar nada. El cajero automático de RPXEconomy lo usa para la pantalla encendida/apagada mientras el banco está abierto." },
          { kind: "callout", callout: { type: "info", text: "Una tarea periódica cada 5 minutos (FurnitureManager#reconcileGhostInstances) borra de la base de datos (y su holograma) cualquier mueble cuyo bloque desapareció sin pasar por un BlockBreakEvent normal — un /fill, un //set de WorldEdit o una explosión. Antes esas filas quedaban 'fantasma' para siempre." } },
        ],
      },
      {
        id: "necesidades", title: "Necesidades Vitales",
        blocks: [
          { kind: "p", text: "NeedsManager rastrea sed, evacuación (dos necesidades separadas: bowel y bladder) y fatiga del personaje activo, cada una con su propia dificultad (0 = fácil, 100 = extremo). El hambre no la gestiona RPXCore: queda del lado de xFoods si está instalado." },
          { kind: "code", block: { lang: "yaml", code: "modules:\n  needs:\n    enabled: true\n    difficulty: 50\n    thirst: true\n    bowel: true\n    bladder: true\n  fatigue:\n    enabled: true\n    difficulty: 50" } },
          { kind: "p", text: "/rpxneeds orinar, /rpxneeds evacuar y /rpxneeds descansar (alias /necesidades) resetean manualmente esa necesidad concreta, sin ningún permiso de LuckPerms." },
          { kind: "callout", callout: { type: "info", text: "Los valores se guardan junto al ciudadano en base de datos y sobreviven a un reinicio o /rpx reload — un bug de la auditoría de 2026-11-01 hacía que el decaimiento natural y los resets manuales se olvidaran al reiniciar; está arreglado." } },
        ],
      },
      {
        id: "moderacion", title: "Moderación y Staff",
        blocks: [
          { kind: "p", text: "RPXCore incluye moderación básica: sanciones (WARN/KICK/BAN) desde un panel de staff, con entrega offline garantizada (si el jugador está desconectado, la sanción queda pendiente y se aplica en su próximo join), verificación de Discord antes de poder elegir personaje, y servicio de staff con congelación de jugadores." },
          { kind: "ul", items: [
            "/staff duty (rpx.staff.duty): entra o sale de servicio como staff.",
            "/staff tickets (rpx.staff.tickets): cola de reportes abiertos con /report.",
            "Congelar a un jugador se hace con el ítem físico 'freeze_stick' (rpx.staff.freeze), no con un comando con argumentos.",
            "Las sanciones (rpx.staff.sanction.*) se crean desde el menú de staff, no por comando.",
          ]},
          { kind: "callout", callout: { type: "info", text: "La verificación de Discord y la sincronización de sanciones/presencia hacia el backend externo comparten el mismo tenant de rpxcore-studio (studio.aifusp.dev) — se configura una sola vez, no hay credenciales separadas para moderación." } },
          { kind: "callout", callout: { type: "warn", text: "Known issue documentado en el CHANGELOG: el módulo de moderación siempre intenta arrancar contra ese servicio; si discord-verification.service-url queda vacío ya no revienta (se blindó este cierre), pero todavía no hay un flag enabled propio para desactivarlo del todo por decisión explícita." } },
        ],
      },
      {
        id: "api", title: "API para Addons",
        blocks: [
          { kind: "p", text: "RPXAPI es la fachada pública que cualquier addon debería usar en vez de tocar CitizenManager/ActiveCitizenManager directamente. Es intencionadamente pequeña." },
          { kind: "code", block: { lang: "java", code: "// Desde cualquier addon con compileOnly RPXCore:\nCitizen citizen = RPXAPI.getActiveCitizenOrWarn(player); // null + mensaje al jugador si no hay personaje activo\nif (citizen == null) return;\n\nOptional<Citizen> otro = RPXAPI.getCitizen(citizenId);\nList<Employee> empleos = RPXAPI.getActiveJobs(citizen);\nOptional<Job> trabajo = RPXAPI.getJob(\"municipalidad\");\nString nombreIC = RPXAPI.getCitizenName(player); // nombre IC o el nombre de Minecraft si no hay personaje activo" } },
          { kind: "callout", callout: { type: "tip", text: "getActiveCitizenOrWarn ya manda el mensaje de 'no tienes personaje activo' al jugador si devuelve null — no dupliques ese aviso en tu propio addon." } },
        ],
      },
      {
        id: "commands", title: "Comandos",
        blocks: [
          { kind: "commands", list: [
            { cmd: "/me <mensaje>",                      perm: "(sin permiso)",       desc: "Holograma de emote encima del jugador." },
            { cmd: "/do <mensaje>",                      perm: "(sin permiso)",       desc: "Holograma de descripción de entorno/acción." },
            { cmd: "/ooc <mensaje>",                     perm: "(sin permiso)",       desc: "Mensaje fuera de personaje, broadcast a todo el servidor." },
            { cmd: "/entorno <mensaje>",                 perm: "(sin permiso)",       desc: "Mensaje de entorno a los jugadores dentro del radio configurado." },
            { cmd: "/personaje",                         perm: "(sin permiso)",       desc: "Menú de selección/creación de personajes (alias /character, /chars)." },
            { cmd: "/editcitizen",                       perm: "(sin permiso)",       desc: "Edita los datos del personaje activo (alias /editdni)." },
            { cmd: "/dni",                                perm: "(sin permiso)",       desc: "Obtiene el DNI físico del personaje activo." },
            { cmd: "/dni show <id>",                      perm: "autorización puntual", desc: "Uso interno: solo tras recibir el botón clicable al mostrar un DNI." },
            { cmd: "/licencias",                           perm: "(sin permiso)",       desc: "Ver las licencias del personaje activo." },
            { cmd: "/licencias ver <jugador>",             perm: "rpx.police.licenses", desc: "Ver las licencias de otro jugador." },
            { cmd: "/licencias give <jugador> <idLicencia>", perm: "rpx.admin.licenses", desc: "Concede una licencia a un ciudadano." },
            { cmd: "/licencias reload",                    perm: "rpx.admin.licenses", desc: "Recarga los tipos de licencia desde licenses.yml." },
            { cmd: "/work",                                perm: "rpx.work.use",        desc: "Panel/herramientas del trabajo activo (alias /trabajar)." },
            { cmd: "/trade <idCiudadano>",                 perm: "(sin permiso)",       desc: "Propone un trueque seguro (ítems + dinero) a otro ciudadano cercano." },
            { cmd: "/report <mensaje>",                    perm: "(sin permiso)",       desc: "Avisa al staff de servicio de un problema." },
            { cmd: "/municipalidad",                       perm: "(sin permiso)",       desc: "Registro civil: casar, inscribir hijos, anular (requiere el trabajo 'municipalidad')." },
            { cmd: "/rpxneeds orinar|evacuar|descansar",   perm: "(sin permiso)",       desc: "Resetea manualmente esa necesidad (alias /necesidades)." },
            { cmd: "/susurrar <idCiudadano>",              perm: "(sin permiso)",       desc: "Canal de voz privado vía Simple Voice Chat (alias /whisper)." },
            { cmd: "/pulso <idCiudadano>",                  perm: "(sin permiso)",       desc: "Minijuego de pulso con GUI compartida en vivo (alias /armwrestle)." },
            { cmd: "/carrera <idCiudadano>",                perm: "(sin permiso)",       desc: "Carrera por distancia, tiempo fijo (alias /race)." },
            { cmd: "/staff duty",                           perm: "rpx.staff.duty",     desc: "Entra o sale de servicio como staff." },
            { cmd: "/staff tickets",                        perm: "rpx.staff.tickets",  desc: "Abre la cola de tickets de /report." },
            { cmd: "/rpxjobs jobcenter",                    perm: "(sin permiso)",       desc: "Bolsa de trabajo: ver vacantes y postular con currículum." },
            { cmd: "/rpxjobs admin",                        perm: "rpx.jobs.admin",      desc: "Panel de administración de empleos (crear/editar trabajos y rangos)." },
            { cmd: "/rpxfurniture",                         perm: "rpx.admin.furniture", desc: "Menú de muebles registrados en RPX." },
            { cmd: "/rpxfurniture reload",                  perm: "rpx.admin.furniture", desc: "Recarga config + instancias + furniture-types/*.yml sin reiniciar." },
            { cmd: "/rpxlocker normal|trabajo",             perm: "rpx.admin.locker",    desc: "Entrega un Taquillero Normal o de Trabajo." },
            { cmd: "/rpxcore weight",                       perm: "rpx.admin.weight",    desc: "Editor de pesos de inventario por ítem." },
            { cmd: "/rpxcore items ...",                    perm: "rpx.admin.items",     desc: "Catálogo de ítems administrados (crear/editar)." },
            { cmd: "/rpxinventory <jugador|DNI>",           perm: "rpx.admin.inventory", desc: "Histórico de backups de inventario, con restauración (alias /invbackup)." },
            { cmd: "/rpxworkbench receta crear|listar|eliminar, tipos", perm: "rpx.admin.workbench", desc: "Gestión de mesas de trabajo y recetas dinámicas (alias /rpxwb)." },
            { cmd: "/rpx setlimit <jugador> <1-21>",        perm: "rpx.admin",           desc: "Fija el límite de personajes vía LuckPerms (alias /rpxadmin)." },
            { cmd: "/rpx reload",                           perm: "rpx.admin",           desc: "Recarga config/lang/interacciones sin reiniciar el servidor." },
            { cmd: "/rpx setname <dni> <nombre>",           perm: "rpx.admin",           desc: "Cambia el nombre de un ciudadano por DNI." },
            { cmd: "/rpx logs [tipo] [n]",                  perm: "rpx.admin",           desc: "Muestra las últimas entradas del log de auditoría." },
          ]},
        ],
      },
      {
        id: "permisos", title: "Permisos LuckPerms",
        blocks: [
          { kind: "callout", callout: { type: "warn", text: "La mayoría de comandos de rol/personaje (/me, /do, /ooc, /entorno, /personaje, /dni, /trade, /report, /municipalidad, /rpxneeds...) NO tienen ningún nodo de permiso: están abiertos a cualquiera por diseño. Si tu servidor viene de una doc o memoria antigua que mencionaba rpx.chat.*, rpx.citizen.use o rpx.dni.use, esos nodos no existen en el código actual." } },
          { kind: "code", block: { lang: "text", code: "rpx.admin               → /rpx (admin general, studio, logs)\nrpx.admin.furniture     → /rpxfurniture\nrpx.admin.inventory     → /rpxinventory (backups de otros)\nrpx.admin.items         → /rpxcore items\nrpx.admin.licenses      → /licencias give|reload\nrpx.admin.locker        → /rpxlocker\nrpx.admin.weight        → /rpxcore weight\nrpx.admin.workbench     → /rpxworkbench\nrpx.jobs.admin          → /rpxjobs admin (y botón 'Candidatos'/'Empleados' de jefes sin este permiso igual pueden gestionar SU propio trabajo)\nrpx.police.licenses     → /licencias ver <otro>              (default: false)\nrpx.staff.duty          → /staff duty\nrpx.staff.freeze        → usar el ítem físico freeze_stick\nrpx.staff.tickets       → /staff tickets\nrpx.staff.sanction.*    → crear sanciones desde el menú de staff\nrpx.work.use            → /work                                (default: true)\nrpx.chars.limit.*       → límite de personajes (<n>/max/unlimited) (default: false)" } },
          { kind: "callout", callout: { type: "tip", text: "rpx.chars.limit.1 no hace falta asignarlo si system.starter-characters ya está en 1 (el valor de config ya es el suelo); solo necesitas estos nodos para SUBIR el límite por encima del de config." } },
        ],
      },
    ],
    prev: { label: "xCrops Addon", href: "/docs/xcrops" },
    next: { label: "RPX Economy",  href: "/docs/rpx-economy" },
  },

  "rpx-economy": {
    title: "RPX Economy",
    category: "RPX Suite",
    version: "1.1",
    badge: "Core",
    desc: "Sistema financiero del roleplay: banca multicuenta (personal/empresa), efectivo físico, datáfonos y cajeros, tarjetas de débito y prepago, impuestos de transacción, suscripciones con reactivación automática y un mercado de valores de materia prima con precio dinámico.",
    toc: [
      { id: "intro",         label: "Introducción" },
      { id: "cuentas",       label: "Cuentas Bancarias" },
      { id: "efectivo",      label: "Efectivo Físico" },
      { id: "datafonos",     label: "Datáfonos y Expendedoras" },
      { id: "tarjetas",      label: "Tarjetas Bancarias" },
      { id: "impuestos",     label: "Impuestos" },
      { id: "suscripciones", label: "Suscripciones" },
      { id: "mercado",       label: "Mercado de Valores" },
      { id: "commands",      label: "Comandos" },
      { id: "permisos",      label: "Permisos LuckPerms" },
    ],
    sections: [
      {
        id: "intro", title: "Introducción",
        blocks: [
          { kind: "p", text: "RPX Economy sustituye la economía vanilla/Vault por banca real: cuentas múltiples por ciudadano (personales y de empresa), efectivo que existe como ítems físicos, datáfonos y cajeros colocables, tarjetas de débito/prepago, impuestos de transacción, suscripciones con cobro recurrente y un mercado de valores de materia prima con precio que sube al comprar y baja al vender." },
          { kind: "callout", callout: { type: "warn", text: "Depende de Vault, RPXCore y xLib (depend obligatorio). Softdepend: xPhone (BankApp/CryptoApp/MarketApp), Citizens (NPC del mercado), RPXLogistics (transporte de las compras del mercado), xFoods (ítems reales de materia prima), RPXCrime/RPXSimpleJobs (ventas de trato) e ItemsAdder (cajero/datáfono/expendedora — sin él, esas tres piezas de furniture ni se registran)." } },
          { kind: "ul", items: [
            "Cuentas personales y de empresa, cada una con su propio BankLog de movimientos.",
            "Efectivo físico (billetes y monedas) retirable del banco, intercambiable entre jugadores.",
            "Datáfonos y cajero automático colocables como mobiliario (framework de RPXCore).",
            "Tarjetas de débito (cobran directo de una cuenta) y prepago (saldo propio en la tarjeta).",
            "Impuestos configurables por tipo de operación, acreditados a una cuenta de gobierno.",
            "Suscripciones con cobro periódico y reactivación automática al pagar una factura pendiente.",
            "Mercado de valores de materia prima con precio dinámico y stock siempre infinito.",
          ]},
        ],
      },
      {
        id: "cuentas", title: "Cuentas Bancarias",
        blocks: [
          { kind: "p", text: "BankAccount tiene un id único, nombre visual, saldo y un flag isJobAccount: false para una cuenta personal de un ciudadano, true para una cuenta de empresa compartida por los empleados de un trabajo con acceso. Todo se gestiona desde el menú del banco, no hay comandos para crear/cerrar cuentas." },
          { kind: "code", block: { lang: "yaml", code: "# config.yml\nbanking:\n  starting-balance: 150.0\n  min-transaction: 0.1     # cooldown de importe mínimo en transferencias\n  create-account-fee: 50.0\n  create-card-fee: 35.0" } },
          { kind: "callout", callout: { type: "tip", text: "/eco bank (abre el selector de cuentas) no requiere ningún permiso de LuckPerms, solo tener un personaje activo — es rpxeconomy.pay el que gatea únicamente /pay." } },
          { kind: "callout", callout: { type: "danger", text: "Fix crítico de este cierre: varias operaciones (pago por datáfono, tarjeta de débito, cuotas de mantenimiento, apertura de cuenta/tarjeta) leían y guardaban el saldo sin ningún lock. Una tarea async tocando la misma cuenta a la vez que un jugador pagaba podía duplicar o perder dinero (lost update). Ahora todo pasa por BankManager.adjustBalance()/transferBetween(), que relee el saldo real de BD bajo un lock por cuenta antes de guardar." } },
        ],
      },
      {
        id: "efectivo", title: "Efectivo Físico",
        blocks: [
          { kind: "p", text: "Currency.giveMoney(player, importe) entrega la combinación óptima de billetes y monedas (prefiere billetes sobre monedas) como ítems físicos en el inventario del jugador. Esos ítems se pueden intercambiar a mano o depositar en el banco." },
          { kind: "callout", callout: { type: "warn", text: "Las denominaciones NO se configuran en YAML: son un enum Java fijo (Currency), de 1 céntimo a 100$, cada una con su Material y custom-model-data también fijos. Si tu resourcepack necesita texturas propias, tienes que mapearlas a esos custom-model-data concretos, no a un config.yml." } },
          { kind: "p", text: "El cajero automático físico (ATM) es otra vía de sacar efectivo: lo coloca un admin con /eco givecajero y cualquiera puede abrir /eco bank interactuando con él sin agacharse. Agachado + la herramienta configurada permite intentar atracarlo (temporizador + puzle de colores para cobrar, aviso silencioso a la Policía si RPXPolice está instalado)." },
          { kind: "code", block: { lang: "yaml", code: "atm:\n  itemsadder-id: \"rpx:cajero_automatico\"\n  robbery:\n    tool-ref: \"itemsadder:rpx:lockpick\"\n    duration-seconds: 15\n    cash-min: 100.0\n    cash-max: 400.0" } },
        ],
      },
      {
        id: "datafonos", title: "Datáfonos y Expendedoras",
        blocks: [
          { kind: "p", text: "El datáfono (mueble de ItemsAdder) cobra directamente a la cuenta bancaria o tarjeta del cliente. Un admin lo entrega con /eco givedataphone; al COLOCARLO se vincula automáticamente al trabajo y a la cuenta bancaria principal de quien lo coloca — no hace falta indicar cuenta ni trabajo a mano." },
          { kind: "callout", callout: { type: "warn", text: "Esto es distinto de lo que decía esta página antes: /eco givedataphone no acepta parámetros [cuentaId] [jobId]. El vínculo se decide solo al colocar el ítem, no al entregarlo." } },
          { kind: "p", text: "La máquina expendedora administrativa (rpx:vending_machine) es otro FurnitureAction del mismo framework: interactuar normal abre la compra (VendingBuyMenu); agacharse + interactuar con rpxeconomy.admin.vending abre la configuración de precios/ítems (VendingAdminMenu)." },
          { kind: "callout", callout: { type: "info", text: "No hay comando para configurar la expendedora: es shift + click con el permiso, directamente sobre el mueble ya colocado — mismo patrón de 'menos comandos, más GUI/clicks' que el resto del ecosistema." } },
        ],
      },
      {
        id: "tarjetas", title: "Tarjetas Bancarias",
        blocks: [
          { kind: "p", text: "BankCard es la base de dos tipos (CardType.DEBIT / CardType.PREPAID), cada una como un ítem físico con su id guardado en NBT (card_id)." },
          { kind: "ul", items: [
            "Débito (DebitCard): cada pago retira directamente de accountId, la cuenta bancaria vinculada. No tiene saldo propio.",
            "Prepago (PrepaidCard): tiene su propio balance interno; un pago falla si ese saldo no llega, sin tocar ninguna cuenta bancaria.",
            "Ambas comparten dailyWasted/dailyMax: un tope diario de gasto que se resetea aparte (ver MaintenanceTask) y bloquea el pago si se supera, independientemente del saldo disponible.",
          ]},
          { kind: "callout", callout: { type: "tip", text: "El lado de cuenta de un pago con tarjeta de débito usa el mismo lock por cuenta que el resto de BankManager (fix de este cierre). El lado de SALDO de una tarjeta prepago se deja sin lock a propósito: normalmente la toca un solo jugador a la vez, y bloquearla sería sobre-ingeniería para un riesgo hoy teórico." } },
          { kind: "code", block: { lang: "yaml", code: "banking:\n  create-card-fee: 35.0\nmaintenance:\n  enabled: true\n  timer: 10              # minutos entre cobros de cuota\n  account-maintenance: 100\n  card-maintenance: 32   # solo tarjetas de débito" } },
        ],
      },
      {
        id: "impuestos", title: "Impuestos",
        blocks: [
          { kind: "p", text: "Taxes.applyTax() descuenta un porcentaje configurable de cada tipo de operación y lo acredita a taxes.government-account (si esa cuenta existe; si no, el impuesto se pierde sin bloquear la operación)." },
          { kind: "code", block: { lang: "yaml", code: "taxes:\n  enabled: true\n  bill-tax: 1              # facturas\n  transaction-tax: 3       # /pay y renovaciones de suscripción\n  dataphone-tax: 7         # pagos con datáfono/tarjeta\n  market-tax: 5            # mercado de valores (se SUMA al comprar, se RESTA al vender)\n  government-account: \"GOBIERNO\"" } },
          { kind: "p", text: "La cuenta de gobierno se crea sola al arrancar el plugin con el saldo inicial de state.initial-balance si no existe todavía. Se consulta y ajusta con /eco state balance y /eco state set <cantidad> (rpxeconomy.admin) — no aparece en el banco de ningún jugador." },
          { kind: "callout", callout: { type: "danger", text: "Bug arreglado este cierre: el primer cobro de una suscripción nueva (/eco subscription assign) no aplicaba transaction-tax, a diferencia de cada renovación periódica posterior. Si llevas tiempo con suscripciones activas, revisa que el primer pago de las más antiguas no se quedara sin ese impuesto." } },
        ],
      },
      {
        id: "suscripciones", title: "Suscripciones",
        blocks: [
          { kind: "p", text: "Un plan de suscripción (Subscription) tiene nombre, precio, días de renovación y una cuenta receptora fija. Asignarlo a una cuenta pagadora (Subscriber) cobra el primer ciclo y activa la renovación automática cada renewDays vía una tarea periódica." },
          { kind: "callout", callout: { type: "tip", text: "Esto es lo que usa RPXRealState para alquileres y RPXGym para cuotas de gimnasio: cualquier addon puede llamar a SubscriptionManager.subscribe(...) sin reinventar su propio cobro recurrente." } },
          { kind: "p", text: "Si una cuenta no tiene saldo cuando toca renovar, la suscripción se desactiva y se genera una factura (Bill) pendiente en su lugar. Novedad de este cierre: pagar esa factura concreta reactiva la suscripción SOLA, sin cobrar el ciclo de nuevo — antes esto no existía, y la única forma de reactivar (comando de admin) volvía a cobrar el primer ciclo entero y dejaba una fila huérfana en la base de datos." },
          { kind: "code", block: { lang: "java", code: "// Evento nuevo de este cierre, consumido por SubscriptionReactivationListener:\n@EventHandler\npublic void onBillPaid(BillPaidEvent event) {\n    // busca el Subscriber con pendingBillId == event.getBill().getId()\n    // y lo reactiva sin volver a cobrar\n}" } },
          { kind: "callout", callout: { type: "warn", text: "Known issue ya arreglado pero digno de vigilar: hasta este cierre, SubscriptionTask (la tarea periódica de renovación) disparaba sus eventos desde un hilo async, y Bukkit los rechazaba silenciosamente — solo se procesaba el primer suscriptor pendiente de cada ciclo de 5 minutos, el resto nunca se cobraba ni expiraba. Si administras un server que lleva mucho tiempo en una versión anterior a este cierre, revisa manualmente las suscripciones que debían haberse cobrado/expirado y no lo hicieron." } },
        ],
      },
      {
        id: "mercado", title: "Mercado de Valores de Materia Prima",
        blocks: [
          { kind: "p", text: "Feature reciente (MarketManager): precio dinámico por producto que sube con cada compra de una empresa y baja con cada venta de un jugador, con decaída periódica hacia un precio base y un reset duro cada 24h como colchón de seguridad. El stock es SIEMPRE infinito a propósito: el precio en su máximo significa 'nadie está vendiendo ahora', nunca 'agotado'." },
          { kind: "code", block: { lang: "yaml", code: "market:\n  enabled: true\n  decay-interval-minutes: 5\n  decay-percent: 2\n  price-step-percent: 0.5    # cuánto se mueve el precio por CADA unidad comprada/vendida\n  products:\n    carne:\n      xfoods-id: \"raw_beef\"       # ingrediente REAL de xFoods si está instalado\n      fallback-material: \"BEEF\"   # solo si xFoods no está instalado\n      base-price: 8.0\n      min-price: 3.0\n      max-price: 18.0" } },
          { kind: "p", text: "Un jugador vende en efectivo físico desde un NPC de Citizens en su zona de trabajo (alta/baja del NPC por sneak-click + rpxeconomy.market.admin, sin comando). La compra la hace el jefe de una empresa desde la app 'Mercado' de xPhone (MarketApp), que muestra el desglose en vivo (productos + transporte + impuestos) antes de confirmar con MarketManager.quote()." },
          { kind: "callout", callout: { type: "danger", text: "La compra de empresa depende de RPXLogistics instalado: MarketManager.buy() resuelve CompanyOrderService (interfaz pública de RPXCore) vía ServicesManager, y si RPXLogistics no está presente, la compra falla ANTES de cobrar nada (LOGISTICS_UNAVAILABLE). Vender al NPC sí funciona sin RPXLogistics; comprar como empresa, no." } },
          { kind: "callout", callout: { type: "info", text: "Con xFoods instalado, el ítem que se compra/vende es exactamente el que produce xFoods (mismo nombre, lore, modelo y caducidad) — sin xFoods, cae al fallback-material configurado como ítem genérico sin esas propiedades." } },
        ],
      },
      {
        id: "commands", title: "Comandos",
        blocks: [
          { kind: "commands", list: [
            { cmd: "/eco bank",                                   perm: "(sin permiso)",            desc: "Abre el selector de cuentas bancarias del personaje activo (alias /rpxeco bank)." },
            { cmd: "/pay <idCuenta> <cantidad>",                   perm: "rpxeconomy.pay",            desc: "Transfiere desde tu cuenta principal a OTRA CUENTA por su id (no a un jugador)." },
            { cmd: "/eco getMoney <cantidad>",                     perm: "rpxeconomy.admin",          desc: "Entrega esa cantidad en efectivo físico (billetes/monedas óptimos)." },
            { cmd: "/eco givedataphone",                           perm: "rpxeconomy.admin",          desc: "Entrega un datáfono; se vincula solo al colocarlo." },
            { cmd: "/eco givecajero",                              perm: "rpxeconomy.admin",          desc: "Entrega un cajero automático (ATM) para colocar." },
            { cmd: "/eco defaultprice",                            perm: "rpxeconomy.admin",          desc: "Menú de precios por defecto de artículos para datáfono." },
            { cmd: "/eco subscription create <nombre> <display> <precio> <díasRenov> <cuentaReceptora> [oculta]", perm: "rpxeconomy.admin", desc: "Crea un plan de suscripción nuevo." },
            { cmd: "/eco subscription assign <plan> <cuentaPagadora>",   perm: "rpxeconomy.admin",   desc: "Asigna el plan y cobra el primer ciclo (o reactiva sin cobrar si procede)." },
            { cmd: "/eco subscription unassign <plan> <cuentaPagadora>", perm: "rpxeconomy.admin",   desc: "Cancela la suscripción activa de esa cuenta a ese plan." },
            { cmd: "/eco state balance",                           perm: "rpxeconomy.admin",          desc: "Consulta el saldo de la cuenta de gobierno." },
            { cmd: "/eco state set <cantidad>",                    perm: "rpxeconomy.admin",          desc: "Ajusta el saldo de la cuenta de gobierno a un valor exacto." },
          ]},
          { kind: "callout", callout: { type: "info", text: "No hay comandos para configurar la expendedora (shift+click con rpxeconomy.admin.vending) ni el NPC del mercado (sneak-click con rpxeconomy.market.admin): ambos son solo interacción física sobre el mueble/NPC ya colocado." } },
        ],
      },
      {
        id: "permisos", title: "Permisos LuckPerms",
        blocks: [
          { kind: "code", block: { lang: "text", code: "rpxeconomy.pay             → /pay                                   (default: true)\nrpxeconomy.admin           → /eco getMoney|givedataphone|givecajero|defaultprice|subscription *|state *\nrpxeconomy.admin.vending   → shift+click para configurar una expendedora\nrpxeconomy.market.admin    → sneak-click para dar de alta/baja el NPC del mercado\n\n# Reutilizados de RPXCore, sin cambios:\nrpx.admin                  → acceso admin general (compartido)\nrpx.jobs.admin              → acceso admin de empleos (compartido)" } },
          { kind: "callout", callout: { type: "warn", text: "Este cierre renombró 3 nodos exclusivos de RPXEconomy al esquema rpxeconomy.*. Si administras un server que viene de una versión anterior (p.ej. LoomiRP), reasigna a mano en LuckPerms: rpx.economy.pay → rpxeconomy.pay, rpx.eco.admin → rpxeconomy.admin, rpx.admin.vending → rpxeconomy.admin.vending. No hay migración automática. rpxeconomy.market.admin ya seguía el esquema correcto, y rpx.admin / rpx.jobs.admin NO se tocaron (son nodos globales de RPXCore, renombrarlos habría sido una regresión real)." } },
        ],
      },
    ],
    prev: { label: "RPX Core",    href: "/docs/rpx-core" },
    next: { label: "RPX Health",  href: "/docs/rpx-health" },
  },

  "rpx-health": {
    title: "RPX Health",
    category: "RPX Suite",
    version: "1.0.0",
    badge: "RPX",
    desc: "Sistema médico de roleplay: enfermedades por niveles con progresión real, resistencia general, contagio por contacto y por zona, pruebas diagnósticas con falso positivo, medicamentos, expediente clínico y el estado \"caído\" al llegar a 0 de vida.",
    toc: [
      { id: "intro",     label: "Introducción" },
      { id: "diseases",  label: "Sistema de Enfermedades" },
      { id: "contagion", label: "Resistencia y Contagio" },
      { id: "tests",     label: "Pruebas Médicas" },
      { id: "medicines", label: "Medicamentos" },
      { id: "downed",    label: "Estado \"Caído\"" },
      { id: "ems",       label: "Rol EMS" },
      { id: "admin",     label: "Comandos y Permisos" },
    ],
    sections: [
      {
        id: "intro", title: "Introducción",
        blocks: [
          { kind: "p", text: "RPX Health lleva la salud de cada ciudadano más allá de la barra de vida de Minecraft: enfermedades que progresan por niveles si no se tratan, una resistencia general que sube o baja según infecciones recientes, contagio tanto por estar cerca de otro jugador enfermo como por quedarse en una zona marcada de WorldGuard, y un rol EMS que diagnostica y receta mirando al paciente, sin teclear comandos." },
          { kind: "ul", items: [
            "Enfermedades configurables en diseases/*.yml, con niveles, efectos de poción/comandos y penalizaciones de atributo por nivel",
            "Enfermedades crónicas (no remiten solas, solo con medicación) y enfermedades 'de nacimiento' seleccionables en el creador de personaje de RPXCore",
            "Resistencia general (0.0–1.0) que decide la probabilidad de infectarse; escudo inmunológico temporal y vacunas permanentes por enfermedad",
            "Contagio por contacto (radio + probabilidad) y contagio ambiental por región de WorldGuard, en el mismo timer",
            "Pruebas médicas con muestra o sin ella, con cooldown y una probabilidad real de falso positivo",
            "Expediente clínico persistente en SQLite con cada infección, prueba, medicina y vacuna aplicada",
            "Estado \"caído\" al llegar a 0 de vida: el jugador queda tendido en el suelo en vez de morir, con una ventana de tiempo para ser reanimado",
          ]},
          { kind: "callout", callout: { type: "danger", text: "Depende de xLib, RPXCore y xFoods (depend en plugin.yml) — sin los tres el plugin no arranca. El contagio por zona necesita además WorldGuard instalado (softdepend); sin él esa parte simplemente no se activa, el resto del plugin funciona igual." } },
        ],
      },
      {
        id: "diseases", title: "Sistema de Enfermedades",
        blocks: [
          { kind: "p", text: "Cada fichero de diseases/ es una enfermedad. El id es el nombre del fichero sin extensión. Los puntos de progresión suben por infección y bajan solos cada tick según regeneration-points, salvo que chronic esté a true: entonces nunca remiten sin medicación, estén donde estén." },
          { kind: "code", block: { lang: "yaml", code: `# diseases/gripe.yml — contagiosa, no crónica
display-name: "&eGripe"
effectiveness: 0.2          # probabilidad base de que progrese al tick
regeneration-points: 2      # puntos que pierde sola cada tick si no es chronic
contagion:
  radius: 5.0                # bloques: contagio por contacto con otro jugador enfermo
  chance: 0.05                # probabilidad de contagio por comprobación dentro del radio
  zones:
    mundo:hospital_sala3: 0.1 # "mundo:regionId" de WorldGuard -> probabilidad por tick
detection-tests:
  examen_fisico: 0.4          # id de tests/*.yml -> probabilidad de diagnóstico
  termometro: 0.7
levels:
  1:
    threshold: 0
    effects:
      efecto1:
        chance: 0.3
        commands:
          - "effect give %player% weakness 60 1"
          - "msg %player% &cTe sientes algo débil..."
  2:
    threshold: 50
    penalties:
      MOVEMENT_SPEED: -0.02   # penalización de atributo mientras esté en este nivel o uno superior
    effects:
      efecto1:
        chance: 0.5
        commands:
          - "effect give %player% slowness 60 1"
          - "msg %player% &cTe cuesta respirar y moverte..."` } },
          { kind: "callout", callout: { type: "warn", text: "Las claves de nivel son números (1, 2, 3...) y deben estar en el mismo orden que sus threshold — el plugin asume que el nivel más alto cuyo threshold no supera los puntos actuales es el vigente, no reordena por valor." } },
          { kind: "h3", id: "advanced", text: "Crónicas, 'de nacimiento' y alucinaciones" },
          { kind: "p", text: "effectiveness: 0.0 combinado con chronic: true da una enfermedad que no progresa ni remite sola: se queda fija en los puntos que tenga hasta que un admin o una medicina la cambien. Con selectable-at-creation: true, esa condición aparece como opción auto-asignable en el creador de personaje de RPXCore, con creation-points de partida." },
          { kind: "code", block: { lang: "yaml", code: `# diseases/esquizofrenia.yml — condición "de nacimiento", no contagiosa
display-name: "&5Esquizofrenia"
effectiveness: 0.0
regeneration-points: 0
chronic: true
selectable-at-creation: true   # aparece en el creador de personaje de RPXCore
creation-points: 10
levels:
  1:
    threshold: 0
    effects:
      episodio:
        chance: 0.02
        commands:
          - "msg %player% &5Por un instante, algo a tu alrededor no encaja del todo."
        sounds: ["xphone:esquizo.minecraftnoesunjuegoparanenes"]   # ids de ItemsAdder
        sound-volume: 0.6
      aparicion:
        chance: 0.005
        ghost-npc-enabled: true   # requiere Citizens (softdepend); si no está, no hace nada
        ghost-npc-skins: []        # vacío = skin por defecto de NPC jugador de Citizens
        ghost-npc-duration-ticks: 60
        ghost-npc-distance: 6.0
        ghost-npc-look-range: 12.0` } },
          { kind: "callout", callout: { type: "info", text: "ghost-npc-enabled crea un NPC de Citizens que solo ve el jugador enfermo (PlayerFilter en modo allowlist), mirándolo fijamente, y se destruye solo pasado ghost-npc-duration-ticks. Es un efecto real de Citizens, no un hack de visibilidad del plugin — si Citizens no está instalado, el efecto se ignora en silencio." } },
        ],
      },
      {
        id: "contagion", title: "Resistencia y Contagio",
        blocks: [
          { kind: "p", text: "La resistencia general (0.0–1.0) de cada ciudadano sube cuando está sano (base-resistance-recovery) y baja cuando está enfermo (base-resistance-decay), ambos configurables en config.yml bajo logic. Un escudo inmunológico temporal (medicina shield) o una vacuna permanente para esa enfermedad concreta bloquean la infección sin pasar por la resistencia." },
          { kind: "ul", items: [
            "Contagio por contacto: cada jugador enfermo comprueba, en el mismo timer (tick-interval), si hay otro jugador dentro de contagion.radius; si no es inmune ni está vacunado contra esa enfermedad, se tira contagion.chance.",
            "Contagio por zona: independiente del contacto. Cualquier jugador dentro de una región de WorldGuard listada en contagion.zones de alguna enfermedad tira esa probabilidad en cada comprobación, esté o no cerca de un enfermo.",
            "Comida caducada de xFoods: si esa comida tiene integration.disease-id/disease-chance configurado en su propio yml, comerla caducada puede infectar — el aviso ambiental de \"brote\" a los testigos cercanos es cosa de RPX Health (food-outbreak.* en config.yml), la infección en sí la decide la comida.",
          ]},
          { kind: "callout", callout: { type: "warn", text: "El contagio por zona depende de WorldGuard (softdepend) y de que la región exista. Sin WorldGuard instalado esa comprobación se desactiva entera y solo queda el contagio por contacto." } },
        ],
      },
      {
        id: "tests", title: "Pruebas Médicas",
        blocks: [
          { kind: "p", text: "Cada prueba es un fichero en tests/, con su propio material, cooldown por médico y una probabilidad de falso positivo. El EMS la usa shift + click derecho sobre el paciente." },
          { kind: "code", block: { lang: "yaml", code: `# tests/termometro.yml
display-name: "&fTermómetro"
description: "&7Mide la temperatura corporal del paciente."
material: BLAZE_POWDER
cooldown-seconds: 20
requires-sample: false        # true = hay que tomar muestra y analizarla aparte
false-positive-chance: 0.05` } },
          { kind: "ul", items: [
            "Sin muestra (requires-sample: false) — se usa directamente sobre el paciente, se gasta una unidad por uso.",
            "Con muestra (requires-sample: true) — primero se toma la muestra del paciente (queda ligada a su citizenId: no sirve en otro), luego se analiza igual que una prueba normal.",
          ]},
          { kind: "callout", callout: { type: "danger", text: "El falso positivo no se distingue del resultado real en ningún sitio: aparece mezclado en la misma lista de hallazgos que ve el médico, con el nombre de una enfermedad que el paciente NO tiene (ni está vacunado contra ella). No hay forma de saber desde el juego si un hallazgo es real o no — es intencional, para que un diagnóstico erróneo sea posible de verdad." } },
        ],
      },
      {
        id: "medicines", title: "Medicamentos",
        blocks: [
          { kind: "p", text: "Los medicamentos son ítems con NBT que genera /salud admin givemedicine. Cinco tipos: cure (cura puntos de una enfermedad concreta), suppressor (oculta síntomas sin curar), shield (inmunidad temporal a nuevas infecciones), vaccine (inmunidad permanente a una enfermedad) y revive (reanima a un jugador \"caído\", ver más abajo)." },
          { kind: "ul", items: [
            "vaccine y revive usan Material.POTION — se autoadministran bebiéndolos (clic normal), como cualquier poción vanilla.",
            "cure, suppressor y shield usan materiales no bebibles a propósito (PAPER/BLAZE_POWDER/NETHER_STAR, para distinguirse a simple vista en el inventario) y también se autoadministran con un clic normal sobre sí mismo.",
            "Cualquiera puede administrar revive a otro jugador caído (shift + click derecho sobre él) sin necesitar permiso EMS. El resto de medicinas sí requieren rpxhealth.ems para administrarse A OTRO jugador.",
          ]},
          { kind: "callout", callout: { type: "tip", text: "El expediente clínico registra quién administró cada medicina: el nombre del EMS si fue una inyección, o literalmente 'Auto' si el paciente se la autoadministró." } },
        ],
      },
      {
        id: "downed", title: "Estado \"Caído\"",
        blocks: [
          { kind: "p", text: "Al llegar a 0 de vida, en vez de morir, el jugador queda tendido en el suelo (pose fijada, movimiento y salto casi anulados por modificadores de atributo) durante downed.bleed-out-seconds. Si nadie lo reanima a tiempo, muere de verdad con un mensaje de muerte propio. Mientras está caído no puede interactuar, atacar ni regenerar vida — cualquier golpe adicional lo mata al instante, no hay invulnerabilidad." },
          { kind: "code", block: { lang: "yaml", code: `# config.yml
downed:
  enabled: true
  bleed-out-seconds: 300   # 5 min por defecto antes de morir de verdad
  entry-health: 1.0        # vida a la que queda fijado al caer
  revive-health: 4.0       # vida con la que queda tras ser reanimado
  exempt-causes:
    - VOID                 # estas causas matan directo, sin pasar por "caído"` } },
          { kind: "ul", items: [
            "Se reanima con el ítem revive (/salud admin givemedicine <jugador> revive): shift + click derecho sobre el caído, o bebiéndoselo uno mismo si es él quien está caído.",
            "Desconectarse estando caído mata de inmediato, sin mensaje especial (anti combat-log) — no hay forma de \"escapar\" cerrando el cliente.",
            "Un jugador caído que sobrevive a un /reload o reinicio del servidor queda limpio automáticamente al apagar el plugin (no se queda con el modificador de movimiento pegado para siempre).",
          ]},
          { kind: "callout", callout: { type: "warn", text: "Known issue documentado: el mensaje a testigos cercanos de que alguien ha caído (downed.entered-witness) existe en lang/ pero todavía no se llama desde ningún sitio — hoy solo el propio jugador y quien intenta reanimarlo reciben aviso. Nadie más en la zona se entera salvo por la pose del jugador en el suelo." } },
        ],
      },
      {
        id: "ems", title: "Rol EMS",
        blocks: [
          { kind: "p", text: "El EMS (permiso rpxhealth.ems, false por defecto: hay que concederlo explícitamente) ya no usa un comando /ems. Con las manos vacías, clic derecho sobre otro jugador con personaje activo abre un menú de dos botones: Diagnosticar y Recetar." },
          { kind: "ul", items: [
            "Diagnosticar: barra de progreso de 4 segundos (con sonido y partículas de corazón sobre el paciente). Se cancela si el médico se aleja más de 5 bloques del paciente o si cambian de mundo. Al completarse abre directamente el HealthMenu del paciente.",
            "Recetar: abre un menú de recetas (supresor, escudo, o tratamientos específicos para las enfermedades activas del paciente) que entrega un \"papel de receta\" físico — el paciente lo presenta en la farmacia para que se lo preparen, no cura nada por sí solo.",
            "Las pruebas médicas y la inyección de medicinas a otro jugador se hacen con el ítem correspondiente en mano + shift + click derecho sobre el paciente, no desde este menú.",
          ]},
          { kind: "callout", callout: { type: "info", text: "Con algo en la mano principal (una prueba, una medicina) el clic derecho no abre este menú: se deja paso al flujo de ese ítem concreto. El menú de diagnosticar/recetar solo aparece con las manos vacías." } },
        ],
      },
      {
        id: "admin", title: "Comandos y Permisos",
        blocks: [
          { kind: "commands", list: [
            { cmd: "/salud (alias /health)",                          perm: "—",              desc: "Abre el HealthMenu del propio ciudadano: resistencia, tratamientos activos, vacunas y enfermedades." },
            { cmd: "/salud admin reload",                             perm: "rpxhealth.admin", desc: "Recarga diseases/*.yml y tests/*.yml y el idioma en caliente." },
            { cmd: "/salud admin config",                             perm: "rpxhealth.admin", desc: "Abre el hub de configuración visual (enfermedades, pruebas, zonas de contagio) dentro del juego." },
            { cmd: "/salud admin infect <jugador> <enf> [puntos]",    perm: "rpxhealth.admin", desc: "Infecta al jugador con la enfermedad indicada (10 puntos por defecto)." },
            { cmd: "/salud admin clear [jugador] (alias /curar, /clean)", perm: "rpxhealth.admin", desc: "Elimina todas las enfermedades del objetivo (o de quien ejecuta) y resetea su resistencia a 1.0." },
            { cmd: "/salud admin givemedicine <jugador> <tipo> [enf] [n]", perm: "rpxhealth.admin", desc: "Entrega una medicina: cure, suppressor, shield, vaccine o revive." },
            { cmd: "/salud admin givetest <jugador> <testId>",        perm: "rpxhealth.admin", desc: "Entrega una prueba médica (vacía o lista, según requiera muestra)." },
          ]},
          { kind: "callout", callout: { type: "danger", text: "/salud admin clear es irreversible: borra enfermedades activas, diagnósticos y vacunas del objetivo. No toca el expediente clínico histórico (eso queda registrado para siempre), pero sí el estado médico actual." } },
        ],
      },
    ],
    prev: { label: "RPX Economy",  href: "/docs/rpx-economy" },
    next: { label: "RPX ClockIn",  href: "/docs/rpx-clockin" },
  },

  "rpx-clockin": {
    title: "RPX ClockIn",
    category: "RPX Suite",
    version: "1.0",
    badge: "Módulo",
    desc: "Sistema de fichaje de asistencia para trabajadores. Registra entradas y salidas, calcula horas trabajadas y genera la base del cómputo salarial por turnos.",
    toc: [
      { id: "intro",    label: "Introducción" },
      { id: "flujo",    label: "Flujo de Fichaje" },
      { id: "salarios", label: "Cómputo Salarial" },
      { id: "commands", label: "Comandos" },
    ],
    sections: [
      {
        id: "intro", title: "Introducción",
        blocks: [
          { kind: "p", text: "RPX ClockIn añade un sistema de fichaje de asistencia para funcionarios y empleados de empresas privadas. Los trabajadores fichan entrada y salida mediante GUI, y el sistema registra los tiempos para calcular las horas trabajadas." },
          { kind: "callout", callout: { type: "warn", text: "RPX ClockIn requiere RPX Core. El ID de empleo usado en /clockin debe existir en el JobManager de RPX Core." } },
          { kind: "ul", items: [
            "Fichaje de entrada y salida por empleo mediante GUI",
            "Registro de timestamps de entrada/salida en base de datos",
            "Cálculo automático de horas trabajadas por turno",
            "Panel administrativo con logs por empleado y por empleo",
            "Compatible con el sistema salarial de RPX Economy",
          ]},
        ],
      },
      {
        id: "flujo", title: "Flujo de Fichaje",
        blocks: [
          { kind: "ul", items: [
            "1. El trabajador ejecuta /clockin <jobId> → se abre ClockInMainMenu.",
            "2. Pulsa 'Iniciar Turno' → se registra el timestamp de entrada en la BD.",
            "3. Durante el turno puede consultar el tiempo transcurrido desde el menú.",
            "4. Pulsa 'Terminar Turno' → se registra la salida y se calcula la duración.",
            "5. Las horas se acumulan en el registro del ciudadano para el período de pago.",
          ]},
          { kind: "callout", callout: { type: "tip", text: "Si el jugador se desconecta sin fichar la salida, el sistema puede configurarse para cerrar el turno automáticamente al tiempo de desconexión." } },
          { kind: "callout", callout: { type: "info", text: "El ID de empleo debe coincidir con el jobId en jobs.yml de RPX Core. Ejemplo: /clockin policia, /clockin medico." } },
        ],
      },
      {
        id: "salarios", title: "Cómputo Salarial",
        blocks: [
          { kind: "p", text: "Las horas fichadas se acumulan en la BD. Al final del período de pago, el sistema calcula el salario multiplicando las horas trabajadas por la tarifa del empleo." },
          { kind: "code", block: { lang: "yaml", code: "# clockin.yml\npay-period-days: 7\npay-day: SATURDAY\npay-time: \"20:00\"\nauto-close-shift-on-logout: true\nmax-shift-hours: 8  # Máximo de horas que cuenta un turno (anti-AFK)" } },
          { kind: "callout", callout: { type: "warn", text: "El campo salary-base en jobs.yml se interpreta como referencia mensual. RPX ClockIn lo convierte a tarifa por hora para el cómputo real." } },
        ],
      },
      {
        id: "commands", title: "Comandos",
        blocks: [
          { kind: "commands", list: [
            { cmd: "/clockin <jobId>",                         perm: "rpx.clockin.use",   desc: "Abre el menú de fichaje para el empleo indicado." },
            { cmd: "/clockin admin logs <jobId>",              perm: "rpx.clockin.admin", desc: "Registros de fichaje del período actual para un empleo." },
            { cmd: "/clockin admin logs <jobId> <ciudadanoId>",perm: "rpx.clockin.admin", desc: "Historial de turnos de un ciudadano específico." },
            { cmd: "/clockin admin close <jugador>",           perm: "rpx.clockin.admin", desc: "Fuerza el cierre del turno activo del jugador." },
            { cmd: "/clockin admin delete <turnoId>",          perm: "rpx.clockin.admin", desc: "Elimina un registro de turno incorrecto de la BD." },
          ]},
        ],
      },
    ],
    prev: { label: "RPX Health", href: "/docs/rpx-health" },
    next: { label: "Police RPX", href: "/docs/rpx-police" },
  },

  "rpx-realstate": {
    title: "RPX RealState",
    category: "RPX Suite",
    version: "1.0.0",
    badge: "RPX",
    desc: "Sistema inmobiliario sobre WorldEdit y WorldGuard: propiedades con holograma de precio en vivo, alquiler con cobro periódico automático vía Suscripciones de RPXEconomy, compra definitiva, convivientes con permisos granulares y mejoras de propiedad.",
    toc: [
      { id: "intro",     label: "Introducción" },
      { id: "setup",     label: "Crear una Propiedad" },
      { id: "agent",     label: "Agente Inmobiliario" },
      { id: "rent",      label: "Alquiler y Cobro Automático" },
      { id: "roommates", label: "Convivientes" },
      { id: "upgrades",  label: "Mejoras de Propiedad" },
      { id: "commands",  label: "Comandos y Permisos" },
    ],
    sections: [
      {
        id: "intro", title: "Introducción",
        blocks: [
          { kind: "p", text: "RPX RealState convierte una selección de WorldEdit en una propiedad alquilable o vendible: crea la región de WorldGuard, le aplica los flags de 'zona residencial' y le pone un holograma flotante con el precio y el estado en tiempo real. Un agente inmobiliario (jugador con permiso, no necesariamente admin) envía ofertas a otros jugadores por su DNI, y el cobro del alquiler corre solo cada ciclo vía las Suscripciones de RPXEconomy." },
          { kind: "ul", items: [
            "Propiedades multi-región: una principal + regiones extra (pisos, balcones) con /rs admin addregion",
            "Holograma de precio/estado que se actualiza solo al alquilarse, comprarse o desahuciarse",
            "Alquiler con cobro recurrente automático y desahucio automático por impago",
            "Compra definitiva con pago único (solo si la propiedad tiene buyPrice puesto)",
            "Convivientes con 4 permisos granulares independientes (construir, romper, contenedores, puertas)",
            "Mejoras pagadas: timbre/intercomunicador, campana física, caja fuerte",
          ]},
          { kind: "callout", callout: { type: "danger", text: "depend real en plugin.yml: RPXCore, RPXEconomy, WorldGuard, WorldEdit y xSecurity. xSecurity es obligatoria (no opcional): las puertas vinculadas con /rs admin linkdoor son SmartDoors de xSecurity, no de RPXUtils — RPXUtils fue retirado del ecosistema y ya no existe." } },
        ],
      },
      {
        id: "setup", title: "Crear una Propiedad",
        blocks: [
          { kind: "ul", items: [
            "1. Selecciona el interior de la propiedad con //wand (WorldEdit) — vale tanto cuboide como poligonal.",
            "2. Ejecuta /rs admin create <id> <edificio> <precio> <díasCiclo> <Nombre Visual...>.",
            "3. Mira la puerta de hierro (a 5 bloques o menos) y ejecuta /rs admin linkdoor <id>.",
            "4. Para pisos extra o balcones, selecciona la nueva zona con //wand y usa /rs admin addregion <id>.",
            "5. Si hace falta reposicionar el holograma: ponte donde quieras y ejecuta /rs admin movehologram <id>.",
          ]},
          { kind: "code", block: { lang: "bash", code: "# 2. Crea la propiedad (selección WorldEdit activa)\n/rs admin create casa_01 edificio_centro 800 30 \"Piso Centro\"\n#                ^id      ^edificio     ^precio ^días ^nombre visual\n\n# 3. Vincula la puerta de hierro que estás mirando\n/rs admin linkdoor casa_01\n\n# Precio de compra única opcional (sin esto, la propiedad solo se alquila)\n/rs admin setbuyprice casa_01 15000" } },
          { kind: "callout", callout: { type: "info", text: "Al crear la propiedad o una región extra se aplican automáticamente los flags PVP (deny), MOB_SPAWNING (deny) y LEAF_DECAY (deny), más permiso de construcción para los miembros de la región. No hay que tocar WorldGuard a mano." } },
          { kind: "callout", callout: { type: "warn", text: "La puerta tiene que ser IRON_DOOR exactamente — /rs admin linkdoor la rechaza si miras cualquier otro tipo de puerta. Vincula la mitad inferior aunque mires la de arriba." } },
          { kind: "callout", callout: { type: "warn", text: "Known issue documentado en el changelog: el botón \"Crear Apartamento\" del menú /rs admin deja la propiedad en un estado incompleto comparado con /rs admin create. Usa el comando hasta que ambas rutas queden unificadas." } },
        ],
      },
      {
        id: "agent", title: "Agente Inmobiliario",
        blocks: [
          { kind: "p", text: "Cualquier jugador con rpx.realstate.agent (op por defecto) puede actuar como agente: /rs agent abre la lista de todas las propiedades, libres y ocupadas. Sobre una propiedad libre se elige ofrecer alquiler o venta (si tiene buyPrice puesto); el agente identifica al cliente por su DNI, no por su nombre de jugador." },
          { kind: "ul", items: [
            "El agente pulsa la propiedad libre → elige Alquiler o Venta → escribe el DNI del cliente en un cartel.",
            "El cliente recibe un mensaje con dos botones clicables en el chat ('Aceptar' / 'Rechazar'), que ejecutan /rs accept <id> o /rs reject <id> por él.",
            "Si acepta, se cobra (suscripción o pago único según el tipo de oferta) y queda como inquilino o propietario. Si rechaza, o si la propiedad ya se alquiló/vendió a otra persona mientras tanto, la oferta queda invalidada sin crear nada.",
          ]},
          { kind: "callout", callout: { type: "warn", text: "Las invitaciones pendientes viven solo en memoria y no caducan por tiempo (sin TTL). Si la propiedad se vuelve a alquilar antes de que el cliente responda a una oferta vieja, aceptar esa oferta ya no crea un alquiler duplicado (se comprueba y se invalida), pero la invitación en sí puede quedar ahí hasta que el servidor reinicie." } },
        ],
      },
      {
        id: "rent", title: "Alquiler y Cobro Automático",
        blocks: [
          { kind: "p", text: "Aceptar una oferta de alquiler no cobra directamente: crea una Suscripción en RPXEconomy (rs_prop_<propertyId>, oculta de la lista pública de suscripciones) que cobra sola cada cycleDays días desde la cuenta del inquilino a la cuenta marcada como 'inmobiliaria'. De cada cobro recibido, RPX RealState mueve automáticamente un 30% a la cuenta del Estado/Tesoro en concepto de impuestos." },
          { kind: "ul", items: [
            "Si al inquilino no le quedan fondos en el ciclo de cobro, RPXEconomy desactiva la suscripción y dispara un evento de expiración.",
            "RPX RealState reacciona a ese evento con un desahucio automático: rescinde el contrato, limpia al inquilino (y a todos sus convivientes) de la región principal Y de todas las regiones extra, y avisa al jugador si está conectado.",
            "La compra definitiva no usa suscripción: es un pago único inmediato, y la propiedad queda marcada owned=true para siempre (sin fecha de cobro, sin riesgo de desahucio).",
          ]},
          { kind: "callout", callout: { type: "info", text: "La fecha del próximo cobro que se ve en el menú del inquilino (o en la app de xPhone) se calcula leyendo la suscripción real de RPXEconomy, no un campo fijado al firmar el contrato — así nunca queda obsoleta aunque el ciclo de cobro cambie." } },
          { kind: "callout", callout: { type: "warn", text: "La cuenta receptora se busca por nombre: la primera cuenta de empresa (isJobAccount) cuyo nombre visible contenga 'inmobiliaria'. Si no existe ninguna, se usa el id literal 'inmobiliaria' como respaldo — asegúrate de tener esa cuenta creada en RPXEconomy antes de vender la primera propiedad." } },
        ],
      },
      {
        id: "roommates", title: "Convivientes",
        blocks: [
          { kind: "p", text: "El inquilino o propietario principal gestiona hasta 5 convivientes desde el menú de gestión de la propiedad. Se añaden escribiendo su DNI en un cartel, igual que el agente con los clientes — no hace falta que estén delante." },
          { kind: "ul", items: [
            "BUILD — colocar bloques dentro de la propiedad.",
            "BREAK — romper bloques dentro de la propiedad.",
            "CONTAINERS — abrir cofres, hornos, barriles y similares.",
            "DOORS — abrir puertas, trampillas y verjas, incluida la puerta principal vinculada con /rs admin linkdoor.",
          ]},
          { kind: "callout", callout: { type: "tip", text: "Shift + click sobre un conviviente en el menú abre sus permisos granulares; click normal lo expulsa directamente (y le quita el acceso a la región de WorldGuard de inmediato)." } },
          { kind: "callout", callout: { type: "info", text: "Al finalizar el contrato por cualquier vía (rescisión voluntaria, desahucio manual o desahucio automático por impago), todos los convivientes y sus permisos se limpian igual, junto con el acceso a todas las regiones de la propiedad." } },
        ],
      },
      {
        id: "upgrades", title: "Mejoras de Propiedad",
        blocks: [
          { kind: "p", text: "El menú de mejoras vende tres cosas con el dinero del inquilino/propietario: un intercomunicador (mejora digital de la propiedad, una sola vez), y dos ítems físicos que se entregan al inventario." },
          { kind: "ul", items: [
            "Intercomunicador (250$, una vez por propiedad) — habilita el botón de timbre en el menú de la puerta: al tocarlo, todos los jugadores dentro de la propiedad reciben sonido, título en pantalla y un aviso en el chat de quién llama.",
            "Campana física (150$) — item BELL entregado directamente al inventario, decorativa.",
            "Caja fuerte (1200$) — item CHEST con el NBT propio del sistema de mobiliario de RPXCore (rpx_furniture_id = rpx:safe), listo para colocar.",
          ]},
          { kind: "callout", callout: { type: "warn", text: "Sin intercomunicador comprado, el botón de timbre del menú de la puerta aparece deshabilitado (BARRIER) — no hay forma de avisar a quien esté dentro sin esta mejora." } },
        ],
      },
      {
        id: "commands", title: "Comandos y Permisos",
        blocks: [
          { kind: "p", text: "Todo cuelga de un único comando base con varios alias: /realstate, /rs, /property y /alquiler son exactamente lo mismo." },
          { kind: "commands", list: [
            { cmd: "/rs (alias /realstate, /property, /alquiler)",    perm: "—",                   desc: "Abre el menú de propiedades disponibles para el ciudadano activo." },
            { cmd: "/rs admin",                                        perm: "rpx.realstate.admin", desc: "Abre el panel administrativo (edificios, propiedades, desahucios)." },
            { cmd: "/rs agent (alias agente)",                         perm: "rpx.realstate.agent",  desc: "Abre el menú de agente inmobiliario para ofrecer propiedades libres." },
            { cmd: "/rs admin create <id> <edif> <€> <días> <nombre>",perm: "rpx.realstate.admin", desc: "Crea una propiedad desde la selección de WorldEdit activa." },
            { cmd: "/rs admin addregion <id>",                        perm: "rpx.realstate.admin", desc: "Añade la selección actual como región extra (piso, balcón) de una propiedad existente." },
            { cmd: "/rs admin linkdoor <id>",                         perm: "rpx.realstate.admin", desc: "Vincula la puerta de hierro que miras (como SmartDoor de xSecurity) a la propiedad." },
            { cmd: "/rs admin setbuyprice <id> <precio>",             perm: "rpx.realstate.admin", desc: "Fija el precio de compra definitiva de la propiedad." },
            { cmd: "/rs admin movehologram <id>",                     perm: "rpx.realstate.admin", desc: "Mueve el holograma y el punto de interacción a tu posición actual." },
            { cmd: "/rs admin fixbuild",                               perm: "rpx.realstate.admin", desc: "Reaplica el flag de construcción para miembros en todas las propiedades existentes." },
            { cmd: "/rs admin updateall",                              perm: "rpx.realstate.admin", desc: "Actualiza (o recrea si hace falta) los hologramas de todas las propiedades." },
            { cmd: "/rs admin reload",                                 perm: "rpx.realstate.admin", desc: "Recarga en caché edificios y propiedades desde la base de datos." },
            { cmd: "/rs accept <id>",                                 perm: "—",                   desc: "Acepta una oferta de alquiler o compra pendiente de esa propiedad." },
            { cmd: "/rs reject <id>",                                 perm: "—",                   desc: "Rechaza una oferta de alquiler o compra pendiente." },
          ]},
          { kind: "callout", callout: { type: "danger", text: "El permiso rpx.admin.doors de builds antiguas fue renombrado a rpx.realstate.admin esta sesión — es el mismo nodo que ya usan todos los demás comandos admin del plugin. Si tu configuración de LuckPerms concedía rpx.admin.doors a algún rol para que pudiera saltarse la cerradura de las puertas vinculadas, actualízalo: el nodo viejo ya no existe y no hace nada." } },
        ],
      },
    ],
    prev: { label: "RPX Crime", href: "/docs/rpx-crime" },
    next: { label: "RPX Utils", href: "/docs/rpx-utils" },
  },

  "rpx-utils": {
    title: "RPX Utils",
    category: "RPX Suite",
    version: "1.0",
    badge: "RPX",
    desc: "Utilidades de roleplay: puertas inteligentes con PIN/keycard/ganzúa, navegación GPS con partículas, papeleras y cajas fuertes.",
    toc: [
      { id: "intro",      label: "Introducción" },
      { id: "smartdoors", label: "SmartDoors" },
      { id: "gps",        label: "GPS y Navegación" },
      { id: "trash",      label: "Sistema de Basuras" },
      { id: "safes",      label: "Cajas Fuertes" },
      { id: "commands",   label: "Comandos" },
    ],
    sections: [
      {
        id: "intro", title: "Introducción",
        blocks: [
          { kind: "p", text: "RPX Utils añade cuatro sistemas independientes: puertas inteligentes con seguridad por PIN o tarjeta, navegación GPS con partículas, gestión de papeleras urbanas y cajas fuertes con contraseña." },
          { kind: "callout", callout: { type: "info", text: "RPX Utils no depende de RPXCore directamente, pero varios sistemas se integran con RPXRealState (SmartDoors tipo HOUSE) y RPXSimpleJobs (GPS del basurero)." } },
        ],
      },
      {
        id: "smartdoors", title: "SmartDoors",
        blocks: [
          { kind: "p", text: "Las SmartDoors convierten puertas de hierro en puertas inteligentes con distintos mecanismos de acceso. Solo las puertas de hierro son compatibles." },
          { kind: "ul", items: [
            "KEYPAD — acceso por PIN numérico. Al hacer clic, se abre un menú teclado.",
            "HOUSE — tipo asignado por RPXRealState al vincular una propiedad. Se abre con la llave de la casa.",
            "KEYCARD — acceso solo con la tarjeta keycard registrada en la puerta.",
          ]},
          { kind: "h3", id: "lockpick", text: "Ganzúa (Lockpick)" },
          { kind: "p", text: "El ítem ganzúa permite intentar abrir una SmartDoor mediante un minijuego. El ítem y su apariencia son configurables en config.yml." },
          { kind: "h3", id: "keycards", text: "Keycards" },
          { kind: "code", block: { lang: "bash", code: "# 1. Ten en la mano el ítem que actuará como llave\n/sd savekey llave_vip\n\n# 2. Configura la puerta con esa llave (desde AdminUtilsMenu)\n\n# 3. Entrega la llave a quien quieras\n/sd getkey llave_vip" } },
        ],
      },
      {
        id: "gps", title: "GPS y Navegación",
        blocks: [
          { kind: "p", text: "El sistema GPS guía a los jugadores hacia puntos de interés mediante partículas visibles. Los waypoints públicos los crean los admins; los jugadores los consultan y usan." },
          { kind: "h3", id: "gps-emergency", text: "GPS de Emergencia" },
          { kind: "p", text: "Cuando se activa una alerta de emergencia, la ubicación queda guardada. Cualquier jugador puede usar /gps aceptar para fijar su GPS en ese punto automáticamente. Ideal para policía y EMS." },
          { kind: "callout", callout: { type: "tip", text: "RPXSimpleJobs (basurero) usa el NavigationManager internamente para guiar al trabajador hacia papeleras. La app GpsApp en xPhone también usa este sistema." } },
        ],
      },
      {
        id: "trash", title: "Sistema de Basuras",
        blocks: [
          { kind: "p", text: "Gestiona papeleras físicas en la ciudad como furniture de ItemsAdder (rpx:trash_bin). Cada papelera tiene su propio inventario. El trabajo de basurero de RPXSimpleJobs usa este sistema para vaciarlas." },
        ],
      },
      {
        id: "safes", title: "Cajas Fuertes",
        blocks: [
          { kind: "p", text: "Las cajas fuertes son furniture de ItemsAdder que, al interactuar, solicitan un PIN numérico. Si el PIN es correcto, se abre un inventario de 27 slots persistente en BD." },
          { kind: "callout", callout: { type: "info", text: "Las cajas fuertes se registran al colocar el furniture. El ownerCitizenId se asigna automáticamente al ciudadano que la coloca." } },
        ],
      },
      {
        id: "commands", title: "Comandos",
        blocks: [
          { kind: "h3", id: "cmds-doors", text: "SmartDoors (/sd)" },
          { kind: "commands", list: [
            { cmd: "/sd",                  perm: "rpx.utils.doors.admin", desc: "Panel de administración de puertas." },
            { cmd: "/sd create <nombre>",  perm: "rpx.utils.doors.admin", desc: "Registra la puerta de hierro que miras como SmartDoor." },
            { cmd: "/sd setpin <pin>",     perm: "rpx.utils.doors.admin", desc: "Cambia el PIN de la puerta que miras." },
            { cmd: "/sd savekey <id>",     perm: "rpx.utils.doors.admin", desc: "Guarda el ítem en mano como llave con ese ID." },
            { cmd: "/sd getkey <id>",      perm: "rpx.utils.doors.admin", desc: "Recibe la llave guardada con ese ID." },
            { cmd: "/sd givepick [j]",     perm: "rpx.utils.admin",       desc: "Entrega una ganzúa al jugador." },
          ]},
          { kind: "h3", id: "cmds-gps", text: "GPS (/gps)" },
          { kind: "commands", list: [
            { cmd: "/gps <ubicación>",  perm: "—",               desc: "Inicia navegación hacia el punto de interés." },
            { cmd: "/gps stop",         perm: "—",               desc: "Detiene la navegación activa." },
            { cmd: "/gps aceptar",      perm: "—",               desc: "Fija el GPS en la última alerta de emergencia." },
            { cmd: "/gps set <nombre>", perm: "rpx.utils.admin", desc: "Crea un punto de interés en tu posición." },
          ]},
        ],
      },
    ],
    prev: { label: "RPX RealState", href: "/docs/rpx-realstate" },
    next: { label: "RPX Vehicles",  href: "/docs/rpx-vehicles" },
  },

  "rpx-vehicles": {
    title: "RPX Vehicles",
    category: "RPX Suite",
    version: "1.0",
    badge: "RPX",
    desc: "Sistema de vehículos con matrícula única por ciudadano, combustible, daño y persistencia de posición en base de datos.",
    toc: [
      { id: "intro",    label: "Introducción" },
      { id: "model",    label: "Modelo de Vehículo" },
      { id: "workflow", label: "Flujo de Uso" },
      { id: "commands", label: "Comandos" },
    ],
    sections: [
      {
        id: "intro", title: "Introducción",
        blocks: [
          { kind: "p", text: "RPX Vehicles gestiona vehículos con propiedad por ciudadano, matrícula autogenerada, combustible consumible, salud del vehículo y guardado automático de la última posición. Los vehículos se definen en VehicleRegistry y se spawnan como entidades en el mundo." },
          { kind: "callout", callout: { type: "warn", text: "Para spawnear vehículos en producción los jugadores deben adquirirlos mediante RPXCrafting (fábrica de vehículos). El comando /vehicle spawn es solo para administradores." } },
          { kind: "ul", items: [
            "Matrícula única autogenerada por propietario (ciudadano IC)",
            "Combustible consumible — el vehículo se detiene al vaciarse",
            "Salud del vehículo — daño por colisiones o disparos",
            "lastLocation persistente — los vehículos conservan su posición al reiniciar",
            "Modo stored: el vehículo puede estar en el 'garage' hasta que el jugador lo saque",
          ]},
        ],
      },
      {
        id: "model", title: "Modelo de Vehículo",
        blocks: [
          { kind: "code", block: { lang: "java", code: "// Vehicle.java\nint    id              // ID interno BD\nint    ownerCitizenId  // ciudadano propietario (IC)\nString plate           // matrícula autogenerada\nString modelId         // ref a VehicleRegistry (ej: \"sedan_rojo\")\ndouble fuel            // 0.0 - 100.0\ndouble health          // 0.0 - 100.0\nString lastLocation    // \"world,x,y,z,yaw,pitch\"\nboolean stored         // true = en garage, false = en el mundo" } },
          { kind: "p", text: "VehicleRegistry almacena la configuración de cada tipo (velocidad máxima, capacidad de combustible, pasajeros, modelo 3D en ItemsAdder)." },
        ],
      },
      {
        id: "workflow", title: "Flujo de Uso",
        blocks: [
          { kind: "ul", items: [
            "El jugador fabrica o adquiere un vehículo → se crea una entrada en BD con stored=true.",
            "Al usar el vehículo, VehicleManager spawnea la entidad en el mundo y stored pasa a false.",
            "El VehicleManager consume combustible periódicamente. Al llegar a 0 el vehículo se para.",
            "Al guardar el vehículo, lastLocation se actualiza y stored vuelve a true.",
            "La matrícula se vincula al ciudadano — puede consultarse desde la PDA policial.",
          ]},
          { kind: "callout", callout: { type: "tip", text: "Para repostar, los jugadores deben interactuar con una gasolinera (furniture configurado) que use VehicleManager.addFuel()." } },
        ],
      },
      {
        id: "commands", title: "Comandos",
        blocks: [
          { kind: "commands", list: [
            { cmd: "/vehicle spawn <modelId>", perm: "rpxvehicles.admin", desc: "Spawnea un vehículo del modelo indicado en tu posición. Devuelve la matrícula generada." },
          ]},
          { kind: "callout", callout: { type: "info", text: "Los jugadores normales interactúan con sus vehículos a través de inventario y menús contextuales, no por comandos directos." } },
        ],
      },
    ],
    prev: { label: "RPX Utils",      href: "/docs/rpx-utils" },
    next: { label: "RPX SimpleJobs", href: "/docs/rpx-simplejobs" },
  },

  "rpx-simplejobs": {
    title: "RPX SimpleJobs",
    category: "RPX Suite",
    version: "2.0",
    badge: "RPX",
    desc: "Oficios de servidor: motor genérico de averías (electricista y fontanero), recolector de basura con contenedores y barrido, y establecimientos que venden productos vía NPCs a empleados fichados de verdad.",
    toc: [
      { id: "intro",         label: "Introducción" },
      { id: "install",       label: "Instalación" },
      { id: "breakdown",     label: "Motor de averías" },
      { id: "garbage",       label: "Recolector de basura" },
      { id: "establishment", label: "Establecimientos" },
      { id: "config",        label: "Configuración YAML" },
      { id: "commands",      label: "Comandos y permisos" },
      { id: "problems",      label: "Problemas frecuentes" },
    ],
    sections: [
      {
        id: "intro", title: "Introducción",
        blocks: [
          { kind: "p", text: "RPXSimpleJobs es el plugin paraguas de los 'oficios' RPX: en vez de un plugin standalone casi idéntico por cada oficio (como eran antes RPXElectrician y RPXGarbageRecolector), todos viven aquí como módulos finos sobre motores compartidos. La versión actual es una reconstrucción completa: la API vieja SimpleJob/JobRegistry de un único trabajo de basurero vía RPXUtils (ya retirado del todo) desapareció sin dejar rastro." },
          { kind: "ul", items: [
            "Electricista y fontanero — motor genérico de 'averías' (breakdown/): un furniture se rompe solo, avisa por GPS a quien esté de servicio, y se repara con un minijuego propio de cada oficio.",
            "Recolector de basura (garbage/) — contenedores con generación automática, bolsa de peso reducido, minijuego de rebuscar, barrido de zonas y un NPC comprador de chatarra aparte. Migrado tal cual desde el extinto RPXGarbageRecolector standalone.",
            "Establecimientos (establishment/) — negocios tipo McDonald's que venden productos a clientes NPC, pero solo a empleados fichados de verdad (Employee#isWorking()). Migrado desde el modo legal de RPXDealer; el modo ilegal se quedó en RPXCrime.",
          ]},
          { kind: "callout", callout: { type: "info", text: "RPXElectrician y RPXGarbageRecolector ya no existen como plugins: están absorbidos aquí. Si tienes sus jars viejos instalados, quítalos — colisionarán por paquete/permiso con RPXSimpleJobs." } },
        ],
      },
      {
        id: "install", title: "Instalación",
        blocks: [
          { kind: "ul", items: [
            "Requiere xLib, RPXCore y RPXEconomy — si RPXCore no está habilitado, el plugin se autodesactiva en el arranque (lo avisa por consola).",
            "Opcionales (softdepend): Citizens (NPCs de trabajo), xItems (iconos de maletín/bolsa), xGPS (brújula de aviso de avería), xPhone (app 'Trabajos' para el modo establecimiento), ItemsAdder (furniture y iconos).",
            "Coloca RPXSimpleJobs.jar en /plugins/ junto con sus dependencias y reinicia.",
          ]},
          { kind: "callout", callout: { type: "danger", text: "Sin Citizens instalado, el plugin arranca igualmente (avisa por consola: 'Citizens no está presente') pero ningún NPC de trabajo (maletín, toggle, chatarra, establecimiento) puede darse ni spawnearse. Es, en la práctica, la dependencia real del plugin aunque figure como softdepend." } },
          { kind: "callout", callout: { type: "warn", text: "electrician.furniture-id (rpx:breaker_box) y plumber.furniture-id (rpx:leaking_pipe) son placeholders: a fecha de esta documentación no existe ningún asset real de ItemsAdder para ellos. /jobs give electrician o /jobs give plumber fallarán con 'No se pudo resolver el furniture' hasta que crees esos assets en tu pack." } },
          { kind: "h3", id: "perms", text: "Permisos" },
          { kind: "p", text: "Un único permiso cubre todo lo administrativo: rpxsimplejobs.admin (default: op). Los subcomandos business mcdonalds y business start NO lo necesitan — su control de acceso real es el fichaje del jugador (Employee#isWorking(), vía /clockin), no un nodo de LuckPerms." },
        ],
      },
      {
        id: "breakdown", title: "Motor de averías",
        blocks: [
          { kind: "p", text: "El motor breakdown/ (BreakdownJobDefinition / BreakdownManager / BreakdownAlertService) generaliza la familia 'avería que rompe sola + NPC + minijuego + aviso GPS + pago'. Electricista y fontanero son dos instancias finas de ese mismo motor: toda la mecánica de ciclo de rotura, maletín y aviso es idéntica entre ambos, solo cambian el furniture, el icono del maletín y el minijuego de reparación." },
          { kind: "ul", items: [
            "Cada caja/tubería registrada tiene una probabilidad (break-chance) de romperse en cada ciclo (break-interval-ticks). Si no hay nadie online o nadie de servicio con el maletín puesto, el ciclo se salta (pause-if-empty / pause-if-no-worker).",
            "Al romperse, todo el que lleve el maletín de ese oficio en el inventario recibe el aviso en chat y, si xGPS está instalado, una brújula de navegación hasta el furniture roto.",
            "Hablar con el NPC del oficio da o quita el maletín (toggle): con él puesto estás 'de servicio' y entras en la rotación de averías.",
            "Click derecho sobre el furniture roto con el maletín en la mano arranca el minijuego — cables a emparejar con un libro para el electricista, rondas de 'sellado' tipo Moving Target para el fontanero. Ganar repara y paga payment-per-repair; perder deja el furniture roto para el siguiente intento.",
          ]},
          { kind: "h3", id: "job-electrician", text: "Electricista" },
          { kind: "p", text: "Minijuego de emparejamiento de cables (WireMatchMinigame): una clave aleatoria de colores que hay que conectar correctamente dentro de un libro-GUI generado en el momento, con un límite de tiempo y de fallos permitidos." },
          { kind: "h3", id: "job-plumber", text: "Fontanero" },
          { kind: "p", text: "Reutiliza el motor 'Moving Target' (QuickGameUtils.oscillation) de xLib en vez de montar una GUI propia: varias rondas de click en el momento exacto en que un indicador pasa por una franja verde que se va reduciendo con cada ronda superada." },
          { kind: "callout", callout: { type: "tip", text: "Los parámetros de ambos minijuegos (número de cables, rondas, velocidad, ancho de la franja, fallos permitidos) son 100% configurables por separado en config.yml, bajo electrician.minigame y plumber.minigame." } },
          { kind: "callout", callout: { type: "info", text: "Si el jugador se desconectaba a mitad de reparación, el furniture quedaba bloqueado 'en reparación' para siempre hasta reiniciar el servidor. Está arreglado: BreakdownQuitListener libera el estado al desconectar." } },
        ],
      },
      {
        id: "garbage", title: "Recolector de basura",
        blocks: [
          { kind: "p", text: "El recolector de basura es la única mecánica de 'oficio' que NO pasa por el motor breakdown/: viene migrada tal cual desde el extinto plugin standalone RPXGarbageRecolector, con su propio paquete garbage/ dentro de RPXSimpleJobs." },
          { kind: "h3", id: "containers", text: "Contenedores" },
          { kind: "p", text: "Un contenedor es un furniture (container.furniture-id, por defecto rpx:trash_bin) que genera basura solo con el tiempo (spawn-chance por ciclo de 30s) hasta un tope (max-active). Sin la bolsa de trabajo en la mano, click derecho abre un minijuego de 'rebuscar' tipo clicker; con la bolsa puesta, vacía el contenedor entero en un canal cronometrado (BossBar) que se cancela si te alejas." },
          { kind: "callout", callout: { type: "warn", text: "rummage.police-call-chance (10% por defecto) dispara una alerta SILENCIOSA a la policía (PoliceAlertRequestEvent) al rebuscar, gane o pierda el minijuego — sin feedback al jugador de que se ha disparado. Es intencional, no un bug." } },
          { kind: "h3", id: "sweep", text: "Barrido de zonas" },
          { kind: "p", text: "Una zona de barrido (marcada con sweep.marker-furniture-id, rpx:sweep_sign) acumula 'manchas' VIRTUALES en ubicaciones aleatorias dentro de un radio — no son ítems reales tirados al suelo, así que nadie puede llevárselas a mano caminando por encima. Solo se recogen con la bolsa dentro del canal de barrido." },
          { kind: "callout", callout: { type: "danger", text: "Versiones anteriores de este módulo tiraban la basura de barrido con World#dropItemNaturally, dejando ítems reales que cualquiera podía recoger sin bolsa ni ser barrendero — rompía el trabajo pagado por completo. Está corregido: ahora es un contador virtual con un ItemDisplay puramente visual por mancha." } },
          { kind: "h3", id: "scrap", text: "Comprador de chatarra" },
          { kind: "p", text: "Un NPC aparte (no el del recolector principal) que abre un GUI con todo lo vendible del inventario del jugador según garbage/scrap_prices.yml — pensado para chatarra suelta de rebuscar/barrer, no para el contenido completo de la bolsa." },
        ],
      },
      {
        id: "establishment", title: "Establecimientos",
        blocks: [
          { kind: "p", text: "Un establecimiento (McDonald's es el incluido por defecto, pero business create permite crear otros) vende productos vía NPCs clientes a cambio de dinero que va a las arcas de la empresa, con posibilidad de propina. A diferencia de breakdown/ y garbage/, SÍ exige fichaje real." },
          { kind: "callout", callout: { type: "danger", text: "Si Establishment.requiredJob está vacío o mal configurado, /jobs business start se deniega con establishment.not-configured en vez de dejar pasar a cualquiera — una versión anterior sí dejaba activar el modo pedidos sin comprobar el fichaje, lo cual contradecía el propósito del módulo." } },
          { kind: "ul", items: [
            "El jugador necesita el empleo requiredJob de ese establecimiento Y estar fichado (/clockin join <job>) para poder activar el modo pedidos.",
            "Los datos de cada establecimiento viven en establishments/<id>.yml en la raíz del datafolder (no en una subcarpeta propia), a propósito: un establishments/mcdonalds.yml de la época de RPXDealer se puede copiar literal.",
            "/jobs business create y /jobs business item add|remove|list permiten montar un establecimiento nuevo y su catálogo entero sin tocar YAML a mano.",
          ]},
          { kind: "callout", callout: { type: "tip", text: "La app 'Trabajos' de xPhone añade automáticamente el botón de activar/desactivar el modo pedidos cuando el trabajo en el que estás fichado tiene un establecimiento configurado — no hace falta memorizar /jobs business start." } },
          { kind: "code", block: { lang: "yaml", code: `# establishments/mcdonalds.yml
display-name: "McDonald's"
required-job: "mcdonalds_employee"
items:
  - id: "xfoods:bigmac"
    min-price: 8
    max-price: 15
npc:
  max-customers: 5
  spawn-chance: 0.5
  tip-min: 0
  tip-max: 5
  tip-chance: 0.2
  patience-seconds: 120
# spawn-points y waiting-points se rellenan con /jobs business setspawn|setwaiting,
# no se editan a mano (formato "mundo,x,y,z").` } },
        ],
      },
      {
        id: "config", title: "Configuración YAML",
        blocks: [
          { kind: "p", text: "config.yml tiene un bloque por módulo. Electricista y fontanero comparten exactamente la misma forma." },
          { kind: "code", block: { lang: "yaml", code: `electrician:
  furniture-id: "rpx:breaker_box"   # placeholder: aún no existe el asset de ItemsAdder
  toolkit-material: "SHEARS"
  payment-per-repair: 150.0
  break-interval-ticks: 6000        # cada cuánto se evalúa si algo se rompe (6000 = 5 min)
  break-chance: 0.08
  pause-if-no-worker: true          # no rompe nada si nadie lleva el maletín puesto
  minigame:
    wire-count: 5
    time-limit-seconds: 35
    max-mistakes: 2

plumber:
  furniture-id: "rpx:leaking_pipe"  # también placeholder
  payment-per-repair: 150.0
  minigame:
    rounds-required: 4
    speed-base: 0.02
    target-width-base: 0.24` } },
          { kind: "code", block: { lang: "yaml", code: `container:
  furniture-id: "rpx:trash_bin"
  spawn-chance: 0.1        # probabilidad de depósito automático cada ciclo (30s)
  max-item-per-type: 5     # tope acumulado por tipo de ítem dentro de un contenedor

job:
  bag-itemsadder-id: ""    # prioridad 1: ItemsAdder directo (ej. "rpx:pinza_basura")
  bag-xitems-id: ""        # prioridad 2: plantilla de xItems
  bag-material: "PAPER"    # prioridad 3: material vanilla
  price-per-kg: 2.0

sweep:
  marker-furniture-id: "rpx:sweep_sign"
  spawn-chance: 0.15
  litter-particle: "SMOKE"` } },
          { kind: "callout", callout: { type: "warn", text: "npc.spawn-interval-ticks de un establecimiento es dead code eliminado del modelo: la cadencia real de spawn de clientes es 100% spawn-chance (evaluado cada 100 ticks). Si lo ves en un YAML viejo migrado de RPXDealer, ya no hace nada." } },
        ],
      },
      {
        id: "commands", title: "Comandos y permisos",
        blocks: [
          { kind: "p", text: "Todo cuelga de un único comando con dos alias: /simplejobs o /jobs." },
          { kind: "commands", list: [
            { cmd: "/jobs give <jobId>",                         perm: "rpxsimplejobs.admin", desc: "Da el furniture del oficio de avería indicado (electrician/plumber), para colocarlo." },
            { cmd: "/jobs npc spawn <jobId> <nombre>",           perm: "rpxsimplejobs.admin", desc: "Crea el NPC de ese oficio de avería en tu posición (requiere Citizens)." },
            { cmd: "/jobs toolkit <jobId>",                      perm: "rpxsimplejobs.admin", desc: "Da el maletín de ese oficio, sin pasar por el NPC (debug)." },
            { cmd: "/jobs break <jobId>",                        perm: "rpxsimplejobs.admin", desc: "Fuerza la rotura del furniture más cercano de ese oficio (prueba)." },
            { cmd: "/jobs reload",                               perm: "rpxsimplejobs.admin", desc: "Recarga config.yml y reconstruye electricista y fontanero con los valores nuevos." },
            { cmd: "/jobs garbage give",                         perm: "rpxsimplejobs.admin", desc: "Da el furniture del contenedor de basura." },
            { cmd: "/jobs garbage sweep give",                   perm: "rpxsimplejobs.admin", desc: "Da el furniture del marcador de zona de barrido." },
            { cmd: "/jobs garbage npc spawn",                    perm: "rpxsimplejobs.admin", desc: "Crea el NPC del trabajo de recolector en tu posición." },
            { cmd: "/jobs garbage test",                         perm: "rpxsimplejobs.admin", desc: "Fuerza una tirada de loot del contenedor más cercano." },
            { cmd: "/jobs garbage sweep test",                   perm: "rpxsimplejobs.admin", desc: "Fuerza un depósito de basura física en la zona de barrido más cercana." },
            { cmd: "/jobs garbage reload",                       perm: "rpxsimplejobs.admin", desc: "Recarga pools.yml, scrap_prices.yml, containers y config.yml." },
            { cmd: "/jobs garbage scrap npc spawn",               perm: "rpxsimplejobs.admin", desc: "Crea el NPC comprador de chatarra en tu posición." },
            { cmd: "/jobs garbage bagtest",                       perm: "rpxsimplejobs.admin", desc: "Da una bolsa de basura vacía (debug)." },
            { cmd: "/jobs business mcdonalds",                    perm: "— (exige fichaje)",  desc: "Activa o desactiva el modo pedidos para el establecimiento 'mcdonalds'." },
            { cmd: "/jobs business start <estId>",                perm: "— (exige fichaje)",  desc: "Activa o desactiva el modo pedidos para un establecimiento concreto." },
            { cmd: "/jobs business setspawn <estId>",             perm: "rpxsimplejobs.admin", desc: "Añade tu posición como punto de spawn de clientes del establecimiento." },
            { cmd: "/jobs business setwaiting <estId>",           perm: "rpxsimplejobs.admin", desc: "Añade tu posición como punto de espera (mesa/mostrador)." },
            { cmd: "/jobs business clearspawns <estId>",          perm: "rpxsimplejobs.admin", desc: "Elimina todos los puntos de spawn del establecimiento." },
            { cmd: "/jobs business clearwaiting <estId>",         perm: "rpxsimplejobs.admin", desc: "Elimina todos los puntos de espera del establecimiento." },
            { cmd: "/jobs business create <id> <job> [nombre]",  perm: "rpxsimplejobs.admin", desc: "Crea un establecimiento nuevo sin editar YAML a mano." },
            { cmd: "/jobs business item add <id> <item> <min> <max>", perm: "rpxsimplejobs.admin", desc: "Añade un ítem vendible al catálogo del establecimiento." },
            { cmd: "/jobs business item remove <id> <item>",      perm: "rpxsimplejobs.admin", desc: "Quita un ítem vendible del catálogo." },
            { cmd: "/jobs business item list <id>",               perm: "rpxsimplejobs.admin", desc: "Lista los ítems vendibles configurados." },
            { cmd: "/jobs business reload",                       perm: "rpxsimplejobs.admin", desc: "Recarga establishments/*.yml del disco." },
          ]},
          { kind: "callout", callout: { type: "info", text: "business mcdonalds y business start son los únicos subcomandos sin @CommandPermission explícito: su control de acceso real es Employee#isWorking(), no LuckPerms. Todo lo demás exige rpxsimplejobs.admin." } },
        ],
      },
      {
        id: "problems", title: "Problemas frecuentes",
        blocks: [
          { kind: "h3", id: "p1", text: "/jobs give electrician o plumber dice 'No se pudo resolver el furniture'" },
          { kind: "p", text: "Los furniture-id por defecto (rpx:breaker_box, rpx:leaking_pipe) son placeholders que no existen todavía como asset real de ItemsAdder. Crea el asset con ese mismo id o cambia furniture-id a uno que ya exista en tu pack." },
          { kind: "h3", id: "p2", text: "Cambié payment-per-repair o break-chance y /jobs reload no hace nada" },
          { kind: "p", text: "Si tu build es anterior a esta reconstrucción, /jobs reload solo recargaba config.yml pero nunca reconstruía los módulos de electricista/fontanero, así que el valor nuevo no surtía efecto hasta reiniciar el servidor. Está arreglado: ElectricianModule#reload y PlumberModule#reload ahora reconstruyen definición y manager de verdad." },
          { kind: "h3", id: "p3", text: "Cualquiera activa el modo pedidos de un establecimiento sin estar fichado" },
          { kind: "p", text: "Comprueba que el establecimiento tenga required-job puesto en su YAML. Un requiredJob vacío/null se trata ahora como mala configuración y deniega el acceso (establishment.not-configured) en vez de dejar pasar a cualquiera." },
          { kind: "h3", id: "p4", text: "Ningún NPC de trabajo responde" },
          { kind: "p", text: "Citizens no está instalado o no está habilitado. Es softdepend en plugin.yml, pero en la práctica es obligatorio para que cualquier mecánica de NPC (maletín, chatarra, establecimiento) funcione." },
          { kind: "callout", callout: { type: "tip", text: "Casi todos estos casos dejan un aviso claro en la consola al arrancar, dar un ítem o recargar. Revisa el log antes de nada." } },
        ],
      },
    ],
    prev: { label: "RPX Vehicles",  href: "/docs/rpx-vehicles" },
    next: { label: "RPX Logistics", href: "/docs/rpx-logistics" },
  },

  "rpx-crime": {
    title: "RPX Crime",
    category: "RPX Suite",
    version: "1.0",
    badge: "RPX",
    desc: "Actividad delictiva para RPX: trato ilegal clásico con NPCs y riesgo de infiltrado/chivatazo (dealing/), y atracos a tiendas y bancos cooperativos con fases de robo y huida (robbery/). Fusión de los antiguos RPXDealer (solo modo ilegal) y RPXRobbery.",
    toc: [
      { id: "intro",         label: "Introducción" },
      { id: "install",       label: "Instalación" },
      { id: "dealing",       label: "Trato ilegal (Dark Calls)" },
      { id: "robbery-store", label: "Atraco a tiendas" },
      { id: "robbery-bank",  label: "Atraco a banco" },
      { id: "config",        label: "Configuración YAML" },
      { id: "commands",      label: "Comandos y permisos" },
      { id: "problems",      label: "Problemas frecuentes" },
    ],
    sections: [
      {
        id: "intro", title: "Introducción",
        blocks: [
          { kind: "p", text: "RPXCrime nace de fusionar dos dominios que NO comparten código entre sí — solo el mismo plugin, el mismo config.yml y el mismo permiso (rpxcrime.admin): trato ilegal clásico (dealing/, heredado de RPXDealer) y atracos (robbery/, heredado de RPXRobbery: tiendas normales y bancos cooperativos vía RPXGangs)." },
          { kind: "ul", items: [
            "dealing/ — NPCs clientes anónimos que compran 'drogas' (ítems de xFoods), con riesgo de que resulten ser un policía infiltrado o un chivato. Se activa desde la app 'Dark Calls' de xPhone, no desde un comando.",
            "robbery/ — /rob (alias /robar): robo a tienda con un simple temporizador, o atraco a banco cooperativo con fase de saqueo de cajas fuertes y fase de huida, vinculado a RPXGangs.",
          ]},
          { kind: "callout", callout: { type: "info", text: "El modo de establecimiento de RPXDealer (ventas LEGALES ligadas a un trabajo en turno, ej. McDonald's) NO está en RPXCrime: se movió al módulo nuevo establishment/ de RPXSimpleJobs. RPXCrime es solo la parte ilegal." } },
        ],
      },
      {
        id: "install", title: "Instalación",
        blocks: [
          { kind: "ul", items: [
            "Requiere xLib, RPXCore y RPXEconomy.",
            "Opcionales (softdepend): Citizens (NPCs de trato ilegal — sin él cae al Villager de fallback de xLib), xPhone (app 'Dark Calls', único punto de entrada al trato ilegal), ItemsAdder (iconos de las drogas), RPXGangs (solo para atracos a banco).",
            "Coloca RPXCrime.jar en /plugins/ junto con sus dependencias y reinicia.",
          ]},
          { kind: "callout", callout: { type: "danger", text: "Sin xPhone instalado no hay NINGUNA forma de activar el trato ilegal: no existe ningún comando equivalente a 'Dark Calls', es el único punto de entrada (DarkCallsApp, registrado solo si xPhone está presente). Sin xPhone, dealing/ queda inutilizable para los jugadores; robbery/ no se ve afectado." } },
          { kind: "callout", callout: { type: "warn", text: "Los atracos a banco exigen RPXGangs activo y que el jugador pertenezca a una banda como líder o lugarteniente (rankLevel <= 2). Sin RPXGangs, /rob dentro de una zona BANCO se deniega con heist.gangs-required — los robos a tienda normales no se ven afectados." } },
          { kind: "h3", id: "perms", text: "Permisos" },
          { kind: "p", text: "Un único permiso administrativo: rpxcrime.admin (default: op), usado en toda la gestión de zonas, varita, herramientas y recarga. Ejecutar /rob para robar de verdad (tienda o banco) no requiere ningún permiso — es una acción de jugador normal." },
        ],
      },
      {
        id: "dealing", title: "Trato ilegal (Dark Calls)",
        blocks: [
          { kind: "p", text: "El jugador activa 'Dark Calls' desde xPhone (Ajustes > Usar Código, con el código de dealing.phone.unlock-code, por defecto darkchat) y empieza a recibir NPCs clientes anónimos alrededor suyo." },
          { kind: "ul", items: [
            "Cada ciclo (cada ~5s) puede aparecer un cliente a dealing.npc.spawn-distance bloques, hasta dealing.npc.max-npcs-per-player a la vez. Si te alejas más de despawn-distance, el NPC desaparece.",
            "Click derecho sobre el cliente abre la negociación: pide una cantidad de una 'droga' concreta (ítem de xFoods, catálogo en dealing.drugs) a un precio dentro de su rango.",
            "Si no le atiendes a tiempo (npc.patience-seconds), el cliente se cansa y se va solo.",
            "Cada oferta tira un dado de riesgo: undercover-chance de que sea un policía infiltrado, y snitch-chance (independiente) de que sea un chivato.",
          ]},
          { kind: "callout", callout: { type: "danger", text: "Vender a un infiltrado SIEMPRE dispara PoliceAlertRequestEvent con la ubicación exacta del NPC, aunque el menú se cierre como si la venta hubiera ido bien — es la trampa del riesgo, no un bug. Un chivato ni siquiera deja abrir el menú de negociación: sale corriendo y llama a la policía directamente." } },
          { kind: "callout", callout: { type: "tip", text: "El pago real NO lo hace RPXCrime: la negociación solo dispara DealCompletedEvent con el importe calculado, y un listener de RPXEconomy es quien ingresa el dinero en metálico. Si el dinero no llega tras una venta normal, el problema está en esa integración, no en RPXCrime." } },
        ],
      },
      {
        id: "robbery-store", title: "Atraco a tiendas",
        blocks: [
          { kind: "p", text: "/rob (alias /robar) sin argumentos: si estás dentro de una zona de robo normal (no banco), empieza el robo in situ." },
          { kind: "ul", items: [
            "Necesitas llevar encima (en el inventario, no necesariamente en la mano) al menos uno de los refs listados en robbery.required-tools — por defecto solo vanilla:iron_pickaxe.",
            "La zona no puede estar en cooldown (se activa tras cada intento, gane o pierda) ni estar siendo robada ya por otro jugador.",
            "Al empezar se dispara una alerta policial inmediata y aparece una BossBar de progreso. Si sales del cuboide de la zona, te desconectas o te matan, el robo se cancela SIN recompensa, pero SÍ deja la zona en cooldown.",
            "Al completar la barra (duración configurada por zona) cobras una cantidad aleatoria entre el cash-min y cash-max de esa zona concreta.",
          ]},
          { kind: "callout", callout: { type: "warn", text: "El botín de robbery/ se paga directamente con Currency.giveMoney, sin disparar ningún evento (a diferencia de dealing/, que siempre usa DealCompletedEvent). Es un 'Known issue' documentado en el CHANGELOG: si algún día otro plugin necesita reaccionar a un robo completado, hay que migrarlo a evento primero — hoy nada escucha ese pago." } },
        ],
      },
      {
        id: "robbery-bank", title: "Atraco a banco",
        blocks: [
          { kind: "p", text: "Un banco es el mismo comando /rob, pero dentro de una zona marcada como tipo BANCO se orquesta con BankHeistManager en vez de RobberyManager, en dos fases." },
          { kind: "h3", id: "crew", text: "La 'crew'" },
          { kind: "p", text: "No hay invitación: en el instante de ejecutar /rob dentro del banco, la crew es quien sea de tu banda (RPXGangs) y esté físicamente dentro de la zona en ese momento. Solo el líder o el lugarteniente (rankLevel <= 2) puede iniciar el atraco, y el número de miembros presentes debe estar entre min-crew y max-crew." },
          { kind: "h3", id: "phases", text: "Fase de robo (BREAKING) y de huida (ESCAPING)" },
          { kind: "ul", items: [
            "BREAKING: cada caja fuerte marcada (/rob bank safe add) se abre con un simple click derecho. El atraco pasa a huida en cuanto se abren todas, o al agotarse la duración configurada — lo que llegue antes.",
            "ESCAPING: hay escape-seconds para llegar a la zona de escape (/rob bank set-escape). Quien no llega a tiempo no cobra nada; quien escapa se reparte el botín a partes iguales entre los que sí llegaron.",
            "El botín total se escala por el progreso real de cajas abiertas: si solo se vació la mitad de las cajas fuertes, el botín repartido también es la mitad, antes de dividirlo entre los que escaparon.",
            "Salir de la zona durante BREAKING te deja fuera del atraco sin recompensa; desconectarte o morir en cualquier fase, lo mismo.",
          ]},
          { kind: "callout", callout: { type: "danger", text: "Un banco sin zona de escape configurada (bank set-escape) o sin ninguna caja fuerte marcada (bank safe add) rechaza el atraco de salida con heist.escape-not-configured / heist.no-safes-configured. No es un fallo silencioso, pero sí un setup que hay que completar entero antes de anunciar el banco a los jugadores." } },
        ],
      },
      {
        id: "config", title: "Configuración YAML",
        blocks: [
          { kind: "p", text: "Un único config.yml con dos bloques de nivel superior, dealing y robbery, que no se mezclan entre sí." },
          { kind: "code", block: { lang: "yaml", code: `dealing:
  drugs:
    - id: "xfoods:marijuana"
      min-price: 50
      max-price: 150
    - id: "xfoods:cocaine"
      min-price: 200
      max-price: 400

  npc:
    spawn-distance: 25
    despawn-distance: 40
    spawn-chance: 0.3        # 30% cada ciclo de spawn
    max-npcs-per-player: 2
    patience-seconds: 20     # cuánto espera un cliente antes de irse sin comprar

  risks:
    undercover-chance: 0.05  # 5% de que sea un policía infiltrado
    snitch-chance: 0.10      # 10% de que sea un ciudadano que llama a la policía

  phone:
    unlock-code: "darkchat"  # código para desbloquear "Dark Calls" en xPhone

robbery:
  defaults:                  # valores por defecto si se omiten en /rob create
    duration-seconds: 60
    cooldown-seconds: 300
    cash-min: 50.0
    cash-max: 200.0

  bank:
    defaults:                 # solo min/max-crew y escape-seconds de /rob bank create
      min-crew: 2
      max-crew: 5
      escape-seconds: 30

  # "namespace:key": "vanilla:<material>", "xitems:<id>", "itemsadder:<id>" o
  # "weaponmechanics:<title>". El jugador necesita llevar encima al menos uno.
  required-tools:
    - vanilla:iron_pickaxe` } },
          { kind: "callout", callout: { type: "tip", text: "El catálogo de drogas (dealing.drugs) también es editable visualmente desde el panel 'Dealer' de rpxcore-studio. Si cambias esa ruta de config a mano, actualiza también el lado del studio para que no se desincronicen." } },
        ],
      },
      {
        id: "commands", title: "Comandos y permisos",
        blocks: [
          { kind: "p", text: "Todo cuelga de /rob (alias /robar). El trato ilegal (dealing/) no tiene NINGÚN comando: se gestiona entero desde la app 'Dark Calls' de xPhone." },
          { kind: "commands", list: [
            { cmd: "/rob",                                   perm: "— (jugador)",     desc: "Sin argumentos: inicia el robo o atraco de la zona en la que estés, según su tipo." },
            { cmd: "/rob wand",                               perm: "rpxcrime.admin", desc: "Da la varita de selección de cuboides (click-izq esquina 1, click-der esquina 2)." },
            { cmd: "/rob create <id> [dur] [cd] [min] [max] [nombre]", perm: "rpxcrime.admin", desc: "Crea una zona de robo a tienda con la selección actual de la varita; los 5 últimos parámetros son opcionales y caen a robbery.defaults." },
            { cmd: "/rob redefine <id>",                      perm: "rpxcrime.admin", desc: "Redefine solo el área de una zona existente con la selección actual." },
            { cmd: "/rob delete <id>",                        perm: "rpxcrime.admin", desc: "Borra una zona de robo o banco." },
            { cmd: "/rob list",                                perm: "rpxcrime.admin", desc: "Lista todas las zonas configuradas (tienda y banco)." },
            { cmd: "/rob bank create <id> <dur> <cd> <min> <max> [crewMin] [crewMax] [escape] [nombre]", perm: "rpxcrime.admin", desc: "Crea un banco con la selección actual. A diferencia de 'create', duración/cooldown/cash SON obligatorios; solo crew y escape son opcionales." },
            { cmd: "/rob bank set-escape <id>",                perm: "rpxcrime.admin", desc: "Fija la zona de escape del banco con la selección actual de la varita." },
            { cmd: "/rob bank safe add <id>",                  perm: "rpxcrime.admin", desc: "Marca el bloque al que apuntas como caja fuerte de ese banco." },
            { cmd: "/rob bank safe clear <id>",                perm: "rpxcrime.admin", desc: "Borra todas las cajas fuertes de ese banco." },
            { cmd: "/rob bank safe list <id>",                 perm: "rpxcrime.admin", desc: "Lista las coordenadas de las cajas fuertes configuradas." },
            { cmd: "/rob tool add",                            perm: "rpxcrime.admin", desc: "Añade el ítem que tienes en la mano a required-tools (resuelve su ref automáticamente)." },
            { cmd: "/rob tool remove <ref>",                   perm: "rpxcrime.admin", desc: "Quita un ref de required-tools." },
            { cmd: "/rob tool list",                            perm: "rpxcrime.admin", desc: "Lista los refs configurados como herramienta de robo." },
            { cmd: "/rob reload",                               perm: "rpxcrime.admin", desc: "Recarga config.yml, los idiomas y todas las zonas." },
          ]},
          { kind: "callout", callout: { type: "info", text: "/rob (sin subcomando) es la única acción pensada para un jugador normal: no lleva @CommandPermission. Todo lo demás (zonas, varita, herramientas, recarga) exige rpxcrime.admin." } },
        ],
      },
      {
        id: "problems", title: "Problemas frecuentes",
        blocks: [
          { kind: "h3", id: "p1", text: "No encuentro cómo activar/desactivar el trato ilegal" },
          { kind: "p", text: "No es un comando: solo existe como la app 'Dark Calls' de xPhone, oculta por defecto (hay que desbloquearla con el código de dealing.phone.unlock-code desde Ajustes > Usar Código). Sin xPhone instalado, esa funcionalidad no tiene ninguna otra puerta de entrada." },
          { kind: "h3", id: "p2", text: "/rob create pide argumentos que la documentación dice opcionales" },
          { kind: "p", text: "Si tu build es anterior a esta corrección, duration/cooldown/cashMin/cashMax de /rob create eran obligatorios en ACF pese a estar documentados como opcionales. Está arreglado: ahora son @Optional y caen a robbery.defaults.* cuando se omiten, igual que ya hacía /rob bank create con sus propios min-crew/max-crew/escape-seconds." },
          { kind: "h3", id: "p3", text: "Un atraco a banco no arranca con heist.gangs-required" },
          { kind: "p", text: "RPXGangs no está instalado o no está habilitado — es obligatorio para bancos (no para robos a tienda normales). Sin él, ni siquiera se evalúa quién está presente en la zona." },
          { kind: "h3", id: "p4", text: "El robo se completa pero otro plugin no se entera" },
          { kind: "p", text: "Es el Known issue documentado: robbery/ paga con Currency.giveMoney directo, sin disparar ningún evento propio. Si necesitas reaccionar a un robo o atraco completado desde otro plugin, hoy no hay ningún PoliceRPX/Economy listener al que conectarte — habría que añadir un evento primero." },
          { kind: "callout", callout: { type: "tip", text: "Casi todos estos casos dejan un aviso claro en la consola. Revisa el log antes de nada, especialmente al instalar RPXGangs o xPhone después de RPXCrime." } },
        ],
      },
    ],
    prev: { label: "RPX Gangs",     href: "/docs/rpx-gangs" },
    next: { label: "RPX RealState", href: "/docs/rpx-realstate" },
  },

  "rpx-logistics": {
    title: "RPX Logistics",
    category: "RPX Suite",
    version: "1.0",
    badge: "RPX",
    desc: "Empresa de Correos jugable: envíos por formulario sin comandos, buzón personal, reparto a domicilio, modo trabajo libre y pedidos de empresa ligados al mercado de valores de materia prima.",
    toc: [
      { id: "intro",     label: "Introducción" },
      { id: "envios",    label: "Terminal de Correos" },
      { id: "buzon",     label: "Buzón y reparto a domicilio" },
      { id: "libre",     label: "Modo trabajo libre" },
      { id: "empresas",  label: "Pedidos de empresa" },
      { id: "furniture", label: "Mobiliario y /logistics give" },
      { id: "commands",  label: "Comandos" },
      { id: "config",    label: "Configuración" },
    ],
    sections: [
      {
        id: "intro", title: "Introducción",
        blocks: [
          { kind: "p", text: "RPX Logistics convierte el reparto de paquetes en una empresa jugable (Correos). Un recepcionista fichado atiende la terminal y crea envíos para cualquier ciudadano; otros empleados los reparten a domicilio o los dejan en la oficina para que el destinatario los recoja. Cualquier jugador sin empleo puede además trabajar de forma libre repartiendo entre puntos decorativos a cambio de una recompensa." },
          { kind: "callout", callout: { type: "warn", text: "Requiere RPX Core y RPX Economy instalados. El empleo de Correos y su cuenta bancaria de empresa hay que crearlos a mano una vez (ver /logistics setup) antes de que la terminal funcione." } },
          { kind: "ul", items: [
            "Envío por formulario encadenado con carteles (sin comandos): destinatario, emisor, teléfonos, confirmación",
            "Buzón personal colocable por cualquier jugador, atado a su DNI activo",
            "Reparto a domicilio con navegación GPS si el repartidor lleva teléfono (xGPS opcional)",
            "Modo trabajo libre: cualquiera sin empleo puede repartir sueltos entre puntos decorativos",
            "Pedidos de empresa: categoría de reparto separada, conectada al mercado de valores de materia prima de RPX Economy",
          ]},
        ],
      },
      {
        id: "envios", title: "Terminal de Correos",
        blocks: [
          { kind: "p", text: "Un empleado de Correos deposita el ítem a enviar en la terminal y rellena un formulario encadenado de carteles: DNI del destinatario, DNI del emisor, teléfono del emisor (obligatorio) y teléfono del destinatario (opcional). Al confirmar se cobra una tarifa fija de la cuenta bancaria principal del emisor a la cuenta de empresa de Correos." },
          { kind: "callout", callout: { type: "info", text: "El destinatario reclama su paquete en la misma terminal presentando su DNI, identificado automáticamente por su personaje activo — no hace falta pedirlo por comando." } },
          { kind: "callout", callout: { type: "tip", text: "Si el recepcionista se desconecta a mitad del formulario, los ítems ya depositados se le devuelven automáticamente al volver a conectarse." } },
        ],
      },
      {
        id: "buzon", title: "Buzón personal y reparto a domicilio",
        blocks: [
          { kind: "p", text: "Cualquier jugador puede colocar un buzón personal, atado a su ciudadano activo (máximo uno vigente — colocar otro invalida el anterior). Los paquetes dirigidos a un destinatario con buzón entran en la cola de reparto a domicilio, visible para empleados de Correos desde la estantería del almacén y desde la app 'Mis Trabajos' de xPhone." },
          { kind: "ul", items: [
            "El empleado toma un paquete de la estantería (asignación optimista: si dos lo pulsan casi a la vez, solo el primero se lo lleva)",
            "Navegación GPS hacia el buzón del destinatario si el repartidor lleva teléfono con GPS",
            "Entregar es interactuar con el buzón correcto llevando la caja físicamente en la mano",
            "Si el buzón está lleno, el paquete sigue asignado para reintentar más tarde",
          ]},
          { kind: "callout", callout: { type: "warn", text: "La caja de un envío es obligatoria llevarla en la mano — no se puede guardar en el inventario mientras se reparte." } },
        ],
      },
      {
        id: "libre", title: "Modo trabajo libre",
        blocks: [
          { kind: "p", text: "Cualquier jugador, tenga o no empleo, puede interactuar con el almacén público para que se le asigne un reparto sintético (nunca un ítem real) hacia un punto de entrega decorativo aleatorio, con una recompensa también aleatoria dentro de un rango configurable." },
          { kind: "ul", items: [
            "Solo un trabajo libre activo por jugador",
            "Si no tiene ninguna mano libre al empezar, el trabajo se cancela y se avisa",
            "Abandonar un trabajo a medias para coger otro cuesta una multa configurable (dinero destruido, no se transfiere a nadie)",
            "La recompensa se paga directamente a la cuenta bancaria del jugador, nunca desde los fondos de la facción de Correos",
          ]},
          { kind: "callout", callout: { type: "info", text: "Si el jugador lleva un teléfono físico con xGPS instalado, se activa navegación hacia el punto de entrega. Sin teléfono, tendrá que encontrarlo por su cuenta." } },
        ],
      },
      {
        id: "empresas", title: "Pedidos de empresa",
        blocks: [
          { kind: "p", text: "Categoría de reparto separada de los correos normales, pensada para el mercado de valores de materia prima de RPX Economy: cuando una empresa compra materia prima en el mercado, el pedido se genera aquí en vez de como un envío normal." },
          { kind: "ul", items: [
            "Almacén de empresa — 1:1 fijo por empresa, colocable por cualquier empleado (si trabaja en varias a la vez, se elige al colocarlo)",
            "Centro de distribución de empresas — lista los pedidos pendientes de recoger; al recogerlo se materializa una caja sellada con el carrito comprado",
            "El stock del almacén es un ledger infinito sin cofre físico, paginado por producto en su propio menú",
            "La tarifa de reparto se cobra a la empresa compradora junto al resto de la compra, nunca por separado",
          ]},
          { kind: "callout", callout: { type: "tip", text: "Un repartidor puede soltar la caja de un pedido de empresa con Q sin perder la entrega: cualquier otro repartidor que la recoja y la entregue completa el pedido igualmente." } },
        ],
      },
      {
        id: "furniture", title: "Mobiliario y /logistics give",
        blocks: [
          { kind: "p", text: "Los 7 tipos de mobiliario del plugin se entregan con /logistics give. Si el id ya está registrado en un pack de ItemsAdder se entrega ese ítem con su modelo; si no (ItemsAdder no instalado, o el pack todavía no lo incluye), se entrega un cofre vanilla marcado internamente, que coloca el mismo mobiliario igual de bien." },
          { kind: "commands", list: [
            { cmd: "terminal",                      perm: "—", desc: "Terminal de Correos: crea envíos normales." },
            { cmd: "buzon",                          perm: "—", desc: "Buzón personal, atado al ciudadano que lo coloca." },
            { cmd: "almacen",                        perm: "—", desc: "Almacén público del modo trabajo libre." },
            { cmd: "estanteria",                     perm: "—", desc: "Estantería de reparto a domicilio para empleados de Correos." },
            { cmd: "punto_entrega",                  perm: "—", desc: "Punto de entrega decorativo del modo trabajo libre." },
            { cmd: "almacen_empresa",                perm: "—", desc: "Almacén de stock de una empresa (pedidos de mercado)." },
            { cmd: "centro_distribucion_empresas",   perm: "—", desc: "Centro de recogida de pedidos de empresa pendientes." },
          ]},
          { kind: "callout", callout: { type: "warn", text: "Estos 7 valores no son subcomandos de verdad, son el argumento <tipo> de /logistics give — ver la tabla de comandos de abajo para la sintaxis completa." } },
        ],
      },
      {
        id: "commands", title: "Comandos",
        blocks: [
          { kind: "commands", list: [
            { cmd: "/logistics setup <jobId> <nombre>", perm: "rpxlogistics.admin", desc: "Crea el empleo de Correos en RPX Core y su cuenta bancaria de empresa con 1000$ iniciales, si no existen ya." },
            { cmd: "/logistics give <tipo> [jugador]",  perm: "rpxlogistics.admin", desc: "Entrega una unidad del mobiliario indicado (ver tabla de arriba). Sin jugador se la da a quien ejecuta el comando; desde consola es obligatorio indicarlo." },
          ]},
          { kind: "callout", callout: { type: "info", text: "No hay comandos para el día a día de un empleado o de un trabajador libre — todo el flujo (depositar, recoger, repartir, trabajar) se hace por interacción física con el mobiliario y los menús, sin escribir nada en el chat." } },
        ],
      },
      {
        id: "config", title: "Configuración",
        blocks: [
          { kind: "code", block: { lang: "yaml", code: `# config.yml
language: es

job:
  id: correos          # debe coincidir con el empleo creado por /logistics setup

fee:
  shipping: 20.0        # tarifa fija cobrada al emisor por envío normal

free-job:
  reward:
    minimum: 10.0
    maximum: 50.0
  abandon-penalty: 25.0 # multa por abandonar un trabajo libre a medias

box:
  weight-reduction-factor: 0.5   # cuánto reduce el peso real del contenido una caja sellada

company-orders:
  job-id: "correos"     # misma empresa que correos por defecto
  delivery-fee: 15.0     # tarifa por pedido de empresa, cobrada junto al carrito` } },
          { kind: "callout", callout: { type: "tip", text: "company-orders.job-id puede apuntar a una empresa distinta de job.id si en tu servidor quieres dos facciones de logística separadas — por defecto comparten la misma." } },
        ],
      },
    ],
    prev: { label: "RPX SimpleJobs", href: "/docs/rpx-simplejobs" },
    next: { label: "RPXCourt",       href: "/docs/rpxcourt" },
  },

  rpxcourt: {
    title: "RPXCourt",
    category: "RPX Suite",
    version: "1.0",
    badge: "RPX",
    desc: "Sistema judicial y notarial: casos con juez y abogados de ambas partes, contratos con partes configurables, e informes legales — con validación de conflicto de interés en todas las capas.",
    toc: [
      { id: "intro",     label: "Introducción" },
      { id: "install",   label: "Instalación y permisos" },
      { id: "cases",     label: "Casos judiciales (/juicio)" },
      { id: "conflict",  label: "Conflicto de interés" },
      { id: "contracts", label: "Contratos (/contrato)" },
      { id: "reports",   label: "Informes legales (/informe)" },
      { id: "commands",  label: "Comandos y permisos" },
      { id: "problems",  label: "Problemas frecuentes" },
    ],
    sections: [
      {
        id: "intro", title: "Introducción",
        blocks: [
          { kind: "p", text: "RPXCourt implementa el sistema judicial y notarial del servidor: casos con demandante, demandado, un juez y un abogado para cada parte; contratos con partes configurables por plantilla (arrendador/arrendatario, empleador/empleado, socios...); e informes legales redactados por juristas. Todo vive en tres managers independientes (CourtCaseManager, ContractManager, LegalReportManager) sobre SQLite." },
          { kind: "p", text: "Lo que distingue a RPXCourt de un simple sistema de tickets es que valida de verdad quién puede ocupar cada rol: un juez no puede juzgar un caso donde también es parte o abogado, un abogado no puede representar a las dos partes del mismo caso, y un ciudadano o empresa no puede firmar un contrato en dos papeles distintos a la vez. Esa validación vive en los managers, no solo en los menús — así que ni un comando nuevo ni una integración externa pueden saltársela por accidente." },
          { kind: "callout", callout: { type: "info", text: "RPXPolice es el único consumidor externo conocido de RPXCourt: su botón \"Enviar al Tribunal\" (CourtSubmitMenu) llama directamente a CourtCaseManager.createCase sin pasar por el asistente en pantalla, así que depende de que esa validación esté en el manager y no solo en la GUI." } },
        ],
      },
      {
        id: "install", title: "Instalación y permisos",
        blocks: [
          { kind: "ul", items: [
            "Requiere xLib y RPXCore (depend en plugin.yml). Coloca RPXCourt.jar en /plugins/ junto a ambos y reinicia.",
            "Las plantillas de contrato por defecto se extraen a templates/ (6 incluidas: acuerdo general, arrendamiento, compraventa, contrato laboral, préstamo y sociedad). Nunca se sobrescribe lo que ya exista.",
            "El idioma se elige con language en config.yml (es/en incluidos), igual que en el resto del ecosistema.",
          ]},
          { kind: "p", text: "Los permisos de rol NO vienen activados por defecto — un servidor recién instalado no tiene jueces, abogados ni notarios hasta que se los asignes explícitamente:" },
          { kind: "code", block: { lang: "yaml", code: `# plugin.yml — permissions (valores reales, no inventados)
rpxcourt.use:     # default: true  — crear/firmar contratos, abrir casos como demandante
rpxcourt.lawyer:  # default: op    — representar a un ciudadano en un caso judicial
rpxcourt.judge:   # default: op    — tomar casos, dictar resoluciones, cerrarlos
rpxcourt.notary:  # default: op    — oficializar contratos ya firmados
rpxcourt.admin:   # default: op    — recargar plantillas` } },
          { kind: "callout", callout: { type: "tip", text: "Crea rangos de LuckPerms 'abogado', 'juez' y 'notario' con sus permisos respectivos. Un mismo ciudadano puede tener varios a la vez (un juez puede ser también notario), la validación de conflicto de interés es por caso/contrato concreto, no por permiso." } },
        ],
      },
      {
        id: "cases", title: "Casos judiciales (/juicio)",
        blocks: [
          { kind: "p", text: "/juicio (alias /tribunal, permiso rpxcourt.use) abre el menú principal de casos (CourtMainMenu). Un caso tiene demandante, demandado, un juez (vacío hasta que alguien con rpxcourt.judge lo toma) y hasta dos abogados: el del demandante se elige al crear el caso, el de la defensa se asigna después desde el propio caso." },
          { kind: "ul", items: [
            "Estado OPEN — caso creado, sin juez asignado todavía.",
            "Estado IN_PROGRESS — un juez lo ha tomado ('Tomar Caso'), puede dictar resoluciones y cerrarlo.",
            "Estado RESOLVED — cerrado por el juez asignado. Solo él puede cerrarlo, no cualquier otro con rpxcourt.judge.",
          ]},
          { kind: "p", text: "Cualquier parte involucrada (juez, demandante, demandado o sus abogados) puede añadir una NOTA al expediente del caso. Una RESOLUCIÓN (RULING) solo puede añadirla el juez asignado — antes de este endurecimiento, cualquier citizenId podía insertar una entrada en cualquier caso sin comprobar que tuviera algún rol en él." },
          { kind: "callout", callout: { type: "warn", text: "'Representar a la Defensa' solo está disponible mientras el caso no tiene ya un abogado de defensa asignado y no está RESOLVED. El abogado del demandante, si lo hay, se fija al crear el caso y no se puede cambiar después desde la GUI." } },
        ],
      },
      {
        id: "conflict", title: "Conflicto de interés",
        blocks: [
          { kind: "p", text: "Un mismo ciudadano no puede ocupar dos roles enfrentados del mismo caso. CourtCaseManager lo comprueba contra los cinco roles posibles (juez, demandante, demandado, abogado del demandante, abogado del demandado) antes de aceptar cualquier asignación:" },
          { kind: "ul", items: [
            "Un juez no puede tomar un caso donde también es demandante, demandado o abogado de cualquiera de las dos partes.",
            "Un abogado no puede representar a la defensa si ya es el demandante, el demandado, o el abogado del demandante de ese mismo caso.",
            "Al crear el caso, el demandado no puede ser la misma persona que el demandante, ni la misma que el abogado que el demandante ya haya elegido.",
          ]},
          { kind: "callout", callout: { type: "danger", text: "Esta validación vive en el manager, no solo en los botones del menú — createCase/takeCase/assignDefendantLawyer devuelven null/false en silencio si detectan conflicto. El botón 'Enviar al Tribunal' de RPXPolice, que llama aquí directamente sin pasar por el asistente, depende de este null-check: si lo quitas o lo saltas en una integración propia, un policía podría denunciarse a sí mismo y reventar el menú." } },
          { kind: "p", text: "La misma protección existe para contratos: ContractManager.createContract rechaza (devuelve null) un contrato donde dos partes comparten el mismo (tipo, id) — por ejemplo, el mismo ciudadano como Arrendador y Arrendatario del mismo contrato. El asistente en pantalla ya evita elegir dos veces el mismo rol, pero la comprobación real está en el manager por el mismo motivo que en los casos: cualquier caller futuro tiene que pasar por ella." },
        ],
      },
      {
        id: "contracts", title: "Contratos (/contrato)",
        blocks: [
          { kind: "p", text: "/contrato (alias /contratos, permiso rpxcourt.use) abre el asistente de contratos. Cada plantilla define sus propios roles — no son fijos en el plugin, son parte de la plantilla YAML:" },
          { kind: "code", block: { lang: "yaml", code: `# templates/arrendamiento.yml — una de las 6 plantillas incluidas
display-name: "&aContrato de Arrendamiento"
description: "&7Alquiler de un inmueble entre un arrendador y un arrendatario."
roles:
  - "Arrendador"
  - "Arrendatario"
fields:
  - key: "direccion"
    label: "Dirección del inmueble"
    type: STRING
  - key: "monto_mensual"
    label: "Renta mensual (\\$)"
    type: NUMBER
  - key: "duracion_meses"
    label: "Duración del contrato (meses)"
    type: DURATION_MONTHS
body: |
  CONTRATO DE ARRENDAMIENTO
  Entre {{Arrendador}} y {{Arrendatario}} se celebra el presente...` } },
          { kind: "p", text: "Las otras 5 plantillas incluidas son: Acuerdo General (Parte A / Parte B), Compraventa (Vendedor / Comprador), Contrato Laboral (Empleador / Empleado), Préstamo (Prestamista / Prestatario) y Sociedad (Socio A / Socio B). Una parte puede ser un ciudadano o una empresa — si es empresa, quien firma en su nombre es el empleado con el rankLvl más alto en ese Job de RPXCore ('el jefe')." },
          { kind: "ul", items: [
            "El contrato pasa por DRAFT → PENDING_SIGNATURES (en cuanto tiene partes) → SIGNED (todas las partes han firmado) → NOTARIZED (un rpxcourt.notary lo oficializa) → EXPIRED (si tenía duración y venció) o CANCELLED.",
            "Solo se puede cancelar en DRAFT o PENDING_SIGNATURES — un contrato ya firmado o notarizado no se cancela, hay que recurrir al juzgado.",
            "Si la plantilla fija una duración (duration-days), al notarizarlo se calcula expires-at y, al vencer, el contrato pasa a EXPIRED y se avisa por chat a todas las partes (y al creador) que estén online.",
          ]},
          { kind: "callout", callout: { type: "tip", text: "El Archivo Notarial (NotaryMenu) lista todos los contratos NOTARIZED y EXPIRED ordenados por fecha de vencimiento, con los permanentes (sin duración) al final — es la vista de auditoría del notario." } },
        ],
      },
      {
        id: "reports", title: "Informes legales (/informe)",
        blocks: [
          { kind: "p", text: "/informe (alias /informes, /expediente) abre el menú de informes, pero solo si tienes rpxcourt.lawyer, rpxcourt.judge o rpxcourt.notary — rpxcourt.use por sí solo no basta, y ACF no tiene un 'OR' limpio para esto en @CommandPermission, así que la comprobación se hace a mano dentro del comando." },
          { kind: "ul", items: [
            "Un informe tiene autor, título, contenido libre y, opcionalmente, un ciudadano sujeto al que se refiere.",
            "'Mis Informes' lista lo que has redactado tú; también se puede buscar por ciudadano sujeto.",
            "Cualquier informe se puede recibir como libro físico firmado, para entregarlo o archivarlo in-game.",
          ]},
          { kind: "callout", callout: { type: "warn", text: "LegalReportManager es independiente del ciclo de vida de un caso concreto — un informe puede existir sin estar ligado a ningún juicio ni contrato (related_case_id/related_contract_id quedan null). Es la herramienta para dictámenes, peritajes o notas que no necesitan abrir un caso formal." } },
        ],
      },
      {
        id: "commands", title: "Comandos y permisos",
        blocks: [
          { kind: "commands", list: [
            { cmd: "/contrato",             perm: "rpxcourt.use",   desc: "Abre el asistente de contratos (crear, firmar, consultar los tuyos)." },
            { cmd: "/contrato admin reload",perm: "rpxcourt.admin", desc: "Recarga las plantillas de templates/ sin reiniciar." },
            { cmd: "/juicio",               perm: "rpxcourt.use",   desc: "Abre el menú de casos judiciales. Alias: /tribunal." },
            { cmd: "/informe",              perm: "rpxcourt.use",   desc: "Abre informes legales — exige ADEMÁS lawyer, judge o notary. Alias: /informes, /expediente." },
          ]},
          { kind: "callout", callout: { type: "info", text: "rpxcourt.admin solo cubre la recarga de plantillas — no hay comandos admin para crear casos o contratos a mano; todo pasa por los asistentes en pantalla (o por una integración externa como RPXPolice)." } },
        ],
      },
      {
        id: "problems", title: "Problemas frecuentes",
        blocks: [
          { kind: "h3", id: "p1", text: "\"No se pudo abrir el caso\" / \"hay partes repetidas\"" },
          { kind: "p", text: "Es el mensaje de conflicto de interés o de duplicidad de partes funcionando como debe: estás intentando que el mismo ciudadano (o la misma empresa) ocupe dos roles enfrentados. No es un bug — revisa a quién estás asignando como demandado, abogado o parte del contrato." },
          { kind: "h3", id: "p2", text: "Nadie puede ser juez/abogado/notario" },
          { kind: "p", text: "rpxcourt.judge, rpxcourt.lawyer y rpxcourt.notary vienen a op por defecto. Si quieres que ciudadanos normales ejerzan esos roles, dáselos explícitamente por LuckPerms — no hay ningún comando en RPXCourt para concederlos." },
          { kind: "h3", id: "p3", text: "Un informe desaparece de 'Mis Informes' al borrar el caso relacionado" },
          { kind: "p", text: "No debería — LegalReportManager no depende de que el caso o contrato relacionado siga existiendo. Si ves esto, probablemente el informe nunca se guardó (revisa la consola al redactarlo)." },
          { kind: "callout", callout: { type: "tip", text: "El archivo de contratos de un servidor con mucho histórico puede tardar un poco en cargar 'Mis Contratos': ContractManager.getContractsForCitizen hace una consulta por contrato para comprobar implicación. No afecta a servidores con un volumen normal." } },
        ],
      },
    ],
    prev: { label: "RPX Logistics", href: "/docs/rpx-logistics" },
    next: { label: "RPXCrafting",   href: "/docs/rpxcrafting" },
  },

  rpxcrafting: {
    title: "RPXCrafting",
    category: "RPX Suite",
    version: "1.0",
    desc: "Sistema de crafting avanzado con componentes rpx:, stages, fábrica de vehículos (RPXVehicles) y herramientas especiales.",
    toc: [
      { id: "intro",    label: "Introducción" },
      { id: "stages",   label: "Stages de Crafting" },
      { id: "vehicles", label: "RPXVehicles" },
      { id: "commands", label: "Comandos" },
    ],
    sections: [
      {
        id: "intro", title: "Introducción",
        blocks: [
          { kind: "p", text: "RPXCrafting (antes RPXItems) reemplaza el sistema de crafting de Minecraft con recetas avanzadas de múltiples etapas. Los ítems se identifican con el namespace rpx: para distinguirlos de los ítems vanilla." },
          { kind: "callout", callout: { type: "info", text: "Anteriormente conocido como RPXItems. Renombrado a RPXCrafting en v1.0 para reflejar mejor su función." } },
        ],
      },
      {
        id: "stages", title: "Stages de Crafting",
        blocks: [
          { kind: "p", text: "Las recetas avanzadas pueden tener múltiples etapas (stages). Por ejemplo: fundir metal → moldear → templar → ensamblar. Cada stage puede requerir una máquina distinta o herramientas específicas." },
          { kind: "code", block: { lang: "yaml", code: `# Ejemplo de receta con stages
rpx:motor_v8:
  stages:
    - id: fundir
      machine: fundicion
      inputs: [rpx:lingote_acero x4]
      output: rpx:bloque_motor
    - id: ensamblar
      machine: taller_mecanico
      inputs: [rpx:bloque_motor, rpx:pistones x8]
      output: rpx:motor_v8` } },
        ],
      },
      {
        id: "vehicles", title: "RPXVehicles",
        blocks: [
          { kind: "p", text: "RPXCrafting incluye el submódulo RPXVehicles. Los vehículos (coches, motos, etc.) se fabrican como cualquier ítem avanzado y luego se despliegan en el mundo como entidades." },
          { kind: "ul", items: [
            "Vehículos basados en ArmorStand / Display entities",
            "Velocidades y consumo de combustible configurables",
            "Registro de matrículas vinculado a RPX Core (ciudadano propietario)",
            "Soporte para asientos de pasajeros",
          ]},
        ],
      },
      {
        id: "commands", title: "Comandos",
        blocks: [
          { kind: "commands", list: [
            { cmd: "/rpxcraft give <id>",     perm: "rpxcrafting.admin", desc: "Entrega un ítem rpx: al jugador." },
            { cmd: "/rpxcraft list",          perm: "rpxcrafting.admin", desc: "Lista todos los ítems registrados." },
            { cmd: "/rpxcraft reload",        perm: "rpxcrafting.admin", desc: "Recarga las recetas del disco." },
            { cmd: "/vehicle spawn <id>",     perm: "rpxvehicles.admin", desc: "Spawnea un vehículo en tu posición." },
            { cmd: "/vehicle despawn <uuid>", perm: "rpxvehicles.admin", desc: "Elimina un vehículo del mundo." },
          ]},
        ],
      },
    ],
    prev: { label: "RPXCourt",    href: "/docs/rpxcourt" },
    next: { label: "Biblio RPX",  href: "/docs/rpx-biblio" },
  },

  "rpx-police": {
    title: "Police RPX",
    category: "RPX Suite",
    version: "1.0",
    badge: "RPX",
    desc: "PDA policial con base de datos de ciudadanos, multas, confiscación de objetos, celdas, Centralita con refuerzos y divisiones jerárquicas por especialidad.",
    toc: [
      { id: "intro",     label: "Introducción" },
      { id: "install",   label: "Instalación y setup" },
      { id: "duty",      label: "Servicio y Centralita" },
      { id: "pda",       label: "PDA y expediente" },
      { id: "jail",      label: "Celdas y arrestos" },
      { id: "divisions", label: "Divisiones" },
      { id: "commands",  label: "Comandos y permisos" },
      { id: "problems",  label: "Problemas frecuentes" },
    ],
    sections: [
      {
        id: "intro", title: "Introducción",
        blocks: [
          { kind: "p", text: "Police RPX da al cuerpo policial una PDA con base de datos de ciudadanos, un sistema de multas, confiscación de objetos a sospechosos, celdas con liberación automática por tiempo de condena, un canal de avisos entre compañeros (Centralita, con petición de refuerzos) y divisiones jerárquicas por especialidad (Tráfico, etc.) ortogonales al rango base del empleo." },
          { kind: "ul", items: [
            "PDA con 10 módulos: base de datos, expediente, notas, multas, casos, prisiones, almacén de confiscaciones, buscados, unidades activas, registro de acciones.",
            "El estado 'de servicio' se activa fichando en el empleo de policía de RPXCore, no con un comando aparte.",
            "Refuerzos (/policia respaldo) y avisos de Centralita llegan por chat clicable y, si el jugador tiene el mod cliente opcional xMod, también como tarjeta en su HUD.",
            "Esposas, porra, carnet y PDA se entregan como ítems — hay comandos para repartirlos.",
          ]},
          { kind: "callout", callout: { type: "warn", text: "Depend real (plugin.yml): RPXCore y xLib son obligatorios. Softdepend: RPXEconomy (multas), RPXGangs (calor de banda), RPXCourt (botón 'Enviar al Tribunal'), xSecurity. Sin RPXEconomy el botón de multas se desactiva con un aviso en vez de crashear; sin RPXGangs o RPXCourt, esas integraciones simplemente no aparecen." } },
        ],
      },
      {
        id: "install", title: "Instalación y setup",
        blocks: [
          { kind: "ul", items: [
            "Coloca RPXCore, xLib y RPXPolice.jar en /plugins/. RPXEconomy, RPXGangs y RPXCourt son opcionales pero recomendados.",
            "config.yml tiene police-job-id (el id del empleo de policía en RPXCore) y police-account-id (cuenta bancaria del departamento en RPXEconomy).",
            "Ejecuta /policia setup (rpxpolice.admin): crea el empleo si no existe, un escalafón inicial (Cadete/Oficial/Sargento/Comisario) si el empleo no tiene rangos, y la cuenta bancaria del departamento si RPXEconomy está activo. Los tres pasos son idempotentes — no toca nada que ya exista.",
          ]},
          { kind: "callout", callout: { type: "danger", text: "Gotcha real documentado en el CHANGELOG: si la facción de policía se crea a mano desde /rpxjobs admin con un id distinto al de police-job-id en config.yml (por ejemplo 'police' vs 'policia' por defecto), el sistema de servicio no reacciona y nadie recibe la PDA al fichar — y no hay ningún error en consola, la comparación de id simplemente nunca coincide. /policia setup crea el empleo con el id exacto de police-job-id para evitar esto; si ya tienes la facción creada con otro id, cambia police-job-id para que coincida en vez de renombrar la facción." } },
        ],
      },
      {
        id: "duty", title: "Servicio y Centralita",
        blocks: [
          { kind: "p", text: "No hay un comando para entrar/salir de servicio: se dispara automáticamente al fichar (entrar/salir de trabajo) en el empleo configurado en police-job-id, vía el evento de RPXCore EmployeeWorkStatusEvent. Al entrar de servicio recibes la PDA automáticamente si no la tienes ya." },
          { kind: "p", text: "La Centralita (botón 'Central' en la PDA) es un canal de avisos entre oficiales de servicio, independiente de en qué radio de voicemod esté cada uno. Desde ahí: 'Solicitar Refuerzos' avisa a todos los oficiales de servicio, online y no marcados como ocupados, con un botón de chat clicable que fija tu ubicación en el xGPS del receptor (y una tarjeta en el HUD si tiene xMod); y un toggle Disponible/Ocupado para dejar de recibir avisos sin salir de servicio del todo." },
          { kind: "callout", callout: { type: "warn", text: "Arreglado recientemente: el estado 'ocupado' (y el de servicio en general) ya NO se perdía al reiniciar el servidor. Antes era solo un Set en memoria — cualquier oficial marcado como ocupado volvía a aparecer disponible tras cada reinicio aunque siguiera de servicio. Ahora se persiste en BD y se recarga solo para quien de verdad sigue fichado." } },
          { kind: "callout", callout: { type: "tip", text: "Si estás solo en el servidor y quieres ver cómo se ve la tarjeta de aviso en el HUD, usa /policia testnotify (rpxpolice.admin) — /policia respaldo excluye al propio solicitante de sus destinatarios, así que no hay otra forma de probarlo sin un segundo oficial online." } },
        ],
      },
      {
        id: "pda", title: "PDA y expediente",
        blocks: [
          { kind: "p", text: "La PDA se abre con /pda, pero solo si tienes el ítem físico en el inventario — a diferencia de lo que pueda parecer por el nombre del comando, no sustituye al ítem, solo evita tener que sostenerlo en la mano para abrirlo. Si no lo tienes, pide que te lo den con /policia pda." },
          { kind: "p", text: "Desde la base de datos de ciudadanos se busca por nombre y se abre el Expediente (CitizenExpedientMenu): perfil con DNI, deuda total, multas pagadas/pendientes, estado (libre o en prisión con tiempo restante) y si está en busca y captura. Desde ahí:" },
          { kind: "ul", items: [
            "Nueva Multa — abre FineCreationMenu. Requiere RPXEconomy activo; sin él, el botón avisa en vez de intentar nada (antes esto daba un NPE que crasheaba el menú).",
            "Procesar Ingreso en Prisión — JailProcessingMenu, elige celda y minutos de condena.",
            "Registro/Confiscación — abre ConfiscationMenu sobre el inventario del sospechoso. Solo funciona si está online; si no, avisa que está desconectado.",
            "Casos y Multas, Notas Internas — historial y anotaciones visibles solo para policías.",
            "Enviar al Tribunal — solo visible si RPXCourt está activo. Abre un caso judicial contra el ciudadano vía RPXCourt.CourtCaseManager.",
            "Gestión de Buscados — marca o retira de busca y captura, con nivel de peligro (1-5) y motivo.",
          ]},
          { kind: "callout", callout: { type: "tip", text: "Shift + click derecho con la porra sobre un esposado abre ConfiscationMenu directamente en el sitio, sin pasar por la PDA ni el expediente — para registrar sobre la marcha." } },
          { kind: "callout", callout: { type: "warn", text: "ConfiscationMenu bloquea cualquier click/drag/drop del propio inspeccionado mientras el oficial tiene el menú abierto, y revalida el slot contra el inventario real en el momento de confiscar — fix de un bug de duplicación de ítems ya solucionado. Si administras un servidor con una build anterior, actualiza: el bug permitía duplicar objetos durante un registro." } },
        ],
      },
      {
        id: "jail", title: "Celdas y arrestos",
        blocks: [
          { kind: "ul", items: [
            "Sitúate dentro de la celda y ejecuta /policia celda crear <id>. Repite para cada celda.",
            "Define el punto de liberación (único, global para todo el servidor) con /policia celda setliberacion desde la zona de salida.",
            "/policia celda listar muestra todas las celdas registradas y su ubicación.",
          ]},
          { kind: "p", text: "Un preso se libera automáticamente al cumplir su condena (se revisa cada minuto) o manualmente con /policia liberar <id-de-ciudadano>. Ambas rutas funcionan con el ciudadano offline: si no está conectado en el momento de la liberación, no se pierde el aviso — se entrega el teletransporte al punto de liberación y el mensaje en cuanto vuelva a activar ese personaje (no en el simple login, en RPXCore el personaje activo no se restaura solo)." },
          { kind: "callout", callout: { type: "danger", text: "Arreglado recientemente: /policia liberar exigía antes un Player online para liberar, así que era imposible indultar manualmente a un preso que se había desconectado a mitad de condena — justo el caso donde más falta hace el comando. Ahora resuelve directo por citizenId, igual que ya hacía la liberación automática." } },
          { kind: "callout", callout: { type: "info", text: "Al ser el punto de liberación global y no por comisaría, si tienes varias comisarías ponlo en una zona pública neutral — no hay un punto de liberación por celda ni por edificio." } },
        ],
      },
      {
        id: "divisions", title: "Divisiones" ,
        blocks: [
          { kind: "p", text: "Un oficial siempre tiene su rango base en el empleo de policía de RPXCore (Cadete, Oficial...). Las divisiones son un sistema propio de RPXPolice, ortogonal al rango base y que nunca lo sustituye: un oficial puede pertenecer a una o varias divisiones (p. ej. 'Tráfico'), cada una con su propio escalafón de rangos de división (p. ej. 'Capitán de Tráfico')." },
          { kind: "ul", items: [
            "El botón 'Divisiones' en la PDA solo es visible para alto mando — rango con rankLvl por encima de 90 en el empleo de policía.",
            "Desde ahí: crear/eliminar divisiones (borra en cascada sus rangos y membresías), crear/editar/eliminar rangos de cada división (no se puede borrar un rango si algún oficial lo sigue teniendo), y asignar/desasignar miembros con su rango.",
            "Nombres de división y de rango se piden por cartel en el mundo, no por comando — el id se genera automáticamente del nombre, con desambiguación si colisiona.",
          ]},
          { kind: "callout", callout: { type: "info", text: "Todo el sistema de divisiones es GUI, sin comandos propios — es intencional, sigue el mismo patrón sin argumentos de otros editores de rango del ecosistema (RankEditorMenu de RPXCore)." } },
        ],
      },
      {
        id: "commands", title: "Comandos y permisos",
        blocks: [
          { kind: "commands", list: [
            { cmd: "/pda",                         perm: "rpxpolice.pda",   desc: "Abre la PDA. Exige tener el ítem PDA en el inventario." },
            { cmd: "/policia pda",                 perm: "rpxpolice.pda",   desc: "Entrega el ítem PDA. Alias del comando: /police." },
            { cmd: "/policia equipo",               perm: "rpxpolice.pda",   desc: "Entrega esposas y porra." },
            { cmd: "/policia carnet",               perm: "rpxpolice.pda",   desc: "Entrega el carnet/placa policial." },
            { cmd: "/policia respaldo",             perm: "rpxpolice.pda",   desc: "Solicita refuerzos a los oficiales de servicio disponibles." },
            { cmd: "/policia celda crear <id>",     perm: "rpxpolice.admin", desc: "Registra una celda en tu posición actual." },
            { cmd: "/policia celda setliberacion",  perm: "rpxpolice.admin", desc: "Fija el punto de liberación global tras cumplir condena." },
            { cmd: "/policia celda listar",         perm: "rpxpolice.admin", desc: "Lista las celdas registradas y su ubicación." },
            { cmd: "/policia liberar <id>",         perm: "rpxpolice.admin", desc: "Libera manualmente a un preso por id de ciudadano. Funciona offline." },
            { cmd: "/policia almacen establecer",   perm: "rpxpolice.admin", desc: "Fija el cofre físico de almacén de confiscaciones (mirando un cofre/barril)." },
            { cmd: "/policia setup",                perm: "rpxpolice.admin", desc: "Bootstrap idempotente: empleo, escalafón y cuenta bancaria del departamento." },
            { cmd: "/policia testnotify",           perm: "rpxpolice.admin", desc: "Manda una tarjeta HUD de prueba al que ejecuta el comando." },
            { cmd: "/policia recargar",              perm: "rpxpolice.admin", desc: "Recarga crimes.yml, config.yml e idiomas sin reiniciar." },
            { cmd: "/911 <mensaje>",                 perm: "(ninguno)",        desc: "Llama a los servicios de emergencia. Alias: /emergencias. Abierto a cualquier jugador." },
          ]},
        ],
      },
      {
        id: "problems", title: "Problemas frecuentes",
        blocks: [
          { kind: "h3", id: "p1", text: "Nadie recibe la PDA al entrar de servicio" },
          { kind: "p", text: "Casi siempre es el gotcha de police-job-id: el id del empleo en config.yml no coincide EXACTAMENTE con el id real de la facción en RPXCore, y la comparación falla en silencio sin ningún error en consola. Ejecuta /policia setup para que lo cree con el id correcto, o corrige config.yml para que coincida con el id ya existente." },
          { kind: "h3", id: "p2", text: "El botón de multas no hace nada / avisa que no está disponible" },
          { kind: "p", text: "RPXEconomy no está instalado o no está activo. Es el comportamiento esperado desde el fix — antes esto directamente crasheaba el menú con un NPE." },
          { kind: "h3", id: "p3", text: "No aparece el botón 'Enviar al Tribunal'" },
          { kind: "p", text: "Solo se muestra si RPXCourt está instalado y activo. Sin él, el expediente funciona igual pero sin esa integración." },
          { kind: "callout", callout: { type: "tip", text: "Casi todos los fixes recientes del CHANGELOG son de robustez (offline, reinicios, duplicación) — si ves un comportamiento que coincide con uno de ellos en una build antigua, actualizar resuelve el problema sin tocar configuración." } },
        ],
      },
    ],
    prev: { label: "RPX ClockIn", href: "/docs/rpx-clockin" },
    next: { label: "RPX Gangs",   href: "/docs/rpx-gangs" },
  },

  "rpx-gangs": {
    title: "RPX Gangs",
    category: "RPX Suite",
    version: "1.0",
    badge: "RPX",
    desc: "Bandas criminales con territorios WorldGuard, Cofre de Fábrica y Panel de Control por territorio, Asaltos entre bandas, diplomacia (rivales/treguas), calor policial y reputación con decaimiento.",
    toc: [
      { id: "intro",       label: "Introducción" },
      { id: "install",     label: "Instalación" },
      { id: "gangs",       label: "Bandas, rangos e invitaciones" },
      { id: "territories", label: "Territorios y generadores" },
      { id: "assaults",    label: "Asaltos y diplomacia" },
      { id: "heat",        label: "Calor y reputación" },
      { id: "commands",    label: "Comandos completos" },
      { id: "problems",    label: "Problemas frecuentes" },
    ],
    sections: [
      {
        id: "intro", title: "Introducción",
        blocks: [
          { kind: "p", text: "RPXGangs monta el ecosistema criminal del servidor: bandas con rangos propios, territorios asignados sobre regiones de WorldGuard, un Cofre de Fábrica que produce recursos en pasivo y un Panel de Control para mejorarlo, un sistema de Asaltos para arrebatarle un territorio a otra banda, diplomacia entre bandas (rivales y treguas), y dos medidores que suben y bajan solos: el calor policial y la reputación." },
          { kind: "callout", callout: { type: "danger", text: "WorldGuard es dependencia OBLIGATORIA (depend en plugin.yml, junto a RPXCore y xLib), no opcional — el plugin no arranca sin él. softdepend: RPXEconomy (bancos de banda, mejoras de pago), RPXPolice (calor por arrestos/multas), RPXCrime (calor/reputación por tratos ilegales en territorio)." } },
        ],
      },
      {
        id: "install", title: "Instalación",
        blocks: [
          { kind: "ul", items: [
            "Instala WorldGuard, RPXCore, xLib y RPXGangs.jar en /plugins/, en ese orden de dependencia.",
            "Un territorio tiene que existir primero como región de WorldGuard (//sel + /region define <nombre>) antes de poder registrarlo para RPXGangs.",
            "generators.yml define los tipos de generador (items que producen, intervalos) y el coste de cada nivel de mejora — se edita a mano y se recarga con /banda admin generadores reload, sin reiniciar.",
          ]},
          { kind: "p", text: "Las bandas solo las crea un administrador — no hay autoservicio de creación de banda por parte de los jugadores:" },
          { kind: "code", block: { lang: "bash", code: "/banda admin crear <nombre> <tag> <color> <líder>\n# color en formato &, ej: &8\n# el líder debe estar ONLINE con un personaje activo\n# y no puede estar ya en otra banda" } },
        ],
      },
      {
        id: "gangs", title: "Bandas, rangos e invitaciones",
        blocks: [
          { kind: "p", text: "Al crearse, una banda recibe automáticamente 3 rangos: nivel 1 'Jefe' (único, lo tiene el líder, no se puede duplicar ni borrar), nivel 2 'Lugarteniente', nivel 3 'Miembro'. El líder puede crear/renombrar rangos adicionales (nivel ≥ 2, hasta 10 rangos por banda) y asignarlos a sus miembros." },
          { kind: "ul", items: [
            "Invitar (/banda invitar) y expulsar (/banda expulsar) exigen rango ≤ 2 — líder o lugarteniente, no cualquier miembro.",
            "Las invitaciones se notifican por chat con botones clicables 'Aceptar'/'Rechazar' que ejecutan /banda aceptar o /banda rechazar.",
            "El líder no puede usar /banda salir mientras queden otros miembros en la banda — tiene que traspasar el liderazgo o disolverla (admin) primero.",
            "Para expulsar a alguien necesitas rango estrictamente menor que el suyo — no puedes expulsar a quien tiene tu mismo rango o uno superior.",
          ]},
          { kind: "callout", callout: { type: "danger", text: "Bug corregido: /banda rango <jugador> <nivel> comparaba el rango de quien ejecutaba el comando (que ya había pasado la comprobación de líder más arriba, así que siempre coincidía) en vez del rango del OBJETIVO — esa guarda nunca bloqueaba nada en la práctica. El líder podía asignar nivel 1 ('Jefe') a cualquier otro miembro, creando un segundo Jefe con plenos privilegios que además quedaba atrapado sin poder usar /banda salir (ese bloqueo afecta a cualquier rankLevel 1, no solo al líder registrado). Ahora compara contra el objetivo: solo el líder real puede tener nivel 1." } },
        ],
      },
      {
        id: "territories", title: "Territorios y generadores",
        blocks: [
          { kind: "ul", items: [
            "/banda admin territorio registrar <región> — la región debe existir ya en WorldGuard.",
            "/banda admin territorio asignar <región> <banda> — respeta el cupo máximo de territorios de la banda según su reputación (ver sección siguiente); si está en el cupo, avisa el máximo y la reputación actual en vez de asignar.",
            "/banda admin generador tipo <región> <TIPO> — DRUG_LAB, ARMS_FACTORY, CHOP_SHOP o MONEY_LAUNDRY (definidos en generators.yml, con sus propios items e intervalos).",
            "/banda admin generador nivel <región> <1-3> — multiplica la producción del generador.",
            "/banda admin generador cofre <región> — mirando un cofre real, lo vincula como almacén de ese territorio.",
          ]},
          { kind: "p", text: "El Cofre de Fábrica (ítem, /banda admin dar cofre) se coloca físicamente dentro de un territorio ya asignado y queda vinculado como su almacén — un territorio solo puede tener un cofre vinculado. El Panel de Control (ítem, /banda admin dar panel) se coloca igual y abre un menú de mejoras pagadas por el miembro que las compra, de su propio dinero (decisión de diseño, no un bug): velocidad y cantidad de producción, y defensa pasiva contra Asaltos — cada una con 4 niveles, solo se puede subir de uno en uno y el coste sale de generators.yml." },
          { kind: "callout", callout: { type: "danger", text: "Corregido (crítico): antes CUALQUIER jugador, incluso de una banda rival o sin banda, podía saquear el Cofre de Fábrica de cualquier banda y mejorar el Panel de Control de un territorio ajeno con su propio dinero — no había ninguna comprobación de membresía, solo el filtro genérico de empleo de RPXCore (que nunca se configuraba aquí). Ambos ítems ahora comprueban que el personaje activo sea miembro de la banda propietaria del territorio antes de abrir nada. Si administras una build anterior a este fix, actualiza." } },
        ],
      },
      {
        id: "assaults", title: "Asaltos y diplomacia",
        blocks: [
          { kind: "p", text: "Un Asalto es la única forma de arrebatarle un territorio a otra banda. Solo el líder lo inicia, desde el botón 'Asalto' de /banda menu (su icono muestra las cargas disponibles o el tiempo hasta la siguiente). Requiere:" },
          { kind: "ul", items: [
            "Al menos 1 carga disponible — máximo 3 cargas por banda, cada una se regenera 7 días después de usarse (ventana rodante, no todas a la vez).",
            "El territorio no puede estar ya bajo asalto, ni en cooldown de 3 días desde el último ataque sufrido.",
            "No puede haber una tregua activa entre atacante y defensor.",
            "Al menos 3 miembros online de CADA banda (atacante y defensora) en el momento de lanzarlo.",
          ]},
          { kind: "p", text: "Tras lanzarlo hay 5 minutos de gracia (bossbar con cuenta atrás, sin puntuar) y luego 1 hora de combate: los miembros de cada banda presentes dentro de la región WorldGuard (máximo 4 por bando cuentan) suman o restan puntos cada minuto sobre un máximo de 600, con bonus por territorios propios y penalización por el nivel de defensa pasiva del territorio atacado. Si el atacante llega a 600 antes de que acabe la hora, gana; si se acaba el tiempo, gana el defensor (y suma reputación por defensa exitosa)." },
          { kind: "callout", callout: { type: "warn", text: "Ganar el combate no siempre captura el territorio: si el atacante ya está en su cupo máximo de territorios por reputación, gana el combate pero NO se transfiere el territorio, y ninguna de las dos bandas cambia de reputación por ese asalto en concreto (ni es una captura real, ni el defensor 'defendió' de verdad)." } },
          { kind: "h3", id: "diplomacy", text: "Diplomacia: rivales y treguas" },
          { kind: "p", text: "Desde la Tablet Ilegal (/banda admin tablet para repartirla) o el menú de banda, el líder gestiona Diplomacia: marcar/desmarcar bandas como rivales (informativo), y proponer/aceptar/rechazar treguas con otra banda. Una tregua activa bloquea que cualquiera de las dos bandas asalte a la otra mientras dure." },
        ],
      },
      {
        id: "heat", title: "Calor y reputación",
        blocks: [
          { kind: "p", text: "Calor (heatLevel, 0-100) sube con tratos ilegales de OTRAS bandas en tu territorio y con arrestos/multas policiales contra tus miembros (vía RPXPolice, si está instalado), y decae solo con el tiempo: heat-decay-amount (1 por defecto) cada heat-decay-interval ticks (24000 = 20 min)." },
          { kind: "p", text: "Reputación sube por cada ciclo de generador, por ganar un asalto o defenderlo con éxito, y por tratos propios en tu territorio; decae decay-amount (10 por defecto) cada decay-interval-hours (48h por defecto). La reputación determina cuántos territorios puede tener la banda a la vez:" },
          { kind: "code", block: { lang: "yaml", code: `# config.yml — territory-limits (valores reales de la plantilla incluida)
territory-limits:
  tier-1-rep: 99       # 0-99 rep   → máximo 1 territorio
  tier-2-rep: 499      # 100-499    → máximo 2
  tier-3-rep: 999      # 500-999    → máximo 3
  tier-4-rep: 2499     # 1000-2499  → máximo 4
  max-territories: 5   # 2500+      → máximo 5` } },
          { kind: "callout", callout: { type: "tip", text: "Arreglado recientemente: el decaimiento de calor tenía un lost-update — si llegaba un addHeat() (por un trato ilegal) justo entre que el decay calculaba el valor nuevo y lo guardaba, ese incremento se perdía en silencio. Ya recalcula dentro de la misma operación, igual que el decaimiento de reputación." } },
        ],
      },
      {
        id: "commands", title: "Comandos completos",
        blocks: [
          { kind: "commands", list: [
            { cmd: "/banda / /banda menu",                              perm: "rpxgangs.use",   desc: "Menú principal de tu banda (asalto, diplomacia, panel, etc.)." },
            { cmd: "/banda info [banda]",                                perm: "rpxgangs.use",   desc: "Info pública: miembros, territorios, reputación y barra de calor." },
            { cmd: "/banda invitar <id>",                                perm: "rpxgangs.use",   desc: "Invita a un ciudadano. Requiere rango ≤ 2." },
            { cmd: "/banda aceptar",                                     perm: "rpxgangs.use",   desc: "Acepta la invitación pendiente." },
            { cmd: "/banda rechazar",                                    perm: "rpxgangs.use",   desc: "Rechaza la invitación pendiente." },
            { cmd: "/banda salir",                                       perm: "rpxgangs.use",   desc: "Abandona la banda. El líder no puede si quedan más miembros." },
            { cmd: "/banda expulsar <id>",                               perm: "rpxgangs.use",   desc: "Expulsa a un miembro de rango inferior al tuyo. Requiere rango ≤ 2." },
            { cmd: "/banda rango crear <nivel> <nombre>",               perm: "rpxgangs.use",   desc: "Crea/actualiza un rango de tu banda (nivel ≥ 2). Solo líder." },
            { cmd: "/banda rango eliminar <nivel>",                      perm: "rpxgangs.use",   desc: "Elimina un rango (no el nivel 1). Solo líder." },
            { cmd: "/banda rango <id> <nivel>",                         perm: "rpxgangs.use",   desc: "Cambia el rango de un miembro. Solo líder; no puede asignar nivel 1." },
            { cmd: "/banda admin crear <n> <tag> <color> <líder>",     perm: "rpxgangs.admin", desc: "Crea una banda nueva." },
            { cmd: "/banda admin disolver <banda>",                      perm: "rpxgangs.admin", desc: "Disuelve la banda y libera todos sus territorios." },
            { cmd: "/banda admin dar cofre <jugador>",                   perm: "rpxgangs.admin", desc: "Entrega un Cofre de Fábrica." },
            { cmd: "/banda admin dar panel <jugador>",                   perm: "rpxgangs.admin", desc: "Entrega un Panel de Control." },
            { cmd: "/banda admin tablet <jugador>",                      perm: "rpxgangs.admin", desc: "Entrega una Tablet Ilegal." },
            { cmd: "/banda admin fabricas",                              perm: "rpxgangs.admin", desc: "Abre el editor de ítems de generador (generators.yml) en GUI." },
            { cmd: "/banda admin generadores reload",                    perm: "rpxgangs.admin", desc: "Recarga generators.yml sin reiniciar (también desde consola)." },
            { cmd: "/banda admin rango crear <banda> <nivel> <nombre>", perm: "rpxgangs.admin", desc: "Crea/actualiza un rango de cualquier banda." },
            { cmd: "/banda admin rango eliminar <banda> <nivel>",        perm: "rpxgangs.admin", desc: "Elimina un rango de cualquier banda." },
            { cmd: "/banda admin territorio registrar <región>",        perm: "rpxgangs.admin", desc: "Registra una región de WorldGuard como territorio disponible." },
            { cmd: "/banda admin territorio asignar <región> <banda>",  perm: "rpxgangs.admin", desc: "Asigna un territorio a una banda (respeta el cupo por reputación)." },
            { cmd: "/banda admin territorio liberar <región>",           perm: "rpxgangs.admin", desc: "Libera un territorio, quitándoselo a su banda." },
            { cmd: "/banda admin generador tipo <región> <tipo>",        perm: "rpxgangs.admin", desc: "Fija el tipo de generador de un territorio." },
            { cmd: "/banda admin generador nivel <región> <1-3>",        perm: "rpxgangs.admin", desc: "Fija el nivel (producción) del generador." },
            { cmd: "/banda admin generador cofre <región>",              perm: "rpxgangs.admin", desc: "Vincula el cofre al que estás mirando como almacén del territorio." },
          ]},
        ],
      },
      {
        id: "problems", title: "Problemas frecuentes",
        blocks: [
          { kind: "h3", id: "p1", text: "No puedo crear mi propia banda" },
          { kind: "p", text: "Es intencional: solo un administrador puede crear bandas (/banda admin crear). No hay comando de autoservicio para jugadores." },
          { kind: "h3", id: "p2", text: "El botón de Asalto no deja atacar" },
          { kind: "p", text: "Revisa en orden: cargas disponibles (máx. 3, 7 días para regenerar cada una), que el territorio no esté ya bajo asalto ni en cooldown de 3 días, que no haya tregua activa con esa banda, y que ambos bandos tengan 3+ miembros online en ese momento." },
          { kind: "h3", id: "p3", text: "Cualquiera puede abrir el Cofre de Fábrica o el Panel de Control" },
          { kind: "p", text: "Si ves esto, estás en una build anterior al fix de membresía — actualiza RPXGangs. En la versión actual ambos ítems comprueban que el personaje activo sea miembro de la banda propietaria del territorio." },
          { kind: "callout", callout: { type: "info", text: "Documentado por transparencia, no es un bug real: las invitaciones de banda pendientes no tienen TTL y no se limpian solas al desconectarse el invitado ni al disolverse la banda invitante. No es explotable porque el id de banda nunca se reutiliza (AUTOINCREMENT) y aceptar/rechazar una invitación a una banda ya disuelta se maneja correctamente." } },
        ],
      },
    ],
    prev: { label: "Police RPX", href: "/docs/rpx-police" },
    next: { label: "RPX Crime",  href: "/docs/rpx-crime" },
  },

  "rpx-biblio": {
    title: "Biblio RPX",
    category: "RPX Suite",
    version: "1.0",
    badge: "RPX",
    desc: "Biblioteca nacional del servidor: sube libros escritos in-game, organízalos por etiquetas y permite que cualquier ciudadano los lea.",
    toc: [
      { id: "intro",    label: "Introducción" },
      { id: "subir",    label: "Subir un Libro" },
      { id: "leer",     label: "Explorar y Leer" },
      { id: "commands", label: "Comandos" },
    ],
    sections: [
      {
        id: "intro", title: "Introducción",
        blocks: [
          { kind: "p", text: "Biblio RPX permite crear una biblioteca persistente dentro del servidor. Los jugadores con permiso de admin o bibliotecario pueden subir libros escritos in-game; el resto de ciudadanos puede explorar el catálogo y leer cualquier obra guardada." },
          { kind: "ul", items: [
            "Serialización universal de libros escritos via YamlConfiguration + Base64",
            "Metadatos: título, autor, etiquetas y fecha de subida",
            "Exploración por categorías/etiquetas desde un menú GUI",
            "Lectura directa: el libro se abre como libro nativo de Minecraft sin necesitar el ítem",
            "Persistencia en SQLite vía BookRepository",
          ]},
          { kind: "callout", callout: { type: "info", text: "Solo los libros de tipo WRITTEN_BOOK (ya firmados) son válidos. Los libros en blanco o sin firmar no son aceptados." } },
        ],
      },
      {
        id: "subir", title: "Subir un Libro",
        blocks: [
          { kind: "p", text: "Ten el libro firmado en la mano principal y ejecuta /biblio subir. El sistema serializa automáticamente todas las páginas, el título y el autor." },
          { kind: "code", block: { lang: "bash", code: "# Libro en mano, ejecuta:\n/biblio subir\n\n# Con etiquetas separadas por coma:\n/biblio subir historia,leyenda,ciudad" } },
          { kind: "callout", callout: { type: "tip", text: "Usa etiquetas consistentes: 'historia', 'leyenda', 'noticia', 'ficcion', 'derecho'… Ayudan a los lectores a filtrar por temática." } },
        ],
      },
      {
        id: "leer", title: "Explorar y Leer",
        blocks: [
          { kind: "p", text: "Cualquier jugador puede abrir la biblioteca con /biblio. El menú muestra el catálogo organizado por etiquetas. Al seleccionar un libro, el plugin deserializa el contenido Base64 y te lo abre directamente sin necesidad del ítem físico." },
        ],
      },
      {
        id: "commands", title: "Comandos",
        blocks: [
          { kind: "commands", list: [
            { cmd: "/biblio",              perm: "—",                desc: "Abre el menú de la biblioteca." },
            { cmd: "/biblio subir [tags]", perm: "rpx.biblio.admin", desc: "Sube el libro escrito que tienes en mano. Tags separados por coma." },
          ]},
        ],
      },
    ],
    prev: { label: "RPXCrafting", href: "/docs/rpxcrafting" },
    next: { label: "RPX Names",   href: "/docs/rpx-names" },
  },

  "rpx-names": {
    title: "RPX Names",
    category: "RPX Suite",
    version: "1.0",
    badge: "RPX",
    desc: "Identidad IC: nombres In Character sobre la cabeza mediante hologramas, sistema de amigos para ver apodos personalizados en lugar de IDs.",
    toc: [
      { id: "intro",     label: "Introducción" },
      { id: "holograms", label: "Hologramas de Nombre" },
      { id: "friends",   label: "Sistema de Amigos" },
      { id: "commands",  label: "Comandos" },
    ],
    sections: [
      {
        id: "intro", title: "Introducción",
        blocks: [
          { kind: "p", text: "RPX Names gestiona la identidad visual IC de los jugadores. En lugar del nombre de Minecraft sobre la cabeza, los ciudadanos ven el nombre de rol (rolName del Citizen) mediante hologramas TextDisplay. Además, permite guardar apodos personales para cada ciudadano conocido." },
          { kind: "ul", items: [
            "Holograma IC sobre la cabeza con el rolName del personaje activo",
            "Se actualiza automáticamente al cambiar de personaje activo",
            "Sistema de amigos: cada jugador puede asignar un apodo propio a cada ciudadano",
            "Los apodos son privados: solo los ve el jugador que los define",
            "Integración total con CitizenManager de RPXCore",
          ]},
          { kind: "callout", callout: { type: "info", text: "El nick de Minecraft queda oculto durante el juego — solo se muestra el nombre IC. Esto refuerza la inmersión en servidores de roleplay." } },
        ],
      },
      {
        id: "holograms", title: "Hologramas de Nombre",
        blocks: [
          { kind: "p", text: "HologramManager crea y actualiza una entidad TextDisplay por cada jugador online con personaje activo. El texto muestra el Citizen.getRolName() con el formato configurado." },
          { kind: "ul", items: [
            "Se crean al conectarse o al seleccionar personaje activo.",
            "Se actualizan al cambiar de personaje o si el admin edita el rolName.",
            "Se eliminan al desconectarse o al deseleccionar personaje.",
          ]},
          { kind: "callout", callout: { type: "tip", text: "Si un holograma queda desincronizado, el admin puede usar /rpx reload (RPXCore) para forzar una actualización de todos los personajes activos." } },
        ],
      },
      {
        id: "friends", title: "Sistema de Amigos",
        blocks: [
          { kind: "p", text: "El sistema de amigos permite personalizar cómo ves a otros ciudadanos. En lugar del ID numérico, puedes asociarle un apodo que solo tú verás." },
          { kind: "code", block: { lang: "bash", code: "# El ciudadano 482 se llama IC \"Carlos Mendez\"\n/addfriend 482 Carlos\n# Ahora verás \"Carlos\" donde aparecería el ID 482\n\n# Actualizar el apodo\n/editfriend 482 \"Carlos Mendez\"" } },
          { kind: "callout", callout: { type: "info", text: "FriendManager guarda la relación viewer_citizenId → target_citizenId → nickname. Los apodos son completamente privados." } },
        ],
      },
      {
        id: "commands", title: "Comandos",
        blocks: [
          { kind: "commands", list: [
            { cmd: "/addfriend <id> <apodo>",        perm: "—", desc: "Asocia un apodo personal al ciudadano con ese ID." },
            { cmd: "/editfriend <id> <nuevo_apodo>", perm: "—", desc: "Actualiza el apodo de un ciudadano ya guardado." },
          ]},
        ],
      },
    ],
    prev: { label: "Biblio RPX", href: "/docs/rpx-biblio" },
  },
};

/* ─── page ───────────────────────────────────────────────────── */
export default function DocPage({ params }: { params: Promise<{ plugin: string }> }) {
  const { plugin } = use(params);
  const doc = docs[plugin] ?? docs["xlib"];

  const badgeColors: Record<string, string> = {
    Core:       "bg-yellow-400/15 text-yellow-400 border-yellow-400/30",
    Standalone: "bg-blue-400/15   text-blue-400   border-blue-400/30",
    Addon:      "bg-green-400/15  text-green-400  border-green-400/30",
    Ecosystem:  "bg-teal-400/15   text-teal-400   border-teal-400/30",
    Beta:       "bg-orange-400/15 text-orange-400 border-orange-400/30",
    default:    "bg-gray-400/15   text-gray-400   border-gray-400/30",
  };
  const badgeCls = badgeColors[doc.badge ?? "default"] ?? badgeColors.default;

  return (
    <div className="wiki-shell wiki-grid-bg min-h-full">
      <div className="flex animate-wiki max-w-5xl mx-auto w-full">
        {/* ── Article ── */}
        <article className="flex-1 min-w-0 px-8 py-10 max-w-3xl">
          {/* Breadcrumb */}
          <nav className="flex items-center gap-1.5 text-xs text-ink-2 mb-8">
            <Link href="/" className="hover:text-ink transition-colors py-2 -my-2 inline-block">Docs</Link>
            <ChevronRight className="w-3 h-3" />
            <span className="text-ink-2">{doc.category}</span>
            <ChevronRight className="w-3 h-3" />
            <span className="text-ink font-medium">{doc.title}</span>
          </nav>

          {/* Title */}
          <div className="mb-8">
            <div className="flex items-center gap-2 mb-3">
              {doc.badge && (
                <span className={cn("text-[10px] font-bold uppercase tracking-widest px-2 py-0.5 rounded border", badgeCls)}>
                  {doc.badge}
                </span>
              )}
              <span className="text-[10px] font-mono text-ink-2 border border-line-strong px-2 py-0.5 rounded">
                v{doc.version}
              </span>
            </div>
            <h1 className="text-3xl font-extrabold text-ink tracking-tight mb-3">{doc.title}</h1>
            <p className="text-ink-2 text-[15px] leading-relaxed max-w-2xl">{doc.desc}</p>
          </div>

          <hr className="border-line mb-8" />

          {/* Sections */}
          {doc.sections.map((section) => (
            <section key={section.id} id={section.id} className="mb-10 scroll-mt-20">
              <h2 className="text-xl font-bold text-ink mb-5 pb-2.5 border-b border-line">
                {section.title}
              </h2>
              {section.blocks.map((block, i) => renderBlock(block, i))}
            </section>
          ))}

          {/* Prev / Next */}
          {(doc.prev || doc.next) && (
            <>
              <hr className="border-line mt-10 mb-6" />
              <div className="flex justify-between gap-4">
                {doc.prev ? (
                  <Link href={doc.prev.href} className="group flex items-center gap-2 text-sm text-ink-2 hover:text-accent transition-colors">
                    <ChevronRight className="w-4 h-4 rotate-180" />
                    <span><span className="block text-[11px] text-ink-2 uppercase tracking-wider">Anterior</span>{doc.prev.label}</span>
                  </Link>
                ) : <span />}
                {doc.next && (
                  <Link href={doc.next.href} className="group flex items-center gap-2 text-sm text-ink-2 hover:text-accent transition-colors text-right">
                    <span><span className="block text-[11px] text-ink-2 uppercase tracking-wider">Siguiente</span>{doc.next.label}</span>
                    <ChevronRight className="w-4 h-4" />
                  </Link>
                )}
              </div>
            </>
          )}
        </article>

        {/* ── TOC ── */}
        {doc.toc.length > 0 && (
          <aside className="hidden xl:block w-52 shrink-0 py-10 pr-6">
            <div className="sticky top-10">
              <p className="text-[11px] font-bold uppercase tracking-widest text-ink-2 mb-3">En esta página</p>
              <nav className="space-y-0.5">
                {doc.toc.map(entry => (
                  <a
                    key={entry.id}
                    href={`#${entry.id}`}
                    className="block text-sm text-ink-2 hover:text-ink pl-3 py-1 border-l-2 border-transparent hover:border-line-strong transition-all"
                  >
                    {entry.label}
                  </a>
                ))}
              </nav>
            </div>
          </aside>
        )}
      </div>
    </div>
  );
}
