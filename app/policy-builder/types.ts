export type CoverageType =
  | "PROPERTY_AND_LIABILITY"
  | "PROPERTY_ONLY"
  | "LIABILITY_ONLY";

export type Product = "BOP" | "POBOP" | "CP";

export type ModuleKey = "BOP_QUESTIONS" | "POBOP_QUESTIONS" | "CP_QUESTIONS";

export type EligibilityResult = {
  status: "ELIGIBLE" | "INELIGIBLE";
  eligibleProducts: Product[];
  displayModules: ModuleKey[];
  reasons?: string[];
};

export type FireProtectionProxy = {
  nearestFireStationMiles: number | null;
  stationsWithin2Miles: number;
  proxyTier: "LOW" | "MEDIUM" | "HIGH";
  /**
   * Demo-only estimate of ISO PPC (1-10). Not official ISO/Verisk PPC.
   */
  estimatedIsoPpc: number | null;
};

export type BuildingInput = {
  id: string;
  buildingLimit: number | null;
  bppLimit: number | null;
};

export type PropertyInput = {
  id: string;
  addressSelected: boolean;
  addressText: string;
  addressStructured?: {
    label: string;
    lat?: number;
    lng?: number;
  };
  occupancyClass: string;
  buildings: BuildingInput[];

  // New: “ISO-like” demo fields
  fireProtection?: FireProtectionProxy;
  isoPpcEstimated?: number | null; // from fireProtection.estimatedIsoPpc
  isoPpcManual?: number | null;    // user override (1-10)
};

export type PolicyInput = {
  coverageType: CoverageType | "";
  properties: PropertyInput[];
};