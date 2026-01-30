/**
 * Unit conversion utilities for the nutritional calculator
 */

export type WeightUnit = 'g' | 'kg' | 'oz' | 'lb';
export type VolumeUnit = 'ml' | 'l' | 'fl oz' | 'cup' | 'tbsp' | 'tsp';
export type ServingUnit = WeightUnit | VolumeUnit | 'piece' | 'slice' | 'serving';

export interface UnitConversion {
  from: ServingUnit;
  to: ServingUnit;
  factor: number;
}

// Weight conversions (all to grams)
const weightConversions: Record<WeightUnit, number> = {
  'g': 1,
  'kg': 1000,
  'oz': 28.3495,
  'lb': 453.592
};

// Volume conversions (all to ml)
const volumeConversions: Record<VolumeUnit, number> = {
  'ml': 1,
  'l': 1000,
  'fl oz': 29.5735,
  'cup': 236.588,
  'tbsp': 14.7868,
  'tsp': 4.92892
};

export const unitCategories = {
  weight: ['g', 'kg', 'oz', 'lb'] as WeightUnit[],
  volume: ['ml', 'l', 'fl oz', 'cup', 'tbsp', 'tsp'] as VolumeUnit[],
  count: ['piece', 'slice', 'serving'] as ServingUnit[]
};

export const unitLabels: Record<ServingUnit, string> = {
  // Weight
  'g': 'grams',
  'kg': 'kilograms',
  'oz': 'ounces',
  'lb': 'pounds',
  // Volume
  'ml': 'milliliters',
  'l': 'liters',
  'fl oz': 'fluid ounces',
  'cup': 'cups',
  'tbsp': 'tablespoons',
  'tsp': 'teaspoons',
  // Count
  'piece': 'pieces',
  'slice': 'slices',
  'serving': 'servings'
};

/**
 * Convert between different units
 */
export function convertUnits(
  value: number,
  fromUnit: ServingUnit,
  toUnit: ServingUnit
): number {
  if (fromUnit === toUnit) return value;

  // Handle conversions involving 'serving' - these are 1:1 conversions
  // since 'serving' represents the original serving size
  if (fromUnit === 'serving' || toUnit === 'serving') {
    return value;
  }

  // Handle weight conversions
  if (isWeightUnit(fromUnit) && isWeightUnit(toUnit)) {
    const grams = value * weightConversions[fromUnit];
    return grams / weightConversions[toUnit];
  }

  // Handle volume conversions
  if (isVolumeUnit(fromUnit) && isVolumeUnit(toUnit)) {
    const ml = value * volumeConversions[fromUnit];
    return ml / volumeConversions[toUnit];
  }

  // Can't convert between different unit types (except serving)
  return value;
}

/**
 * Get compatible units for conversion
 */
export function getCompatibleUnits(unit: ServingUnit): ServingUnit[] {
  let compatibleUnits: ServingUnit[] = [];
  
  if (isWeightUnit(unit)) {
    compatibleUnits = [...unitCategories.weight];
  } else if (isVolumeUnit(unit)) {
    compatibleUnits = [...unitCategories.volume];
  } else {
    compatibleUnits = [...unitCategories.count];
  }
  
  // Always include 'serving' as an option since it's a universal unit
  if (!compatibleUnits.includes('serving')) {
    compatibleUnits.push('serving');
  }
  
  return compatibleUnits;
}

/**
 * Check if unit is a weight unit
 */
export function isWeightUnit(unit: ServingUnit): unit is WeightUnit {
  return unitCategories.weight.includes(unit as WeightUnit);
}

/**
 * Check if unit is a volume unit
 */
export function isVolumeUnit(unit: ServingUnit): unit is VolumeUnit {
  return unitCategories.volume.includes(unit as VolumeUnit);
}

/**
 * Get the base unit for a given unit (g for weight, ml for volume)
 */
export function getBaseUnit(unit: ServingUnit): ServingUnit {
  if (isWeightUnit(unit)) return 'g';
  if (isVolumeUnit(unit)) return 'ml';
  return unit;
}

/**
 * Format unit display with proper pluralization
 */
export function formatUnit(amount: number, unit: ServingUnit): string {
  const label = unitLabels[unit] || unit;
  return amount === 1 ? label.slice(0, -1) : label;
}

/**
 * Get user's preferred units from localStorage
 */
export function getUserPreferredUnits(): {
  weight: WeightUnit;
  volume: VolumeUnit;
  system: 'metric' | 'imperial';
} {
  if (typeof window === 'undefined') {
    return { weight: 'g', volume: 'ml', system: 'metric' };
  }

  try {
    const stored = localStorage.getItem('nutritional_calculator_units');
    if (stored) {
      return JSON.parse(stored);
    }
  } catch (error) {
    console.warn('Failed to load user preferred units:', error);
  }

  // Default to metric system
  return { weight: 'g', volume: 'ml', system: 'metric' };
}

/**
 * Save user's preferred units to localStorage
 */
export function saveUserPreferredUnits(preferences: {
  weight: WeightUnit;
  volume: VolumeUnit;
  system: 'metric' | 'imperial';
}): void {
  if (typeof window === 'undefined') return;

  try {
    localStorage.setItem('nutritional_calculator_units', JSON.stringify(preferences));
  } catch (error) {
    console.warn('Failed to save user preferred units:', error);
  }
}

/**
 * Get default units for a measurement system
 */
export function getSystemDefaults(system: 'metric' | 'imperial'): {
  weight: WeightUnit;
  volume: VolumeUnit;
} {
  if (system === 'imperial') {
    return { weight: 'oz', volume: 'fl oz' };
  }
  return { weight: 'g', volume: 'ml' };
}