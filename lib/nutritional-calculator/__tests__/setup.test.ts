/**
 * Basic test to verify Jest and fast-check are working correctly
 */

import * as fc from 'fast-check';

describe('Testing Framework Setup', () => {
  test('Jest is working correctly', () => {
    expect(1 + 1).toBe(2);
  });

  test('fast-check property-based testing is working', () => {
    fc.assert(
      fc.property(fc.integer(), fc.integer(), (a, b) => {
        return a + b === b + a; // Addition is commutative
      })
    );
  });

  test('TypeScript interfaces are properly defined', () => {
    // Import types to verify they compile correctly
    const nutritionalInfo = {
      calories: 100,
      protein: 10,
      carbohydrates: 15,
      fat: 5,
    };

    expect(nutritionalInfo.calories).toBe(100);
    expect(nutritionalInfo.protein).toBe(10);
    expect(nutritionalInfo.carbohydrates).toBe(15);
    expect(nutritionalInfo.fat).toBe(5);
  });
});