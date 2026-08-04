/**
 * Food Database Service
 * Integrates with Open Food Facts API for barcode lookup and food search
 */

import { 
  FoodDatabaseService, 
  FoodItem, 
  SearchResult, 
  OpenFoodFactsResponse,
  BarcodeValidationResult,
  BarcodeFormat
} from '../types';
import { sampleFoodItems } from '../utils/sample-data';

export class FoodDatabaseServiceImpl implements FoodDatabaseService {
  private readonly baseUrl = 'https://world.openfoodfacts.org/api/v0';
  private readonly searchUrl = 'https://world.openfoodfacts.org/cgi/search.pl';
  private readonly requestTimeout = 30000; // 30 seconds
  private readonly retryAttempts = 3;
  private readonly retryDelay = 1000; // 1 second
  
  // Simple cache for search results
  private searchCache = new Map<string, { result: SearchResult; timestamp: number }>();
  private readonly cacheTimeout = 5 * 60 * 1000; // 5 minutes

  private isBrowserRuntime(): boolean {
    return typeof window !== 'undefined' && process.env.NODE_ENV !== 'test';
  }

  /**
   * Browsers cannot reliably call Open Food Facts with the required identifying
   * headers. Route client requests through our same-origin server endpoint.
   */
  private getBarcodeUrl(barcode: string): string {
    if (this.isBrowserRuntime()) {
      return `/api/foods?barcode=${encodeURIComponent(barcode)}`;
    }
    return `${this.baseUrl}/product/${barcode}.json`;
  }

  private getSearchUrl(searchParams: URLSearchParams): string {
    if (this.isBrowserRuntime()) {
      return `/api/foods?${searchParams.toString()}`;
    }
    return `${this.searchUrl}?${searchParams.toString()}`;
  }

