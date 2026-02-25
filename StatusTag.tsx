import { EligibilityResult } from "../types";

export default function StatusTag({
  result
}: {
  result: EligibilityResult | null;
}) {
  const label = !result
    ? "Pending"
    : result.status === "INELIGIBLE"
      ? "Ineligible"
      : `Eligible: ${result.eligibleProducts.join(" + ")}`;

  const bg = !result ? "#eee" : result.status === "INELIGIBLE" ? "#ffe5e5" : "#e7f7ec";
  const border = !result ? "#ddd" : result.status === "INELIGIBLE" ? "#ffb3b3" : "#bfe6c8";
  const color = !result ? "#444" : result.status === "INELIGIBLE" ? "#8a0000" : "#0b5f2a";

  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        padding: "6px 10px",
        borderRadius: 999,
        border: `1px solid ${border}`,
        background: bg,
        color,
        fontSize: 13,
        fontWeight: 700
      }}
    >
      {label}
    </span>
  );
}
