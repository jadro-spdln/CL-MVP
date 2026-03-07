"use client";

import { useMemo, useState } from "react";
import StatusTag from "./components/StatusTag";
import PropertyCard, { computePropertyTIV } from "./components/PropertyCard";
import { formatCurrency } from "./format";
import { evaluateEligibility, isBOPEligibleForClass } from "./rules";
import { CoverageType, EligibilityResult, PolicyInput, PropertyInput } from "./types";

function makeId(prefix: string) {
  return globalThis.crypto && "randomUUID" in globalThis.crypto
    ? `${prefix}_${(globalThis.crypto as any).randomUUID()}`
    : `${prefix}_${Date.now()}_${Math.random().toString(16).slice(2)}`;
}

function newEmptyProperty(): PropertyInput {
  return {
    id: makeId("p"),
    addressSelected: false,
    addressText: "",
    occupancyClass: "",
    buildings: [{ id: makeId("b"), buildingLimit: null, bppLimit: null }],
  };
}

function PolicyStatusPill({ label }: { label: string }) {
  const kind =
    label.startsWith("Eligible:") ? "eligible" :
    label === "Mixed" ? "mixed" :
    label === "Ineligible" ? "ineligible" :
    "pending";

  const styles =
    kind === "eligible"
      ? { bg: "#e7f7ec", border: "#bfe6c8", color: "#0b5f2a" }
      : kind === "mixed"
        ? { bg: "#fff6d6", border: "#ffe29a", color: "#7a5a00" }
        : kind === "ineligible"
          ? { bg: "#ffe5e5", border: "#ffb3b3", color: "#8a0000" }
          : { bg: "#eee", border: "#ddd", color: "#444" };

  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        padding: "6px 10px",
        borderRadius: 999,
        border: `1px solid ${styles.border}`,
        background: styles.bg,
        color: styles.color,
        fontSize: 13,
        fontWeight: 900,
      }}
    >
      {label}
    </span>
  );
}

