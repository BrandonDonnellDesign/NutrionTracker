/**
 * Integration test to verify the NutritionCalculatorService works with the type system
 */

import { NutritionCalculatorServiceImpl } from '../services';
import { NutritionalInfo, LogEntry, NutritionalTargets } from '../types';

describe('NutritionCalculatorService Integration', () => {
  test('should work with TypeScript interfaces', () => {
    const service = new NutritionCalculatorServiceImpl();
    
    // Test that the service implements the interface correctly
    expect(service).toHaveProperty('calculateNutritionForServing');
    expect(service).toHaveProperty('aggregateDailyNutrition');
    expect(service).toHaveProperty('calculateProgressTowardsTargets');
    expect(service).toHaveProperty('validateNutritionalData');
    
    // Test that methods are functions
    expect(typeof service.calculateNutritionForServing).toBe('function');
    expect(typeof service.aggregateDailyNutrition).toBe('function');
    expect(typeof service.calculateProgressTowardsTargets).toBe('function');
    expect(typeof service.validateNutritionalData).toBe('function');
  });

  test('should handle real-world food data', () => {
    const service = new NutritionCalculatorServiceImpl();
    
    // Example: Apple nutrition per 100g
    const appleNutrition: NutritionalInfo = {
      calories: 52,
      protein: 0.3,
      carbohydrates: 14,
      fat: 0.2,
      fiber: 2.4,
      sugar: 10.4,
    };

    // Calculate for a medium apple (150g)
    const result = service.calculateNutritionForServing(appleNutrition, 100, 150);
    
    expect(result.calories).toBe(78);
    expect(result.protein).toBe(0.45);
    expect(result.carbohydrates).toBe(21);
    expect(result.fat).toBe(0.3);
    expect(result.fiber).toBe(3.6);
    expect(result.sugar).toBe(15.6);
  });

  test('should validate real-world food data', () => {
    const service = new NutritionCalculatorServiceImpl();
    
    // Example: Realistic bread nutrition
    const breadNutrition: NutritionalInfo = {
      calories: 265,
      protein: 9,
      carbohydrates: 49,
      fat: 3.2,
      fiber: 2.7,
      sugar: 5.7,
      sodium: 491,
    };

    const validation = service.validateNutritionalData(breadNutrition);
    
    expect(validation.isValid).toBe(true);
    expect(validation.errors).toHaveLength(0);
    // Should have no warnings for realistic values
    expect(validation.warnings).toHaveLength(0);
  });

  test('should complete full daily tracking workflow with progress calculation', () => {
    const service = new NutritionCalculatorServiceImpl();
    
    // Define recommended daily targets
    const dailyTargets: NutritionalTargets = {
      calories: 2000,
      protein: 150,
      carbohydrates: 250,
      fat: 65,
    };

    // Create sample log entries for a day
    const logEntries: LogEntry[] = [
      {
        id: 'breakfast-1',
        foodItem: {
          id: 'oatmeal',
          name: 'Steel Cut Oatmeal',
          brand: 'Quaker',
          servingSize: 40,
          servingUnit: 'g',
          nutritionalInfo: {
            calories: 150,
            protein: 5,
            carbohydrates: 27,
            fat: 3,
            fiber: 4,
          },
        },
        servingSize: 40,
        servingUnit: 'g',
        timestamp: new Date('2024-01-15T08:00:00Z'),
        nutritionalValues: {
          calories: 150,
          protein: 5,
          carbohydrates: 27,
          fat: 3,
          fiber: 4,
        },
      },
      {
        id: 'lunch-1',
        foodItem: {
          id: 'chicken-breast',
          name: 'Grilled Chicken Breast',
          servingSize: 100,
          servingUnit: 'g',
          nutritionalInfo: {
            calories: 165,
            protein: 31,
            carbohydrates: 0,
            fat: 3.6,
          },
        },
        servingSize: 150, // 1.5 servings
        servingUnit: 'g',
        timestamp: new Date('2024-01-15T12:30:00Z'),
        nutritionalValues: service.calculateNutritionForServing(
          { calories: 165, protein: 31, carbohydrates: 0, fat: 3.6 },
          100,
          150
        ),
      },
    ];

    // Step 1: Aggregate daily nutrition
    const dailyNutrition = service.aggregateDailyNutrition(logEntries);

    // Verify aggregation results
    expect(dailyNutrition.calories).toBeCloseTo(397.5, 1); // 150 + 247.5
    expect(dailyNutrition.protein).toBeCloseTo(51.5, 1); // 5 + 46.5
    expect(dailyNutrition.carbohydrates).toBeCloseTo(27, 1); // 27 + 0
    expect(dailyNutrition.fat).toBeCloseTo(8.4, 1); // 3 + 5.4

    // Step 2: Calculate progress towards targets
    const progress = service.calculateProgressTowardsTargets(dailyNutrition, dailyTargets);

    // Verify progress calculations
    expect(progress.calories.current).toBeCloseTo(397.5, 1);
    expect(progress.calories.target).toBe(2000);
    expect(progress.calories.percentage).toBeCloseTo(19.88, 1);
    expect(progress.calories.remaining).toBeCloseTo(1602.5, 1);
    expect(progress.calories.isExceeded).toBe(false);

    expect(progress.protein.current).toBeCloseTo(51.5, 1);
    expect(progress.protein.target).toBe(150);
    expect(progress.protein.percentage).toBeCloseTo(34.33, 1);
    expect(progress.protein.remaining).toBeCloseTo(98.5, 1);
    expect(progress.protein.isExceeded).toBe(false);
  });
});