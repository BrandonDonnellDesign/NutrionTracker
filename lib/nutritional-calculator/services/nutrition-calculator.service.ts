/**
 * Nutrition Calculator Service
 * Handles nutritional calculations, validation, and aggregation
 * 
 * Requirements covered:
 * - 3.4: Proportional nutritional value calculations for serving size adjustments
 * - 6.1: Data validation for nutritional data ranges
 */

import { NutritionCalculatorService, NutritionalInfo, LogEntry, ValidationResult, NutritionalTargets, NutritionalProgress, ProgressInfo } from '../types';

export class NutritionCalculatorServiceImpl implements NutritionCalculatorService {
  /**
   * Calculate nutritional values proportionally based on serving size
   * Requirement 3.4: When a user specifies a serving size different from the default, 
   * THE System SHALL calculate nutritional values proportionally
   * 
   * @param baseNutrition - Original nutritional information
   * @param baseServing - Original serving size
   * @param actualServing - Actual serving size to calculate for
   * @returns Proportionally calculated nutritional information
   */
  calculateNutritionForServing(
    baseNutrition: NutritionalInfo,
    baseServing: number,
    actualServing: number
  ): NutritionalInfo {
    // Validate inputs
    if (baseServing <= 0) {
      throw new Error('Base serving size must be greater than 0');
    }
    if (actualServing < 0) {
      throw new Error('Actual serving size cannot be negative');
    }

    // If actual serving is 0, return zero nutrition
    if (actualServing === 0) {
      return this.createZeroNutrition();
    }

    // Calculate the ratio for proportional scaling
    const ratio = actualServing / baseServing;

    // Scale all nutritional values proportionally
    const scaledNutrition: NutritionalInfo = {
      calories: this.scaleValue(baseNutrition.calories, ratio),
      protein: this.scaleValue(baseNutrition.protein, ratio),
      carbohydrates: this.scaleValue(baseNutrition.carbohydrates, ratio),
      fat: this.scaleValue(baseNutrition.fat, ratio),
    };

    // Scale optional values if they exist
    if (baseNutrition.fiber !== undefined) {
      scaledNutrition.fiber = this.scaleValue(baseNutrition.fiber, ratio);
    }
    if (baseNutrition.sugar !== undefined) {
      scaledNutrition.sugar = this.scaleValue(baseNutrition.sugar, ratio);
    }
    if (baseNutrition.sodium !== undefined) {
      scaledNutrition.sodium = this.scaleValue(baseNutrition.sodium, ratio);
    }
    if (baseNutrition.cholesterol !== undefined) {
      scaledNutrition.cholesterol = this.scaleValue(baseNutrition.cholesterol, ratio);
    }

    // Scale vitamins if they exist
    if (baseNutrition.vitamins) {
      scaledNutrition.vitamins = {};
      for (const [vitamin, value] of Object.entries(baseNutrition.vitamins)) {
        scaledNutrition.vitamins[vitamin] = this.scaleValue(value, ratio);
      }
    }

    // Scale minerals if they exist
    if (baseNutrition.minerals) {
      scaledNutrition.minerals = {};
      for (const [mineral, value] of Object.entries(baseNutrition.minerals)) {
        scaledNutrition.minerals[mineral] = this.scaleValue(value, ratio);
      }
    }

    return scaledNutrition;
  }

  /**
   * Aggregate nutritional values from multiple log entries for daily totals
   * Requirement 5.2: When calculating daily totals, THE System SHALL aggregate 
   * nutritional values from all logged food items for the selected date
   * 
   * @param entries - Array of log entries to aggregate
   * @returns Aggregated nutritional information
   */
  aggregateDailyNutrition(entries: LogEntry[]): NutritionalInfo {
    if (!entries || entries.length === 0) {
      return this.createZeroNutrition();
    }

    const aggregated: NutritionalInfo = {
      calories: 0,
      protein: 0,
      carbohydrates: 0,
      fat: 0,
    };

    // Initialize optional fields as undefined
    let hasFiber = false;
    let hasSugar = false;
    let hasSodium = false;
    let hasCholesterol = false;
    const vitamins: Record<string, number> = {};
    const minerals: Record<string, number> = {};

    // Aggregate all entries
    for (const entry of entries) {
      const nutrition = entry.nutritionalValues;

      // Add required fields
      aggregated.calories += nutrition.calories || 0;
      aggregated.protein += nutrition.protein || 0;
      aggregated.carbohydrates += nutrition.carbohydrates || 0;
      aggregated.fat += nutrition.fat || 0;

      // Add optional fields if they exist
      if (nutrition.fiber !== undefined) {
        if (!hasFiber) {
          aggregated.fiber = 0;
          hasFiber = true;
        }
        aggregated.fiber! += nutrition.fiber;
      }

      if (nutrition.sugar !== undefined) {
        if (!hasSugar) {
          aggregated.sugar = 0;
          hasSugar = true;
        }
        aggregated.sugar! += nutrition.sugar;
      }

      if (nutrition.sodium !== undefined) {
        if (!hasSodium) {
          aggregated.sodium = 0;
          hasSodium = true;
        }
        aggregated.sodium! += nutrition.sodium;
      }

      if (nutrition.cholesterol !== undefined) {
        if (!hasCholesterol) {
          aggregated.cholesterol = 0;
          hasCholesterol = true;
        }
        aggregated.cholesterol! += nutrition.cholesterol;
      }

      // Aggregate vitamins
      if (nutrition.vitamins) {
        for (const [vitamin, value] of Object.entries(nutrition.vitamins)) {
          vitamins[vitamin] = (vitamins[vitamin] || 0) + value;
        }
      }

      // Aggregate minerals
      if (nutrition.minerals) {
        for (const [mineral, value] of Object.entries(nutrition.minerals)) {
          minerals[mineral] = (minerals[mineral] || 0) + value;
        }
      }
    }

    // Add vitamins and minerals if any were found
    if (Object.keys(vitamins).length > 0) {
      aggregated.vitamins = vitamins;
    }
    if (Object.keys(minerals).length > 0) {
      aggregated.minerals = minerals;
    }

    // Round all values to reasonable precision
    return this.roundNutritionalValues(aggregated);
  }

