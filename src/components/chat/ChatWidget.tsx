"use client";

import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

const ChatPanel = dynamic(() => import("./ChatPanel"), { ssr: false });

export default function ChatWidget() {
  const pathname = usePathname();
  const excluded = /^\/(admin|checkout|login|signup|account|dashboard)(\/|$)/.test(pathname);
  const [enabled, setEnabled] = useState(false);
  useEffect(() => {
    if (excluded) return;
    const controller = new AbortController();
    fetch("/api/chat", { cache: "no-store", signal: controller.signal })
      .then(r => r.ok ? r.json() : null)
      .then(data => setEnabled(data?.enabled === true))
      .catch(() => {});
    return () => controller.abort();
  }, [excluded]);
  return enabled && !excluded ? <ChatPanel /> : null;
}
