/**
 * Calculation utilities for the Nutritional Calculator
 * Implementation will be added in subsequent tasks
 */

import { NutritionalInfo, LogEntry } from '../types';

// Placeholder exports - implementations will be added in task 2
export function calculateNutritionForServing(
  baseNutrition: NutritionalInfo,
  baseServing: number,
  actualServing: number
): NutritionalInfo {
  // Implementation will be added in task 2
  return baseNutrition;
}

export function aggregateDailyNutrition(entries: LogEntry[]): NutritionalInfo {
  // Implementation will be added in task 2
  return {
    calories: 0,
    protein: 0,
    carbohydrates: 0,
    fat: 0,
  };
}