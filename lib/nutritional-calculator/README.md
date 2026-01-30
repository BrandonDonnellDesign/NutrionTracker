# Nutritional Calculator Feature

This directory contains the implementation of the Nutritional Calculator feature for the Next.js 16 application.

## Directory Structure

```
lib/nutritional-calculator/
├── README.md                    # This file
├── index.ts                     # Main export file
├── types/
│   └── index.ts                 # TypeScript interfaces and types
├── services/
│   ├── index.ts                 # Service exports
│   ├── nutrition-calculator.service.ts
│   ├── storage.service.ts
│   └── food-database.service.ts
├── components/
│   ├── index.ts                 # Component exports
│   ├── BarcodeScanner.tsx
│   ├── FoodSearch.tsx
│   ├── FoodLog.tsx
│   ├── DailySummary.tsx
│   ├── NutritionalInfo.tsx
│   └── AddFoodModal.tsx
├── utils/
│   ├── index.ts                 # Utility exports
│   ├── validation.ts
│   ├── calculations.ts
│   └── formatters.ts
└── __tests__/
    ├── setup.test.ts            # Testing framework verification
    └── types.test.ts            # Interface and type tests
```

## Core Interfaces

### Data Models
- **NutritionalInfo**: Nutritional data structure with calories, macronutrients, and micronutrients
- **FoodItem**: Complete food item with nutritional information, metadata, and identifiers
- **LogEntry**: User's food log entry with serving size and calculated nutritional values

### Component Interfaces
- **BarcodeScannerProps**: Props for barcode scanning component
- **FoodSearchProps**: Props for food search component
- **FoodLogProps**: Props for food log display component
- **DailySummaryProps**: Props for daily nutritional summary component

### Service Interfaces
- **FoodDatabaseService**: Interface for external food database integration
- **NutritionCalculatorService**: Interface for nutritional calculations and validation
- **StorageService**: Interface for local data persistence

## Testing Framework

The feature uses a dual testing approach:

### Unit Tests
- Jest with React Testing Library for component testing
- Specific examples and edge cases
- Error condition handling
- Integration testing

### Property-Based Tests
- fast-check library for property-based testing
- Universal correctness properties across all inputs
- Minimum 100 iterations per property test
- 23 correctness properties defined in design document

### Test Configuration
- Jest configuration in `jest.config.js`
- Test timeout: 10 seconds (for property-based tests)
- Coverage collection from `lib/` and `app/` directories
- TypeScript support enabled

## Implementation Status

This is the foundational task (Task 1) that sets up:
- ✅ Directory structure
- ✅ TypeScript interfaces and types
- ✅ Testing framework (Jest + fast-check)
- ✅ Placeholder service and component files
- ✅ Basic test coverage

## Next Steps

The following tasks will implement the actual functionality:
- Task 2: Data validation and calculation services
- Task 3: Storage and persistence layer
- Task 4: Food database integration
- Tasks 6-12: UI components and integration
- Tasks 13-15: Error handling and final integration

## Usage

```typescript
// Import types
import { FoodItem, NutritionalInfo, LogEntry } from '@/lib/nutritional-calculator/types';

// Import services (when implemented)
import { NutritionCalculatorService, StorageService } from '@/lib/nutritional-calculator/services';

// Import components (when implemented)
import { BarcodeScanner, FoodSearch, FoodLog } from '@/lib/nutritional-calculator/components';
```

## Requirements Validation

This task addresses the foundational requirements for all subsequent features:
- Provides type safety for all data structures
- Establishes testing framework for quality assurance
- Creates modular architecture for maintainability
- Sets up proper separation of concerns (services, components, utilities)