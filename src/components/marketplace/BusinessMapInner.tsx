"use client";

import { useEffect, useMemo, useRef } from "react";
import L from "leaflet";
import type { BusinessSummary } from "@/types/api";

interface BusinessMapInnerProps {
  businesses: BusinessSummary[];
  highlightedId?: string | null;
  center?: [number, number];
  zoom?: number;
  className?: string;
}

const DEFAULT_CENTER: [number, number] = [39.8283, -98.5795];

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function createPinIcon(isHighlighted: boolean, is24x7: boolean) {
  const bg = isHighlighted ? "#F59E0B" : is24x7 ? "#0F766E" : "#134E4A";
  const size = isHighlighted ? 34 : 26;
  const ring = isHighlighted
    ? "box-shadow: 0 0 0 4px rgba(245, 158, 11, 0.35), 0 4px 10px rgba(0,0,0,0.25);"
    : "box-shadow: 0 2px 6px rgba(0,0,0,0.25);";

  return L.divIcon({
    className: "custom-hvac-pin",
    html: `<div style="width:${size}px;height:${size}px;border-radius:9999px;background:${bg};border:2.5px solid #FFFFFF;display:flex;align-items:center;justify-content:center;transition:all 150ms ease;${ring}">
      <div style="width:7px;height:7px;border-radius:9999px;background:#FFFFFF;"></div>
    </div>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    popupAnchor: [0, -size / 2],
  });
}

export default function BusinessMapInner({
  businesses,
  highlightedId,
  center,
  zoom = 4,
  className = "h-full w-full",
}: BusinessMapInnerProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);
  const markersByIdRef = useRef<Map<string, { marker: L.Marker; biz: BusinessSummary }>>(new Map());

  const validBusinesses = useMemo(
    () =>
      businesses.filter(
        (b) =>
          typeof b.lat === "number" &&
          typeof b.lng === "number" &&
          !Number.isNaN(b.lat) &&
          !Number.isNaN(b.lng)
      ),
    [businesses]
  );

  // Initialize Leaflet map safely (immune to React 19 StrictMode double-mount)
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const map = L.map(el, {
      center: center ?? DEFAULT_CENTER,
      zoom: validBusinesses.length > 0 ? 11 : zoom,
      scrollWheelZoom: true,
    });

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    }).addTo(map);

    const layerGroup = L.layerGroup().addTo(map);
    mapRef.current = map;
    markersLayerRef.current = layerGroup;

    return () => {
      map.remove();
      mapRef.current = null;
      markersLayerRef.current = null;
      markersByIdRef.current.clear();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Update markers & viewport when businesses or center change
  useEffect(() => {
    const map = mapRef.current;
    const layer = markersLayerRef.current;
    if (!map || !layer) return;

    layer.clearLayers();
    markersByIdRef.current.clear();

    for (const biz of validBusinesses) {
      const isHighlighted = biz.id === highlightedId;
      const marker = L.marker([biz.lat, biz.lng], {
        icon: createPinIcon(isHighlighted, biz.is_24x7),
        zIndexOffset: isHighlighted ? 500 : 0,
      });

      const badgeHtml = biz.is_24x7
        ? `<span style="display:inline-flex;align-items:center;border-radius:9999px;background:#FEF3C7;padding:2px 8px;font-size:10px;font-weight:600;color:#78350F;">24/7</span>`
        : "";

      const popupHtml = `
        <div style="min-width:200px;font-family:Inter,system-ui,sans-serif;">
          <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:8px;margin-bottom:6px;">
            <strong style="font-size:13px;color:#134E4A;line-height:1.3;">${escapeHtml(biz.name)}</strong>
            ${badgeHtml}
          </div>
          <div style="font-size:12px;color:#44605D;margin-bottom:10px;">
            <span style="font-weight:600;color:#134E4A;">★ ${biz.rating_avg.toFixed(1)}</span>
            (${biz.review_count}) · ${escapeHtml(biz.city)}, ${escapeHtml(biz.state)}
          </div>
          <a href="/business/${encodeURIComponent(biz.slug)}" style="display:block;width:100%;text-align:center;border-radius:8px;background:#0F766E;color:#FFFFFF;padding:6px 12px;font-size:12px;font-weight:600;text-decoration:none;">
            View business →
          </a>
        </div>
      `;

      marker.bindPopup(popupHtml);
      marker.addTo(layer);
      markersByIdRef.current.set(biz.id, { marker, biz });
    }

    if (validBusinesses.length === 1) {
      map.setView([validBusinesses[0].lat, validBusinesses[0].lng], 12, {
        animate: true,
      });
    } else if (validBusinesses.length > 1) {
      const bounds = L.latLngBounds(
        validBusinesses.map((b) => [b.lat, b.lng] as [number, number])
      );
      map.fitBounds(bounds, { padding: [48, 48], maxZoom: 13 });
    } else if (center) {
      map.setView(center, 10, { animate: true });
    }
  }, [validBusinesses, center, highlightedId]);

  // Update pin highlight smoothly without resetting map bounds
  useEffect(() => {
    for (const [id, entry] of markersByIdRef.current.entries()) {
      const isHighlighted = id === highlightedId;
      entry.marker.setIcon(createPinIcon(isHighlighted, entry.biz.is_24x7));
      entry.marker.setZIndexOffset(isHighlighted ? 500 : 0);
    }
  }, [highlightedId]);

  return <div ref={containerRef} className={className} />;
}
