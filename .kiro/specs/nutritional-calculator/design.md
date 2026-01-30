# Design Document: Nutritional Calculator

## Overview

The Nutritional Calculator is a Next.js 16 web application feature that enables users to track their daily food intake through barcode scanning, manual food search, and comprehensive nutritional analysis. The system integrates with external food databases to provide accurate nutritional information and maintains persistent food logs for users.

The application follows a modular architecture with clear separation between data access, business logic, and presentation layers. It leverages modern web APIs for camera access and barcode detection while providing fallback options for broader browser compatibility.

## Architecture

### High-Level Architecture

```mermaid
graph TB
    UI[User Interface Layer]
    BL[Business Logic Layer]
    DA[Data Access Layer]
    EXT[External Services]
    STORAGE[Local Storage]
    
    UI --> BL
    BL --> DA
    DA --> EXT
    DA --> STORAGE
    
    subgraph "UI Components"
        SCANNER[Barcode Scanner]
        SEARCH[Food Search]
        LOG[Food Log]
        SUMMARY[Daily Summary]
    end
    
    subgraph "Business Logic"
        CALC[Nutrition Calculator]
        VALID[Data Validator]
        AGGR[Data Aggregator]
    end
    
    subgraph "Data Layer"
        FOOD_API[Food Database API]
        CACHE[Local Cache]
        PERSIST[Persistence Manager]
    end
    
    subgraph "External APIs"
        OPENFOOD[Open Food Facts]
        CHOMP[Chomp API]
        FATSECRET[FatSecret API]
    end
```

### Technology Stack

- **Frontend Framework**: Next.js 16 with React 18
- **Barcode Scanning**: QuaggaJS or native Barcode Detection API with fallback
- **Camera Access**: MediaDevices.getUserMedia() API
- **Data Storage**: Browser localStorage with IndexedDB fallback
- **Food Database**: Open Food Facts API (primary), with Chomp API as fallback
- **Styling**: CSS Modules or Tailwind CSS for responsive design
- **State Management**: React Context API with useReducer for complex state

## Components and Interfaces

### Core Components

#### BarcodeScanner Component
```typescript
interface BarcodeScannerProps {
  onScanSuccess: (barcode: string) => void;
  onScanError: (error: string) => void;
  isActive: boolean;
}

interface ScanResult {
  code: string;
  format: string;
  confidence: number;
}
```

#### FoodSearch Component
```typescript
interface FoodSearchProps {
  onFoodSelect: (food: FoodItem) => void;
  placeholder?: string;
}

interface SearchResult {
  items: FoodItem[];
  totalCount: number;
  hasMore: boolean;
}
```

#### FoodLog Component
```typescript
interface FoodLogProps {
  date: Date;
  entries: LogEntry[];
  onEntryUpdate: (entry: LogEntry) => void;
  onEntryDelete: (entryId: string) => void;
}

interface LogEntry {
  id: string;
  foodItem: FoodItem;
  servingSize: number;
  servingUnit: string;
  timestamp: Date;
  nutritionalValues: NutritionalInfo;
}
```

#### DailySummary Component
```typescript
interface DailySummaryProps {
  date: Date;
  totalNutrition: NutritionalInfo;
  targetValues?: NutritionalTargets;
}

interface NutritionalTargets {
  calories: number;
  protein: number;
  carbohydrates: number;
  fat: number;
}
```

### Data Models

#### FoodItem Interface
```typescript
interface FoodItem {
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
```

#### NutritionalInfo Interface
```typescript
interface NutritionalInfo {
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
```

### Service Interfaces

#### FoodDatabaseService
```typescript
interface FoodDatabaseService {
  searchByBarcode(barcode: string): Promise<FoodItem | null>;
  searchByName(query: string, limit?: number): Promise<SearchResult>;
  getFoodDetails(foodId: string): Promise<FoodItem | null>;
}
```

#### NutritionCalculatorService
```typescript
interface NutritionCalculatorService {
  calculateNutritionForServing(
    baseNutrition: NutritionalInfo,
    baseServing: number,
    actualServing: number
  ): NutritionalInfo;
  
  aggregateDailyNutrition(entries: LogEntry[]): NutritionalInfo;
  
  validateNutritionalData(nutrition: NutritionalInfo): ValidationResult;
}
```

#### StorageService
```typescript
interface StorageService {
  saveFoodLog(date: Date, entries: LogEntry[]): Promise<void>;
  loadFoodLog(date: Date): Promise<LogEntry[]>;
  cacheFood(food: FoodItem): Promise<void>;
  getCachedFood(identifier: string): Promise<FoodItem | null>;
  clearCache(): Promise<void>;
}
```

