import * as THREE from "three";
import type { StudioFile } from "@/lib/studio";

type Obj = Record<string, any>;

let renderer: THREE.WebGLRenderer | null = null;
let chain: Promise<unknown> = Promise.resolve();
const SIZE = 160;

const getRenderer = () => {
  if (!renderer) {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = SIZE;
    renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: false, preserveDrawingBuffer: true });
    renderer.setSize(SIZE, SIZE, false);
    renderer.setClearColor(0x000000, 0);
  }
  return renderer;
};

const loadTexture = (url: string) =>
  new Promise<THREE.Texture>((resolve, reject) => new THREE.TextureLoader().load(url, resolve, undefined, reject));

/** Renderiza un modelo de bloque de Minecraft (elements) a PNG con un único contexto WebGL compartido. Se encola: de uno en uno. */
export const renderModelThumb = (model: Obj, textureUrls: Record<string, string>): Promise<string | null> => {
  const job = chain.then(async () => {
    try {
      const scene = new THREE.Scene();
      const group = new THREE.Group();
      const faceKeys = ["east", "west", "up", "down", "south", "north"];
      for (const el of (model.elements || []) as Obj[]) {
        const { from, to, faces = {} } = el;
        const size: [number, number, number] = [(to[0] - from[0]) / 16, (to[1] - from[1]) / 16, (to[2] - from[2]) / 16];
        const mats = await Promise.all(faceKeys.map(async (k) => {
          const face = faces[k];
          const url = face ? textureUrls[String(face.texture).replace("#", "")] : undefined;
          if (!face || !url) return new THREE.MeshBasicMaterial({ transparent: true, opacity: 0 });
          const tex = await loadTexture(url);
          tex.magFilter = THREE.NearestFilter; tex.minFilter = THREE.NearestFilter;
          tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
          tex.colorSpace = THREE.SRGBColorSpace;
          if (face.uv) { tex.repeat.set((face.uv[2] - face.uv[0]) / 16, (face.uv[3] - face.uv[1]) / 16); tex.offset.set(face.uv[0] / 16, 1 - face.uv[3] / 16); }
          return new THREE.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: 0.5 });
        }));
        const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), mats);
        mesh.position.set((from[0] + to[0]) / 32 - 0.5, (from[1] + to[1]) / 32 - 0.5, (from[2] + to[2]) / 32 - 0.5);
        group.add(mesh);
      }
      const box = new THREE.Box3().setFromObject(group);
      const center = box.getCenter(new THREE.Vector3());
      group.position.sub(center);
      scene.add(group);
      const radius = Math.max(0.2, box.getSize(new THREE.Vector3()).length() / 2);
      const cam = new THREE.PerspectiveCamera(35, 1, 0.01, 50);
      const d = radius / Math.tan((35 * Math.PI) / 360) * 1.05;
      cam.position.set(d * 0.62, d * 0.55, d * 0.62);
      cam.lookAt(0, 0, 0);
      const r = getRenderer();
      r.render(scene, cam);
      const png = r.domElement.toDataURL("image/png");
      scene.traverse((o) => { const m = o as THREE.Mesh; if (m.geometry) m.geometry.dispose(); const mm = m.material as THREE.Material | THREE.Material[] | undefined; (Array.isArray(mm) ? mm : mm ? [mm] : []).forEach((x) => { (x as any).map?.dispose(); x.dispose(); }); });
      return png;
    } catch {
      return null;
    }
  });
  chain = job.catch(() => null);
  return job;
};

const cache = new WeakMap<StudioFile, Promise<string | null>>();
const fileIdx = new WeakMap<StudioFile[], Map<string, StudioFile>>();
const idx = (files: StudioFile[]) => {
  let m = fileIdx.get(files);
  if (!m) { m = new Map(); for (const f of files) { const i = f.inferredPath.indexOf("resourcepack/"); if (i >= 0) m.set(f.inferredPath.slice(i + 13), f); } fileIdx.set(files, m); }
  return m;
};

/** Miniatura (dataURL) de "ns:ruta" de modelo: renderiza el 3D si tiene elements; null si no hay modelo con elements. */
export const modelThumb = (mcPath: string | null, rawFiles: StudioFile[], defaultNs = "xfoods"): Promise<string | null> => {
  if (!mcPath) return Promise.resolve(null);
  const [ns, path] = mcPath.includes(":") ? mcPath.split(":") : [defaultNs, mcPath];
  const files = idx(rawFiles);
  const mf = files.get(`${ns}/models/${path}.json`);
  if (!mf) return Promise.resolve(null);
  let p = cache.get(mf);
  if (!p) {
    p = (async () => {
      try {
        const model = JSON.parse(new TextDecoder().decode(mf.content as ArrayBuffer));
        if (!model.elements) return null;
        const urls: Record<string, string> = {};
        for (const [k, t] of Object.entries<any>(model.textures || {})) {
          const [tns, tp] = String(t).includes(":") ? String(t).split(":") : [ns, String(t)];
          const tf = files.get(`${tns}/textures/${tp}.png`);
          if (tf) urls[k] = URL.createObjectURL(new Blob([tf.content as BlobPart]));
        }
        const png = await renderModelThumb(model, urls);
        Object.values(urls).forEach((u) => URL.revokeObjectURL(u));
        return png;
      } catch { return null; }
    })();
    cache.set(mf, p);
  }
  return p;
};
