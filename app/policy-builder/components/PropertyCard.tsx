"use client";

import { useMemo, useState } from "react";
import AddressAutocomplete from "./AddressAutocomplete";
import BuildingRow from "./BuildingRow";
import StatusTag from "./StatusTag";
import { formatCurrency } from "../format";
import { evaluateEligibility, isBOPEligibleForClass } from "../rules";
import { CoverageType, EligibilityResult, PropertyInput, FireProtectionProxy } from "../types";
import BOPQuestionsModule from "../modules/BOPQuestionsModule";
import POBOPQuestionsModule from "../modules/POBOPQuestionsModule";
import CPQuestionsModule from "../modules/CPQuestionsModule";
import { OCCUPANCY_OPTIONS } from "../config/occupancyOptions";

function requiredError(condition: boolean, message: string): string | undefined {
  return condition ? undefined : message;
}

export function computePropertyTIV(p: PropertyInput): number {
  return p.buildings.reduce(
    (sum, b) => sum + (b.buildingLimit ?? 0) + (b.bppLimit ?? 0),
    0
  );
}

function makeId(prefix: string) {
  return globalThis.crypto && "randomUUID" in globalThis.crypto
    ? `${prefix}_${(globalThis.crypto as any).randomUUID()}`
    : `${prefix}_${Date.now()}_${Math.random().toString(16).slice(2)}`;
}

function parseManualIso(input: string): number | null {
  const trimmed = input.trim();
  if (!trimmed) return null;
  const n = Number(trimmed);
  if (!Number.isFinite(n)) return null;
  const int = Math.round(n);
  if (int < 1 || int > 10) return null;
  return int;
}

