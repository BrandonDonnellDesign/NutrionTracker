/**
 * Nutrition Goals Modal Component
 * Allows users to set custom daily nutrition targets
 */

import React, { useState, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/lib/ui/dialog';
import { Button } from '@/lib/ui/button';
import { Input } from '@/lib/ui/input';
import { Label } from '@/lib/ui/label';
import { Target, Save, RotateCcw } from 'lucide-react';

export interface NutritionGoals {
  calories: number;
  protein: number;
  carbohydrates: number;
  fat: number;
}

interface NutritionGoalsModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentGoals: NutritionGoals;
  onSave: (goals: NutritionGoals) => void;
}

// Default goals based on general recommendations
const DEFAULT_GOALS: NutritionGoals = {
  calories: 2000,
  protein: 150,
  carbohydrates: 250,
  fat: 65
};

// Preset goals for different lifestyles
const PRESET_GOALS = {
  sedentary: { calories: 1800, protein: 120, carbohydrates: 225, fat: 60 },
  active: { calories: 2200, protein: 165, carbohydrates: 275, fat: 70 },
  athlete: { calories: 2800, protein: 210, carbohydrates: 350, fat: 90 },
  weightLoss: { calories: 1500, protein: 140, carbohydrates: 150, fat: 50 },
  weightGain: { calories: 2500, protein: 180, carbohydrates: 300, fat: 85 },
  bariatricSurgery: { calories: 1200, protein: 80, carbohydrates: 120, fat: 40 }
};

