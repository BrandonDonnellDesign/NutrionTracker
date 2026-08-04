/**
 * Daily Summary Component
 * Displays nutritional progress and daily totals
 * Requirements: 5.1, 5.2, 5.3, 5.4, 5.5
 */

import React, { useMemo } from 'react';
import { DailySummaryProps, NutritionalProgress } from '../types';
import { NutritionCalculatorServiceImpl } from '../services';

const nutritionService = new NutritionCalculatorServiceImpl();

function getProgressColor(percentage: number) {
  if (percentage < 50) return 'bg-red-500 dark:bg-red-600';
  if (percentage < 80) return 'bg-yellow-500 dark:bg-yellow-600';
  if (percentage <= 100) return 'bg-green-500 dark:bg-green-600';
  return 'bg-orange-500 dark:bg-orange-600';
}

function getProgressTextColor(percentage: number) {
  if (percentage < 50) return 'text-red-700 dark:text-red-400';
  if (percentage < 80) return 'text-yellow-700 dark:text-yellow-400';
  if (percentage <= 100) return 'text-green-700 dark:text-green-400';
  return 'text-orange-700 dark:text-orange-400';
}

function ProgressBar({ current, target, label, unit }: {
  current: number;
  target: number;
  label: string;
  unit: string;
}) {
  const rawPercentage = target > 0 ? (current / target) * 100 : 0;
  const percentage = Number.isFinite(rawPercentage) ? rawPercentage : 0;
  const displayedPercentage = Math.min(Math.max(percentage, 0), 100);
  const isExceeded = target >= 0 && current > target;

  return (
    <div className="mb-4">
      <div className="flex justify-between items-center mb-2">
        <span className="text-sm font-medium text-gray-700 dark:text-gray-300">{label}</span>
        <span className={`text-sm font-semibold ${getProgressTextColor(percentage)}`}>
          {Math.round(current)}{unit} / {target}{unit}
        </span>
      </div>
      <div
        className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2"
        role="progressbar"
        aria-label={`${label} progress`}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(displayedPercentage)}
      >
        <div
          className={`h-2 rounded-full transition-all duration-300 ${getProgressColor(percentage)}`}
          style={{ width: `${displayedPercentage}%` }}
        />
      </div>
      <div className="flex justify-between items-center mt-1">
        <span className="text-xs text-gray-500 dark:text-gray-400">
          {percentage.toFixed(1)}% of target
        </span>
        {isExceeded && (
          <span className="text-xs text-orange-600 dark:text-orange-400 font-medium">
            +{Math.round(current - target)}{unit} over
          </span>
        )}
      </div>
    </div>
  );
}

