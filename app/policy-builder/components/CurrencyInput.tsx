"use client";

import { useEffect, useState } from "react";
import { parseCurrency } from "../format";

type Props = {
  label: string;
  value: number | null;
  onValue: (v: number | null) => void;
  placeholder?: string;
  error?: string;
};

export default function CurrencyInput({
  label,
  value,
  onValue,
  placeholder,
  error
}: Props) {
  const [text, setText] = useState("");

  useEffect(() => {
    if (value === null) {
      setText("");
      return;
    }
    setText(value.toLocaleString("en-US"));
  }, [value]);

  return (
    <div>
      <label style={{ display: "block", fontWeight: 600, marginBottom: 6 }}>
        {label} <span style={{ color: "#b00020" }}>*</span>
      </label>
      <input
        value={text}
        onChange={(e) => {
          const raw = e.target.value;
          setText(raw);
          onValue(parseCurrency(raw));
        }}
        placeholder={placeholder ?? "e.g. 1,000,000"}
        style={{
          width: "100%",
          padding: "10px 12px",
          borderRadius: 10,
          border: `1px solid ${error ? "#b00020" : "#ccc"}`,
          outline: "none"
        }}
        inputMode="decimal"
      />
      {error ? (
        <div style={{ marginTop: 6, color: "#b00020", fontSize: 13 }}>
          {error}
        </div>
      ) : null}
    </div>
  );
}
