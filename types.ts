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

export type PolicyInput = {
  coverageType: CoverageType | "";
  addressSelected: boolean;
  addressText: string;
  addressStructured?: {
    label: string;
    street?: string;
    city?: string;
    state?: string;
    postalCode?: string;
    lat?: number;
    lng?: number;
  };
  occupancyClass: string;
  buildingLimit: number | null;
  bppLimit: number | null;
};
