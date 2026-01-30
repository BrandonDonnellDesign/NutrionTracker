/**
 * Sample data for testing and demonstration purposes
 */

import { FoodItem } from '../types';

export const sampleFoodItems: FoodItem[] = [
  {
    id: 'apple-1',
    name: 'Apple',
    brand: 'Fresh Farms',
    barcode: '1234567890123',
    servingSize: 100,
    servingUnit: 'g',
    nutritionalInfo: {
      calories: 52,
      protein: 0.3,
      carbohydrates: 14,
      fat: 0.2,
      fiber: 2.4,
      sugar: 10.4,
      sodium: 1,
    },
    ingredients: ['Apple'],
    allergens: [],
    categories: ['fruits', 'fresh']
  },
  {
    id: 'banana-1',
    name: 'Banana',
    brand: 'Tropical Fruits Co',
    servingSize: 100,
    servingUnit: 'g',
    nutritionalInfo: {
      calories: 89,
      protein: 1.1,
      carbohydrates: 23,
      fat: 0.3,
      fiber: 2.6,
      sugar: 12.2,
      sodium: 1,
    },
    ingredients: ['Banana'],
    categories: ['fruits', 'tropical']
  },
  {
    id: 'chicken-breast-1',
    name: 'Chicken Breast',
    brand: 'Premium Poultry',
    servingSize: 100,
    servingUnit: 'g',
    nutritionalInfo: {
      calories: 165,
      protein: 31,
      carbohydrates: 0,
      fat: 3.6,
      sodium: 74,
      cholesterol: 85,
    },
    categories: ['meat', 'poultry', 'protein']
  },
  {
    id: 'brown-rice-1',
    name: 'Brown Rice',
    brand: 'Whole Grains',
    servingSize: 100,
    servingUnit: 'g',
    nutritionalInfo: {
      calories: 111,
      protein: 2.6,
      carbohydrates: 23,
      fat: 0.9,
      fiber: 1.8,
      sodium: 5,
    },
    categories: ['grains', 'whole-grains']
  },
  {
    id: 'greek-yogurt-1',
    name: 'Greek Yogurt',
    brand: 'Creamy Dairy',
    servingSize: 100,
    servingUnit: 'g',
    nutritionalInfo: {
      calories: 59,
      protein: 10,
      carbohydrates: 3.6,
      fat: 0.4,
      sugar: 3.6,
      sodium: 36,
      cholesterol: 5,
    },
    categories: ['dairy', 'yogurt', 'protein']
  }
];

export const createMockFoodDatabaseService = () => {
  return {
    searchByName: async (query: string, limit = 10) => {
      const filteredItems = sampleFoodItems.filter(item =>
        item.name.toLowerCase().includes(query.toLowerCase()) ||
        (item.brand && item.brand.toLowerCase().includes(query.toLowerCase())) ||
        (item.categories && item.categories.some(cat => cat.toLowerCase().includes(query.toLowerCase())))
      );

      return {
        items: filteredItems.slice(0, limit),
        totalCount: filteredItems.length,
        hasMore: filteredItems.length > limit
      };
    },

    searchByBarcode: async (barcode: string) => {
      const item = sampleFoodItems.find(item => item.barcode === barcode);
      return item || null;
    },

    getFoodDetails: async (foodId: string) => {
      const item = sampleFoodItems.find(item => item.id === foodId);
      return item || null;
    }
  };
};