export function DailySummary({ date, totalNutrition, targetValues }: DailySummaryProps) {

  // Calculate progress towards targets
  const progress: NutritionalProgress | null = useMemo(() => {
    if (!targetValues) return null;
    
    try {
      return nutritionService.calculateProgressTowardsTargets(totalNutrition, targetValues);
    } catch (error) {
      console.error('Error calculating progress:', error);
      return null;
    }
  }, [totalNutrition, targetValues]);

  const formatDate = (date: Date) => {
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric'
    });
  };

  return (
    <div className="space-y-6">
      {/* Date Header */}
      <div className="text-center">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
          {formatDate(date)}
        </h3>
        <p className="text-sm text-gray-600 dark:text-gray-400">Nutritional Summary</p>
      </div>

      {/* Calories Overview */}
      <div className="bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20 rounded-lg p-4 border border-blue-200 dark:border-blue-800">
        <div className="text-center">
          <div className="text-3xl font-bold text-blue-900 dark:text-blue-100">
            {Math.round(totalNutrition.calories)}
          </div>
          <div className="text-sm text-blue-700 dark:text-blue-300">calories consumed</div>
          {targetValues && (
            <div className="text-xs text-blue-600 dark:text-blue-400 mt-1">
              Target: {targetValues.calories} cal
            </div>
          )}
        </div>
      </div>

      {/* Macronutrient Progress */}
      {progress && targetValues && (
        <div className="space-y-4">
          <h4 className="text-md font-semibold text-gray-800 dark:text-gray-200">Daily Progress</h4>
          
          <ProgressBar
            current={progress.calories.current}
            target={progress.calories.target}
            label="Calories"
            unit=""
          />
          
          <ProgressBar
            current={progress.protein.current}
            target={progress.protein.target}
            label="Protein"
            unit="g"
          />
          
          <ProgressBar
            current={progress.carbohydrates.current}
            target={progress.carbohydrates.target}
            label="Carbohydrates"
            unit="g"
          />
          
          <ProgressBar
            current={progress.fat.current}
            target={progress.fat.target}
            label="Fat"
            unit="g"
          />
        </div>
      )}

      {/* Macronutrient Breakdown */}
      <div className="space-y-3">
        <h4 className="text-md font-semibold text-gray-800 dark:text-gray-200">Macronutrients</h4>
        
        <div className="grid grid-cols-3 gap-3">
          <div className="text-center p-3 bg-red-50 dark:bg-red-900/20 rounded-lg border border-red-200 dark:border-red-800">
            <div className="text-lg font-bold text-red-800 dark:text-red-200">
              {totalNutrition.protein.toFixed(1)}g
            </div>
            <div className="text-xs text-red-600 dark:text-red-400">Protein</div>
          </div>
          
          <div className="text-center p-3 bg-yellow-50 dark:bg-yellow-900/20 rounded-lg border border-yellow-200 dark:border-yellow-800">
            <div className="text-lg font-bold text-yellow-800 dark:text-yellow-200">
              {totalNutrition.carbohydrates.toFixed(1)}g
            </div>
            <div className="text-xs text-yellow-600 dark:text-yellow-400">Carbs</div>
          </div>
          
          <div className="text-center p-3 bg-purple-50 dark:bg-purple-900/20 rounded-lg border border-purple-200 dark:border-purple-800">
            <div className="text-lg font-bold text-purple-800 dark:text-purple-200">
              {totalNutrition.fat.toFixed(1)}g
            </div>
            <div className="text-xs text-purple-600 dark:text-purple-400">Fat</div>
          </div>
        </div>
      </div>

      {/* Additional Nutrients */}
      {(totalNutrition.fiber || totalNutrition.sugar || totalNutrition.sodium) && (
        <div className="space-y-3">
          <h4 className="text-md font-semibold text-gray-800 dark:text-gray-200">Other Nutrients</h4>
          
          <div className="space-y-2">
            {totalNutrition.fiber && (
              <div className="flex justify-between items-center py-2 px-3 bg-gray-50 dark:bg-gray-800 rounded">
                <span className="text-sm text-gray-700 dark:text-gray-300">Fiber</span>
                <span className="text-sm font-medium text-gray-900 dark:text-gray-100">
                  {totalNutrition.fiber.toFixed(1)}g
                </span>
              </div>
            )}
            
            {totalNutrition.sugar && (
              <div className="flex justify-between items-center py-2 px-3 bg-gray-50 dark:bg-gray-800 rounded">
                <span className="text-sm text-gray-700 dark:text-gray-300">Sugar</span>
                <span className="text-sm font-medium text-gray-900 dark:text-gray-100">
                  {totalNutrition.sugar.toFixed(1)}g
                </span>
              </div>
            )}
            
            {totalNutrition.sodium && (
              <div className="flex justify-between items-center py-2 px-3 bg-gray-50 dark:bg-gray-800 rounded">
                <span className="text-sm text-gray-700 dark:text-gray-300">Sodium</span>
                <span className="text-sm font-medium text-gray-900 dark:text-gray-100">
                  {totalNutrition.sodium.toFixed(0)}mg
                </span>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Quick Stats */}
      <div className="border-t border-gray-200 dark:border-gray-700 pt-4">
        <div className="grid grid-cols-2 gap-4 text-center">
          <div>
            <div className="text-lg font-bold text-gray-900 dark:text-gray-100">
              {((totalNutrition.protein * 4 + totalNutrition.carbohydrates * 4 + totalNutrition.fat * 9) / totalNutrition.calories * 100 || 0).toFixed(0)}%
            </div>
            <div className="text-xs text-gray-600 dark:text-gray-400">Macro accuracy</div>
          </div>
          
          <div>
            <div className="text-lg font-bold text-gray-900 dark:text-gray-100">
              {targetValues ? Math.round((totalNutrition.calories / targetValues.calories) * 100) : 0}%
            </div>
            <div className="text-xs text-gray-600 dark:text-gray-400">Daily goal</div>
          </div>
        </div>
      </div>

      {/* Recommendations */}
      {progress && (
        <div className="bg-blue-50 dark:bg-blue-900/20 rounded-lg p-4 border border-blue-200 dark:border-blue-800">
          <h5 className="text-sm font-semibold text-blue-900 dark:text-blue-100 mb-2">Recommendations</h5>
          <div className="space-y-1 text-xs text-blue-800 dark:text-blue-200">
            {progress.calories.percentage < 80 && (
              <p>• Consider adding more calories to meet your daily goal</p>
            )}
            {progress.protein.percentage < 80 && (
              <p>• Include more protein-rich foods in your diet</p>
            )}
            {progress.calories.isExceeded && (
              <p>• You&apos;ve exceeded your calorie target for today</p>
            )}
            {!progress.calories.isExceeded && !progress.protein.percentage && !progress.carbohydrates.percentage && (
              <p>• Great start! Keep logging your meals throughout the day</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
