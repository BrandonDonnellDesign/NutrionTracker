/**
 * Unit tests for StorageService
 * Tests localStorage functionality with error handling
 */

import { StorageServiceImpl } from '../services/storage.service';
import { LogEntry, FoodItem } from '../types';

// Setup mocks
beforeEach(() => {
  // Reset all mocks
  jest.clearAllMocks();
  
  // Setup localStorage mock
  const localStorageMock = {
    getItem: jest.fn(),
    setItem: jest.fn(),
    removeItem: jest.fn(),
    clear: jest.fn(),
    length: 0,
    key: jest.fn(),
  };
  Object.defineProperty(window, 'localStorage', {
    value: localStorageMock,
    writable: true,
  });

  // Setup IndexedDB mock
  (global as any).indexedDB = {
    open: jest.fn(),
    deleteDatabase: jest.fn(),
  };
});

// Test data
const createTestFoodItem = (): FoodItem => ({
  id: 'test-food-1',
  name: 'Test Apple',
  brand: 'Test Brand',
  barcode: '1234567890123',
  servingSize: 100,
  servingUnit: 'g',
  nutritionalInfo: {
    calories: 52,
    protein: 0.3,
    carbohydrates: 14,
    fat: 0.2,
    fiber: 2.4,
    sugar: 10,
    sodium: 1,
  },
  ingredients: ['Apple'],
  allergens: [],
  categories: ['Fruits'],
});

const createTestLogEntry = (): LogEntry => ({
  id: 'log-entry-1',
  foodItem: createTestFoodItem(),
  servingSize: 150,
  servingUnit: 'g',
  timestamp: new Date('2024-01-15T10:30:00Z'),
  nutritionalValues: {
    calories: 78,
    protein: 0.45,
    carbohydrates: 21,
    fat: 0.3,
    fiber: 3.6,
    sugar: 15,
    sodium: 1.5,
  },
});

