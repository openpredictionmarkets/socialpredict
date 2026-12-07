/**
 * Label Mapping Utilities
 * 
 * These utilities handle the mapping between internal YES/NO values
 * and custom display labels while preserving business logic.
 */

// Anything carrying a market's custom outcome labels.
export type LabelSource = { yesLabel?: string | null; noLabel?: string | null } | null | undefined;

export interface OutcomeLabels {
  yes: string;
  no: string;
}

// Emoji in custom labels render inconsistently in buttons and chips, so labels are shown as text only.
const clean = (label: string) => {
  const text = String(label || '').replace(/[\p{Extended_Pictographic}\u{FE0F}\u{200D}]/gu, '').replace(/\s+/g, ' ').trim();
  const upper = text.toUpperCase();
  return upper === 'YES' ? 'Yes' : upper === 'NO' ? 'No' : text;
};

// Keep the raw labels when stripping would leave one empty or make the two indistinguishable.
const displayPair = (market: LabelSource): OutcomeLabels => {
  const rawYes = String(market?.yesLabel || '').trim();
  const rawNo = String(market?.noLabel || '').trim();
  const yes = clean(rawYes);
  const no = clean(rawNo);
  if ((rawYes && !yes) || (rawNo && !no) || (yes && yes === no)) return { yes: rawYes, no: rawNo };
  return { yes, no };
};

/**
 * Get the display labels for a market
 * @param market - Market object with yesLabel and noLabel fields
 * @returns Object with yes and no display labels
 */
export const getMarketLabels = (market: LabelSource): OutcomeLabels => {
  if (!market) {
    return { yes: "Yes", no: "No" };
  }
  
  return {
    yes: displayPair(market).yes || "Yes",
    no: displayPair(market).no || "No"
  };
};

/**
 * Map internal YES/NO values to display labels
 * @param internalValue - Internal value ("YES", "NO", or other)
 * @param market - Market object with label fields
 * @returns Display label for the internal value
 */
export const mapInternalToDisplay = (internalValue: string | null | undefined, market: LabelSource) => {
  if (!internalValue || !market) {
    return internalValue || "";
  }
  
  const upperValue = internalValue.toUpperCase();
  
  if (upperValue === "YES") {
    return displayPair(market).yes || "Yes";
  }
  
  if (upperValue === "NO") {
    return displayPair(market).no || "No";
  }
  
  // Return original value if not YES/NO
  return internalValue;
};

/**
 * Map display label back to internal YES/NO value
 * @param displayValue - Display label
 * @param market - Market object with label fields
 * @returns Internal value ("YES" or "NO")
 */
export const mapDisplayToInternal = (displayValue: string | null | undefined, market: LabelSource) => {
  if (!displayValue || !market) {
    return displayValue || "";
  }
  
  // Check if display value matches YES label
  if (displayValue === displayPair(market).yes) {
    return "YES";
  }
  
  // Check if display value matches NO label
  if (displayValue === displayPair(market).no) {
    return "NO";
  }
  
  // Fallback: if it's already YES/NO, return as-is
  const upperValue = displayValue.toUpperCase();
  if (upperValue === "YES" || upperValue === "NO") {
    return upperValue;
  }
  
  // Return original value if no mapping found
  return displayValue;
};

/**
 * Get the appropriate CSS class for a result based on internal value
 * @param internalValue - Internal value ("YES" or "NO")
 * @returns CSS class name
 */
export const getResultCssClass = (internalValue: string | null | undefined) => {
  if (!internalValue) return "";
  
  const upperValue = internalValue.toUpperCase();
  
  if (upperValue === "YES") {
    return "text-green-400";
  }
  
  if (upperValue === "NO") {
    return "text-red-400";
  }
  
  return "";
};

/**
 * Get the resolved text with custom labels
 * @param internalValue - Internal resolution result ("YES" or "NO")
 * @param market - Market object with label fields
 * @returns Resolved text with custom labels
 */
export const getResolvedText = (internalValue: string | null | undefined, market: LabelSource) => {
  if (!internalValue || !market) {
    return "Pending";
  }
  
  const displayLabel = mapInternalToDisplay(internalValue, market);
  return `Resolved ${displayLabel}`;
};

/**
 * Validate that market has required label fields
 * @param market - Market object to validate
 * @returns True if market has valid label fields
 */
export const hasValidLabels = (market: LabelSource) => {
  return market && 
         typeof displayPair(market).yes === 'string' && 
         typeof displayPair(market).no === 'string' &&
         displayPair(market).yes.trim() !== '' &&
         displayPair(market).no.trim() !== '';
};

/**
 * Get fallback labels if market labels are invalid
 * @param market - Market object
 * @returns Object with fallback labels
 */
export const getFallbackLabels = (market: LabelSource): OutcomeLabels => {
  const labels = getMarketLabels(market);
  
  // If labels are empty or just whitespace, use defaults
  return {
    yes: labels.yes.trim() || "Yes",
    no: labels.no.trim() || "No"
  };
};