  /**
   * Calculate progress towards recommended daily nutritional targets
   * Requirement 5.3: When displaying daily intake, THE System SHALL show 
   * progress toward recommended daily values where applicable
   * 
   * @param currentNutrition - Current daily nutritional intake
   * @param targets - Recommended daily nutritional targets
   * @returns Progress information for each macronutrient
   */
  calculateProgressTowardsTargets(
    currentNutrition: NutritionalInfo,
    targets: NutritionalTargets
  ): NutritionalProgress {
    // Validate inputs
    if (!currentNutrition) {
      throw new Error('Current nutrition data is required');
    }
    if (!targets) {
      throw new Error('Nutritional targets are required');
    }

    // Calculate progress for each macronutrient
    return {
      calories: this.calculateProgressInfo(currentNutrition.calories, targets.calories),
      protein: this.calculateProgressInfo(currentNutrition.protein, targets.protein),
      carbohydrates: this.calculateProgressInfo(currentNutrition.carbohydrates, targets.carbohydrates),
      fat: this.calculateProgressInfo(currentNutrition.fat, targets.fat),
    };
  }

  /**
   * Validate nutritional data to ensure values are within reasonable ranges
   * Requirement 6.1: When processing nutritional data, THE System SHALL validate 
   * that all numerical values are non-negative and within reasonable ranges
   * 
   * @param nutrition - Nutritional information to validate
   * @returns Validation result with errors and warnings
   */
  validateNutritionalData(nutrition: NutritionalInfo): ValidationResult {
    const errors: string[] = [];
    const warnings: string[] = [];

    // Validate required fields
    if (!this.isValidNumber(nutrition.calories)) {
      errors.push('Calories must be a valid number');
    } else if (nutrition.calories < 0) {
      errors.push('Calories cannot be negative');
    } else if (nutrition.calories > 9999) {
      warnings.push('Calories value seems extremely high (>9999 kcal per 100g)');
    }

    if (!this.isValidNumber(nutrition.protein)) {
      errors.push('Protein must be a valid number');
    } else if (nutrition.protein < 0) {
      errors.push('Protein cannot be negative');
    } else if (nutrition.protein > 100) {
      warnings.push('Protein value seems extremely high (>100g per 100g)');
    }

    if (!this.isValidNumber(nutrition.carbohydrates)) {
      errors.push('Carbohydrates must be a valid number');
    } else if (nutrition.carbohydrates < 0) {
      errors.push('Carbohydrates cannot be negative');
    } else if (nutrition.carbohydrates > 100) {
      warnings.push('Carbohydrates value seems extremely high (>100g per 100g)');
    }

    if (!this.isValidNumber(nutrition.fat)) {
      errors.push('Fat must be a valid number');
    } else if (nutrition.fat < 0) {
      errors.push('Fat cannot be negative');
    } else if (nutrition.fat > 100) {
      warnings.push('Fat value seems extremely high (>100g per 100g)');
    }

    // Validate optional fields if they exist
    if (nutrition.fiber !== undefined) {
      if (!this.isValidNumber(nutrition.fiber)) {
        errors.push('Fiber must be a valid number');
      } else if (nutrition.fiber < 0) {
        errors.push('Fiber cannot be negative');
      } else if (nutrition.fiber > 100) {
        warnings.push('Fiber value seems extremely high (>100g per 100g)');
      }
    }

    if (nutrition.sugar !== undefined) {
      if (!this.isValidNumber(nutrition.sugar)) {
        errors.push('Sugar must be a valid number');
      } else if (nutrition.sugar < 0) {
        errors.push('Sugar cannot be negative');
      } else if (nutrition.sugar > 100) {
        warnings.push('Sugar value seems extremely high (>100g per 100g)');
      }
    }

    if (nutrition.sodium !== undefined) {
      if (!this.isValidNumber(nutrition.sodium)) {
        errors.push('Sodium must be a valid number');
      } else if (nutrition.sodium < 0) {
        errors.push('Sodium cannot be negative');
      } else if (nutrition.sodium > 50000) {
        warnings.push('Sodium value seems extremely high (>50000mg per 100g)');
      }
    }

    if (nutrition.cholesterol !== undefined) {
      if (!this.isValidNumber(nutrition.cholesterol)) {
        errors.push('Cholesterol must be a valid number');
      } else if (nutrition.cholesterol < 0) {
        errors.push('Cholesterol cannot be negative');
      } else if (nutrition.cholesterol > 1000) {
        warnings.push('Cholesterol value seems extremely high (>1000mg per 100g)');
      }
    }

    // Validate vitamins if they exist
    if (nutrition.vitamins) {
      for (const [vitamin, value] of Object.entries(nutrition.vitamins)) {
        if (!this.isValidNumber(value)) {
          errors.push(`Vitamin ${vitamin} must be a valid number`);
        } else if (value < 0) {
          errors.push(`Vitamin ${vitamin} cannot be negative`);
        }
      }
    }

    // Validate minerals if they exist
    if (nutrition.minerals) {
      for (const [mineral, value] of Object.entries(nutrition.minerals)) {
        if (!this.isValidNumber(value)) {
          errors.push(`Mineral ${mineral} must be a valid number`);
        } else if (value < 0) {
          errors.push(`Mineral ${mineral} cannot be negative`);
        }
      }
    }

    // Check for logical inconsistencies
    const totalMacros = nutrition.protein + nutrition.carbohydrates + nutrition.fat;
    if (totalMacros > 120) { // Allow some margin for rounding and other components
      warnings.push('Total macronutrients exceed 120g per 100g, which may indicate data inconsistency');
    }

    // Check if sugar exceeds carbohydrates
    if (nutrition.sugar !== undefined && nutrition.sugar > nutrition.carbohydrates) {
      warnings.push('Sugar content exceeds total carbohydrates, which may indicate data inconsistency');
    }

    return {
      isValid: errors.length === 0,
      errors,
      warnings,
    };
  }

