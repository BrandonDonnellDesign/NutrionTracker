/**
 * Nutritional Info Component
 * Implementation will be added in task 9
 */

import React from 'react';
import { NutritionalInfo } from '../types';

interface NutritionalInfoProps {
  nutrition: NutritionalInfo;
  servingSize?: number;
  onServingSizeChange?: (newSize: number) => void;
}

export function NutritionalInfoComponent({ nutrition, servingSize, onServingSizeChange }: NutritionalInfoProps) {
  // Implementation will be added in task 9
  return (
    <div>
      <p>Nutritional Info - Implementation coming in task 9</p>
    </div>
  );
}