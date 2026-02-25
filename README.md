# CL-MVP — Commercial Policy Builder (MVP)

This is a demo-able Next.js app implementing the eligibility + question-module shell logic for:
- Coverage Types: Property & Liability, Property Only, Liability Only
- Required fields: Address (typeahead), Occupancy Class, Building Limit, BPP Limit
- Eligibility rules for BOP / POBOP / Commercial Property (CP)

## Run locally (optional)
```bash
npm install
npm run dev
```

## Run in GitHub Codespaces (recommended for demo)
1. Open the repo in GitHub
2. Code → Codespaces → Create codespace on main
3. In the Codespaces terminal:
```bash
npm install
npm run dev
```
4. Open the forwarded port 3000 link

## Notes
- Address autocomplete is mocked (works out-of-box). You can swap to Mapbox later.
- Liability Only is currently shown as Ineligible (rule set not implemented yet).
