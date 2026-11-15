"use client";

import { useEffect, useEffectEvent, useId, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import type { BranchLocation } from "@/types/site-content";
import styles from "./branch-location.module.css";

function coordinates(point: L.LatLng): BranchLocation {
  const wrapped = point.wrap();
  return {
    latitude: Number(Math.max(-85, Math.min(85, wrapped.lat)).toFixed(6)),
    longitude: Number(wrapped.lng.toFixed(6)),
  };
}

export default function BranchLocationMap({ label, location, onChange, disabled }: {
  label: string;
  location: BranchLocation | null;
  onChange: (location: BranchLocation) => void;
  disabled: boolean;
}) {
  const container = useRef<HTMLDivElement>(null);
  const controller = useRef<{ map: L.Map; sync: (location: BranchLocation | null, disabled: boolean) => void } | null>(null);
  const [initialLocation] = useState(location);
  const [tileError, setTileError] = useState(false);
  const descriptionId = useId();
  const selectPoint = useEffectEvent((point: L.LatLng) => {
    if (!disabled) onChange(coordinates(point));
  });

  useEffect(() => {
    if (!container.current) return;
    const map = L.map(container.current, { zoomControl: false, scrollWheelZoom: false, worldCopyJump: true })
      .setView(initialLocation ? [initialLocation.latitude, initialLocation.longitude] : [32, 54], initialLocation ? 16 : 5);
    L.control.zoom({ zoomInTitle: "بزرگ‌نمایی", zoomOutTitle: "کوچک‌نمایی" }).addTo(map);
    map.attributionControl.setPrefix(false);
    const tiles = L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      minZoom: 3,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">مشارکت‌کنندگان اوپن‌استریت‌مپ</a>',
    }).addTo(map);
    tiles.on("tileerror", () => setTileError(true));
    const icon = L.divIcon({
      className: styles.marker,
      html: '<svg width="32" height="42" viewBox="0 0 32 42" aria-hidden="true"><path d="M16 40S2 24 2 16a14 14 0 0 1 28 0c0 8-14 24-14 24Z" fill="#0066ff" stroke="white" stroke-width="2"/><circle cx="16" cy="16" r="5" fill="white"/></svg>',
      iconSize: [32, 42],
      iconAnchor: [16, 40],
    });
    let marker: L.Marker | null = null;
    const sync = (point: BranchLocation | null, busy: boolean) => {
      if (!point) {
        marker?.remove();
        marker = null;
      } else {
        const position: L.LatLngTuple = [point.latitude, point.longitude];
        if (!marker) {
          marker = L.marker(position, { icon, draggable: true, title: "نقطه انتخاب‌شده؛ برای تغییر موقعیت بکشید", alt: "موقعیت شعبه" }).addTo(map);
          marker.on("dragend", () => { if (marker) selectPoint(marker.getLatLng()); });
        } else marker.setLatLng(position);
        if (!map.getBounds().contains(position)) map.panTo(position);
        if (busy) marker.dragging?.disable();
        else marker.dragging?.enable();
      }
      for (const handler of [map.dragging, map.touchZoom, map.doubleClickZoom, map.boxZoom, map.keyboard]) {
        if (busy) handler.disable();
        else handler.enable();
      }
    };
    map.on("click", (event: L.LeafletMouseEvent) => selectPoint(event.latlng));
    controller.current = { map, sync };
    const resize = new ResizeObserver(() => map.invalidateSize());
    resize.observe(container.current);
    return () => {
      resize.disconnect();
      controller.current = null;
      map.remove();
    };
  }, [initialLocation]);

  useEffect(() => { controller.current?.sync(location, disabled); }, [location, disabled]);

  return (
    <div className="space-y-3">
      <p id={descriptionId} className="text-xs leading-6 text-muted-foreground">نقشه را جابه‌جا و بزرگ‌نمایی کنید؛ روی محل فروشگاه بزنید یا نشانگر را بکشید. با صفحه‌کلید می‌توانید نقشه را با کلیدهای جهت حرکت دهید و «انتخاب مرکز نقشه» را بزنید.</p>
      <div ref={container} className={styles.map} dir="ltr" role="region" aria-label={`انتخاب موقعیت ${label}`} aria-describedby={descriptionId} data-disabled={disabled} inert={disabled} />
      {tileError && <p role="alert" className="text-xs leading-6 text-destructive">بخشی از نقشه بارگذاری نشد. اتصال اینترنت را بررسی کنید یا نقشه را ببندید و دوباره باز کنید.</p>}
      <div className="flex flex-wrap gap-2">
        <button type="button" className="admin-secondary" disabled={disabled} onClick={() => {
          const map = controller.current?.map;
          if (map) onChange(coordinates(map.getCenter()));
        }}>انتخاب مرکز نقشه</button>
        {location && <button type="button" className="admin-secondary" disabled={disabled} onClick={() => controller.current?.map.setView([location.latitude, location.longitude], 16)}>نمایش نقطه انتخاب‌شده</button>}
      </div>
    </div>
  );
}
