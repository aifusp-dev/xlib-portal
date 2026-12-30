"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Package } from "lucide-react";
import { cn } from "@/lib/utils";
import { flatTextureUrl } from "@/lib/foodModels";
import { modelThumb } from "@/lib/modelThumb";
import type { StudioFile } from "@/lib/studio";

/** Imagen de una comida: miniatura 3D renderizada al hacerse visible; si el modelo es plano, su textura. */
export default function FoodThumb({ mcPath, rawFiles, fallback }: { mcPath: string | null; rawFiles: StudioFile[]; fallback?: string }) {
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
           : <div className="flex flex-col items-center gap-0.5"><Package className="w-6 h-6 text-ink-3" />{fallback && <span className="text-[8px] font-mono text-ink-3 max-w-full truncate px-1">{fallback}</span>}</div>}
    </div>
  );
}

