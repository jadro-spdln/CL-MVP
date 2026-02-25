import { CoverageType, EligibilityResult } from "./types";

/**
 * MVP stub: "BOP is eligible for selected class(es)"
 * Replace with your real occupancy → eligibility mapping later.
 */
const BOP_ELIGIBLE_OCCUPANCY_CLASSES = new Set<string>([
  "OFFICE",
  "RETAIL",
  "RESTAURANT",
  "LIGHT_MANUFACTURING"
]);

export function isBOPEligibleForClass(occupancyClass: string): boolean {
  return BOP_ELIGIBLE_OCCUPANCY_CLASSES.has(occupancyClass);
}

export function evaluateEligibility(input: {
  coverageType: CoverageType;
  totalLimits: number;
  bopEligibleForClass: boolean;
}): EligibilityResult {
  const { coverageType, totalLimits, bopEligibleForClass } = input;

  const isHighValue = totalLimits > 20_000_000;

  // Property Only
  if (coverageType === "PROPERTY_ONLY") {
    // Rule C override + Property Only logic
    if (isHighValue) {
      return {
        status: "ELIGIBLE",
        eligibleProducts: ["CP"],
        displayModules: ["CP_QUESTIONS"],
        reasons: ["Total limits exceed $20M; only CP is eligible for Property Only."]
      };
    }

    return {
      status: "ELIGIBLE",
      eligibleProducts: ["POBOP", "CP"],
      displayModules: ["POBOP_QUESTIONS", "CP_QUESTIONS"],
      reasons: ["Property Only and limits <= $20M; POBOP and CP are eligible."]
    };
  }

  // Property & Liability
  if (coverageType === "PROPERTY_AND_LIABILITY") {
    // Rule A
    if (bopEligibleForClass) {
      return {
        status: "ELIGIBLE",
        eligibleProducts: ["BOP"],
        displayModules: ["BOP_QUESTIONS"],
        reasons: ["Property & Liability selected and BOP is eligible for the class."]
      };
    }

    return {
      status: "INELIGIBLE",
      eligibleProducts: [],
      displayModules: [],
      reasons: ["Property & Liability selected but BOP is not eligible for the class."]
    };
  }

  // Liability Only (not defined yet)
  return {
    status: "INELIGIBLE",
    eligibleProducts: [],
    displayModules: [],
    reasons: ["Liability Only logic is not implemented in the MVP ruleset."]
  };
}