## Data Models

### Database Schema (Local Storage)

#### Food Cache Structure
```typescript
interface CachedFood {
  key: string;           // barcode or food ID
  food: FoodItem;
  cachedAt: Date;
  expiresAt: Date;
}
```

#### Food Log Structure
```typescript
interface DailyFoodLog {
  date: string;          // ISO date string (YYYY-MM-DD)
  entries: LogEntry[];
  lastModified: Date;
  version: number;       // for data migration
}
```

### External API Integration

#### Open Food Facts API Response
```typescript
interface OpenFoodFactsResponse {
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
```

### Data Validation Rules

#### Nutritional Data Validation
- Calories: 0-9999 kcal per 100g
- Macronutrients: 0-100g per 100g
- Sodium: 0-50000mg per 100g
- Serving sizes: 0.1-10000g or ml
- All nutritional values must be non-negative numbers

#### Barcode Validation
- UPC-A: 12 digits
- UPC-E: 8 digits  
- EAN-13: 13 digits
- EAN-8: 8 digits
- Code 128: Variable length alphanumeric

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system—essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

Now I need to analyze the acceptance criteria to determine which ones are testable as properties. Let me use the prework tool to analyze each acceptance criterion.

### Correctness Properties

Based on the prework analysis and property reflection, the following properties ensure system correctness:

**Property 1: Barcode Processing Completeness**
*For any* valid barcode input (scanned or manually entered), the system should validate the format, query the food database, and either return food details or provide appropriate error handling with fallback options.
**Validates: Requirements 1.1, 1.2, 1.3, 1.4, 1.5**

**Property 2: Search Functionality Completeness**
*For any* food search query, the system should provide real-time suggestions from the database and display complete information (name, brand, serving size) for all results.
**Validates: Requirements 2.1, 2.5**

**Property 3: Search Result Selection**
*For any* selected food item from search results, the system should display detailed nutritional information for that specific item.
**Validates: Requirements 2.2**

**Property 4: Multiple Variant Handling**
*For any* search query that returns multiple food variants, the system should present all options for user selection.
**Validates: Requirements 2.3**

**Property 5: Food Log Entry Completeness**
*For any* food item added to the log, the system should record all required fields (food item, serving size, timestamp) and make the entry available in the daily log view.
**Validates: Requirements 3.1, 3.2**

**Property 6: Food Log Modification**
*For any* logged food entry, the system should allow serving size modification and entry removal, with changes reflected immediately in the log.
**Validates: Requirements 3.3**

**Property 7: Proportional Nutritional Calculation**
*For any* food item with modified serving size, the nutritional values should be calculated proportionally to the serving size change.
**Validates: Requirements 3.4**

**Property 8: Date-Based Log Isolation**
*For any* two different dates, the food logs should be completely independent with no cross-contamination of entries.
**Validates: Requirements 3.5**

**Property 9: Nutritional Information Display Completeness**
*For any* food item display, all available nutritional information should be shown with appropriate units, precision, and consistent formatting, with missing values clearly indicated.
**Validates: Requirements 4.1, 4.3, 4.4, 4.5**

**Property 10: Serving Size Adjustment**
*For any* nutritional information display with serving size adjustment, the displayed values should update proportionally and immediately.
**Validates: Requirements 4.2**

**Property 11: Daily Nutritional Aggregation**
*For any* date with logged food entries, the daily summary should accurately aggregate all nutritional values from those entries and display progress toward recommended values where applicable.
**Validates: Requirements 5.1, 5.2, 5.3**

**Property 12: Real-time Daily Total Updates**
*For any* modification or removal of logged items, the daily totals should update immediately to reflect the changes.
**Validates: Requirements 5.4**

**Property 13: Historical Data Access**
*For any* previous date with logged entries, the system should provide accurate daily intake summaries.
**Validates: Requirements 5.5**

**Property 14: Data Validation Completeness**
*For any* nutritional data or serving size input, the system should validate that values are non-negative, within reasonable ranges, and reject invalid or extreme values.
**Validates: Requirements 6.1, 6.3**

**Property 15: External Service Error Handling**
*For any* external food database query failure, the system should provide fallback options and clear error messages.
**Validates: Requirements 6.2**

**Property 16: Missing Data Handling**
*For any* calculation involving missing nutritional data, the system should handle the missing values gracefully and indicate incomplete calculations.
**Validates: Requirements 6.4**

**Property 17: Data Inconsistency Detection**
*For any* detected data inconsistency, the system should log the error and provide user-friendly error messages.
**Validates: Requirements 6.5**