describe('StorageService', () => {
  let storageService: StorageServiceImpl;

  beforeEach(() => {
    storageService = new StorageServiceImpl();
  });

  describe('Food Log Management', () => {
    it('should save and load food log entries using localStorage', async () => {
      const testDate = new Date('2024-01-15');
      const testEntries = [createTestLogEntry()];
      
      // Mock successful localStorage operations
      (localStorage.setItem as jest.Mock).mockImplementation(() => {});
      (localStorage.getItem as jest.Mock).mockImplementation((key) => {
        if (key === 'nutritional_calculator_log_2024-01-15') {
          return JSON.stringify({
            date: '2024-01-15',
            entries: testEntries,
            lastModified: new Date().toISOString(),
            version: 1,
          });
        }
        return null;
      });

      // Save food log
      await storageService.saveFoodLog(testDate, testEntries);
      expect(localStorage.setItem).toHaveBeenCalledWith(
        'nutritional_calculator_log_2024-01-15',
        expect.stringContaining('"date":"2024-01-15"')
      );

      // Load food log
      const loadedEntries = await storageService.loadFoodLog(testDate);
      expect(loadedEntries).toHaveLength(1);
      expect(loadedEntries[0].id).toBe('log-entry-1');
      expect(loadedEntries[0].foodItem.name).toBe('Test Apple');
    });

    it('should return empty array when no food log exists', async () => {
      const testDate = new Date('2024-01-16');
      
      (localStorage.getItem as jest.Mock).mockReturnValue(null);

      const loadedEntries = await storageService.loadFoodLog(testDate);
      expect(loadedEntries).toEqual([]);
    });

    it('should handle corrupted food log data gracefully', async () => {
      const testDate = new Date('2024-01-15');
      
      (localStorage.getItem as jest.Mock).mockReturnValue('invalid-json');
      (localStorage.removeItem as jest.Mock).mockImplementation(() => {});

      const loadedEntries = await storageService.loadFoodLog(testDate);
      expect(loadedEntries).toEqual([]);
      expect(localStorage.removeItem).toHaveBeenCalledWith('nutritional_calculator_log_2024-01-15');
    });
  });

  describe('Food Caching', () => {
    it('should cache and retrieve food items using localStorage', async () => {
      const testFood = createTestFoodItem();
      
      (localStorage.setItem as jest.Mock).mockImplementation(() => {});
      (localStorage.getItem as jest.Mock).mockImplementation((key) => {
        if (key === 'nutritional_calculator_cache_1234567890123') {
          const expiresAt = new Date();
          expiresAt.setDate(expiresAt.getDate() + 7);
          return JSON.stringify({
            key: '1234567890123',
            food: testFood,
            cachedAt: new Date().toISOString(),
            expiresAt: expiresAt.toISOString(),
          });
        }
        return null;
      });

      // Cache food item
      await storageService.cacheFood(testFood);
      expect(localStorage.setItem).toHaveBeenCalledWith(
        'nutritional_calculator_cache_1234567890123',
        expect.stringContaining('"key":"1234567890123"')
      );

      // Retrieve cached food item
      const cachedFood = await storageService.getCachedFood('1234567890123');
      expect(cachedFood).not.toBeNull();
      expect(cachedFood!.name).toBe('Test Apple');
      expect(cachedFood!.barcode).toBe('1234567890123');
    });

    it('should return null for non-existent cached food', async () => {
      (localStorage.getItem as jest.Mock).mockReturnValue(null);

      const cachedFood = await storageService.getCachedFood('nonexistent');
      expect(cachedFood).toBeNull();
    });

    it('should return null and remove expired cached food', async () => {
      const testFood = createTestFoodItem();
      const expiredDate = new Date();
      expiredDate.setDate(expiredDate.getDate() - 1); // Yesterday

      (localStorage.getItem as jest.Mock).mockReturnValue(JSON.stringify({
        key: '1234567890123',
        food: testFood,
        cachedAt: new Date().toISOString(),
        expiresAt: expiredDate.toISOString(),
      }));
      (localStorage.removeItem as jest.Mock).mockImplementation(() => {});

      const cachedFood = await storageService.getCachedFood('1234567890123');
      expect(cachedFood).toBeNull();
      expect(localStorage.removeItem).toHaveBeenCalledWith('nutritional_calculator_cache_1234567890123');
    });

    it('should clear all cached food items', async () => {
      (localStorage.length as any) = 3;
      (localStorage.key as jest.Mock)
        .mockReturnValueOnce('nutritional_calculator_cache_item1')
        .mockReturnValueOnce('other_key')
        .mockReturnValueOnce('nutritional_calculator_cache_item2');
      (localStorage.removeItem as jest.Mock).mockImplementation(() => {});

      await storageService.clearCache();
      
      expect(localStorage.removeItem).toHaveBeenCalledWith('nutritional_calculator_cache_item1');
      expect(localStorage.removeItem).toHaveBeenCalledWith('nutritional_calculator_cache_item2');
      expect(localStorage.removeItem).not.toHaveBeenCalledWith('other_key');
    });
  });

  describe('Error Handling', () => {
    it('should handle localStorage quota exceeded error', async () => {
      const testDate = new Date('2024-01-15');
      const testEntries = [createTestLogEntry()];

      let callCount = 0;
      (localStorage.setItem as jest.Mock).mockImplementation(() => {
        callCount++;
        if (callCount === 1) {
          const error = new Error('QuotaExceededError');
          (error as any).name = 'QuotaExceededError';
          throw error;
        }
        // Second call succeeds after clearing expired cache
      });

      // Mock cache clearing
      (localStorage.length as any) = 1;
      (localStorage.key as jest.Mock).mockReturnValue('nutritional_calculator_cache_expired');
      (localStorage.getItem as jest.Mock).mockReturnValue(JSON.stringify({
        key: 'expired',
        food: createTestFoodItem(),
        cachedAt: new Date().toISOString(),
        expiresAt: new Date(Date.now() - 86400000).toISOString(), // Yesterday
      }));
      (localStorage.removeItem as jest.Mock).mockImplementation(() => {});

      await expect(storageService.saveFoodLog(testDate, testEntries)).resolves.not.toThrow();
      expect(localStorage.setItem).toHaveBeenCalledWith(
        'nutritional_calculator_log_2024-01-15',
        expect.any(String)
      );
      expect(localStorage.removeItem).toHaveBeenCalledWith('nutritional_calculator_cache_expired');
    });

    it('should handle storage errors gracefully for caching', async () => {
      const testFood = createTestFoodItem();
      
      (localStorage.setItem as jest.Mock).mockImplementation(() => {
        throw new Error('Storage error');
      });

      // Should not throw, just log warning
      await expect(storageService.cacheFood(testFood)).resolves.not.toThrow();
    });

    it('should handle storage errors gracefully for cache retrieval', async () => {
      (localStorage.getItem as jest.Mock).mockImplementation(() => {
        throw new Error('Storage error');
      });

      const result = await storageService.getCachedFood('test');
      expect(result).toBeNull();
    });
  });

  describe('Data Integrity', () => {
    it('should preserve timestamp as Date objects', async () => {
      const testDate = new Date('2024-01-15');
      const testEntry = createTestLogEntry();
      const originalTimestamp = testEntry.timestamp;

      (localStorage.setItem as jest.Mock).mockImplementation(() => {});
      (localStorage.getItem as jest.Mock).mockImplementation(() => {
        return JSON.stringify({
          date: '2024-01-15',
          entries: [{ ...testEntry, timestamp: originalTimestamp.toISOString() }],
          lastModified: new Date().toISOString(),
          version: 1,
        });
      });

      await storageService.saveFoodLog(testDate, [testEntry]);
      const loadedEntries = await storageService.loadFoodLog(testDate);

      expect(loadedEntries[0].timestamp).toBeInstanceOf(Date);
      expect(loadedEntries[0].timestamp.getTime()).toBe(originalTimestamp.getTime());
    });

    it('should format date keys consistently', async () => {
      const testDate = new Date('2024-01-15T14:30:00Z');
      const testEntries = [createTestLogEntry()];

      (localStorage.setItem as jest.Mock).mockImplementation(() => {});

      await storageService.saveFoodLog(testDate, testEntries);

      expect(localStorage.setItem).toHaveBeenCalledWith(
        'nutritional_calculator_log_2024-01-15',
        expect.any(String)
      );
    });

    it('should use barcode as cache key when available, otherwise food ID', async () => {
      const foodWithBarcode = createTestFoodItem();
      const foodWithoutBarcode = { ...createTestFoodItem(), barcode: undefined };

      (localStorage.setItem as jest.Mock).mockImplementation(() => {});

      await storageService.cacheFood(foodWithBarcode);
      await storageService.cacheFood(foodWithoutBarcode);

      expect(localStorage.setItem).toHaveBeenCalledWith(
        'nutritional_calculator_cache_1234567890123',
        expect.any(String)
      );
      expect(localStorage.setItem).toHaveBeenCalledWith(
        'nutritional_calculator_cache_test-food-1',
        expect.any(String)
      );
    });
  });
});