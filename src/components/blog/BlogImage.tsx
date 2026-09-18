"use client";
/* eslint-disable @next/next/no-img-element -- Content images may use administrator-controlled HTTPS storage hosts. */
import { useState } from "react";
export default function BlogImage({
  src,
  alt,
  className = "",
  eager = false,
}: {
  src: string;
  alt: string;
  className?: string;
  eager?: boolean;
}) {
  const [failed, setFailed] = useState(false);
  return (
    <img
      src={failed || !src ? "/images/hero/laptop-2026.png" : src}
      alt={alt}
      className={className}
      loading={eager ? "eager" : "lazy"}
      onError={() => setFailed(true)}
    />
  );
}