export default function PolicyBuilder() {
  const [policy, setPolicy] = useState<PolicyInput>({
    coverageType: "",
    properties: [newEmptyProperty()],
  });

  const policyTIV = useMemo(() => {
    return policy.properties.reduce((sum, p) => sum + computePropertyTIV(p), 0);
  }, [policy.properties]);

  const buildingCount = useMemo(() => {
    return policy.properties.reduce((sum, p) => sum + p.buildings.length, 0);
  }, [policy.properties]);

  const propertyCompleteness = useMemo(() => {
    return policy.properties.map((p) => {
      const buildingsComplete =
        p.buildings.length > 0 &&
        p.buildings.every((b) => b.buildingLimit !== null && b.bppLimit !== null);

      const complete =
        policy.coverageType !== "" &&
        p.addressSelected &&
        p.occupancyClass.trim().length > 0 &&
        buildingsComplete;

      return { propertyId: p.id, complete };
    });
  }, [policy.coverageType, policy.properties]);

  // For "mixed" policy summary: compute eligibility per property (only when complete)
  const eligibilityByProperty = useMemo(() => {
    const map = new Map<string, EligibilityResult | null>();

    for (const p of policy.properties) {
      const complete = propertyCompleteness.find((x) => x.propertyId === p.id)?.complete ?? false;
      if (!complete || policy.coverageType === "") {
        map.set(p.id, null);
        continue;
      }

      const tiv = computePropertyTIV(p);
      const bopEligibleForClass = isBOPEligibleForClass(p.occupancyClass);

      map.set(
        p.id,
        evaluateEligibility({
          coverageType: policy.coverageType as CoverageType,
          totalLimits: tiv,
          bopEligibleForClass,
        })
      );
    }

    return map;
  }, [policy.coverageType, policy.properties, propertyCompleteness]);

  const policySummaryLabel = useMemo(() => {
    const results = policy.properties.map((p) => eligibilityByProperty.get(p.id) ?? null);

    const anyPending = results.some((r) => r === null);
    if (policy.coverageType === "" || anyPending) return "Pending";

    const eligible = results.filter((r) => r?.status === "ELIGIBLE") as EligibilityResult[];
    const ineligible = results.filter((r) => r?.status === "INELIGIBLE") as EligibilityResult[];

    if (eligible.length === 0 && ineligible.length > 0) return "Ineligible";
    if (eligible.length > 0 && ineligible.length > 0) return "Mixed";

    // All eligible — if products differ across properties, still "Mixed"
    const productSignatures = new Set(
      eligible.map((r) => r.eligibleProducts.slice().sort().join("+"))
    );
    if (productSignatures.size > 1) return "Mixed";

    const only = eligible[0]?.eligibleProducts.join(" + ") ?? "";
    return only ? `Eligible: ${only}` : "Eligible";
  }, [policy.coverageType, policy.properties, eligibilityByProperty]);

  function updateProperty(propertyId: string, patch: Partial<PropertyInput>) {
    setPolicy((prev) => ({
      ...prev,
      properties: prev.properties.map((p) => (p.id === propertyId ? { ...p, ...patch } : p)),
    }));
  }

  function addProperty() {
    setPolicy((prev) => ({
      ...prev,
      properties: [...prev.properties, newEmptyProperty()],
    }));
  }

  function removeProperty(propertyId: string) {
    setPolicy((prev) => {
      if (prev.properties.length <= 1) return prev;
      return { ...prev, properties: prev.properties.filter((p) => p.id !== propertyId) };
    });
  }

  function copyProperty(propertyId: string) {
    setPolicy((prev) => {
      const original = prev.properties.find((p) => p.id === propertyId);
      if (!original) return prev;

      const copied: PropertyInput = {
        ...original,
        id: makeId("p"),
        // Copying address/occupancy is useful; buildings copied too
        buildings: original.buildings.map((b) => ({
          ...b,
          id: makeId("b"),
        })),
      };

      // Insert copy right after original
      const idx = prev.properties.findIndex((p) => p.id === propertyId);
      const next = prev.properties.slice();
      next.splice(idx + 1, 0, copied);

      return { ...prev, properties: next };
    });
  }

  const coverageTypeError =
    policy.coverageType === "" ? "Coverage Type is required." : undefined;

  return (
    <div style={{ display: "grid", gap: 18 }}>
      {/* Policy Summary */}
      <section
        style={{
          padding: 18,
          border: "1px solid #e5e5e5",
          borderRadius: 16,
          background: "white",
          display: "grid",
          gap: 12,
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
          <div>
            <div style={{ fontSize: 16, fontWeight: 900, marginBottom: 4 }}>Policy Summary</div>
            <div style={{ fontSize: 13, color: "#555" }}>
              Mixed policy support: each property is evaluated independently.
            </div>
          </div>
          <PolicyStatusPill label={policySummaryLabel} />
        </div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1fr 1fr 1fr",
            gap: 12,
          }}
        >
          <div style={{ padding: 12, border: "1px solid #eee", borderRadius: 14, background: "#fafafa" }}>
            <div style={{ fontWeight: 900, marginBottom: 6 }}>Total Policy TIV</div>
            <div style={{ fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace" }}>
              {formatCurrency(policyTIV)}
            </div>
          </div>

          <div style={{ padding: 12, border: "1px solid #eee", borderRadius: 14, background: "#fafafa" }}>
            <div style={{ fontWeight: 900, marginBottom: 6 }}>Properties</div>
            <div style={{ fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace" }}>
              {policy.properties.length}
            </div>
          </div>

          <div style={{ padding: 12, border: "1px solid #eee", borderRadius: 14, background: "#fafafa" }}>
            <div style={{ fontWeight: 900, marginBottom: 6 }}>Buildings</div>
            <div style={{ fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace" }}>
              {buildingCount}
            </div>
          </div>
        </div>

        {/* Coverage Type selector (policy-level) */}
        <div>
          <label style={{ display: "block", fontWeight: 600, marginBottom: 6 }}>
            Coverage Type <span style={{ color: "#b00020" }}>*</span>
          </label>

          <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
            {[
              { v: "PROPERTY_AND_LIABILITY", label: "Property & Liability" },
              { v: "PROPERTY_ONLY", label: "Property Only" },
              { v: "LIABILITY_ONLY", label: "Liability Only" },
            ].map((opt) => (
              <label
                key={opt.v}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 8,
                  border: "1px solid #ddd",
                  padding: "10px 12px",
                  borderRadius: 12,
                  cursor: "pointer",
                  userSelect: "none",
                }}
              >
                <input
                  type="radio"
                  name="coverageType"
                  value={opt.v}
                  checked={policy.coverageType === (opt.v as CoverageType)}
                  onChange={() =>
                    setPolicy((p) => ({
                      ...p,
                      coverageType: opt.v as CoverageType,
                    }))
                  }
                />
                <span style={{ fontSize: 14 }}>{opt.label}</span>
              </label>
            ))}
          </div>

          {coverageTypeError ? (
            <div style={{ marginTop: 6, color: "#b00020", fontSize: 13 }}>
              {coverageTypeError}
            </div>
          ) : null}
        </div>

        <div style={{ display: "flex", justifyContent: "flex-end" }}>
          <button
            type="button"
            onClick={addProperty}
            style={{
              padding: "10px 12px",
              borderRadius: 12,
              border: "1px solid #ddd",
              background: "white",
              cursor: "pointer",
              fontWeight: 900,
            }}
          >
            Add property
          </button>
        </div>
      </section>

      {/* Properties */}
      <div style={{ display: "grid", gap: 16 }}>
        {policy.properties.map((p, idx) => (
          <PropertyCard
            key={p.id}
            property={p}
            index={idx}
            coverageType={policy.coverageType}
            onUpdateProperty={(patch) => updateProperty(p.id, patch)}
            onRemoveProperty={() => removeProperty(p.id)}
            onCopyProperty={() => copyProperty(p.id)}
            minOneProperty={policy.properties.length <= 1}
          />
        ))}
      </div>

      {/* Optional: legacy StatusTag kept for per-property; unused here */}
      <div style={{ display: "none" }}>
        <StatusTag result={null} />
      </div>
    </div>
  );
}