  /**
   * Search for a food item by barcode
   */
  async searchByBarcode(barcode: string): Promise<FoodItem | null> {
    try {
      // Validate barcode format
      const validation = this.validateBarcode(barcode);
      if (!validation.isValid) {
        console.warn(`Invalid barcode format: ${barcode}`, validation.error);
        return null;
      }

      const normalizedBarcode = validation.normalizedCode || barcode;
      
      // Try to fetch from Open Food Facts API with retry logic
      const response = await this.fetchWithRetry(
        this.getBarcodeUrl(normalizedBarcode)
      );

      if (!response.ok) {
        if (response.status === 404) {
          console.info(`Product not found for barcode: ${normalizedBarcode}`);
          return null;
        }
        throw new Error(`API request failed with status: ${response.status}`);
      }

      const data: OpenFoodFactsResponse = await response.json();
      
      if (data.status !== 1 || !data.product) {
        console.info(`No product data found for barcode: ${normalizedBarcode}`);
        return null;
      }

      return this.transformOpenFoodFactsProduct(data.product, normalizedBarcode);
    } catch (error) {
      console.error('Error searching by barcode:', error);
      throw new Error(`Failed to search by barcode: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Search for food items by name with real-time suggestions
   */
  async searchByName(query: string, limit: number = 20): Promise<SearchResult> {
    try {
      if (!query.trim()) {
        return { items: [], totalCount: 0, hasMore: false };
      }

      // Check cache first
      const cacheKey = `${query.trim().toLowerCase()}_${limit}`;
      const cached = this.searchCache.get(cacheKey);
      if (cached && Date.now() - cached.timestamp < this.cacheTimeout) {
        return cached.result;
      }

      // Construct search URL with parameters
      const searchParams = new URLSearchParams({
        search_terms: query.trim(),
        search_simple: '1',
        action: 'process',
        json: '1',
        page_size: limit.toString(),
        page: '1',
        sort_by: 'popularity_key'
      });

      const response = await this.fetchWithRetry(
        this.getSearchUrl(searchParams)
      );

      if (!response.ok) {
        throw new Error(`Search API request failed with status: ${response.status}`);
      }

      const data = await response.json();
      
      if (!data.products || !Array.isArray(data.products)) {
        console.warn('Invalid search response format');
        return { items: [], totalCount: 0, hasMore: false };
      }

      const items: FoodItem[] = [];
      
      for (const product of data.products) {
        try {
          const foodItem = this.transformOpenFoodFactsProduct(product);
          if (foodItem) {
            items.push(foodItem);
          }
        } catch (error) {
          console.warn('Failed to transform product:', error);
          // Continue processing other products
        }
      }

      const result = {
        items,
        totalCount: data.count || items.length,
        hasMore: data.page < data.page_count
      };

      // Cache the result
      this.searchCache.set(cacheKey, { result, timestamp: Date.now() });

      // Clean up old cache entries (simple cleanup)
      if (this.searchCache.size > 100) {
        const oldestKey = this.searchCache.keys().next().value;
        this.searchCache.delete(oldestKey);
      }

      return result;
    } catch (error) {
      // Keep the core tracking workflow useful when the public API is down or
      // rate-limited. Server-side callers still receive the original error.
      if (this.isBrowserRuntime()) {
        return this.searchLocalFoods(query, limit);
      }
      throw new Error(`Failed to search by name: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  private searchLocalFoods(query: string, limit: number): SearchResult {
    const normalizedQuery = query.trim().toLowerCase();
    const items = sampleFoodItems.filter(food =>
      food.name.toLowerCase().includes(normalizedQuery) ||
      food.brand?.toLowerCase().includes(normalizedQuery) ||
      food.categories?.some(category => category.toLowerCase().includes(normalizedQuery))
    );

    return {
      items: items.slice(0, limit),
      totalCount: items.length,
      hasMore: items.length > limit
    };
  }

  /**
   * Get detailed food information by food ID
   */
  async getFoodDetails(foodId: string): Promise<FoodItem | null> {
    try {
      // For Open Food Facts, the food ID is typically the barcode
      // Try to fetch as barcode first
      if (this.validateBarcode(foodId).isValid) {
        return await this.searchByBarcode(foodId);
      }

      // If not a valid barcode, try as product code
      const response = await this.fetchWithRetry(
        this.getBarcodeUrl(foodId)
      );

      if (!response.ok) {
        if (response.status === 404) {
          return null;
        }
        throw new Error(`API request failed with status: ${response.status}`);
      }

      const data: OpenFoodFactsResponse = await response.json();
      
      if (data.status !== 1 || !data.product) {
        return null;
      }

      return this.transformOpenFoodFactsProduct(data.product, foodId);
    } catch (error) {
      console.error('Error getting food details:', error);
      throw new Error(`Failed to get food details: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Transform Open Food Facts product data to our FoodItem interface
   */
  private transformOpenFoodFactsProduct(product: any, barcode?: string): FoodItem | null {
    try {
      // Validate required fields
      if (!product.product_name || !product.code) {
        console.warn('Product missing required fields:', { name: product.product_name, code: product.code });
        return null;
      }

      const nutriments = product.nutriments || {};
      
      // Extract nutritional information (per 100g)
      const nutritionalInfo = {
        calories: this.safeParseNumber(nutriments['energy-kcal_100g']) || 0,
        protein: this.safeParseNumber(nutriments['proteins_100g']) || 0,
        carbohydrates: this.safeParseNumber(nutriments['carbohydrates_100g']) || 0,
        fat: this.safeParseNumber(nutriments['fat_100g']) || 0,
        fiber: this.safeParseNumber(nutriments['fiber_100g']),
        sugar: this.safeParseNumber(nutriments['sugars_100g']),
        sodium: this.safeParseNumber(nutriments['sodium_100g']) ? 
          this.safeParseNumber(nutriments['sodium_100g'])! * 1000 : undefined, // Convert g to mg
        cholesterol: this.safeParseNumber(nutriments['cholesterol_100g']) ?
          this.safeParseNumber(nutriments['cholesterol_100g'])! * 1000 : undefined // Convert g to mg
      };

      // Validate nutritional data ranges
      if (!this.isValidNutritionalData(nutritionalInfo)) {
        console.warn('Invalid nutritional data detected for product:', product.code);
      }

      return {
        id: product.code,
        name: product.product_name.trim(),
        brand: product.brands ? product.brands.split(',')[0].trim() : undefined,
        barcode: barcode || product.code,
        servingSize: 100, // Open Food Facts data is per 100g
        servingUnit: 'g',
        nutritionalInfo,
        ingredients: product.ingredients_text ? 
          product.ingredients_text.split(',').map((i: string) => i.trim()) : undefined,
        allergens: product.allergens ? 
          product.allergens.split(',').map((a: string) => a.trim()) : undefined,
        categories: product.categories ? 
          product.categories.split(',').map((c: string) => c.trim()) : undefined
      };
    } catch (error) {
      console.error('Error transforming product data:', error);
      return null;
    }
  }

  /**
   * Validate barcode format and normalize if needed
   */
  private validateBarcode(barcode: string): BarcodeValidationResult {
    if (!barcode || typeof barcode !== 'string') {
      return { isValid: false, error: 'Barcode must be a non-empty string' };
    }

    const cleaned = barcode.replace(/\D/g, ''); // Remove non-digits
    
    if (cleaned.length === 0) {
      return { isValid: false, error: 'Barcode must contain at least one digit' };
    }

    // Validate common barcode formats
    if (cleaned.length === 12) {
      return { isValid: true, format: 'UPC-A', normalizedCode: cleaned };
    } else if (cleaned.length === 8) {
      return { isValid: true, format: 'UPC-E', normalizedCode: cleaned };
    } else if (cleaned.length === 13) {
      return { isValid: true, format: 'EAN-13', normalizedCode: cleaned };
    } else if (cleaned.length === 8) {
      return { isValid: true, format: 'EAN-8', normalizedCode: cleaned };
    } else if (cleaned.length >= 6 && cleaned.length <= 18) {
      // Code 128 can be variable length
      return { isValid: true, format: 'Code-128', normalizedCode: cleaned };
    }

    return { 
      isValid: false, 
      error: `Unsupported barcode length: ${cleaned.length}. Supported formats: UPC-A (12), UPC-E (8), EAN-13 (13), EAN-8 (8), Code-128 (6-18)` 
    };
  }

  /**
   * Safely parse a number from various input types
   */
  private safeParseNumber(value: any): number | undefined {
    if (value === null || value === undefined || value === '') {
      return undefined;
    }
    
    const num = typeof value === 'number' ? value : parseFloat(String(value));
    
    if (isNaN(num) || !isFinite(num)) {
      return undefined;
    }
    
    return Math.max(0, num); // Ensure non-negative
  }

  /**
   * Validate nutritional data is within reasonable ranges
   */
  private isValidNutritionalData(nutrition: any): boolean {
    const { calories, protein, carbohydrates, fat, fiber, sugar, sodium, cholesterol } = nutrition;
    
    // Basic range validation (per 100g)
    if (calories < 0 || calories > 9999) return false;
    if (protein < 0 || protein > 100) return false;
    if (carbohydrates < 0 || carbohydrates > 100) return false;
    if (fat < 0 || fat > 100) return false;
    if (fiber !== undefined && (fiber < 0 || fiber > 100)) return false;
    if (sugar !== undefined && (sugar < 0 || sugar > 100)) return false;
    if (sodium !== undefined && (sodium < 0 || sodium > 50000)) return false; // mg
    if (cholesterol !== undefined && (cholesterol < 0 || cholesterol > 1000)) return false; // mg
    
    return true;
  }

  /**
   * Fetch with retry logic and timeout
   */
  private async fetchWithRetry(url: string, attempt: number = 1): Promise<Response> {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), this.requestTimeout);

    try {
      const response = await fetch(url, {
        signal: controller.signal,
        ...((typeof window === 'undefined' || process.env.NODE_ENV === 'test') && {
          headers: {
            'User-Agent': 'NutritionalCalculator/1.0 (nutrition tracking application)'
          }
        })
      });
      return response;
    } catch (error) {
      if (attempt < this.retryAttempts) {
        await this.delay(this.retryDelay * attempt); // Exponential backoff
        return this.fetchWithRetry(url, attempt + 1);
      }
      throw error;
    } finally {
      clearTimeout(timeoutId);
    }
  }

  /**
   * Utility function to add delay
   */
  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}
