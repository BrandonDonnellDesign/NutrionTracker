/**
 * Core TypeScript interfaces for the Nutritional Calculator feature
 * Based on the design document specifications
 */

// Core data models

export interface NutritionalInfo {
  calories: number;
  protein: number;        // grams
  carbohydrates: number;  // grams
  fat: number;           // grams
  fiber?: number;        // grams
  sugar?: number;        // grams
  sodium?: number;       // milligrams
  cholesterol?: number;  // milligrams
  vitamins?: Record<string, number>;
  minerals?: Record<string, number>;
}

export interface FoodItem {
  id: string;
  name: string;
  brand?: string;
  barcode?: string;
  servingSize: number;
  servingUnit: string;
  nutritionalInfo: NutritionalInfo;
  ingredients?: string[];
  allergens?: string[];
  categories?: string[];
}

export interface LogEntry {
  id: string;
  foodItem: FoodItem;
  servingSize: number;
  servingUnit: string;
  timestamp: Date;
  nutritionalValues: NutritionalInfo;
}

export interface NutritionalTargets {
  calories: number;
  protein: number;
  carbohydrates: number;
  fat: number;
}

export interface NutritionalProgress {
  calories: ProgressInfo;
  protein: ProgressInfo;
  carbohydrates: ProgressInfo;
  fat: ProgressInfo;
}

export interface ProgressInfo {
  current: number;
  target: number;
  percentage: number;
  remaining: number;
  isExceeded: boolean;
}

// Component interfaces

export interface BarcodeScannerProps {
  onScanSuccess: (barcode: string) => void;
  onScanError: (error: string) => void;
  isActive: boolean;
}

export interface ScanResult {
  code: string;
  format: string;
  confidence: number;
}

export interface FoodSearchProps {
  onFoodSelect: (food: FoodItem) => void;
  placeholder?: string;
}

export interface SearchResult {
  items: FoodItem[];
  totalCount: number;
  hasMore: boolean;
}

export interface FoodLogProps {
  date: Date;
  entries: LogEntry[];
  onEntryUpdate: (entry: LogEntry) => void;
  onEntryDelete: (entryId: string) => void;
}

export interface DailySummaryProps {
  date: Date;
  totalNutrition: NutritionalInfo;
  targetValues?: NutritionalTargets;
}

// Service interfaces

export interface FoodDatabaseService {
  searchByBarcode(barcode: string): Promise<FoodItem | null>;
  searchByName(query: string, limit?: number): Promise<SearchResult>;
  getFoodDetails(foodId: string): Promise<FoodItem | null>;
}

export interface NutritionCalculatorService {
  calculateNutritionForServing(
    baseNutrition: NutritionalInfo,
    baseServing: number,
    actualServing: number
  ): NutritionalInfo;
  
  aggregateDailyNutrition(entries: LogEntry[]): NutritionalInfo;
  
  calculateProgressTowardsTargets(
    currentNutrition: NutritionalInfo,
    targets: NutritionalTargets
  ): NutritionalProgress;
  
  validateNutritionalData(nutrition: NutritionalInfo): ValidationResult;
}

export interface StorageService {
  saveFoodLog(date: Date, entries: LogEntry[]): Promise<void>;
  loadFoodLog(date: Date): Promise<LogEntry[]>;
  cacheFood(food: FoodItem): Promise<void>;
  getCachedFood(identifier: string): Promise<FoodItem | null>;
  clearCache(): Promise<void>;
}

// Storage data structures

export interface CachedFood {
  key: string;           // barcode or food ID
  food: FoodItem;
  cachedAt: Date;
  expiresAt: Date;
}

export interface DailyFoodLog {
  date: string;          // ISO date string (YYYY-MM-DD)
  entries: LogEntry[];
  lastModified: Date;
  version: number;       // for data migration
}

// External API interfaces

export interface OpenFoodFactsResponse {
  status: number;
  product?: {
    product_name: string;
    brands?: string;
    code: string;
    nutriments: {
      'energy-kcal_100g'?: number;
      'proteins_100g'?: number;
      'carbohydrates_100g'?: number;
      'fat_100g'?: number;
      'fiber_100g'?: number;
      'sugars_100g'?: number;
      'sodium_100g'?: number;
    };
    ingredients_text?: string;
    allergens?: string;
    categories?: string;
  };
}

// Validation and error handling

export interface ValidationResult {
  isValid: boolean;
  errors: string[];
  warnings: string[];
}

export interface ValidationError {
  field: string;
  message: string;
  value?: any;
}

// Barcode validation types
export type BarcodeFormat = 'UPC-A' | 'UPC-E' | 'EAN-13' | 'EAN-8' | 'Code-128';

export interface BarcodeValidationResult {
  isValid: boolean;
  format?: BarcodeFormat;
  normalizedCode?: string;
  error?: string;
}