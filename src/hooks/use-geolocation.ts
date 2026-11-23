"use client";

import { useState, useCallback } from "react";

export interface GeolocationState {
  lat: number | null;
  lng: number | null;
  isLocating: boolean;
  error: string | null;
}

export function useGeolocation() {
  const [state, setState] = useState<GeolocationState>({
    lat: null,
    lng: null,
    isLocating: false,
    error: null,
  });

  const locate = useCallback((): Promise<{ lat: number; lng: number } | null> => {
    return new Promise((resolve) => {
      if (typeof navigator === "undefined" || !navigator.geolocation) {
        const msg = "Geolocation is not supported by your browser.";
        setState({ lat: null, lng: null, isLocating: false, error: msg });
        resolve(null);
        return;
      }

      setState((prev) => ({ ...prev, isLocating: true, error: null }));

      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const coords = {
            lat: pos.coords.latitude,
            lng: pos.coords.longitude,
          };
          setState({ ...coords, isLocating: false, error: null });
          resolve(coords);
        },
        (err) => {
          let msg = "Unable to retrieve your location.";
          if (err.code === err.PERMISSION_DENIED) {
            msg = "Location permission denied. Please enter a ZIP code or city.";
          }
          setState({ lat: null, lng: null, isLocating: false, error: msg });
          resolve(null);
        },
        { enableHighAccuracy: false, timeout: 10_000, maximumAge: 60_000 }
      );
    });
  }, []);

  return { ...state, locate };
}
