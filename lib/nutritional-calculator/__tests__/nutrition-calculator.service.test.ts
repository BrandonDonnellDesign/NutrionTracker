/**
 * Unit tests for NutritionCalculatorService
 * Tests specific examples, edge cases, and error conditions
 */

import { NutritionCalculatorServiceImpl } from '../services/nutrition-calculator.service';
import { NutritionalInfo, LogEntry, NutritionalTargets } from '../types';

describe('NutritionCalculatorService', () => {
  let service: NutritionCalculatorServiceImpl;

  beforeEach(() => {
    service = new NutritionCalculatorServiceImpl();
  });

  describe('calculateNutritionForServing', () => {
    const baseNutrition: NutritionalInfo = {
      calories: 100,
      protein: 10,
      carbohydrates: 15,
      fat: 5,
      fiber: 3,
      sugar: 8,
      sodium: 200,
      cholesterol: 10,
      vitamins: { 'vitamin-c': 60 },
      minerals: { calcium: 150 },
    };

    test('should calculate proportional nutrition for double serving', () => {
      const result = service.calculateNutritionForServing(baseNutrition, 100, 200);

      expect(result.calories).toBe(200);
      expect(result.protein).toBe(20);
      expect(result.carbohydrates).toBe(30);
      expect(result.fat).toBe(10);
      expect(result.fiber).toBe(6);
      expect(result.sugar).toBe(16);
      expect(result.sodium).toBe(400);
      expect(result.cholesterol).toBe(20);
      expect(result.vitamins?.['vitamin-c']).toBe(120);
      expect(result.minerals?.calcium).toBe(300);
    });

    test('should calculate proportional nutrition for half serving', () => {
      const result = service.calculateNutritionForServing(baseNutrition, 100, 50);

      expect(result.calories).toBe(50);
      expect(result.protein).toBe(5);
      expect(result.carbohydrates).toBe(7.5);
      expect(result.fat).toBe(2.5);
      expect(result.fiber).toBe(1.5);
      expect(result.sugar).toBe(4);
      expect(result.sodium).toBe(100);
      expect(result.cholesterol).toBe(5);
      expect(result.vitamins?.['vitamin-c']).toBe(30);
      expect(result.minerals?.calcium).toBe(75);
    });

    test('should handle zero serving size', () => {
      const result = service.calculateNutritionForServing(baseNutrition, 100, 0);

      expect(result.calories).toBe(0);
      expect(result.protein).toBe(0);
      expect(result.carbohydrates).toBe(0);
      expect(result.fat).toBe(0);
      expect(result.fiber).toBeUndefined();
      expect(result.sugar).toBeUndefined();
      expect(result.sodium).toBeUndefined();
      expect(result.cholesterol).toBeUndefined();
      expect(result.vitamins).toBeUndefined();
      expect(result.minerals).toBeUndefined();
    });

    test('should handle nutrition with only required fields', () => {
      const minimalNutrition: NutritionalInfo = {
        calories: 80,
        protein: 4,
        carbohydrates: 12,
        fat: 2,
      };

      const result = service.calculateNutritionForServing(minimalNutrition, 50, 100);

      expect(result.calories).toBe(160);
      expect(result.protein).toBe(8);
      expect(result.carbohydrates).toBe(24);
      expect(result.fat).toBe(4);
      expect(result.fiber).toBeUndefined();
      expect(result.sugar).toBeUndefined();
      expect(result.sodium).toBeUndefined();
      expect(result.cholesterol).toBeUndefined();
      expect(result.vitamins).toBeUndefined();
      expect(result.minerals).toBeUndefined();
    });

    test('should handle fractional serving sizes', () => {
      const result = service.calculateNutritionForServing(baseNutrition, 100, 33.33);

      expect(result.calories).toBe(33.33);
      expect(result.protein).toBe(3.33);
      expect(result.carbohydrates).toBe(5);
      expect(result.fat).toBe(1.67);
    });

    test('should throw error for zero base serving', () => {
      expect(() => {
        service.calculateNutritionForServing(baseNutrition, 0, 100);
      }).toThrow('Base serving size must be greater than 0');
    });

    test('should throw error for negative base serving', () => {
      expect(() => {
        service.calculateNutritionForServing(baseNutrition, -50, 100);
      }).toThrow('Base serving size must be greater than 0');
    });

    test('should throw error for negative actual serving', () => {
      expect(() => {
        service.calculateNutritionForServing(baseNutrition, 100, -50);
      }).toThrow('Actual serving size cannot be negative');
    });

    test('should handle very small serving sizes', () => {
      const result = service.calculateNutritionForServing(baseNutrition, 100, 0.1);

      expect(result.calories).toBe(0.1);
      expect(result.protein).toBe(0.01);
      expect(result.carbohydrates).toBe(0.02);
      expect(result.fat).toBe(0.01);
    });

    test('should handle very large serving sizes', () => {
      const result = service.calculateNutritionForServing(baseNutrition, 100, 10000);

      expect(result.calories).toBe(10000);
      expect(result.protein).toBe(1000);
      expect(result.carbohydrates).toBe(1500);
      expect(result.fat).toBe(500);
    });
  });

  describe('aggregateDailyNutrition', () => {
    const createLogEntry = (id: string, nutrition: NutritionalInfo): LogEntry => ({
      id,
      foodItem: {
        id: `food-${id}`,
        name: `Food ${id}`,
        servingSize: 100,
        servingUnit: 'g',
        nutritionalInfo: nutrition,
      },
      servingSize: 100,
      servingUnit: 'g',
      timestamp: new Date(),
      nutritionalValues: nutrition,
    });

    test('should aggregate nutrition from multiple entries', () => {
      const entries: LogEntry[] = [
        createLogEntry('1', {
          calories: 100,
          protein: 10,
          carbohydrates: 15,
          fat: 5,
          fiber: 3,
          sodium: 200,
        }),
        createLogEntry('2', {
          calories: 150,
          protein: 8,
          carbohydrates: 20,
          fat: 7,
          fiber: 2,
          sodium: 300,
        }),
        createLogEntry('3', {
          calories: 80,
          protein: 5,
          carbohydrates: 12,
          fat: 3,
          sugar: 6,
          cholesterol: 15,
        }),
      ];

      const result = service.aggregateDailyNutrition(entries);

      expect(result.calories).toBe(330);
      expect(result.protein).toBe(23);
      expect(result.carbohydrates).toBe(47);
      expect(result.fat).toBe(15);
      expect(result.fiber).toBe(5);
      expect(result.sugar).toBe(6);
      expect(result.sodium).toBe(500);
      expect(result.cholesterol).toBe(15);
    });

    test('should handle empty entries array', () => {
      const result = service.aggregateDailyNutrition([]);

      expect(result.calories).toBe(0);
      expect(result.protein).toBe(0);
      expect(result.carbohydrates).toBe(0);
      expect(result.fat).toBe(0);
      expect(result.fiber).toBeUndefined();
      expect(result.sugar).toBeUndefined();
      expect(result.sodium).toBeUndefined();
      expect(result.cholesterol).toBeUndefined();
      expect(result.vitamins).toBeUndefined();
      expect(result.minerals).toBeUndefined();
    });

    test('should handle null entries array', () => {
      const result = service.aggregateDailyNutrition(null as any);

      expect(result.calories).toBe(0);
      expect(result.protein).toBe(0);
      expect(result.carbohydrates).toBe(0);
      expect(result.fat).toBe(0);
    });

    test('should aggregate vitamins and minerals', () => {
      const entries: LogEntry[] = [
        createLogEntry('1', {
          calories: 100,
          protein: 10,
          carbohydrates: 15,
          fat: 5,
          vitamins: { 'vitamin-c': 30, 'vitamin-d': 10 },
          minerals: { calcium: 100, iron: 5 },
        }),
        createLogEntry('2', {
          calories: 150,
          protein: 8,
          carbohydrates: 20,
          fat: 7,
          vitamins: { 'vitamin-c': 20, 'vitamin-b12': 2 },
          minerals: { calcium: 50, magnesium: 25 },
        }),
      ];

      const result = service.aggregateDailyNutrition(entries);

      expect(result.vitamins?.['vitamin-c']).toBe(50);
      expect(result.vitamins?.['vitamin-d']).toBe(10);
      expect(result.vitamins?.['vitamin-b12']).toBe(2);
      expect(result.minerals?.calcium).toBe(150);
      expect(result.minerals?.iron).toBe(5);
      expect(result.minerals?.magnesium).toBe(25);
    });

    test('should handle entries with missing optional fields', () => {
      const entries: LogEntry[] = [
        createLogEntry('1', {
          calories: 100,
          protein: 10,
          carbohydrates: 15,
          fat: 5,
          fiber: 3,
        }),
        createLogEntry('2', {
          calories: 150,
          protein: 8,
          carbohydrates: 20,
          fat: 7,
          // No fiber
        }),
      ];

      const result = service.aggregateDailyNutrition(entries);

      expect(result.calories).toBe(250);
      expect(result.protein).toBe(18);
      expect(result.carbohydrates).toBe(35);
      expect(result.fat).toBe(12);
      expect(result.fiber).toBe(3); // Only from first entry
    });

    test('should handle entries with zero values', () => {
      const entries: LogEntry[] = [
        createLogEntry('1', {
          calories: 0,
          protein: 0,
          carbohydrates: 0,
          fat: 0,
        }),
        createLogEntry('2', {
          calories: 100,
          protein: 10,
          carbohydrates: 15,
          fat: 5,
        }),
      ];

      const result = service.aggregateDailyNutrition(entries);

      expect(result.calories).toBe(100);
      expect(result.protein).toBe(10);
      expect(result.carbohydrates).toBe(15);
      expect(result.fat).toBe(5);
    });
  });

  describe('validateNutritionalData', () => {
    test('should validate correct nutritional data', () => {
      const nutrition: NutritionalInfo = {
        calories: 250,
        protein: 15,
        carbohydrates: 30,
        fat: 8,
        fiber: 5,
        sugar: 12,
        sodium: 400,
        cholesterol: 20,
        vitamins: { 'vitamin-c': 60 },
        minerals: { calcium: 200 },
      };

      const result = service.validateNutritionalData(nutrition);

      expect(result.isValid).toBe(true);
      expect(result.errors).toHaveLength(0);
      expect(result.warnings).toHaveLength(0);
    });

    test('should detect negative values', () => {
      const nutrition: NutritionalInfo = {
        calories: -100,
        protein: -5,
        carbohydrates: 30,
        fat: 8,
      };

      const result = service.validateNutritionalData(nutrition);

      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('Calories cannot be negative');
      expect(result.errors).toContain('Protein cannot be negative');
    });

    test('should detect invalid number types', () => {
      const nutrition: NutritionalInfo = {
        calories: NaN,
        protein: Infinity,
        carbohydrates: 30,
        fat: 8,
      };

      const result = service.validateNutritionalData(nutrition);

      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('Calories must be a valid number');
      expect(result.errors).toContain('Protein must be a valid number');
    });

    test('should warn about extremely high values', () => {
      const nutrition: NutritionalInfo = {
        calories: 10000,
        protein: 150,
        carbohydrates: 120,
        fat: 110,
        sodium: 60000,
        cholesterol: 1500,
      };

      const result = service.validateNutritionalData(nutrition);

      expect(result.isValid).toBe(true);
      expect(result.warnings).toContain('Calories value seems extremely high (>9999 kcal per 100g)');
      expect(result.warnings).toContain('Protein value seems extremely high (>100g per 100g)');
      expect(result.warnings).toContain('Carbohydrates value seems extremely high (>100g per 100g)');
      expect(result.warnings).toContain('Fat value seems extremely high (>100g per 100g)');
      expect(result.warnings).toContain('Sodium value seems extremely high (>50000mg per 100g)');
      expect(result.warnings).toContain('Cholesterol value seems extremely high (>1000mg per 100g)');
    });

    test('should validate optional fields', () => {
      const nutrition: NutritionalInfo = {
        calories: 100,
        protein: 10,
        carbohydrates: 15,
        fat: 5,
        fiber: -2,
        sugar: NaN,
      };

      const result = service.validateNutritionalData(nutrition);

      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('Fiber cannot be negative');
      expect(result.errors).toContain('Sugar must be a valid number');
    });

    test('should validate vitamins and minerals', () => {
      const nutrition: NutritionalInfo = {
        calories: 100,
        protein: 10,
        carbohydrates: 15,
        fat: 5,
        vitamins: { 'vitamin-c': -10, 'vitamin-d': NaN },
        minerals: { calcium: -50, iron: Infinity },
      };

      const result = service.validateNutritionalData(nutrition);

      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('Vitamin vitamin-c cannot be negative');
      expect(result.errors).toContain('Vitamin vitamin-d must be a valid number');
      expect(result.errors).toContain('Mineral calcium cannot be negative');
      expect(result.errors).toContain('Mineral iron must be a valid number');
    });

    test('should warn about logical inconsistencies', () => {
      const nutrition: NutritionalInfo = {
        calories: 100,
        protein: 50,
        carbohydrates: 50,
        fat: 50, // Total = 150g, which exceeds 120g limit
      };

      const result = service.validateNutritionalData(nutrition);

      expect(result.isValid).toBe(true);
      expect(result.warnings).toContain('Total macronutrients exceed 120g per 100g, which may indicate data inconsistency');
    });

    test('should warn when sugar exceeds carbohydrates', () => {
      const nutrition: NutritionalInfo = {
        calories: 100,
        protein: 10,
        carbohydrates: 15,
        fat: 5,
        sugar: 20, // Sugar > carbohydrates
      };

      const result = service.validateNutritionalData(nutrition);

      expect(result.isValid).toBe(true);
      expect(result.warnings).toContain('Sugar content exceeds total carbohydrates, which may indicate data inconsistency');
    });

    test('should handle minimal nutrition data', () => {
      const nutrition: NutritionalInfo = {
        calories: 100,
        protein: 10,
        carbohydrates: 15,
        fat: 5,
      };

      const result = service.validateNutritionalData(nutrition);

      expect(result.isValid).toBe(true);
      expect(result.errors).toHaveLength(0);
      expect(result.warnings).toHaveLength(0);
    });

    test('should handle edge case values', () => {
      const nutrition: NutritionalInfo = {
        calories: 0,
        protein: 0,
        carbohydrates: 0,
        fat: 0,
        fiber: 0,
        sugar: 0,
        sodium: 0,
        cholesterol: 0,
      };

      const result = service.validateNutritionalData(nutrition);

      expect(result.isValid).toBe(true);
      expect(result.errors).toHaveLength(0);
      expect(result.warnings).toHaveLength(0);
    });
  });

  describe('calculateProgressTowardsTargets', () => {
    const targets: NutritionalTargets = {
      calories: 2000,
      protein: 150,
      carbohydrates: 250,
      fat: 65,
    };

    test('should calculate progress when exactly meeting targets', () => {
      const currentNutrition: NutritionalInfo = {
        calories: 2000,
        protein: 150,
        carbohydrates: 250,
        fat: 65,
      };

      const result = service.calculateProgressTowardsTargets(currentNutrition, targets);

      expect(result.calories.current).toBe(2000);
      expect(result.calories.target).toBe(2000);
      expect(result.calories.percentage).toBe(100);
      expect(result.calories.remaining).toBe(0);
      expect(result.calories.isExceeded).toBe(false);

      expect(result.protein.current).toBe(150);
      expect(result.protein.target).toBe(150);
      expect(result.protein.percentage).toBe(100);
      expect(result.protein.remaining).toBe(0);
      expect(result.protein.isExceeded).toBe(false);
    });

    test('should calculate progress when under targets', () => {
      const currentNutrition: NutritionalInfo = {
        calories: 1500,
        protein: 100,
        carbohydrates: 200,
        fat: 50,
      };

      const result = service.calculateProgressTowardsTargets(currentNutrition, targets);

      expect(result.calories.current).toBe(1500);
      expect(result.calories.target).toBe(2000);
      expect(result.calories.percentage).toBe(75);
      expect(result.calories.remaining).toBe(500);
      expect(result.calories.isExceeded).toBe(false);

      expect(result.protein.current).toBe(100);
      expect(result.protein.target).toBe(150);
      expect(result.protein.percentage).toBe(66.67);
      expect(result.protein.remaining).toBe(50);
      expect(result.protein.isExceeded).toBe(false);
    });

    test('should calculate progress when exceeding targets', () => {
      const currentNutrition: NutritionalInfo = {
        calories: 2500,
        protein: 200,
        carbohydrates: 300,
        fat: 80,
      };

      const result = service.calculateProgressTowardsTargets(currentNutrition, targets);

      expect(result.calories.current).toBe(2500);
      expect(result.calories.target).toBe(2000);
      expect(result.calories.percentage).toBe(125);
      expect(result.calories.remaining).toBe(-500);
      expect(result.calories.isExceeded).toBe(true);

      expect(result.protein.current).toBe(200);
      expect(result.protein.target).toBe(150);
      expect(result.protein.percentage).toBe(133.33);
      expect(result.protein.remaining).toBe(-50);
      expect(result.protein.isExceeded).toBe(true);
    });

    test('should handle zero current values', () => {
      const currentNutrition: NutritionalInfo = {
        calories: 0,
        protein: 0,
        carbohydrates: 0,
        fat: 0,
      };

      const result = service.calculateProgressTowardsTargets(currentNutrition, targets);

      expect(result.calories.current).toBe(0);
      expect(result.calories.target).toBe(2000);
      expect(result.calories.percentage).toBe(0);
      expect(result.calories.remaining).toBe(2000);
      expect(result.calories.isExceeded).toBe(false);
    });

    test('should handle fractional values correctly', () => {
      const currentNutrition: NutritionalInfo = {
        calories: 1333.33,
        protein: 66.67,
        carbohydrates: 166.67,
        fat: 43.33,
      };

      const result = service.calculateProgressTowardsTargets(currentNutrition, targets);

      expect(result.calories.current).toBe(1333.33);
      expect(result.calories.percentage).toBe(66.67);
      expect(result.calories.remaining).toBe(666.67);

      expect(result.protein.current).toBe(66.67);
      expect(result.protein.percentage).toBe(44.45);
      expect(result.protein.remaining).toBe(83.33);
    });

    test('should cap percentage at 999% for extreme values', () => {
      const currentNutrition: NutritionalInfo = {
        calories: 50000, // 2500% of target
        protein: 150,
        carbohydrates: 250,
        fat: 65,
      };

      const result = service.calculateProgressTowardsTargets(currentNutrition, targets);

      expect(result.calories.percentage).toBe(999);
      expect(result.calories.isExceeded).toBe(true);
    });

    test('should throw error for missing current nutrition', () => {
      expect(() => {
        service.calculateProgressTowardsTargets(null as any, targets);
      }).toThrow('Current nutrition data is required');
    });

    test('should throw error for missing targets', () => {
      const currentNutrition: NutritionalInfo = {
        calories: 1500,
        protein: 100,
        carbohydrates: 200,
        fat: 50,
      };

      expect(() => {
        service.calculateProgressTowardsTargets(currentNutrition, null as any);
      }).toThrow('Nutritional targets are required');
    });

    test('should throw error for zero target values', () => {
      const currentNutrition: NutritionalInfo = {
        calories: 1500,
        protein: 100,
        carbohydrates: 200,
        fat: 50,
      };

      const invalidTargets: NutritionalTargets = {
        calories: 0,
        protein: 150,
        carbohydrates: 250,
        fat: 65,
      };

      expect(() => {
        service.calculateProgressTowardsTargets(currentNutrition, invalidTargets);
      }).toThrow('Target value must be greater than 0');
    });

    test('should throw error for negative target values', () => {
      const currentNutrition: NutritionalInfo = {
        calories: 1500,
        protein: 100,
        carbohydrates: 200,
        fat: 50,
      };

      const invalidTargets: NutritionalTargets = {
        calories: 2000,
        protein: -150,
        carbohydrates: 250,
        fat: 65,
      };

      expect(() => {
        service.calculateProgressTowardsTargets(currentNutrition, invalidTargets);
      }).toThrow('Target value must be greater than 0');
    });

    test('should throw error for negative current values', () => {
      const currentNutrition: NutritionalInfo = {
        calories: -1500,
        protein: 100,
        carbohydrates: 200,
        fat: 50,
      };

      expect(() => {
        service.calculateProgressTowardsTargets(currentNutrition, targets);
      }).toThrow('Current value cannot be negative');
    });

    test('should handle very small target values', () => {
      const smallTargets: NutritionalTargets = {
        calories: 0.1,
        protein: 0.01,
        carbohydrates: 0.05,
        fat: 0.02,
      };

      const currentNutrition: NutritionalInfo = {
        calories: 0.05,
        protein: 0.005,
        carbohydrates: 0.025,
        fat: 0.01,
      };

      const result = service.calculateProgressTowardsTargets(currentNutrition, smallTargets);

      expect(result.calories.percentage).toBe(50);
      expect(result.protein.percentage).toBe(50);
      expect(result.carbohydrates.percentage).toBe(50);
      expect(result.fat.percentage).toBe(50);
    });

    test('should handle integration with aggregated daily nutrition', () => {
      // Create log entries that sum to specific values
      const entries: LogEntry[] = [
        {
          id: '1',
          foodItem: {
            id: 'food-1',
            name: 'Food 1',
            servingSize: 100,
            servingUnit: 'g',
            nutritionalInfo: { calories: 500, protein: 25, carbohydrates: 60, fat: 15 },
          },
          servingSize: 100,
          servingUnit: 'g',
          timestamp: new Date(),
          nutritionalValues: { calories: 500, protein: 25, carbohydrates: 60, fat: 15 },
        },
        {
          id: '2',
          foodItem: {
            id: 'food-2',
            name: 'Food 2',
            servingSize: 100,
            servingUnit: 'g',
            nutritionalInfo: { calories: 1000, protein: 75, carbohydrates: 140, fat: 35 },
          },
          servingSize: 100,
          servingUnit: 'g',
          timestamp: new Date(),
          nutritionalValues: { calories: 1000, protein: 75, carbohydrates: 140, fat: 35 },
        },
      ];

      // Aggregate daily nutrition
      const dailyNutrition = service.aggregateDailyNutrition(entries);
      
      // Calculate progress
      const progress = service.calculateProgressTowardsTargets(dailyNutrition, targets);

      // Verify the integration works correctly
      expect(progress.calories.current).toBe(1500); // 500 + 1000
      expect(progress.calories.percentage).toBe(75); // 1500/2000 * 100
      expect(progress.protein.current).toBe(100); // 25 + 75
      expect(progress.protein.percentage).toBe(66.67); // 100/150 * 100
    });
  });
});