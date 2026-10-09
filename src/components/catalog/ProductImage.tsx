"use client";

import { useState } from "react";
import Image from "next/image";
import { ImageOff } from "lucide-react";
import { Skeleton } from "@/components/feedback/Loading";
import { cn } from "@/lib/utils";

type ProductImageProps = { src?: string; alt: string; sizes: string; priority?: boolean; zoomed?: boolean; compact?: boolean };

export default function ProductImage(props: ProductImageProps) {
  return <ImageContent key={props.src} {...props} />;
}

function ImageContent({ src, alt, sizes, priority = false, zoomed = false, compact = false }: ProductImageProps) {
  const [status, setStatus] = useState<"loading" | "loaded" | "error">("loading");
  const [useOriginal, setUseOriginal] = useState(false);
  if (!src || status === "error") {
    return <div role="img" aria-label={alt ? `${alt}؛ تصویر در دسترس نیست` : "تصویر در دسترس نیست"} className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-muted text-muted-foreground"><ImageOff aria-hidden="true" className={compact ? "size-5" : "size-9"} />{!compact && <span className="text-xs">تصویر در دسترس نیست</span>}</div>;
  }
  return (
    <>
      {status === "loading" && <Skeleton className="absolute inset-0 rounded-none" />}
      <Image key={useOriginal ? "original" : "optimized"} src={src} alt={alt} fill sizes={sizes} loading={priority ? "eager" : "lazy"} fetchPriority={priority ? "high" : "auto"} unoptimized={useOriginal}
        onLoad={() => setStatus("loaded")} onError={() => {
          if (useOriginal) {
            setStatus("error");
          } else {
            // Storage can be reachable even when the deployed optimizer rejects it.
            setStatus("loading");
            setUseOriginal(true);
          }
        }}
        className={cn("object-contain transition-[opacity,transform] duration-500 motion-reduce:transition-none", zoomed ? "scale-150" : "group-hover:scale-105")} />
    </>
  );
}
