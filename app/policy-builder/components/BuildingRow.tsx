"use client";

import CurrencyInput from "./CurrencyInput";
import { BuildingInput } from "../types";

export default function BuildingRow({
  building,
  index,
  onUpdate,
  onRemove,
  errors,
  disableRemove,
}: {
  building: BuildingInput;
  index: number;
  onUpdate: (patch: Partial<BuildingInput>) => void;
  onRemove: () => void;
  errors?: { buildingLimit?: string; bppLimit?: string };
  disableRemove?: boolean;
}) {
  return (
    <div
      style={{
        border: "1px solid #eee",
        borderRadius: 14,
        padding: 12,
        background: "#fafafa",
        display: "grid",
        gap: 10,
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", gap: 10 }}>
        <div style={{ fontWeight: 800 }}>Building {index + 1}</div>
        <button
          type="button"
          onClick={onRemove}
          disabled={!!disableRemove}
          style={{
            padding: "6px 10px",
            borderRadius: 10,
            border: "1px solid #ddd",
            background: disableRemove ? "#f2f2f2" : "white",
            cursor: disableRemove ? "not-allowed" : "pointer",
            fontWeight: 700,
          }}
          title={disableRemove ? "At least one building is required" : "Remove building"}
        >
          Remove
        </button>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
        <CurrencyInput
          label="Building Limit"
          value={building.buildingLimit}
          onValue={(v) => onUpdate({ buildingLimit: v })}
          error={errors?.buildingLimit}
        />
        <CurrencyInput
          label="BPP Limit"
          value={building.bppLimit}
          onValue={(v) => onUpdate({ bppLimit: v })}
          error={errors?.bppLimit}
        />
      </div>
    </div>
  );
}