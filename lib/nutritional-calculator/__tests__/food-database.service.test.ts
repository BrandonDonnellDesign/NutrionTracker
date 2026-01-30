/**
 * Unit tests for FoodDatabaseService
 * Tests barcode lookup, food search, and error handling
 */

import { FoodDatabaseServiceImpl } from '../services/food-database.service';
import { FoodItem, OpenFoodFactsResponse } from '../types';

// Mock fetch globally
global.fetch = jest.fn();
const mockFetch = fetch as jest.MockedFunction<typeof fetch>;

describe('FoodDatabaseService', () => {
  let service: FoodDatabaseServiceImpl;

  beforeEach(() => {
    service = new FoodDatabaseServiceImpl();
    mockFetch.mockClear();
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('searchByBarcode', () => {
    it('should return food item for valid barcode with complete data', async () => {
      const mockResponse: OpenFoodFactsResponse = {
        status: 1,
        product: {
          product_name: 'Test Product',
          brands: 'Test Brand',
          code: '1234567890123',
          nutriments: {
            'energy-kcal_100g': 250,
            'proteins_100g': 10,
            'carbohydrates_100g': 30,
            'fat_100g': 15,
            'fiber_100g': 5,
            'sugars_100g': 20,
            'sodium_100g': 0.5
          },
          ingredients_text: 'ingredient1, ingredient2, ingredient3',
          allergens: 'gluten, milk',
          categories: 'snacks, cookies'
        }
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => mockResponse
      } as Response);

      const result = await service.searchByBarcode('1234567890123');

      expect(result).toEqual({
        id: '1234567890123',
        name: 'Test Product',
        brand: 'Test Brand',
        barcode: '1234567890123',
        servingSize: 100,
        servingUnit: 'g',
        nutritionalInfo: {
          calories: 250,
          protein: 10,
          carbohydrates: 30,
          fat: 15,
          fiber: 5,
          sugar: 20,
          sodium: 500, // Converted from g to mg
          cholesterol: undefined
        },
        ingredients: ['ingredient1', 'ingredient2', 'ingredient3'],
        allergens: ['gluten', 'milk'],
        categories: ['snacks', 'cookies']
      });

      expect(mockFetch).toHaveBeenCalledWith(
        'https://world.openfoodfacts.org/api/v0/product/1234567890123.json',
        expect.objectContaining({
          headers: expect.objectContaining({
            'User-Agent': expect.stringContaining('NutritionalCalculator')
          })
        })
      );
    });

    it('should return food item with minimal data when optional fields are missing', async () => {
      const mockResponse: OpenFoodFactsResponse = {
        status: 1,
        product: {
          product_name: 'Minimal Product',
          code: '1234567890123',
          nutriments: {
            'energy-kcal_100g': 100,
            'proteins_100g': 5,
            'carbohydrates_100g': 15,
            'fat_100g': 2
          }
        }
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => mockResponse
      } as Response);

      const result = await service.searchByBarcode('1234567890123');

      expect(result).toEqual({
        id: '1234567890123',
        name: 'Minimal Product',
        brand: undefined,
        barcode: '1234567890123',
        servingSize: 100,
        servingUnit: 'g',
        nutritionalInfo: {
          calories: 100,
          protein: 5,
          carbohydrates: 15,
          fat: 2,
          fiber: undefined,
          sugar: undefined,
          sodium: undefined,
          cholesterol: undefined
        },
        ingredients: undefined,
        allergens: undefined,
        categories: undefined
      });
    });

    it('should return null for product not found (404)', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 404
      } as Response);

      const result = await service.searchByBarcode('9999999999999');
      expect(result).toBeNull();
    });

    it('should return null for invalid product response', async () => {
      const mockResponse: OpenFoodFactsResponse = {
        status: 0
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => mockResponse
      } as Response);

      const result = await service.searchByBarcode('1234567890123');
      expect(result).toBeNull();
    });

    it('should handle invalid barcode formats', async () => {
      const result = await service.searchByBarcode('invalid');
      expect(result).toBeNull();
    });

    it('should normalize barcode by removing non-digits', async () => {
      const mockResponse: OpenFoodFactsResponse = {
        status: 1,
        product: {
          product_name: 'Test Product',
          code: '1234567890123',
          nutriments: {
            'energy-kcal_100g': 100,
            'proteins_100g': 5,
            'carbohydrates_100g': 15,
            'fat_100g': 2
          }
        }
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => mockResponse
      } as Response);

      const result = await service.searchByBarcode('123-456-789-0123');
      expect(result).not.toBeNull();
      expect(mockFetch).toHaveBeenCalledWith(
        'https://world.openfoodfacts.org/api/v0/product/1234567890123.json',
        expect.any(Object)
      );
    });

    it('should throw error for API failures', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 500
      } as Response);

      await expect(service.searchByBarcode('1234567890123'))
        .rejects.toThrow('Failed to search by barcode');
    });

    it('should retry on network failures', async () => {
      // First two attempts fail, third succeeds
      mockFetch
        .mockRejectedValueOnce(new Error('Network error'))
        .mockRejectedValueOnce(new Error('Network error'))
        .mockResolvedValueOnce({
          ok: true,
          status: 200,
          json: async () => ({
            status: 1,
            product: {
              product_name: 'Test Product',
              code: '1234567890123',
              nutriments: { 'energy-kcal_100g': 100 }
            }
          })
        } as Response);

      const result = await service.searchByBarcode('1234567890123');
      expect(result).not.toBeNull();
      expect(mockFetch).toHaveBeenCalledTimes(3);
    });
  });

  describe('searchByName', () => {
    it('should return search results for valid query', async () => {
      const mockResponse = {
        products: [
          {
            product_name: 'Apple',
            brands: 'Fresh Brand',
            code: '1111111111111',
            nutriments: {
              'energy-kcal_100g': 52,
              'proteins_100g': 0.3,
              'carbohydrates_100g': 14,
              'fat_100g': 0.2
            }
          },
          {
            product_name: 'Apple Juice',
            brands: 'Juice Co',
            code: '2222222222222',
            nutriments: {
              'energy-kcal_100g': 46,
              'proteins_100g': 0.1,
              'carbohydrates_100g': 11,
              'fat_100g': 0.1
            }
          }
        ],
        count: 2,
        page: 1,
        page_count: 1
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => mockResponse
      } as Response);

      const result = await service.searchByName('apple', 10);

      expect(result.items).toHaveLength(2);
      expect(result.totalCount).toBe(2);
      expect(result.hasMore).toBe(false);
      expect(result.items[0].name).toBe('Apple');
      expect(result.items[1].name).toBe('Apple Juice');

      expect(mockFetch).toHaveBeenCalledWith(
        expect.stringContaining('search_terms=apple'),
        expect.any(Object)
      );
    });

    it('should return empty results for empty query', async () => {
      const result = await service.searchByName('', 10);
      
      expect(result).toEqual({
        items: [],
        totalCount: 0,
        hasMore: false
      });
      expect(mockFetch).not.toHaveBeenCalled();
    });

    it('should handle search API failures', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 500
      } as Response);

      await expect(service.searchByName('apple'))
        .rejects.toThrow('Failed to search by name');
    });

    it('should handle invalid search response format', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({ invalid: 'response' })
      } as Response);

      const result = await service.searchByName('apple');
      
      expect(result).toEqual({
        items: [],
        totalCount: 0,
        hasMore: false
      });
    });

    it('should skip invalid products in search results', async () => {
      const mockResponse = {
        products: [
          {
            product_name: 'Valid Product',
            code: '1111111111111',
            nutriments: { 'energy-kcal_100g': 100 }
          },
          {
            // Missing required fields
            nutriments: { 'energy-kcal_100g': 100 }
          },
          {
            product_name: 'Another Valid Product',
            code: '2222222222222',
            nutriments: { 'energy-kcal_100g': 200 }
          }
        ],
        count: 3
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => mockResponse
      } as Response);

      const result = await service.searchByName('product');
      
      expect(result.items).toHaveLength(2);
      expect(result.items[0].name).toBe('Valid Product');
      expect(result.items[1].name).toBe('Another Valid Product');
    });
  });

  describe('getFoodDetails', () => {
    it('should get food details by barcode', async () => {
      const mockResponse: OpenFoodFactsResponse = {
        status: 1,
        product: {
          product_name: 'Detailed Product',
          code: '1234567890123',
          nutriments: {
            'energy-kcal_100g': 300,
            'proteins_100g': 12,
            'carbohydrates_100g': 25,
            'fat_100g': 18
          }
        }
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => mockResponse
      } as Response);

      const result = await service.getFoodDetails('1234567890123');
      
      expect(result).not.toBeNull();
      expect(result!.name).toBe('Detailed Product');
      expect(result!.id).toBe('1234567890123');
    });

    it('should return null for non-existent food ID', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 404
      } as Response);

      const result = await service.getFoodDetails('nonexistent');
      expect(result).toBeNull();
    });

    it('should handle API errors gracefully', async () => {
      mockFetch.mockRejectedValueOnce(new Error('Network error'));

      await expect(service.getFoodDetails('1234567890123'))
        .rejects.toThrow('Failed to get food details');
    });
  });

  describe('barcode validation', () => {
    it('should validate UPC-A barcodes (12 digits)', async () => {
      const mockResponse: OpenFoodFactsResponse = {
        status: 1,
        product: {
          product_name: 'UPC-A Product',
          code: '123456789012',
          nutriments: { 'energy-kcal_100g': 100 }
        }
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => mockResponse
      } as Response);

      const result = await service.searchByBarcode('123456789012');
      expect(result).not.toBeNull();
    });

    it('should validate EAN-13 barcodes (13 digits)', async () => {
      const mockResponse: OpenFoodFactsResponse = {
        status: 1,
        product: {
          product_name: 'EAN-13 Product',
          code: '1234567890123',
          nutriments: { 'energy-kcal_100g': 100 }
        }
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => mockResponse
      } as Response);

      const result = await service.searchByBarcode('1234567890123');
      expect(result).not.toBeNull();
    });

    it('should reject invalid barcode lengths', async () => {
      const result = await service.searchByBarcode('12345'); // Too short
      expect(result).toBeNull();
    });

    it('should reject empty or non-string barcodes', async () => {
      const result1 = await service.searchByBarcode('');
      const result2 = await service.searchByBarcode('   ');
      
      expect(result1).toBeNull();
      expect(result2).toBeNull();
    });
  });

  describe('nutritional data validation', () => {
    it('should handle negative nutritional values by setting to zero', async () => {
      const mockResponse: OpenFoodFactsResponse = {
        status: 1,
        product: {
          product_name: 'Test Product',
          code: '1234567890123',
          nutriments: {
            'energy-kcal_100g': -50, // Invalid negative value
            'proteins_100g': 10,
            'carbohydrates_100g': 20,
            'fat_100g': 5
          }
        }
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => mockResponse
      } as Response);

      const result = await service.searchByBarcode('1234567890123');
      
      expect(result).not.toBeNull();
      expect(result!.nutritionalInfo.calories).toBe(0); // Should be corrected to 0
    });

    it('should handle non-numeric nutritional values', async () => {
      const mockResponse: OpenFoodFactsResponse = {
        status: 1,
        product: {
          product_name: 'Test Product',
          code: '1234567890123',
          nutriments: {
            'energy-kcal_100g': 'invalid',
            'proteins_100g': null,
            'carbohydrates_100g': undefined,
            'fat_100g': 5
          }
        }
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => mockResponse
      } as Response);

      const result = await service.searchByBarcode('1234567890123');
      
      expect(result).not.toBeNull();
      expect(result!.nutritionalInfo.calories).toBe(0);
      expect(result!.nutritionalInfo.protein).toBe(0);
      expect(result!.nutritionalInfo.carbohydrates).toBe(0);
      expect(result!.nutritionalInfo.fat).toBe(5);
    });

    it('should convert sodium from grams to milligrams', async () => {
      const mockResponse: OpenFoodFactsResponse = {
        status: 1,
        product: {
          product_name: 'High Sodium Product',
          code: '1234567890123',
          nutriments: {
            'energy-kcal_100g': 100,
            'proteins_100g': 5,
            'carbohydrates_100g': 10,
            'fat_100g': 2,
            'sodium_100g': 1.5 // 1.5g should become 1500mg
          }
        }
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => mockResponse
      } as Response);

      const result = await service.searchByBarcode('1234567890123');
      
      expect(result).not.toBeNull();
      expect(result!.nutritionalInfo.sodium).toBe(1500);
    });
  });
});