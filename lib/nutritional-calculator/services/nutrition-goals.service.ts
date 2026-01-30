/**
 * Nutrition Goals Service
 * Manages storage and retrieval of user's daily nutrition goals
 */

import { NutritionGoals } from '../components/NutritionGoalsModal';

const STORAGE_KEY = 'nutritional_calculator_goals';

// Default goals
const DEFAULT_GOALS: NutritionGoals = {
  calories: 2000,
  protein: 150,
  carbohydrates: 250,
  fat: 65
};

export class NutritionGoalsService {
  /**
   * Load nutrition goals from localStorage
   */
  static loadGoals(): NutritionGoals {
    if (typeof window === 'undefined') {
      return DEFAULT_GOALS;
    }

    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        // Validate the structure
        if (this.isValidGoals(parsed)) {
          return parsed;
        }
      }
    } catch (error) {
      console.warn('Failed to load nutrition goals from storage:', error);
    }

    return DEFAULT_GOALS;
  }

  /**
   * Save nutrition goals to localStorage
   */
  static saveGoals(goals: NutritionGoals): void {
    if (typeof window === 'undefined') {
      return;
    }

    try {
      if (!this.isValidGoals(goals)) {
        throw new Error('Invalid nutrition goals format');
      }

      localStorage.setItem(STORAGE_KEY, JSON.stringify(goals));
    } catch (error) {
      console.error('Failed to save nutrition goals:', error);
      throw error;
    }
  }

  /**
   * Reset goals to default values
   */
  static resetToDefault(): NutritionGoals {
    this.saveGoals(DEFAULT_GOALS);
    return DEFAULT_GOALS;
  }

  /**
   * Validate nutrition goals structure
   */
  private static isValidGoals(goals: any): goals is NutritionGoals {
    return (
      goals &&
      typeof goals === 'object' &&
      typeof goals.calories === 'number' &&
      typeof goals.protein === 'number' &&
      typeof goals.carbohydrates === 'number' &&
      typeof goals.fat === 'number' &&
      goals.calories > 0 &&
      goals.protein > 0 &&
      goals.carbohydrates > 0 &&
      goals.fat > 0
    );
  }

  /**
   * Calculate percentage of goal achieved
   */
  static calculateProgress(current: number, goal: number): number {
    if (goal <= 0) return 0;
    return Math.min(Math.round((current / goal) * 100), 100);
  }

  /**
   * Get goal status (under, met, over)
   */
  static getGoalStatus(current: number, goal: number): 'under' | 'met' | 'over' {
    const percentage = (current / goal) * 100;
    if (percentage < 90) return 'under';
    if (percentage <= 110) return 'met';
    return 'over';
  }
}