  /**
   * Helper method to calculate progress information for a single nutrient
   */
  private calculateProgressInfo(current: number, target: number): ProgressInfo {
    // Validate inputs
    if (target <= 0) {
      throw new Error('Target value must be greater than 0');
    }
    if (current < 0) {
      throw new Error('Current value cannot be negative');
    }

    // Calculate percentage (cap at 999% to avoid extreme values)
    const percentage = Math.min((current / target) * 100, 999);
    
    // Calculate remaining (can be negative if exceeded)
    const remaining = target - current;
    
    // Check if target is exceeded
    const isExceeded = current > target;

    return {
      current: Math.round(current * 100) / 100, // Round to 2 decimal places
      target: Math.round(target * 100) / 100,
      percentage: Math.round(percentage * 100) / 100,
      remaining: Math.round(remaining * 100) / 100,
      isExceeded,
    };
  }

  /**
   * Helper method to scale a nutritional value by a ratio
   * Rounds to appropriate precision to avoid floating point issues
   */
  private scaleValue(value: number, ratio: number): number {
    const scaled = value * ratio;
    // Round to 2 decimal places for most values
    return Math.round(scaled * 100) / 100;
  }

  /**
   * Helper method to create zero nutrition values
   */
  private createZeroNutrition(): NutritionalInfo {
    return {
      calories: 0,
      protein: 0,
      carbohydrates: 0,
      fat: 0,
    };
  }

  /**
   * Helper method to check if a value is a valid number
   */
  private isValidNumber(value: any): value is number {
    return typeof value === 'number' && !isNaN(value) && isFinite(value);
  }

  /**
   * Helper method to round nutritional values to appropriate precision
   */
  private roundNutritionalValues(nutrition: NutritionalInfo): NutritionalInfo {
    const rounded: NutritionalInfo = {
      calories: Math.round(nutrition.calories * 100) / 100,
      protein: Math.round(nutrition.protein * 100) / 100,
      carbohydrates: Math.round(nutrition.carbohydrates * 100) / 100,
      fat: Math.round(nutrition.fat * 100) / 100,
    };

    // Round optional fields if they exist
    if (nutrition.fiber !== undefined) {
      rounded.fiber = Math.round(nutrition.fiber * 100) / 100;
    }
    if (nutrition.sugar !== undefined) {
      rounded.sugar = Math.round(nutrition.sugar * 100) / 100;
    }
    if (nutrition.sodium !== undefined) {
      rounded.sodium = Math.round(nutrition.sodium * 100) / 100;
    }
    if (nutrition.cholesterol !== undefined) {
      rounded.cholesterol = Math.round(nutrition.cholesterol * 100) / 100;
    }

    // Round vitamins if they exist
    if (nutrition.vitamins) {
      rounded.vitamins = {};
      for (const [vitamin, value] of Object.entries(nutrition.vitamins)) {
        rounded.vitamins[vitamin] = Math.round(value * 100) / 100;
      }
    }

    // Round minerals if they exist
    if (nutrition.minerals) {
      rounded.minerals = {};
      for (const [mineral, value] of Object.entries(nutrition.minerals)) {
        rounded.minerals[mineral] = Math.round(value * 100) / 100;
      }
    }

    return rounded;
  }
}