/**
 * Tests for TypeScript interfaces and type definitions
 */

import {
  NutritionalInfo,
  FoodItem,
  LogEntry,
  NutritionalTargets,
  SearchResult,
  ValidationResult,
  BarcodeValidationResult,
  CachedFood,
  DailyFoodLog,
  OpenFoodFactsResponse,
} from '../types';

describe('TypeScript Interfaces', () => {
  test('NutritionalInfo interface works correctly', () => {
    const nutrition: NutritionalInfo = {
      calories: 250,
      protein: 15,
      carbohydrates: 30,
      fat: 8,
      fiber: 5,
      sugar: 12,
      sodium: 400,
      cholesterol: 0,
      vitamins: { 'vitamin-c': 60 },
      minerals: { calcium: 200 },
    };

    expect(nutrition.calories).toBe(250);
    expect(nutrition.protein).toBe(15);
    expect(nutrition.vitamins?.['vitamin-c']).toBe(60);
  });

  test('FoodItem interface works correctly', () => {
    const foodItem: FoodItem = {
      id: 'food-123',
      name: 'Whole Wheat Bread',
      brand: 'Nature\'s Own',
      barcode: '1234567890123',
      servingSize: 28,
      servingUnit: 'g',
      nutritionalInfo: {
        calories: 80,
        protein: 4,
        carbohydrates: 14,
        fat: 1,
      },
      ingredients: ['whole wheat flour', 'water', 'yeast'],
      allergens: ['gluten'],
      categories: ['bread', 'bakery'],
    };

    expect(foodItem.id).toBe('food-123');
    expect(foodItem.name).toBe('Whole Wheat Bread');
    expect(foodItem.nutritionalInfo.calories).toBe(80);
    expect(foodItem.ingredients).toContain('whole wheat flour');
  });

  test('LogEntry interface works correctly', () => {
    const logEntry: LogEntry = {
      id: 'entry-456',
      foodItem: {
        id: 'food-123',
        name: 'Apple',
        servingSize: 100,
        servingUnit: 'g',
        nutritionalInfo: {
          calories: 52,
          protein: 0.3,
          carbohydrates: 14,
          fat: 0.2,
        },
      },
      servingSize: 150,
      servingUnit: 'g',
      timestamp: new Date('2024-01-15T10:30:00Z'),
      nutritionalValues: {
        calories: 78,
        protein: 0.45,
        carbohydrates: 21,
        fat: 0.3,
      },
    };

    expect(logEntry.id).toBe('entry-456');
    expect(logEntry.servingSize).toBe(150);
    expect(logEntry.nutritionalValues.calories).toBe(78);
  });

  test('SearchResult interface works correctly', () => {
    const searchResult: SearchResult = {
      items: [
        {
          id: 'food-1',
          name: 'Banana',
          servingSize: 100,
          servingUnit: 'g',
          nutritionalInfo: {
            calories: 89,
            protein: 1.1,
            carbohydrates: 23,
            fat: 0.3,
          },
        },
      ],
      totalCount: 1,
      hasMore: false,
    };

    expect(searchResult.items).toHaveLength(1);
    expect(searchResult.totalCount).toBe(1);
    expect(searchResult.hasMore).toBe(false);
  });

  test('ValidationResult interface works correctly', () => {
    const validationResult: ValidationResult = {
      isValid: false,
      errors: ['Calories cannot be negative'],
      warnings: ['Protein value seems low'],
    };

    expect(validationResult.isValid).toBe(false);
    expect(validationResult.errors).toContain('Calories cannot be negative');
    expect(validationResult.warnings).toContain('Protein value seems low');
  });

  test('BarcodeValidationResult interface works correctly', () => {
    const barcodeValidation: BarcodeValidationResult = {
      isValid: true,
      format: 'EAN-13',
      normalizedCode: '1234567890123',
    };

    expect(barcodeValidation.isValid).toBe(true);
    expect(barcodeValidation.format).toBe('EAN-13');
    expect(barcodeValidation.normalizedCode).toBe('1234567890123');
  });

  test('CachedFood interface works correctly', () => {
    const cachedFood: CachedFood = {
      key: 'barcode-1234567890123',
      food: {
        id: 'food-123',
        name: 'Test Food',
        servingSize: 100,
        servingUnit: 'g',
        nutritionalInfo: {
          calories: 100,
          protein: 5,
          carbohydrates: 15,
          fat: 3,
        },
      },
      cachedAt: new Date('2024-01-15T10:00:00Z'),
      expiresAt: new Date('2024-01-16T10:00:00Z'),
    };

    expect(cachedFood.key).toBe('barcode-1234567890123');
    expect(cachedFood.food.name).toBe('Test Food');
    expect(cachedFood.cachedAt).toBeInstanceOf(Date);
  });

  test('DailyFoodLog interface works correctly', () => {
    const dailyLog: DailyFoodLog = {
      date: '2024-01-15',
      entries: [],
      lastModified: new Date('2024-01-15T12:00:00Z'),
      version: 1,
    };

    expect(dailyLog.date).toBe('2024-01-15');
    expect(dailyLog.entries).toHaveLength(0);
    expect(dailyLog.version).toBe(1);
  });

  test('OpenFoodFactsResponse interface works correctly', () => {
    const apiResponse: OpenFoodFactsResponse = {
      status: 1,
      product: {
        product_name: 'Test Product',
        brands: 'Test Brand',
        code: '1234567890123',
        nutriments: {
          'energy-kcal_100g': 250,
          'proteins_100g': 10,
          'carbohydrates_100g': 30,
          'fat_100g': 8,
        },
        ingredients_text: 'flour, water, salt',
        allergens: 'gluten',
        categories: 'bread',
      },
    };

    expect(apiResponse.status).toBe(1);
    expect(apiResponse.product?.product_name).toBe('Test Product');
    expect(apiResponse.product?.nutriments['energy-kcal_100g']).toBe(250);
  });
});