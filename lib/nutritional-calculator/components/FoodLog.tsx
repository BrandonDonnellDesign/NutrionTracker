/**
 * Food Log Component
 * Displays daily food entries with editing and deletion capabilities
 * 
 * Requirements covered:
 * - 3.1: Record food items with serving size and timestamp
 * - 3.2: Display logged items organized by date with timestamps
 * - 3.3: Allow modification of serving size and removal of entries
 * - 3.5: Maintain separate food logs for each day
 */

import React, { useState, useMemo } from 'react';
import { FoodLogProps, LogEntry } from '../types';
import { NutritionCalculatorServiceImpl } from '../services/nutrition-calculator.service';
import { UnitSelector } from './UnitSelector';
import { Trash2, Edit3, Check, X } from 'lucide-react';
import { ConfirmDialog } from './ConfirmDialog';
import { 
  ServingUnit, 
  convertUnits, 
  getCompatibleUnits,
  formatUnit 
} from '../utils/units';

// Initialize nutrition calculator service
const nutritionCalculator = new NutritionCalculatorServiceImpl();

export function FoodLog({ date, entries, onEntryUpdate, onEntryDelete }: FoodLogProps) {
  const [editingEntry, setEditingEntry] = useState<string | null>(null);
  const [editingServingSize, setEditingServingSize] = useState<number>(0);
  const [editingServingUnit, setEditingServingUnit] = useState<ServingUnit>('g');
  const [currentDate, setCurrentDate] = useState<Date>(date);
  const [deleteConfirm, setDeleteConfirm] = useState<{ isOpen: boolean; entryId: string; foodName: string }>({
    isOpen: false,
    entryId: '',
    foodName: ''
  });

  // Format date for display
  const formattedDate = useMemo(() => {
    return currentDate.toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  }, [currentDate]);

  // Sort entries by timestamp (most recent first)
  const sortedEntries = useMemo(() => {
    return [...entries].sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  }, [entries]);

  // Group entries by time periods (breakfast, lunch, dinner, snacks)
  const groupedEntries = useMemo(() => {
    const groups = {
      breakfast: [] as LogEntry[],
      lunch: [] as LogEntry[],
      dinner: [] as LogEntry[],
      snacks: [] as LogEntry[]
    };

    sortedEntries.forEach(entry => {
      const hour = new Date(entry.timestamp).getHours();
      if (hour >= 5 && hour < 11) {
        groups.breakfast.push(entry);
      } else if (hour >= 11 && hour < 16) {
        groups.lunch.push(entry);
      } else if (hour >= 16 && hour < 22) {
        groups.dinner.push(entry);
      } else {
        groups.snacks.push(entry);
      }
    });

    return groups;
  }, [sortedEntries]);

  // Handle date navigation
  const navigateDate = (direction: 'prev' | 'next') => {
    const newDate = new Date(currentDate);
    if (direction === 'prev') {
      newDate.setDate(newDate.getDate() - 1);
    } else {
      newDate.setDate(newDate.getDate() + 1);
    }
    setCurrentDate(newDate);
  };

  // Handle serving size edit start
  const startEditingServing = (entry: LogEntry) => {
    setEditingEntry(entry.id);
    setEditingServingSize(entry.servingSize);
    setEditingServingUnit(entry.servingUnit);
  };

  // Handle serving size edit save
  const saveServingSize = (entry: LogEntry) => {
    if (editingServingSize <= 0) {
      alert('Serving size must be greater than 0');
      return;
    }

    // Calculate the actual serving size in the original unit
    let adjustedServingSize: number;
    
    if (editingServingUnit === 'serving') {
      // If unit is 'serving', multiply by original serving size
      adjustedServingSize = editingServingSize * entry.foodItem.servingSize;
    } else if (editingServingUnit === entry.servingUnit) {
      // Same unit as original
      adjustedServingSize = editingServingSize;
    } else {
      // Convert serving size to original unit
      adjustedServingSize = convertUnits(editingServingSize, editingServingUnit, entry.servingUnit);
    }

    // Calculate new nutritional values based on new serving size
    const newNutritionalValues = nutritionCalculator.calculateNutritionForServing(
      entry.foodItem.nutritionalInfo,
      entry.foodItem.servingSize,
      adjustedServingSize
    );

    const updatedEntry: LogEntry = {
      ...entry,
      servingSize: adjustedServingSize,
      nutritionalValues: newNutritionalValues
    };

    onEntryUpdate(updatedEntry);
    setEditingEntry(null);
    setEditingServingSize(0);
    setEditingServingUnit('g');
  };

  // Handle serving size edit cancel
  const cancelEditingServing = () => {
    setEditingEntry(null);
    setEditingServingSize(0);
    setEditingServingUnit('g');
  };

  // Handle unit change during editing
  const handleEditingUnitChange = (newUnit: ServingUnit) => {
    if (editingServingUnit !== newUnit) {
      const currentEntry = entries.find(e => e.id === editingEntry);
      if (!currentEntry) return;
      
      let convertedSize: number;
      
      if (newUnit === 'serving') {
        // Converting to serving: 1 serving = original serving size
        convertedSize = editingServingUnit === currentEntry.servingUnit 
          ? editingServingSize / currentEntry.foodItem.servingSize 
          : 1; // Default to 1 serving if converting from a different unit type
      } else if (editingServingUnit === 'serving') {
        // Converting from serving: multiply by original serving size
        convertedSize = editingServingSize * currentEntry.foodItem.servingSize;
        // If the target unit is different from the original, convert it
        if (newUnit !== currentEntry.servingUnit) {
          convertedSize = convertUnits(convertedSize, currentEntry.servingUnit, newUnit);
        }
      } else {
        // Regular unit conversion
        convertedSize = convertUnits(editingServingSize, editingServingUnit, newUnit);
      }
      
      setEditingServingSize(Math.round(convertedSize * 100) / 100); // Round to 2 decimal places
      setEditingServingUnit(newUnit);
    }
  };

  // Handle entry deletion with confirmation
  const handleDeleteEntry = (entryId: string, foodName: string) => {
    setDeleteConfirm({
      isOpen: true,
      entryId,
      foodName
    });
  };

  const confirmDelete = () => {
    onEntryDelete(deleteConfirm.entryId);
    setDeleteConfirm({ isOpen: false, entryId: '', foodName: '' });
  };

  const cancelDelete = () => {
    setDeleteConfirm({ isOpen: false, entryId: '', foodName: '' });
  };

  // Format time for display
  const formatTime = (timestamp: Date) => {
    return new Date(timestamp).toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true
    });
  };

  // Format nutritional value
  const formatNutritionalValue = (value: number, unit: string) => {
    return `${Math.round(value * 10) / 10}${unit}`;
  };

  // Render entry group
  const renderEntryGroup = (title: string, groupEntries: LogEntry[]) => {
    if (groupEntries.length === 0) return null;

    return (
      <div className="mb-6" key={title}>
        <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-3 pb-2 border-b border-gray-200 dark:border-gray-700">
          {title}
        </h3>
        <div className="space-y-3">
          {groupEntries.map(entry => renderEntry(entry))}
        </div>
      </div>
    );
  };

  // Render individual entry
  const renderEntry = (entry: LogEntry) => {
    const isEditing = editingEntry === entry.id;
    const nutrition = entry.nutritionalValues;

    return (
      <div key={entry.id} className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-4 shadow-sm hover:shadow-md transition-shadow">
        <div className="flex justify-between items-start mb-3">
          <div className="flex-1">
            <h4 className="font-semibold text-gray-900 dark:text-gray-100 text-lg">{entry.foodItem.name}</h4>
            {entry.foodItem.brand && (
              <span className="text-sm text-gray-600 dark:text-gray-400 block mt-1">{entry.foodItem.brand}</span>
            )}
            <span className="text-xs text-gray-500 dark:text-gray-500 mt-1 block">{formatTime(entry.timestamp)}</span>
          </div>
          <div className="flex items-center gap-2">
            {!isEditing ? (
              <>
                <button
                  onClick={() => startEditingServing(entry)}
                  className="p-2 text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded-md transition-colors"
                  title="Edit serving size"
                >
                  <Edit3 className="h-4 w-4" />
                </button>
                <button
                  onClick={() => handleDeleteEntry(entry.id, entry.foodItem.name)}
                  className="p-2 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-md transition-colors"
                  title="Remove from log"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </>
            ) : (
              <>
                <button
                  onClick={() => saveServingSize(entry)}
                  className="p-2 text-green-600 dark:text-green-400 hover:bg-green-50 dark:hover:bg-green-900/20 rounded-md transition-colors"
                  title="Save changes"
                >
                  <Check className="h-4 w-4" />
                </button>
                <button
                  onClick={cancelEditingServing}
                  className="p-2 text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-700 rounded-md transition-colors"
                  title="Cancel editing"
                >
                  <X className="h-4 w-4" />
                </button>
              </>
            )}
          </div>
        </div>

        <div className="mb-3">
          {!isEditing ? (
            <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
              Serving: {entry.servingSize} {formatUnit(entry.servingSize, entry.servingUnit)}
            </span>
          ) : (
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-sm text-gray-600 dark:text-gray-400">Serving:</span>
              <input
                type="number"
                value={editingServingSize}
                onChange={(e) => setEditingServingSize(parseFloat(e.target.value) || 0)}
                min="0.1"
                step="0.1"
                className="w-20 px-2 py-1 text-sm border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
              <UnitSelector
                currentUnit={editingServingUnit}
                onUnitChange={handleEditingUnitChange}
                compatibleUnits={getCompatibleUnits(entry.servingUnit)}
                className="text-sm"
              />
            </div>
          )}
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 p-3 bg-gray-50 dark:bg-gray-700/50 rounded-md">
          <div className="text-center">
            <div className="text-lg font-semibold text-gray-900 dark:text-gray-100">
              {formatNutritionalValue(nutrition.calories, '')}
            </div>
            <div className="text-xs text-gray-600 dark:text-gray-400">calories</div>
          </div>
          <div className="text-center">
            <div className="text-lg font-semibold text-gray-900 dark:text-gray-100">
              {formatNutritionalValue(nutrition.protein, '')}g
            </div>
            <div className="text-xs text-gray-600 dark:text-gray-400">protein</div>
          </div>
          <div className="text-center">
            <div className="text-lg font-semibold text-gray-900 dark:text-gray-100">
              {formatNutritionalValue(nutrition.carbohydrates, '')}g
            </div>
            <div className="text-xs text-gray-600 dark:text-gray-400">carbs</div>
          </div>
          <div className="text-center">
            <div className="text-lg font-semibold text-gray-900 dark:text-gray-100">
              {formatNutritionalValue(nutrition.fat, '')}g
            </div>
            <div className="text-xs text-gray-600 dark:text-gray-400">fat</div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Food Entries */}
      <div>
        {entries.length === 0 ? (
          <div className="text-center py-12 px-6 bg-gray-50 dark:bg-gray-800/50 rounded-lg border-2 border-dashed border-gray-300 dark:border-gray-600">
            <div className="text-gray-500 dark:text-gray-400">
              <p className="text-lg mb-2">No food entries for this day.</p>
              <p>Start by adding some food items to track your nutrition!</p>
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            {renderEntryGroup('Breakfast', groupedEntries.breakfast)}
            {renderEntryGroup('Lunch', groupedEntries.lunch)}
            {renderEntryGroup('Dinner', groupedEntries.dinner)}
            {renderEntryGroup('Snacks', groupedEntries.snacks)}
          </div>
        )}
      </div>

      {/* Summary Stats */}
      {entries.length > 0 && (
        <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
          <h3 className="text-lg font-semibold text-blue-900 dark:text-blue-100 mb-3">Daily Summary</h3>
          <div className="flex flex-wrap gap-6">
            <div className="text-center">
              <div className="text-2xl font-bold text-blue-900 dark:text-blue-100">
                {entries.length}
              </div>
              <div className="text-sm text-blue-700 dark:text-blue-300">Total Entries</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-blue-900 dark:text-blue-100">
                {formatNutritionalValue(
                  entries.reduce((sum, entry) => sum + entry.nutritionalValues.calories, 0),
                  ''
                )}
              </div>
              <div className="text-sm text-blue-700 dark:text-blue-300">Total Calories</div>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Dialog */}
      <ConfirmDialog
        isOpen={deleteConfirm.isOpen}
        onClose={cancelDelete}
        onConfirm={confirmDelete}
        title="Remove Food Item"
        description={`Are you sure you want to remove "${deleteConfirm.foodName}" from your food log? This action cannot be undone.`}
        confirmText="Remove"
        cancelText="Cancel"
        variant="destructive"
      />
    </div>
  );
}