**Property 18: Form Interaction Feedback**
*For any* user interaction with forms and inputs, the system should provide immediate feedback and validation messages.
**Validates: Requirements 7.2**

**Property 19: Loading State Management**
*For any* data loading or processing operation, the system should display appropriate loading indicators.
**Validates: Requirements 7.3**

**Property 20: Storage Persistence Round-trip**
*For any* food log entry that is added or modified, persisting to storage and then restoring should produce equivalent data.
**Validates: Requirements 8.1, 8.2**

**Property 21: Storage Error Handling**
*For any* storage operation failure, the system should notify the user and provide retry mechanisms.
**Validates: Requirements 8.3**

**Property 22: Data Corruption Recovery**
*For any* detected data corruption, the system should attempt recovery and inform the user of any data loss.
**Validates: Requirements 8.4**

**Property 23: Missing Storage Graceful Handling**
*For any* scenario where browser storage is cleared or missing, the system should handle the situation gracefully and provide fresh start options.
**Validates: Requirements 8.5**

## Error Handling

### Error Categories and Responses

#### Network and API Errors
- **Food Database Unavailable**: Display cached results if available, otherwise show manual entry option
- **Slow Network Response**: Show loading indicators with timeout handling (30 seconds)
- **Rate Limiting**: Implement exponential backoff with user notification
- **Invalid API Response**: Log error details and show user-friendly message

#### Camera and Barcode Scanning Errors
- **Camera Access Denied**: Provide manual barcode entry alternative
- **Camera Not Available**: Fall back to manual input with clear instructions
- **Barcode Detection Failed**: Allow manual barcode entry with format validation
- **Unsupported Barcode Format**: Show supported formats and manual entry option

#### Data Validation Errors
- **Invalid Nutritional Values**: Highlight specific fields with validation messages
- **Extreme Serving Sizes**: Show reasonable range suggestions (0.1g - 10kg)
- **Missing Required Fields**: Prevent submission with clear field indicators
- **Data Type Mismatches**: Auto-correct where possible, otherwise show format examples

#### Storage and Persistence Errors
- **Storage Quota Exceeded**: Offer to clear old data or export current data
- **Storage Access Denied**: Inform user about session-only functionality
- **Data Corruption Detected**: Attempt automatic recovery, backup corrupted data
- **Sync Conflicts**: Show user options to resolve conflicts manually

### Error Recovery Strategies

#### Graceful Degradation
- Offline functionality with cached food database
- Manual food entry when barcode scanning fails
- Estimated nutritional values when exact data unavailable
- Session-only storage when persistent storage fails

#### User Communication
- Clear, non-technical error messages
- Actionable suggestions for error resolution
- Progress indicators for recovery operations
- Success confirmations after error resolution

## Testing Strategy

### Dual Testing Approach

The testing strategy employs both unit testing and property-based testing to ensure comprehensive coverage:

**Unit Tests**: Focus on specific examples, edge cases, and integration points
- Specific barcode format validation examples
- Edge cases for nutritional calculations (zero values, extreme serving sizes)
- Error condition handling (network failures, invalid inputs)
- Component integration testing (scanner + search, log + summary)

**Property-Based Tests**: Verify universal properties across all inputs
- Generate random valid/invalid barcodes to test barcode processing completeness
- Generate random food items and serving sizes to test nutritional calculations
- Generate random date ranges to test log isolation
- Generate random nutritional data to test validation rules

### Property-Based Testing Configuration

**Testing Library**: Use `fast-check` for TypeScript/JavaScript property-based testing
**Test Configuration**: Minimum 100 iterations per property test to ensure thorough randomization
**Test Tagging**: Each property test must reference its design document property

Example test tag format:
```typescript
// Feature: nutritional-calculator, Property 7: Proportional Nutritional Calculation
```

### Test Coverage Requirements

**Unit Test Coverage**:
- All error handling paths
- Boundary conditions for nutritional calculations
- Component integration scenarios
- User interaction flows

**Property Test Coverage**:
- All 23 correctness properties from the design document
- Data validation rules across all input types
- Calculation accuracy across all serving size ranges
- Storage persistence across all data types

### Testing Implementation Notes

- Property tests should generate realistic food data within valid nutritional ranges
- Unit tests should cover specific user scenarios and error conditions
- Integration tests should verify end-to-end workflows (scan → log → summary)
- Performance tests should validate response times for large food logs (1000+ entries)

The combination of unit and property-based testing ensures both concrete bug detection and general correctness verification across the entire input space.