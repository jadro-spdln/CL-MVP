"use client";

import { useMemo, useState } from "react";
import AddressAutocomplete from "./components/AddressAutocomplete";
import CurrencyInput from "./components/CurrencyInput";
import StatusTag from "./components/StatusTag";
import { formatCurrency } from "./format";
import { evaluateEligibility, isBOPEligibleForClass } from "./rules";
import { CoverageType, EligibilityResult, PolicyInput } from "./types";
import BOPQuestionsModule from "./modules/BOPQuestionsModule";
import POBOPQuestionsModule from "./modules/POBOPQuestionsModule";
import CPQuestionsModule from "./modules/CPQuestionsModule";

const OCCUPANCY_OPTIONS = [
  { value: "OFFICE", label: "Office" },
  { value: "RETAIL", label: "Retail" },
  { value: "RESTAURANT", label: "Restaurant" },
  { value: "LIGHT_MANUFACTURING", label: "Light Manufacturing" },
  { value: "HEAVY_MANUFACTURING", label: "Heavy Manufacturing (BOP ineligible example)" }
];

function requiredError(condition: boolean, message: string): string | undefined {
  return condition ? undefined : message;
}

export default function PolicyBuilder() {
  const [form, setForm] = useState<PolicyInput>({
    coverageType: "",
    addressSelected: false,
    addressText: "",
    occupancyClass: "",
    buildingLimit: null,
    bppLimit: null
  });

  const totalLimits = useMemo(() => {
    const b = form.buildingLimit ?? 0;
    const p = form.bppLimit ?? 0;
    return b + p;
  }, [form.buildingLimit, form.bppLimit]);

  const canEvaluate = useMemo(() => {
    return (
      form.coverageType !== "" &&
      form.addressSelected &&
      form.occupancyClass.trim().length > 0 &&
      form.buildingLimit !== null &&
      form.bppLimit !== null
    );
  }, [form]);

  const bopEligibleForClass = useMemo(() => {
    if (!form.occupancyClass) return false;
    return isBOPEligibleForClass(form.occupancyClass);
  }, [form.occupancyClass]);

  const eligibility: EligibilityResult | null = useMemo(() => {
    if (!canEvaluate) return null;

    return evaluateEligibility({
      coverageType: form.coverageType as CoverageType,
      totalLimits,
      bopEligibleForClass
    });
  }, [canEvaluate, form.coverageType, totalLimits, bopEligibleForClass]);

  const errors = useMemo(() => {
    return {
      coverageType: requiredError(form.coverageType !== "", "Coverage Type is required."),
      address: requiredError(form.addressSelected, "Select an address from suggestions."),
      occupancyClass: requiredError(!!form.occupancyClass, "Occupancy Class is required."),
      buildingLimit: requiredError(form.buildingLimit !== null, "Building Limit is required."),
      bppLimit: requiredError(form.bppLimit !== null, "BPP Limit is required.")
    };
  }, [form]);

  return (
    <div style={{ display: "grid", gap: 18 }}>
      <section
        style={{
          padding: 18,
          border: "1px solid #e5e5e5",
          borderRadius: 16,
          background: "white"
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", gap: 12 }}>
          <div>
            <div style={{ fontSize: 16, fontWeight: 800, marginBottom: 4 }}>
              Policy Inputs
            </div>
            <div style={{ fontSize: 13, color: "#555" }}>
              All fields are required. Eligibility runs once all required fields are valid.
            </div>
          </div>
          <div style={{ alignSelf: "center" }}>
            <StatusTag result={eligibility} />
          </div>
        </div>

        <div style={{ height: 12 }} />

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
          <div style={{ gridColumn: "1 / -1" }}>
            <label style={{ display: "block", fontWeight: 600, marginBottom: 6 }}>
              Coverage Type <span style={{ color: "#b00020" }}>*</span>
            </label>

            <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
              {[
                { v: "PROPERTY_AND_LIABILITY", label: "Property & Liability" },
                { v: "PROPERTY_ONLY", label: "Property Only" },
                { v: "LIABILITY_ONLY", label: "Liability Only" }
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
                    userSelect: "none"
                  }}
                >
                  <input
                    type="radio"
                    name="coverageType"
                    value={opt.v}
                    checked={form.coverageType === (opt.v as CoverageType)}
                    onChange={() =>
                      setForm((f) => ({
                        ...f,
                        coverageType: opt.v as CoverageType
                      }))
                    }
                  />
                  <span style={{ fontSize: 14 }}>{opt.label}</span>
                </label>
              ))}
            </div>

            {errors.coverageType ? (
              <div style={{ marginTop: 6, color: "#b00020", fontSize: 13 }}>
                {errors.coverageType}
              </div>
            ) : null}
          </div>

          <div style={{ gridColumn: "1 / -1" }}>
            <AddressAutocomplete
              label="Property Address"
              value={form.addressText}
              onChange={(v) =>
                setForm((f) => ({
                  ...f,
                  addressText: v,
                  addressSelected: false,
                  addressStructured: undefined
                }))
              }
              onSelect={(s) =>
                setForm((f) => ({
                  ...f,
                  addressText: s.label,
                  addressSelected: true,
                  addressStructured: {
                    label: s.label,
                    street: s.street,
                    city: s.city,
                    state: s.state,
                    postalCode: s.postalCode,
                    lat: s.lat,
                    lng: s.lng
                  }
                }))
              }
              error={errors.address}
            />
          </div>

          <div>
            <label style={{ display: "block", fontWeight: 600, marginBottom: 6 }}>
              Occupancy Class <span style={{ color: "#b00020" }}>*</span>
            </label>
            <select
              value={form.occupancyClass}
              onChange={(e) =>
                setForm((f) => ({
                  ...f,
                  occupancyClass: e.target.value
                }))
              }
              style={{
                width: "100%",
                padding: "10px 12px",
                borderRadius: 10,
                border: `1px solid ${errors.occupancyClass ? "#b00020" : "#ccc"}`,
                outline: "none",
                background: "white"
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
            {errors.occupancyClass ? (
              <div style={{ marginTop: 6, color: "#b00020", fontSize: 13 }}>
                {errors.occupancyClass}
              </div>
            ) : null}
          </div>

          <CurrencyInput
            label="Building Limit"
            value={form.buildingLimit}
            onValue={(v) => setForm((f) => ({ ...f, buildingLimit: v }))}
            error={errors.buildingLimit}
          />

          <CurrencyInput
            label="BPP Limit"
            value={form.bppLimit}
            onValue={(v) => setForm((f) => ({ ...f, bppLimit: v }))}
            error={errors.bppLimit}
          />

          <div
            style={{
              gridColumn: "1 / -1",
              padding: 12,
              borderRadius: 12,
              border: "1px solid #eee",
              background: "#fafafa",
              display: "flex",
              justifyContent: "space-between",
              gap: 10,
              alignItems: "center"
            }}
          >
            <div style={{ fontWeight: 800 }}>Total Limits (TIV)</div>
            <div style={{ fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace" }}>
              {formatCurrency(totalLimits)}
            </div>
          </div>
        </div>
      </section>

      <section
        style={{
          padding: 18,
          border: "1px solid #e5e5e5",
          borderRadius: 16,
          background: "white"
        }}
      >
        <div style={{ fontSize: 16, fontWeight: 800, marginBottom: 6 }}>
          Eligibility & Required Questions
        </div>

        {!canEvaluate ? (
          <div style={{ color: "#555", fontSize: 14 }}>
            Complete the required fields above to see eligibility results.
          </div>
        ) : eligibility?.status === "INELIGIBLE" ? (
          <div style={{ display: "grid", gap: 10 }}>
            <div style={{ color: "#8a0000", fontWeight: 800 }}>No eligible products.</div>
            <div style={{ color: "#555", fontSize: 14 }}>
              {eligibility.reasons?.[0] ?? "Ineligible based on current rules."}
            </div>
          </div>
        ) : (
          <div style={{ display: "grid", gap: 12 }}>
            {eligibility?.displayModules.includes("BOP_QUESTIONS") ? <BOPQuestionsModule /> : null}
            {eligibility?.displayModules.includes("POBOP_QUESTIONS") ? (
              <POBOPQuestionsModule />
            ) : null}
            {eligibility?.displayModules.includes("CP_QUESTIONS") ? <CPQuestionsModule /> : null}

            <details style={{ marginTop: 6 }}>
              <summary style={{ cursor: "pointer", color: "#444" }}>Debug reasons</summary>
              <pre style={{ whiteSpace: "pre-wrap", fontSize: 13, color: "#555" }}>
                {JSON.stringify(eligibility, null, 2)}
              </pre>
            </details>
          </div>
        )}
      </section>
    </div>
  );
}
