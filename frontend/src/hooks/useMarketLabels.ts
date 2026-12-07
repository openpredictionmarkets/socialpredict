import { useMemo } from 'react';
import { 
  getMarketLabels, 
  mapInternalToDisplay, 
  mapDisplayToInternal,
  getResultCssClass,
  getResolvedText,
  hasValidLabels,
  getFallbackLabels,
  type LabelSource,
} from '../utils/labelMapping';

/**
 * React hook for market label mapping
 * Provides easy access to label mapping utilities with memoization
 * @param market - Market object with label fields
 * @returns Object with label mapping functions and values
 */
export const useMarketLabels = (market: LabelSource) => {
  const labels = useMemo(() => getFallbackLabels(market), [market]);
  
  const mapToDisplay = useMemo(
    () => (internalValue: string | null | undefined) => mapInternalToDisplay(internalValue, market),
    [market]
  );
  
  const mapToInternal = useMemo(
    () => (displayValue: string | null | undefined) => mapDisplayToInternal(displayValue, market),
    [market]
  );
  
  const getResultClass = useMemo(
    () => (internalValue: string | null | undefined) => getResultCssClass(internalValue),
    []
  );
  
  const getResolvedLabel = useMemo(
    () => (internalValue: string | null | undefined) => getResolvedText(internalValue, market),
    [market]
  );
  
  const isValidLabels = useMemo(() => hasValidLabels(market), [market]);
  
  return {
    // Labels for display
    yesLabel: labels.yes,
    noLabel: labels.no,
    
    // Mapping functions
    mapToDisplay,
    mapToInternal,
    getResultClass,
    getResolvedLabel,
    
    // Validation
    isValidLabels,
    
    // Original market for reference
    market
  };
};

export default useMarketLabels;