"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { GeocodeSuggestion, mockGeocode } from "../geocode/mockGeocoder";

type Props = {
  label: string;
  value: string;
  onChange: (v: string) => void;
  onSelect: (s: GeocodeSuggestion) => void;
  error?: string;
  placeholder?: string;
};

function useDebouncedValue<T>(value: T, delayMs: number) {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delayMs);
    return () => clearTimeout(t);
  }, [value, delayMs]);

  return debounced;
}

export default function AddressAutocomplete({
  label,
  value,
  onChange,
  onSelect,
  error,
  placeholder = "Start typing an address…",
}: Props) {
  const debounced = useDebouncedValue(value, 220);
  const [suggestions, setSuggestions] = useState<GeocodeSuggestion[]>([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const borderColor = error ? "#b00020" : "#ccc";

  const query = useMemo(() => (debounced ?? "").trim(), [debounced]);
  const queryReady = query.length >= 3;

  // Keep dropdown open while typing (even if zero results) so the user can see "No matches"
  const showDropdown = open && queryReady;

  useEffect(() => {
    let cancelled = false;

    async function run() {
      if (!queryReady) {
        setSuggestions([]);
        setLoading(false);
        return;
      }

      setLoading(true);

      try {
        // Server-side proxy avoids CORS and is more reliable
        const res = await fetch(`/api/geocode?q=${encodeURIComponent(query)}`, {
          cache: "no-store",
        });

        if (!res.ok) throw new Error("geocode failed");
        const data = await res.json();

        const rows: any[] = Array.isArray(data) ? data : [];
        const parsed: GeocodeSuggestion[] = rows
          .slice(0, 6)
          .map((r) => ({
            id: String(r?.id ?? r?.label ?? Math.random()),
            label: String(r?.label ?? "").trim(),
            lat: typeof r?.lat === "number" ? r.lat : undefined,
            lng: typeof r?.lng === "number" ? r.lng : undefined,
          }))
          .filter((x) => x.label.length > 0);

        if (cancelled) return;

        // If nothing comes back, fall back to mock so demos still feel alive
        if (parsed.length === 0) {
          const fallback = await mockGeocode(query);
          if (cancelled) return;
          setSuggestions(fallback);
        } else {
          setSuggestions(parsed);
        }
      } catch {
        if (cancelled) return;
        const fallback = await mockGeocode(query);
        if (cancelled) return;
        setSuggestions(fallback);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    run();
    return () => {
      cancelled = true;
    };
  }, [query, queryReady]);

  // Close dropdown on outside click
  useEffect(() => {
    function onDocMouseDown(e: MouseEvent) {
      const el = containerRef.current;
      if (!el) return;
      if (!el.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onDocMouseDown);
    return () => document.removeEventListener("mousedown", onDocMouseDown);
  }, []);

  function handleSelect(s: GeocodeSuggestion) {
    onSelect(s);
    setOpen(false);
    requestAnimationFrame(() => inputRef.current?.focus());
  }

  return (
    <div ref={containerRef} style={{ position: "relative" }}>
      <label style={{ display: "block", fontWeight: 600, marginBottom: 6 }}>
        {label} <span style={{ color: "#b00020" }}>*</span>
      </label>

      <input
        ref={inputRef}
        value={value}
        placeholder={placeholder}
        onChange={(e) => {
          onChange(e.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onKeyDown={(e) => {
          if (e.key === "Escape") setOpen(false);
        }}
        style={{
          width: "100%",
          padding: "10px 12px",
          borderRadius: 10,
          border: `1px solid ${borderColor}`,
          outline: "none",
          background: "white",
        }}
      />

      {error ? (
        <div style={{ marginTop: 6, color: "#b00020", fontSize: 13 }}>{error}</div>
      ) : (
        <div style={{ marginTop: 6, minHeight: 18 }} />
      )}

      {showDropdown ? (
        <div
          style={{
            position: "absolute",
            top: "calc(100% - 6px)",
            left: 0,
            right: 0,
            zIndex: 50,
            background: "white",
            border: "1px solid #ddd",
            borderRadius: 12,
            boxShadow: "0 12px 30px rgba(0,0,0,0.12)",
            overflow: "hidden",
          }}
        >
          {loading ? (
            <div style={{ padding: 12, fontSize: 14, color: "#555" }}>
              Searching…
            </div>
          ) : suggestions.length === 0 ? (
            <div style={{ padding: 12, fontSize: 14, color: "#555" }}>
              No matches found.
            </div>
          ) : (
            <div style={{ maxHeight: 240, overflowY: "auto" }}>
              {suggestions.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => handleSelect(s)}
                  style={{
                    width: "100%",
                    textAlign: "left",
                    padding: "10px 12px",
                    background: "white",
                    border: "none",
                    borderBottom: "1px solid #f1f1f1",
                    cursor: "pointer",
                    fontSize: 14,
                  }}
                >
                  <div style={{ fontWeight: 700 }}>{s.label}</div>
                  {typeof s.lat === "number" && typeof s.lng === "number" ? (
                    <div style={{ fontSize: 12, color: "#777" }}>
                      {s.lat.toFixed(5)}, {s.lng.toFixed(5)}
                    </div>
                  ) : null}
                </button>
              ))}
            </div>
          )}
        </div>
      ) : null}
    </div>
  );
}