import { useState } from "react";
import { ImageOff, ImagePlus, LoaderCircle } from "lucide-react";

export function MediaPreview({ url, alt, contain = false }: { url: string | null; alt: string; contain?: boolean }) {
  const [loadedUrl, setLoadedUrl] = useState<string | null>(null);
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const failed = Boolean(url && failedUrl === url);
  const loaded = Boolean(url && loadedUrl === url);
  return <div className="relative flex aspect-video w-full items-center justify-center overflow-hidden rounded-lg bg-muted text-muted-foreground">
    {!url ? <ImagePlus className="size-8" aria-label="Nenhuma imagem cadastrada" /> : failed ? <span role="alert" className="flex flex-col items-center gap-2 px-4 text-center text-sm"><ImageOff className="size-6" />Não foi possível carregar a imagem.</span> : <>
      {!loaded && <LoaderCircle className="absolute size-6 animate-spin motion-reduce:animate-none" aria-label="Carregando imagem" />}
      <img src={url} alt={alt} onLoad={() => setLoadedUrl(url)} onError={() => setFailedUrl(url)} className={`absolute inset-0 h-full w-full ${contain ? "object-contain" : "object-cover"} ${loaded ? "opacity-100" : "opacity-0"}`} />
    </>}
  </div>;
}