export default function PropertyCard({
  property,
  index,
  coverageType,
  onUpdateProperty,
  onRemoveProperty,
  onCopyProperty,
  minOneProperty,
}: {
  property: PropertyInput;
  index: number;
  coverageType: CoverageType | "";
  onUpdateProperty: (patch: Partial<PropertyInput>) => void;
  onRemoveProperty: () => void;
  onCopyProperty: () => void;
  minOneProperty?: boolean;
}) {
  const propertyTIV = useMemo(() => computePropertyTIV(property), [property]);
  const [isoManualInput, setIsoManualInput] = useState<string>(
    property.isoPpcManual != null ? String(property.isoPpcManual) : ""
  );
  const [fpLoading, setFpLoading] = useState(false);

  const bopEligibleForClass = useMemo(() => {
    if (!property.occupancyClass) return false;
    return isBOPEligibleForClass(property.occupancyClass);
  }, [property.occupancyClass]);

  const propertyComplete = useMemo(() => {
    const buildingsComplete =
      property.buildings.length > 0 &&
      property.buildings.every(
        (b) => b.buildingLimit !== null && b.bppLimit !== null
      );

    return (
      coverageType !== "" &&
      property.addressSelected &&
      property.occupancyClass.trim().length > 0 &&
      buildingsComplete
    );
  }, [
    coverageType,
    property.addressSelected,
    property.occupancyClass,
    property.buildings,
  ]);

  const eligibility: EligibilityResult | null = useMemo(() => {
    if (!propertyComplete) return null;

    return evaluateEligibility({
      coverageType: coverageType as CoverageType,
      totalLimits: propertyTIV,
      bopEligibleForClass,
    });
  }, [propertyComplete, coverageType, propertyTIV, bopEligibleForClass]);

  const errors = useMemo(() => {
    const buildingErrors: Record<
      string,
      { buildingLimit?: string; bppLimit?: string }
    > = {};

    for (const b of property.buildings) {
      buildingErrors[b.id] = {
        buildingLimit: requiredError(
          b.buildingLimit !== null,
          "Building Limit is required."
        ),
        bppLimit: requiredError(b.bppLimit !== null, "BPP Limit is required."),
      };
    }

    return {
      address: requiredError(
        property.addressSelected,
        "Select an address from suggestions."
      ),
      occupancyClass: requiredError(
        !!property.occupancyClass,
        "Occupancy Class is required."
      ),
      buildings: buildingErrors,
    };
  }, [property]);

  function updateBuilding(buildingId: string, patch: any) {
    onUpdateProperty({
      buildings: property.buildings.map((b) =>
        b.id === buildingId ? { ...b, ...patch } : b
      ),
    });
  }

  function removeBuilding(buildingId: string) {
    if (property.buildings.length <= 1) return;
    onUpdateProperty({
      buildings: property.buildings.filter((b) => b.id !== buildingId),
    });
  }

  function addBuilding() {
    const id = makeId("b");
    onUpdateProperty({
      buildings: [
        ...property.buildings,
        { id, buildingLimit: null, bppLimit: null },
      ],
    });
  }

  async function hydrateFireProtection(lat?: number, lng?: number) {
    if (typeof lat !== "number" || typeof lng !== "number") {
      // No coordinates available; clear auto fields
      onUpdateProperty({
        fireProtection: undefined,
        isoPpcEstimated: null,
      });
      return;
    }

    setFpLoading(true);
    try {
      const res = await fetch(`/api/fire-protection?lat=${lat}&lng=${lng}`, { cache: "no-store" });
      if (!res.ok) throw new Error("fire-protection failed");
      const data = (await res.json()) as FireProtectionProxy;

      onUpdateProperty({
        fireProtection: data,
        isoPpcEstimated: data?.estimatedIsoPpc ?? null,
      });
    } catch {
      onUpdateProperty({
        fireProtection: undefined,
        isoPpcEstimated: null,
      });
    } finally {
      setFpLoading(false);
    }
  }

  const isoUsed = property.isoPpcManual != null ? property.isoPpcManual : property.isoPpcEstimated;

  const helperLineStyle: React.CSSProperties = {
    minHeight: 18,
    marginTop: 6,
    fontSize: 13,
    lineHeight: "18px",
  };

  return (
    <section
      style={{
        padding: 18,
        border: "1px solid #e5e5e5",
        borderRadius: 16,
        background: "white",
        display: "grid",
        gap: 14,
      }}
    >
      {/* Header */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          gap: 12,
          flexWrap: "wrap",
        }}
      >
        <div>
          <div style={{ fontSize: 16, fontWeight: 900 }}>
            Property {index + 1}
          </div>
          <div style={{ fontSize: 13, color: "#555" }}>
            Add buildings to represent multi-structure locations.
          </div>
        </div>

        <div
          style={{
            display: "flex",
            gap: 10,
            alignItems: "center",
            flexWrap: "wrap",
          }}
        >
          <div title="Property eligibility">
            <StatusTag result={eligibility} />
          </div>

          <button
            type="button"
            onClick={onCopyProperty}
            style={{
              padding: "8px 10px",
              borderRadius: 12,
              border: "1px solid #ddd",
              background: "white",
              cursor: "pointer",
              fontWeight: 800,
            }}
          >
            Copy property
          </button>

          <button
            type="button"
            onClick={onRemoveProperty}
            disabled={!!minOneProperty}
            style={{
              padding: "8px 10px",
              borderRadius: 12,
              border: "1px solid #ddd",
              background: minOneProperty ? "#f2f2f2" : "white",
              cursor: minOneProperty ? "not-allowed" : "pointer",
              fontWeight: 800,
            }}
            title={minOneProperty ? "At least one property is required" : "Remove property"}
          >
            Remove property
          </button>
        </div>
      </div>

      {/* Address */}
      <AddressAutocomplete
        label="Property Address"
        value={property.addressText}
        onChange={(v) =>
          onUpdateProperty({
            addressText: v,
            addressSelected: false,
            addressStructured: undefined,
            fireProtection: undefined,
            isoPpcEstimated: null,
          })
        }
        onSelect={(s) => {
          onUpdateProperty({
            addressText: s.label,
            addressSelected: true,
            addressStructured: {
              label: s.label,
              lat: s.lat,
              lng: s.lng,
            },
          });
          hydrateFireProtection(s.lat, s.lng);
        }}
        error={errors.address}
      />

      {/* Row: Occupancy + TIV — matched heights & stable layout */}
      <div
        style={{
          display: "flex",
          gap: 14,
          alignItems: "flex-start",
          flexWrap: "wrap",
        }}
      >
        {/* Occupancy */}
        <div style={{ flex: "1 1 420px" }}>
          <label style={{ display: "block", fontWeight: 600, marginBottom: 6 }}>
            Occupancy Class <span style={{ color: "#b00020" }}>*</span>
          </label>

          <select
            value={property.occupancyClass}
            onChange={(e) => onUpdateProperty({ occupancyClass: e.target.value })}
            style={{
              width: "100%",
              padding: "10px 12px",
              borderRadius: 10,
              border: `1px solid ${errors.occupancyClass ? "#b00020" : "#ccc"}`,
              outline: "none",
              background: "white",
            }}
          >
            <option value="" disabled>
              Select occupancy class…
            </option>
            {OCCUPANCY_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>

          {/* Reserved helper line (prevents height jump) */}
          <div
            style={{
              ...helperLineStyle,
              color: errors.occupancyClass ? "#b00020" : "transparent",
            }}
          >
            {errors.occupancyClass ?? "placeholder"}
          </div>
        </div>

        {/* Property TIV (styled like a disabled input) */}
        <div style={{ flex: "1 1 280px" }}>
          <label style={{ display: "block", fontWeight: 600, marginBottom: 6 }}>
            Property TIV
          </label>

          <div
            style={{
              width: "100%",
              padding: "10px 12px",
              borderRadius: 10,
              border: "1px solid #eee",
              background: "#fafafa",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              gap: 10,
            }}
          >
            <div style={{ fontWeight: 900 }}>Total</div>
            <div style={{ fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace" }}>
              {formatCurrency(propertyTIV)}
            </div>
          </div>

          <div style={{ ...helperLineStyle, color: "transparent" }}>placeholder</div>
        </div>
      </div>

      {/* NEW: ISO / Fire Protection section (demo realism) */}
      <div
        style={{
          padding: 14,
          borderRadius: 14,
          border: "1px solid #eee",
          background: "#fafafa",
          display: "grid",
          gap: 10,
        }}
      >
        <div style={{ fontSize: 14, fontWeight: 900 }}>
          Fire Protection & ISO/PPC (Demo)
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 12 }}>
          <div style={{ padding: 12, borderRadius: 12, border: "1px solid #eee", background: "white" }}>
            <div style={{ fontWeight: 900, marginBottom: 6 }}>Nearest Fire Station</div>
            <div style={{ fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace" }}>
              {fpLoading
                ? "Loading…"
                : property.fireProtection?.nearestFireStationMiles != null
                  ? `${property.fireProtection.nearestFireStationMiles} mi`
                  : "—"}
            </div>
          </div>

          <div style={{ padding: 12, borderRadius: 12, border: "1px solid #eee", background: "white" }}>
            <div style={{ fontWeight: 900, marginBottom: 6 }}>Stations within 2 mi</div>
            <div style={{ fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace" }}>
              {fpLoading ? "Loading…" : (property.fireProtection?.stationsWithin2Miles ?? 0)}
            </div>
          </div>

          <div style={{ padding: 12, borderRadius: 12, border: "1px solid #eee", background: "white" }}>
            <div style={{ fontWeight: 900, marginBottom: 6 }}>Proxy Tier</div>
            <div style={{ fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace" }}>
              {fpLoading ? "Loading…" : (property.fireProtection?.proxyTier ?? "—")}
            </div>
          </div>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 12 }}>
          <div style={{ padding: 12, borderRadius: 12, border: "1px solid #eee", background: "white" }}>
            <div style={{ fontWeight: 900, marginBottom: 6 }}>ISO/PPC (Estimated)</div>
            <div style={{ fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace" }}>
              {fpLoading
                ? "Loading…"
                : property.isoPpcEstimated != null
                  ? property.isoPpcEstimated
                  : "—"}
            </div>
            <div style={{ marginTop: 6, fontSize: 12, color: "#666" }}>
              Not official ISO/Verisk PPC.
            </div>
          </div>

          <div style={{ padding: 12, borderRadius: 12, border: "1px solid #eee", background: "white" }}>
            <div style={{ fontWeight: 900, marginBottom: 6 }}>ISO/PPC (Manual Override)</div>

            <input
              value={isoManualInput}
              onChange={(e) => {
                const v = e.target.value;
                setIsoManualInput(v);

                const parsed = parseManualIso(v);
                // If empty -> clear override
                if (v.trim() === "") {
                  onUpdateProperty({ isoPpcManual: null });
                } else {
                  // Only write valid values 1–10; ignore invalid text until corrected
                  if (parsed !== null) onUpdateProperty({ isoPpcManual: parsed });
                }
              }}
              placeholder="1–10 (optional)"
              inputMode="numeric"
              style={{
                width: "100%",
                padding: "10px 12px",
                borderRadius: 10,
                border: "1px solid #ccc",
                outline: "none",
              }}
            />

            <div style={{ marginTop: 6, fontSize: 12, color: "#666" }}>
              Leave blank to use Estimated.
            </div>
          </div>

          <div style={{ padding: 12, borderRadius: 12, border: "1px solid #eee", background: "white" }}>
            <div style={{ fontWeight: 900, marginBottom: 6 }}>ISO/PPC (Used)</div>
            <div style={{ fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace" }}>
              {isoUsed != null ? isoUsed : "—"}
            </div>
            <div style={{ marginTop: 6, fontSize: 12, color: "#666" }}>
              Manual overrides Estimated.
            </div>
          </div>
        </div>
      </div>

      {/* Buildings */}
      <div style={{ display: "grid", gap: 10 }}>
        <div style={{ display: "flex", justifyContent: "space-between", gap: 10, flexWrap: "wrap" }}>
          <div style={{ fontSize: 14, fontWeight: 900 }}>Buildings</div>
          <button
            type="button"
            onClick={addBuilding}
            style={{
              padding: "8px 10px",
              borderRadius: 12,
              border: "1px solid #ddd",
              background: "white",
              cursor: "pointer",
              fontWeight: 800,
            }}
          >
            Add building
          </button>
        </div>

        {property.buildings.map((b, i) => (
          <BuildingRow
            key={b.id}
            building={b}
            index={i}
            onUpdate={(patch) => updateBuilding(b.id, patch)}
            onRemove={() => removeBuilding(b.id)}
            disableRemove={property.buildings.length <= 1}
            errors={errors.buildings[b.id]}
          />
        ))}
      </div>

      {/* Eligibility + modules */}
      <div
        style={{
          paddingTop: 6,
          borderTop: "1px solid #eee",
          display: "grid",
          gap: 10,
        }}
      >
        <div style={{ fontSize: 14, fontWeight: 900 }}>
          Eligibility & Required Questions
        </div>

        {!propertyComplete ? (
          <div style={{ color: "#555", fontSize: 14 }}>
            Complete required fields to see eligibility for this property.
          </div>
        ) : eligibility?.status === "INELIGIBLE" ? (
          <div style={{ display: "grid", gap: 8 }}>
            <div style={{ color: "#8a0000", fontWeight: 900 }}>Ineligible</div>
            <div style={{ color: "#555", fontSize: 14 }}>
              {eligibility.reasons?.[0] ?? "Ineligible based on current rules."}
            </div>
          </div>
        ) : (
          <div style={{ display: "grid", gap: 12 }}>
            {eligibility?.displayModules.includes("BOP_QUESTIONS") ? <BOPQuestionsModule /> : null}
            {eligibility?.displayModules.includes("POBOP_QUESTIONS") ? <POBOPQuestionsModule /> : null}
            {eligibility?.displayModules.includes("CP_QUESTIONS") ? <CPQuestionsModule /> : null}

            <details style={{ marginTop: 6 }}>
              <summary style={{ cursor: "pointer", color: "#444" }}>
                Debug reasons
              </summary>
              <pre style={{ whiteSpace: "pre-wrap", fontSize: 13, color: "#555" }}>
                {JSON.stringify(eligibility, null, 2)}
              </pre>
            </details>
          </div>
        )}
      </div>
    </section>
  );
}