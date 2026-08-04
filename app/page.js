'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { ChevronLeft, ChevronRight, Flame, Moon, Plus, ScanLine, Search, Settings2, Sun, Target } from 'lucide-react';
import { 
  BarcodeScanner, 
  FoodSearch, 
  FoodLog, 
  DailySummary,
  AddFoodModal,
  UnitPreferencesModal,
  NutritionGoalsModal
} from '../lib/nutritional-calculator/components';
import { 
  NutritionCalculatorServiceImpl,
  StorageServiceImpl 
} from '../lib/nutritional-calculator/services';
import { NutritionGoalsService } from '../lib/nutritional-calculator/services/nutrition-goals.service';
import { ThemeProvider, useTheme } from '../lib/nutritional-calculator/contexts/ThemeContext';

function NutritionalCalculatorContent() {
  // Theme
  const { theme, toggleTheme } = useTheme();

  // State management
  const [currentDate, setCurrentDate] = useState(new Date());
  const [foodLogEntries, setFoodLogEntries] = useState([]);
  const [isAddFoodModalOpen, setIsAddFoodModalOpen] = useState(false);
  const [isUnitPreferencesOpen, setIsUnitPreferencesOpen] = useState(false);
  const [isNutritionGoalsOpen, setIsNutritionGoalsOpen] = useState(false);
  const [nutritionGoals, setNutritionGoals] = useState(() => NutritionGoalsService.loadGoals());
  const [activeTab, setActiveTab] = useState('search'); // 'scanner', 'search'
  const [isScannerActive, setIsScannerActive] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Services
  const [nutritionService] = useState(() => new NutritionCalculatorServiceImpl());
  const [storageService] = useState(() => new StorageServiceImpl());

  // Load food log for current date
  useEffect(() => {
    let cancelled = false;

    async function loadFoodLog() {
      try {
        setLoading(true);
        const entries = await storageService.loadFoodLog(currentDate);
        if (!cancelled) setFoodLogEntries(entries);
      } catch (err) {
        if (!cancelled) setError('Failed to load food log');
        console.error('Error loading food log:', err);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void loadFoodLog();
    return () => { cancelled = true; };
  }, [currentDate, storageService]);

  const dailyNutrition = useMemo(() => {
    if (foodLogEntries.length === 0) {
      return { calories: 0, protein: 0, carbohydrates: 0, fat: 0 };
    }
    return nutritionService.aggregateDailyNutrition(foodLogEntries);
  }, [foodLogEntries, nutritionService]);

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
    setIsScannerActive(true);
    setActiveTab('search'); // Switch back to search tab
    
    try {
      // Import the food database service
      const { FoodDatabaseServiceImpl } = await import('../lib/nutritional-calculator/services');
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
    <div className="min-h-screen transition-colors">
      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-black/5 bg-stone-50/80 backdrop-blur-xl dark:border-white/10 dark:bg-slate-950/80">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex min-h-20 flex-wrap items-center justify-between gap-4 py-3">
            <div className="flex items-center gap-3">
              <div className="flex size-11 items-center justify-center rounded-2xl bg-emerald-500 text-white shadow-lg shadow-emerald-500/20">
                <Flame className="size-5" aria-hidden="true" />
              </div>
              <div>
                <h1 className="text-xl font-bold tracking-tight text-slate-950 dark:text-white">Nourish</h1>
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Nutrition, made clear.</p>
              </div>
            </div>
            
            {/* Header Controls */}
            <div className="flex items-center gap-2">
              {/* Theme Toggle */}
              <button
                onClick={toggleTheme}
                className="icon-button"
                title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
                aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
              >
                {theme === 'dark' ? <Sun className="size-4" /> : <Moon className="size-4" />}
              </button>

              {/* Unit Preferences */}
              <button
                onClick={() => setIsUnitPreferencesOpen(true)}
                className="icon-button"
                title="Unit preferences"
                aria-label="Unit preferences"
              >
                <Settings2 className="size-4" />
              </button>

              {/* Nutrition Goals */}
              <button
                onClick={() => setIsNutritionGoalsOpen(true)}
                className="icon-button"
                title="Nutrition goals"
                aria-label="Nutrition goals"
              >
                <Target className="size-4" />
              </button>

              {/* Date Navigation */}
              <div className="ml-1 flex items-center gap-1 rounded-2xl border border-slate-200/80 bg-white/70 p-1 dark:border-slate-700 dark:bg-slate-900/70">
                <button
                  onClick={goToPreviousDay}
                  className="rounded-xl p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-950 dark:hover:bg-slate-800 dark:hover:text-white"
                  title="Previous day"
                  aria-label="Previous day"
                >
                  <ChevronLeft className="size-4" />
                </button>
                
                <div className="min-w-36 text-center sm:min-w-48">
                  <div className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                    {formatDate(currentDate)}
                  </div>
                  {currentDate.toDateString() !== new Date().toDateString() && (
                    <button
                      onClick={goToToday}
                      className="text-xs font-semibold text-emerald-600 hover:text-emerald-700 dark:text-emerald-400"
                    >
                      Go to today
                    </button>
                  )}
                </div>
                
                <button
                  onClick={goToNextDay}
                  className="rounded-xl p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-950 dark:hover:bg-slate-800 dark:hover:text-white"
                  title="Next day"
                  aria-label="Next day"
                >
                  <ChevronRight className="size-4" />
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

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-10 lg:px-8">
        <div className="mb-7">
          <p className="mb-1 text-sm font-semibold text-emerald-600 dark:text-emerald-400">Your daily dashboard</p>
          <h2 className="text-2xl font-bold tracking-tight text-slate-950 dark:text-white sm:text-3xl">Make today count.</h2>
          <p className="mt-2 max-w-2xl text-sm text-slate-500 dark:text-slate-400">Log a meal, check your balance, and keep moving toward your goals.</p>
        </div>
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(280px,0.85fr)_minmax(0,2fr)] lg:gap-8">
          {/* Left Column - Daily Summary */}
          <aside className="lg:sticky lg:top-28">
            <div className="surface p-5 sm:p-6">
              <h2 className="mb-5 text-xs font-bold uppercase tracking-[0.16em] text-slate-400 dark:text-slate-500">Daily overview</h2>
              <DailySummary
                date={currentDate}
                totalNutrition={dailyNutrition}
                targetValues={nutritionGoals}
              />
            </div>
          </aside>

          {/* Right Column - Main Content */}
          <div className="min-w-0 space-y-6">
            {/* Add Food Section */}
            <section className="surface overflow-visible">
              <div className="p-5 sm:p-6">
                <div className="mb-6 flex items-center justify-between gap-4">
                  <div>
                    <h2 className="text-xl font-bold tracking-tight text-slate-950 dark:text-white">Add food</h2>
                    <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Search the database or scan a package.</p>
                  </div>
                  <button
                    onClick={() => setIsAddFoodModalOpen(true)}
                    className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2.5 text-sm font-bold text-white shadow-lg shadow-emerald-500/20 transition hover:-translate-y-0.5 hover:bg-emerald-600 hover:shadow-xl"
                  >
                    <Plus className="size-4" />
                    <span className="hidden sm:inline">Custom food</span>
                  </button>
                </div>

                {/* Tab Navigation */}
                <div className="mb-6 rounded-2xl bg-slate-100 p-1 dark:bg-slate-800/80">
                  <nav className="grid grid-cols-2 gap-1" aria-label="Food input method">
                    <button
                      onClick={() => {
                        setActiveTab('search');
                        setIsScannerActive(false);
                      }}
                      className={`flex items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-sm font-semibold transition-all ${
                        activeTab === 'search'
                          ? 'bg-white text-slate-950 shadow-sm dark:bg-slate-700 dark:text-white'
                          : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                      }`}
                    >
                      <Search className="size-4" />
                      Food Search
                    </button>
                    <button
                      onClick={() => {
                        setActiveTab('scanner');
                        setIsScannerActive(true);
                      }}
                      className={`flex items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-sm font-semibold transition-all ${
                        activeTab === 'scanner'
                          ? 'bg-white text-slate-950 shadow-sm dark:bg-slate-700 dark:text-white'
                          : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                      }`}
                    >
                      <ScanLine className="size-4" />
                      Barcode Scanner
                    </button>
                  </nav>
                </div>

                {/* Tab Content */}
                <div className="min-h-60">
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
            </section>

            {/* Food Log Section */}
            <section className="surface">
              <div className="p-5 sm:p-6">
                <div className="mb-6 flex items-end justify-between gap-4 border-b border-slate-100 pb-5 dark:border-slate-800">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-[0.16em] text-slate-400 dark:text-slate-500">Today&apos;s meals</p>
                    <h2 className="mt-1 text-xl font-bold tracking-tight text-slate-950 dark:text-white">
                      Food log <span className="text-slate-400">· {foodLogEntries.length}</span>
                  </h2>
                  </div>
                  {foodLogEntries.length > 0 && (
                    <span className="rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300">
                      {Math.round(dailyNutrition.calories)} kcal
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
            </section>
          </div>
        </div>
      </main>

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
      {isNutritionGoalsOpen && (
        <NutritionGoalsModal
          isOpen={isNutritionGoalsOpen}
          onClose={() => setIsNutritionGoalsOpen(false)}
          currentGoals={nutritionGoals}
          onSave={handleNutritionGoalsSave}
        />
      )}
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
