/**
 * Label Mapping Utilities
 * 
 * These utilities handle the mapping between internal YES/NO values
 * and custom display labels while preserving business logic.
 */

// Emoji in custom labels render inconsistently in buttons and chips, so labels are shown as text only.
const clean = (label) => {
  const text = String(label || '').replace(/[\p{Extended_Pictographic}\u{FE0F}\u{200D}]/gu, '').replace(/\s+/g, ' ').trim();
  const upper = text.toUpperCase();
  return upper === 'YES' ? 'Yes' : upper === 'NO' ? 'No' : text;
};

// Keep the raw labels when stripping would leave one empty or make the two indistinguishable.
const displayPair = (market) => {
  const rawYes = String(market?.yesLabel || '').trim();
  const rawNo = String(market?.noLabel || '').trim();
  const yes = clean(rawYes);
  const no = clean(rawNo);
  if ((rawYes && !yes) || (rawNo && !no) || (yes && yes === no)) return { yes: rawYes, no: rawNo };
  return { yes, no };
};

/**
 * Get the display labels for a market
 * @param {Object} market - Market object with yesLabel and noLabel fields
 * @returns {Object} Object with yes and no display labels
 */
export const getMarketLabels = (market) => {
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
 * @param {string} internalValue - Internal value ("YES", "NO", or other)
 * @param {Object} market - Market object with label fields
 * @returns {string} Display label for the internal value
 */
export const mapInternalToDisplay = (internalValue, market) => {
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
 * @param {string} displayValue - Display label
 * @param {Object} market - Market object with label fields
 * @returns {string} Internal value ("YES" or "NO")
 */
export const mapDisplayToInternal = (displayValue, market) => {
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
 * @param {string} internalValue - Internal value ("YES" or "NO")
 * @returns {string} CSS class name
 */
export const getResultCssClass = (internalValue) => {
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
 * @param {string} internalValue - Internal resolution result ("YES" or "NO")
 * @param {Object} market - Market object with label fields
 * @returns {string} Resolved text with custom labels
 */
export const getResolvedText = (internalValue, market) => {
  if (!internalValue || !market) {
    return "Pending";
  }
  
  const displayLabel = mapInternalToDisplay(internalValue, market);
  return `Resolved ${displayLabel}`;
};

/**
 * Validate that market has required label fields
 * @param {Object} market - Market object to validate
 * @returns {boolean} True if market has valid label fields
 */
export const hasValidLabels = (market) => {
  return market && 
         typeof displayPair(market).yes === 'string' && 
         typeof displayPair(market).no === 'string' &&
         displayPair(market).yes.trim() !== '' &&
         displayPair(market).no.trim() !== '';
};

/**
 * Get fallback labels if market labels are invalid
 * @param {Object} market - Market object
 * @returns {Object} Object with fallback labels
 */
export const getFallbackLabels = (market) => {
  const labels = getMarketLabels(market);
  
  // If labels are empty or just whitespace, use defaults
  return {
    yes: labels.yes.trim() || "Yes",
    no: labels.no.trim() || "No"
  };
};