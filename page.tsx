import PolicyBuilder from "./policy-builder/PolicyBuilder";

export default function Page() {
  return (
    <main style={{ maxWidth: 920, margin: "0 auto", padding: 24 }}>
      <h1 style={{ fontSize: 28, fontWeight: 700, marginBottom: 8 }}>
        Commercial Policy Builder (MVP)
      </h1>
      <p style={{ marginBottom: 24, color: "#444" }}>
        Enter required property info, then answer eligibility-driven question modules.
      </p>

      <PolicyBuilder />
    </main>
  );
}
