"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { GeocodeSuggestion, mockGeocode } from "../geocode/mockGeocoder";
// import { mapboxGeocode } from "../geocode/mapboxGeocoder";

type Props = {
  label: string;
  value: string;
  onChange: (value: string) => void;
  onSelect: (s: GeocodeSuggestion) => void;
  error?: string;
};

function useDebounced<T>(value: T, delayMs: number): T {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), delayMs);
    return () => clearTimeout(t);
  }, [value, delayMs]);
  return v;
}

export default function AddressAutocomplete({
  label,
  value,
  onChange,
  onSelect,
  error
}: Props) {
  const debounced = useDebounced(value, 180);
  const [open, setOpen] = useState(false);
  const [suggestions, setSuggestions] = useState<GeocodeSuggestion[]>([]);
  const [loading, setLoading] = useState(false);
  const rootRef = useRef<HTMLDivElement | null>(null);

  const hasQuery = useMemo(() => debounced.trim().length >= 3, [debounced]);

  useEffect(() => {
    let alive = true;

    async function run() {
      if (!hasQuery) {
        setSuggestions([]);
        return;
      }

      setLoading(true);
      try {
        // MVP default: mock geocoder so it works out of the box
        const results = await mockGeocode(debounced);

        // Optional: Mapbox
        // const token = process.env.NEXT_PUBLIC_MAPBOX_TOKEN || "";
        // const results = token
        //   ? await mapboxGeocode(debounced, token)
        //   : await mockGeocode(debounced);

        if (alive) setSuggestions(results);
      } finally {
        if (alive) setLoading(false);
      }
    }

    run();
    return () => {
      alive = false;
    };
  }, [debounced, hasQuery]);

  useEffect(() => {
    function onDocClick(e: MouseEvent) {
      if (!rootRef.current) return;
      if (!rootRef.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, []);

  return (
    <div ref={rootRef} style={{ position: "relative" }}>
      <label style={{ display: "block", fontWeight: 600, marginBottom: 6 }}>
        {label} <span style={{ color: "#b00020" }}>*</span>
      </label>

      <input
        value={value}
        onChange={(e) => {
          onChange(e.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        placeholder="Start typing an address..."
        style={{
          width: "100%",
          padding: "10px 12px",
          borderRadius: 10,
          border: `1px solid ${error ? "#b00020" : "#ccc"}`,
          outline: "none"
        }}
      />

      {error ? (
        <div style={{ marginTop: 6, color: "#b00020", fontSize: 13 }}>
          {error}
        </div>
      ) : null}

      {open && (loading || suggestions.length > 0) ? (
        <div
          style={{
            position: "absolute",
            zIndex: 10,
            top: "100%",
            left: 0,
            right: 0,
            marginTop: 8,
            background: "white",
            border: "1px solid #ddd",
            borderRadius: 12,
            boxShadow: "0 8px 24px rgba(0,0,0,0.08)",
            overflow: "hidden"
          }}
        >
          {loading ? (
            <div style={{ padding: 12, fontSize: 14, color: "#555" }}>
              Searching…
            </div>
          ) : null}

          {!loading &&
            suggestions.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => {
                  onSelect(s);
                  setOpen(false);
                }}
                style={{
                  width: "100%",
                  textAlign: "left",
                  padding: 12,
                  border: "none",
                  background: "white",
                  cursor: "pointer"
                }}
              >
                <div style={{ fontSize: 14 }}>{s.label}</div>
              </button>
            ))}

          {!loading && suggestions.length === 0 ? (
            <div style={{ padding: 12, fontSize: 14, color: "#555" }}>
              No results.
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
