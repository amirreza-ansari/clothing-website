"use client";

import { useState } from "react";
import Image from "next/image";
import { ImageOff } from "lucide-react";
import { Skeleton } from "@/components/feedback/Loading";
import { cn } from "@/lib/utils";

export default function ProductImage(props: { src?: string; alt: string; sizes: string; priority?: boolean; zoomed?: boolean }) {
  return <ImageContent key={props.src} {...props} />;
}

function ImageContent({ src, alt, sizes, priority = false, zoomed = false }: { src?: string; alt: string; sizes: string; priority?: boolean; zoomed?: boolean }) {
  const [status, setStatus] = useState<"loading" | "loaded" | "error">("loading");
  const [useOriginal, setUseOriginal] = useState(false);
  if (!src || status === "error") {
    return <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-muted text-muted-foreground"><ImageOff className="size-9" /><span className="text-xs">تصویر در دسترس نیست</span></div>;
  }
  return (
    <>
      {status === "loading" && <Skeleton className="absolute inset-0 rounded-none" />}
      <Image key={useOriginal ? "original" : "optimized"} src={src} alt={alt} fill sizes={sizes} loading={priority ? "eager" : "lazy"} unoptimized={useOriginal}
        onLoad={() => setStatus("loaded")} onError={() => {
          if (useOriginal) {
            setStatus("error");
          } else {
            // Storage can be reachable even when the deployed optimizer rejects it.
            setStatus("loading");
            setUseOriginal(true);
          }
        }}
        className={cn("object-contain transition-[opacity,transform] duration-500 motion-reduce:transition-none", status === "loaded" ? "opacity-100" : "opacity-0", zoomed ? "scale-150" : "group-hover:scale-105")} />
    </>
  );
}
