'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { 
  BarcodeScanner, 
  FoodSearch, 
  FoodLog, 
  DailySummary,
  AddFoodModal,
  UnitPreferencesModal,
  NutritionGoalsModal
} from '@/lib/nutritional-calculator/components';
import { 
  NutritionCalculatorServiceImpl,
  StorageServiceImpl 
} from '@/lib/nutritional-calculator/services';
import { NutritionGoalsService } from '@/lib/nutritional-calculator/services/nutrition-goals.service';
import { NutritionGoals } from '@/lib/nutritional-calculator/components/NutritionGoalsModal';
import { ThemeProvider, useTheme } from '@/lib/nutritional-calculator/contexts/ThemeContext';
import { 
  getUserPreferredUnits
} from '@/lib/nutritional-calculator/utils/units';

function NutritionalCalculatorContent() {
  // Theme
  const { theme, toggleTheme } = useTheme();

  // State management
  const [currentDate, setCurrentDate] = useState(new Date());
  const [foodLogEntries, setFoodLogEntries] = useState([]);
  const [dailyNutrition, setDailyNutrition] = useState({
    calories: 0,
    protein: 0,
    carbohydrates: 0,
    fat: 0
  });
  const [isAddFoodModalOpen, setIsAddFoodModalOpen] = useState(false);
  const [isUnitPreferencesOpen, setIsUnitPreferencesOpen] = useState(false);
  const [isNutritionGoalsOpen, setIsNutritionGoalsOpen] = useState(false);
  const [nutritionGoals, setNutritionGoals] = useState(() => NutritionGoalsService.loadGoals());
  const [activeTab, setActiveTab] = useState('search'); // 'scanner', 'search'
  const [isScannerActive, setIsScannerActive] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [userPreferences, setUserPreferences] = useState(() => getUserPreferredUnits());

  // Services
  const [nutritionService] = useState(() => new NutritionCalculatorServiceImpl());
  const [storageService] = useState(() => new StorageServiceImpl());

  // Load food log for current date
  const loadFoodLog = useCallback(async () => {
    try {
      setLoading(true);
      const entries = await storageService.loadFoodLog(currentDate);
      setFoodLogEntries(entries);
    } catch (err) {
      setError('Failed to load food log');
      console.error('Error loading food log:', err);
    } finally {
      setLoading(false);
    }
  }, [currentDate, storageService]);

  useEffect(() => {
    loadFoodLog();
  }, [loadFoodLog]);

  // Calculate daily nutrition when entries change
  useEffect(() => {
    if (foodLogEntries.length > 0) {
      const aggregated = nutritionService.aggregateDailyNutrition(foodLogEntries);
      setDailyNutrition(aggregated);
    } else {
      setDailyNutrition({ calories: 0, protein: 0, carbohydrates: 0, fat: 0 });
    }
  }, [foodLogEntries, nutritionService]);

  // Update user preferences when they change
  useEffect(() => {
    setUserPreferences(getUserPreferredUnits());
  }, []);

  const saveFoodLog = async (entries) => {
    try {
      await storageService.saveFoodLog(currentDate, entries);
    } catch (err) {
      setError('Failed to save food log');
      console.error('Error saving food log:', err);
    }
  };

  const handleFoodSelect = (food) => {
    // Create a new log entry
    const newEntry = {
      id: `entry-${Date.now()}-${Math.random().toString(36).substring(2, 11)}`,
      foodItem: food,
      servingSize: food.servingSize,
      servingUnit: food.servingUnit,
      timestamp: new Date(),
      nutritionalValues: food.nutritionalInfo
    };

    const updatedEntries = [...foodLogEntries, newEntry];
    setFoodLogEntries(updatedEntries);
    saveFoodLog(updatedEntries);
    setIsAddFoodModalOpen(false);
  };

  const handleEntryUpdate = (updatedEntry) => {
    // Recalculate nutritional values based on new serving size
    const updatedNutrition = nutritionService.calculateNutritionForServing(
      updatedEntry.foodItem.nutritionalInfo,
      updatedEntry.foodItem.servingSize,
      updatedEntry.servingSize
    );

    const entryWithUpdatedNutrition = {
      ...updatedEntry,
      nutritionalValues: updatedNutrition
    };

    const updatedEntries = foodLogEntries.map(entry =>
      entry.id === updatedEntry.id ? entryWithUpdatedNutrition : entry
    );
    
    setFoodLogEntries(updatedEntries);
    saveFoodLog(updatedEntries);
  };

  const handleEntryDelete = (entryId) => {
    const updatedEntries = foodLogEntries.filter(entry => entry.id !== entryId);
    setFoodLogEntries(updatedEntries);
    saveFoodLog(updatedEntries);
  };

  const handleScanSuccess = async (barcode) => {
    console.log('Barcode scanned:', barcode);
    setIsScannerActive(false);
    setActiveTab('search'); // Switch back to search tab
    
    try {
      // Import the food database service
      const { FoodDatabaseServiceImpl } = await import('@/lib/nutritional-calculator/services');
      const foodService = new FoodDatabaseServiceImpl();
      
      // Look up the food by barcode
      const food = await foodService.searchByBarcode(barcode);
      
      if (food) {
        // Automatically add the food to the log
        handleFoodSelect(food);
      } else {
        setError(`No food found for barcode: ${barcode}. Try searching manually.`);
      }
    } catch (err) {
      console.error('Error looking up barcode:', err);
      setError(`Failed to look up barcode: ${barcode}. Try searching manually.`);
    }
  };

  const handleScanError = (error) => {
    console.error('Scan error:', error);
    setError(error);
  };

  const formatDate = (date) => {
    return date.toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  const goToPreviousDay = () => {
    const previousDay = new Date(currentDate);
    previousDay.setDate(previousDay.getDate() - 1);
    setCurrentDate(previousDay);
  };

  const goToNextDay = () => {
    const nextDay = new Date(currentDate);
    nextDay.setDate(nextDay.getDate() + 1);
    setCurrentDate(nextDay);
  };

  const goToToday = () => {
    setCurrentDate(new Date());
  };

  const handleNutritionGoalsSave = (goals) => {
    try {
      NutritionGoalsService.saveGoals(goals);
      setNutritionGoals(goals);
    } catch (err) {
      setError('Failed to save nutrition goals');
      console.error('Error saving nutrition goals:', err);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto"></div>
          <p className="mt-4 text-gray-600 dark:text-gray-400">Loading nutritional calculator...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 transition-colors">
      {/* Header */}
      <header className="bg-white dark:bg-gray-800 shadow-sm border-b border-gray-200 dark:border-gray-700 transition-colors">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-4">
            <div>
              <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                Nutritional Calculator
              </h1>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Track your daily nutrition intake
              </p>
            </div>
            
            {/* Header Controls */}
            <div className="flex items-center space-x-4">
              {/* Theme Toggle */}
              <button
                onClick={toggleTheme}
                className="p-2 text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 transition-colors"
                title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
              >
                {theme === 'dark' ? (
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" />
                  </svg>
                ) : (
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
                  </svg>
                )}
              </button>

              {/* Unit Preferences */}
              <button
                onClick={() => setIsUnitPreferencesOpen(true)}
                className="p-2 text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 transition-colors"
                title="Unit preferences"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 100-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 100-4m0 4v2m0-6V4" />
                </svg>
              </button>

              {/* Nutrition Goals */}
              <button
                onClick={() => setIsNutritionGoalsOpen(true)}
                className="p-2 text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 transition-colors"
                title="Nutrition goals"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </button>

              {/* Date Navigation */}
              <div className="flex items-center space-x-4">
                <button
                  onClick={goToPreviousDay}
                  className="p-2 text-gray-400 dark:text-gray-500 hover:text-gray-600 dark:hover:text-gray-300 transition-colors"
                  title="Previous day"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                  </svg>
                </button>
                
                <div className="text-center">
                  <div className="text-lg font-semibold text-gray-900 dark:text-gray-100">
                    {formatDate(currentDate)}
                  </div>
                  {currentDate.toDateString() !== new Date().toDateString() && (
                    <button
                      onClick={goToToday}
                      className="text-sm text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300 transition-colors"
                    >
                      Go to today
                    </button>
                  )}
                </div>
                
                <button
                  onClick={goToNextDay}
                  className="p-2 text-gray-400 dark:text-gray-500 hover:text-gray-600 dark:hover:text-gray-300 transition-colors"
                  title="Next day"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                </button>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Error Banner */}
      {error && (
        <div className="bg-red-50 dark:bg-red-900/20 border-l-4 border-red-400 p-4">
          <div className="flex">
            <div className="shrink-0">
              <svg className="h-5 w-5 text-red-400" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
              </svg>
            </div>
            <div className="ml-3">
              <p className="text-sm text-red-700 dark:text-red-300">{error}</p>
            </div>
            <div className="ml-auto pl-3">
              <button
                onClick={() => setError(null)}
                className="text-red-400 hover:text-red-600 dark:hover:text-red-300"
              >
                <svg className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
                </svg>
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left Column - Daily Summary */}
          <div className="lg:col-span-1">
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6 transition-colors">
              <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">Daily Summary</h2>
              <DailySummary
                date={currentDate}
                totalNutrition={dailyNutrition}
                targetValues={nutritionGoals}
              />
            </div>
          </div>

          {/* Right Column - Main Content */}
          <div className="lg:col-span-2 space-y-6">
            {/* Add Food Section */}
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 transition-colors">
              <div className="p-6">
                <div className="flex justify-between items-center mb-6">
                  <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Add Food</h2>
                  <button
                    onClick={() => setIsAddFoodModalOpen(true)}
                    className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors"
                  >
                    Add Food Item
                  </button>
                </div>

                {/* Tab Navigation */}
                <div className="border-b border-gray-200 dark:border-gray-700 mb-6">
                  <nav className="-mb-px flex space-x-8">
                    <button
                      onClick={() => {
                        setActiveTab('search');
                        setIsScannerActive(false);
                      }}
                      className={`py-2 px-1 border-b-2 font-medium text-sm transition-colors ${
                        activeTab === 'search'
                          ? 'border-blue-500 text-blue-600 dark:text-blue-400'
                          : 'border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300 hover:border-gray-300 dark:hover:border-gray-600'
                      }`}
                    >
                      Food Search
                    </button>
                    <button
                      onClick={() => {
                        setActiveTab('scanner');
                        setIsScannerActive(true);
                      }}
                      className={`py-2 px-1 border-b-2 font-medium text-sm transition-colors ${
                        activeTab === 'scanner'
                          ? 'border-blue-500 text-blue-600 dark:text-blue-400'
                          : 'border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300 hover:border-gray-300 dark:hover:border-gray-600'
                      }`}
                    >
                      Barcode Scanner
                    </button>
                  </nav>
                </div>

                {/* Tab Content */}
                <div className="min-h-[300px]">
                  {activeTab === 'search' && (
                    <FoodSearch
                      onFoodSelect={handleFoodSelect}
                      placeholder="Search for food items..."
                    />
                  )}
                  
                  {activeTab === 'scanner' && (
                    <BarcodeScanner
                      onScanSuccess={handleScanSuccess}
                      onScanError={handleScanError}
                      isActive={isScannerActive}
                    />
                  )}
                </div>
              </div>
            </div>

            {/* Food Log Section */}
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 transition-colors">
              <div className="p-6">
                <div className="flex justify-between items-center mb-6">
                  <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
                    Food Log ({foodLogEntries.length} items)
                  </h2>
                  {foodLogEntries.length > 0 && (
                    <span className="text-sm text-gray-500 dark:text-gray-400">
                      {dailyNutrition.calories} calories total
                    </span>
                  )}
                </div>
                
                <FoodLog
                  date={currentDate}
                  entries={foodLogEntries}
                  onEntryUpdate={handleEntryUpdate}
                  onEntryDelete={handleEntryDelete}
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Add Food Modal */}
      {isAddFoodModalOpen && (
        <AddFoodModal
          isOpen={isAddFoodModalOpen}
          onClose={() => setIsAddFoodModalOpen(false)}
          onFoodSelect={handleFoodSelect}
        />
      )}

      {/* Unit Preferences Modal */}
      <UnitPreferencesModal
        isOpen={isUnitPreferencesOpen}
        onClose={() => setIsUnitPreferencesOpen(false)}
      />

      {/* Nutrition Goals Modal */}
      <NutritionGoalsModal
        isOpen={isNutritionGoalsOpen}
        onClose={() => setIsNutritionGoalsOpen(false)}
        currentGoals={nutritionGoals}
        onSave={handleNutritionGoalsSave}
      />
    </div>
  );
}

export default function Home() {
  return (
    <ThemeProvider>
      <NutritionalCalculatorContent />
    </ThemeProvider>
  );
}