export function NutritionGoalsModal({ isOpen, onClose, currentGoals, onSave }: NutritionGoalsModalProps) {
  const [goals, setGoals] = useState<NutritionGoals>(currentGoals);
  const [selectedPreset, setSelectedPreset] = useState<string>('');

  // Reset form when modal opens
  useEffect(() => {
    if (isOpen) {
      setGoals(currentGoals);
      setSelectedPreset('');
    }
  }, [isOpen, currentGoals]);

  const handleSave = () => {
    // Validate goals
    if (goals.calories <= 0 || goals.protein <= 0 || goals.carbohydrates <= 0 || goals.fat <= 0) {
      alert('All nutrition goals must be greater than 0');
      return;
    }

    onSave(goals);
    onClose();
  };

  const handlePresetSelect = (presetKey: string) => {
    setSelectedPreset(presetKey);
    setGoals(PRESET_GOALS[presetKey as keyof typeof PRESET_GOALS]);
  };

  const handleReset = () => {
    setGoals(DEFAULT_GOALS);
    setSelectedPreset('');
  };

  const handleInputChange = (field: keyof NutritionGoals, value: string) => {
    const numValue = parseFloat(value) || 0;
    setGoals(prev => ({ ...prev, [field]: numValue }));
    setSelectedPreset(''); // Clear preset selection when manually editing
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] flex flex-col">
        <DialogHeader className="shrink-0">
          <DialogTitle className="flex items-center gap-2">
            <Target className="h-5 w-5" />
            Daily Nutrition Goals
          </DialogTitle>
          <DialogDescription>
            Set your daily nutrition targets. These will be used to track your progress and show completion percentages.
          </DialogDescription>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto space-y-6 pr-2">{/* Added padding-right for scrollbar */}
          {/* Preset Goals */}
          <div>
            <Label className="text-base font-medium mb-3 block">Quick Presets</Label>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
              {Object.entries(PRESET_GOALS).map(([key, preset]) => (
                <Button
                  key={key}
                  variant={selectedPreset === key ? "default" : "outline"}
                  size="sm"
                  onClick={() => handlePresetSelect(key)}
                  className="text-xs"
                >
                  {key === 'bariatricSurgery' ? 'Bariatric Surgery' : 
                   key.charAt(0).toUpperCase() + key.slice(1).replace(/([A-Z])/g, ' $1')}
                </Button>
              ))}
            </div>
            {selectedPreset === 'bariatricSurgery' && (
              <div className="mt-3 p-3 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg">
                <p className="text-sm text-blue-800 dark:text-blue-200">
                  <strong>Note:</strong> This preset is designed for post-bariatric surgery patients. 
                  Please consult with your healthcare provider to ensure these targets align with your specific recovery plan and nutritional needs.
                </p>
              </div>
            )}
          </div>

          {/* Custom Goals */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
            {/* Calories */}
            <div className="space-y-2">
              <Label htmlFor="calories">Daily Calories</Label>
              <div className="relative">
                <Input
                  id="calories"
                  type="number"
                  value={goals.calories}
                  onChange={(e) => handleInputChange('calories', e.target.value)}
                  min="500"
                  max="5000"
                  step="50"
                  className="pr-12"
                />
                <span className="absolute right-3 top-1/2 transform -translate-y-1/2 text-sm text-gray-500 dark:text-gray-400">
                  kcal
                </span>
              </div>
              <p className="text-xs text-gray-500 dark:text-gray-400">Recommended: 1500-3000 kcal</p>
            </div>

            {/* Protein */}
            <div className="space-y-2">
              <Label htmlFor="protein">Daily Protein</Label>
              <div className="relative">
                <Input
                  id="protein"
                  type="number"
                  value={goals.protein}
                  onChange={(e) => handleInputChange('protein', e.target.value)}
                  min="50"
                  max="300"
                  step="5"
                  className="pr-8"
                />
                <span className="absolute right-3 top-1/2 transform -translate-y-1/2 text-sm text-gray-500 dark:text-gray-400">
                  g
                </span>
              </div>
              <p className="text-xs text-gray-500 dark:text-gray-400">Recommended: 100-200g</p>
            </div>

            {/* Carbohydrates */}
            <div className="space-y-2">
              <Label htmlFor="carbohydrates">Daily Carbohydrates</Label>
              <div className="relative">
                <Input
                  id="carbohydrates"
                  type="number"
                  value={goals.carbohydrates}
                  onChange={(e) => handleInputChange('carbohydrates', e.target.value)}
                  min="50"
                  max="500"
                  step="10"
                  className="pr-8"
                />
                <span className="absolute right-3 top-1/2 transform -translate-y-1/2 text-sm text-gray-500 dark:text-gray-400">
                  g
                </span>
              </div>
              <p className="text-xs text-gray-500 dark:text-gray-400">Recommended: 150-400g</p>
            </div>

            {/* Fat */}
            <div className="space-y-2">
              <Label htmlFor="fat">Daily Fat</Label>
              <div className="relative">
                <Input
                  id="fat"
                  type="number"
                  value={goals.fat}
                  onChange={(e) => handleInputChange('fat', e.target.value)}
                  min="20"
                  max="150"
                  step="5"
                  className="pr-8"
                />
                <span className="absolute right-3 top-1/2 transform -translate-y-1/2 text-sm text-gray-500 dark:text-gray-400">
                  g
                </span>
              </div>
              <p className="text-xs text-gray-500 dark:text-gray-400">Recommended: 40-100g</p>
            </div>
          </div>

          {/* Preview */}
          <div className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-4">
            <h4 className="font-medium mb-3">Goal Preview</h4>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
              <div>
                <div className="text-2xl font-bold text-blue-600 dark:text-blue-400">{goals.calories}</div>
                <div className="text-xs text-gray-500 dark:text-gray-400">calories</div>
              </div>
              <div>
                <div className="text-2xl font-bold text-blue-600 dark:text-blue-400">{goals.protein}g</div>
                <div className="text-xs text-gray-500 dark:text-gray-400">protein</div>
              </div>
              <div>
                <div className="text-2xl font-bold text-blue-600 dark:text-blue-400">{goals.carbohydrates}g</div>
                <div className="text-xs text-gray-500 dark:text-gray-400">carbs</div>
              </div>
              <div>
                <div className="text-2xl font-bold text-blue-600 dark:text-blue-400">{goals.fat}g</div>
                <div className="text-xs text-gray-500 dark:text-gray-400">fat</div>
              </div>
            </div>
          </div>
        </div>

        <DialogFooter className="shrink-0 mt-6 pt-4 border-t border-gray-200 dark:border-gray-700 flex-col sm:flex-row gap-2">
          <Button variant="outline" onClick={handleReset} className="flex items-center gap-2 w-full sm:w-auto">
            <RotateCcw className="h-4 w-4" />
            Reset to Default
          </Button>
          <Button variant="outline" onClick={onClose} className="w-full sm:w-auto">
            Cancel
          </Button>
          <Button onClick={handleSave} className="flex items-center gap-2 w-full sm:w-auto">
            <Save className="h-4 w-4" />
            Save Goals
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}