/**
 * Unit Selector Component
 * Allows users to choose their preferred measurement units
 */

import React, { useState, useEffect } from 'react';
import { 
  ServingUnit, 
  WeightUnit, 
  VolumeUnit,
  unitCategories,
  unitLabels,
  getUserPreferredUnits,
  saveUserPreferredUnits,
  getSystemDefaults
} from '../utils/units';

interface UnitSelectorProps {
  currentUnit: ServingUnit;
  onUnitChange: (unit: ServingUnit) => void;
  compatibleUnits?: ServingUnit[];
  className?: string;
}

export function UnitSelector({ 
  currentUnit, 
  onUnitChange, 
  compatibleUnits,
  className = '' 
}: UnitSelectorProps) {
  const availableUnits = compatibleUnits || [
    ...unitCategories.weight,
    ...unitCategories.volume,
    ...unitCategories.count
  ];

  return (
    <select
      value={currentUnit}
      onChange={(e) => onUnitChange(e.target.value as ServingUnit)}
      className={`px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md 
        bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100
        focus:ring-2 focus:ring-blue-500 focus:border-transparent ${className}`}
    >
      {availableUnits.map(unit => (
        <option key={unit} value={unit}>
          {unitLabels[unit] || unit}
        </option>
      ))}
    </select>
  );
}

interface UnitPreferencesModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function UnitPreferencesModal({ isOpen, onClose }: UnitPreferencesModalProps) {
  const [preferences, setPreferences] = useState(() => getUserPreferredUnits());

  const handleSystemChange = (system: 'metric' | 'imperial') => {
    const defaults = getSystemDefaults(system);
    const newPreferences = {
      ...defaults,
      system
    };
    setPreferences(newPreferences);
  };

  const handleSave = () => {
    saveUserPreferredUnits(preferences);
    onClose();
    // Reload page to apply new units
    window.location.reload();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      {/* Backdrop */}
      <div 
        className="fixed inset-0 bg-black bg-opacity-50 transition-opacity"
        onClick={onClose}
      />
      
      {/* Modal */}
      <div className="flex min-h-full items-center justify-center p-4">
        <div className="relative bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-md w-full">
          {/* Header */}
          <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-gray-700">
            <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100">
              Unit Preferences
            </h2>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          {/* Content */}
          <div className="p-6 space-y-6">
            {/* Measurement System */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">
                Measurement System
              </label>
              <div className="grid grid-cols-2 gap-3">
                <button
                  onClick={() => handleSystemChange('metric')}
                  className={`p-3 rounded-lg border-2 transition-colors ${
                    preferences.system === 'metric'
                      ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-300'
                      : 'border-gray-300 dark:border-gray-600 hover:border-gray-400 dark:hover:border-gray-500'
                  }`}
                >
                  <div className="font-medium">Metric</div>
                  <div className="text-sm text-gray-600 dark:text-gray-400">grams, ml</div>
                </button>
                <button
                  onClick={() => handleSystemChange('imperial')}
                  className={`p-3 rounded-lg border-2 transition-colors ${
                    preferences.system === 'imperial'
                      ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-300'
                      : 'border-gray-300 dark:border-gray-600 hover:border-gray-400 dark:hover:border-gray-500'
                  }`}
                >
                  <div className="font-medium">Imperial</div>
                  <div className="text-sm text-gray-600 dark:text-gray-400">oz, fl oz</div>
                </button>
              </div>
            </div>

            {/* Weight Units */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Default Weight Unit
              </label>
              <select
                value={preferences.weight}
                onChange={(e) => setPreferences(prev => ({ ...prev, weight: e.target.value as WeightUnit }))}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md 
                  bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100
                  focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                {unitCategories.weight.map(unit => (
                  <option key={unit} value={unit}>
                    {unitLabels[unit]}
                  </option>
                ))}
              </select>
            </div>

            {/* Volume Units */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Default Volume Unit
              </label>
              <select
                value={preferences.volume}
                onChange={(e) => setPreferences(prev => ({ ...prev, volume: e.target.value as VolumeUnit }))}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md 
                  bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100
                  focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                {unitCategories.volume.map(unit => (
                  <option key={unit} value={unit}>
                    {unitLabels[unit]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Footer */}
          <div className="flex justify-end space-x-3 p-6 border-t border-gray-200 dark:border-gray-700">
            <button
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 
                bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 
                rounded-md hover:bg-gray-50 dark:hover:bg-gray-600 transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={handleSave}
              className="px-4 py-2 text-sm font-medium text-white 
                bg-blue-600 border border-transparent rounded-md 
                hover:bg-blue-700 transition-colors"
            >
              Save Preferences
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}