/**
 * Food Search Component
 * Provides real-time food search with debounced input and comprehensive result display
 * Requirements: 2.1, 2.2, 2.3, 2.4, 2.5
 */

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { FoodSearchProps, FoodItem, SearchResult } from '../types';
import { FoodDatabaseServiceImpl } from '../services/food-database.service';
import { createMockFoodDatabaseService } from '../utils/sample-data';

export function FoodSearch({ onFoodSelect, placeholder = "Search for food..." }: FoodSearchProps) {
  const [query, setQuery] = useState('');
  const [searchResults, setSearchResults] = useState<SearchResult>({ items: [], totalCount: 0, hasMore: false });
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  
  const searchTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const foodDatabaseService = useRef<FoodDatabaseServiceImpl | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Initialize service on client side only
  useEffect(() => {
    if (typeof window !== 'undefined') {
      // Use real FoodDatabaseService for production
      foodDatabaseService.current = new FoodDatabaseServiceImpl();
    }
  }, []);

  // Debounced search function
  const debouncedSearch = useCallback(async (searchQuery: string) => {
    if (!searchQuery.trim() || !foodDatabaseService.current) {
      setSearchResults({ items: [], totalCount: 0, hasMore: false });
      setIsDropdownOpen(false);
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const results = await foodDatabaseService.current.searchByName(searchQuery.trim(), 10);
      setSearchResults(results);
      setIsDropdownOpen(true);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Search failed';
      setError(errorMessage);
      setSearchResults({ items: [], totalCount: 0, hasMore: false });
      setIsDropdownOpen(true);
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Handle input changes with debouncing
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newQuery = e.target.value;
    setQuery(newQuery);

    // Clear existing timeout
    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current);
    }

    // Set new timeout for debounced search - reduced from 300ms to 150ms for faster response
    searchTimeoutRef.current = setTimeout(() => {
      debouncedSearch(newQuery);
    }, 150); // Faster debounce delay
  };

  // Handle food item selection
  const handleFoodSelect = (food: FoodItem) => {
    setQuery(food.name);
    setIsDropdownOpen(false);
    onFoodSelect(food);
  };

  // Handle input focus
  const handleInputFocus = () => {
    if (searchResults.items.length > 0 || error) {
      setIsDropdownOpen(true);
    }
  };

  // Handle click outside to close dropdown
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node) &&
        inputRef.current &&
        !inputRef.current.contains(event.target as Node)
      ) {
        setIsDropdownOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  // Cleanup timeout on unmount
  useEffect(() => {
    return () => {
      if (searchTimeoutRef.current) {
        clearTimeout(searchTimeoutRef.current);
      }
    };
  }, []);

  // Handle keyboard navigation
  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Escape') {
      setIsDropdownOpen(false);
      inputRef.current?.blur();
    }
  };

  return (
    <div className="relative w-full">
      {/* Search Input */}
      <div className="relative">
        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={handleInputChange}
          onFocus={handleInputFocus}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg 
            bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100
            placeholder-gray-500 dark:placeholder-gray-400
            focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
          aria-label="Search for food items"
          aria-expanded={isDropdownOpen}
          aria-haspopup="listbox"
          role="combobox"
        />
        
        {/* Loading indicator */}
        {isLoading && (
          <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-500" data-testid="loading-spinner"></div>
          </div>
        )}
      </div>

      {/* Search Results Dropdown */}
      {isDropdownOpen && (
        <div
          ref={dropdownRef}
          className="absolute z-60 w-full mt-1 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg shadow-lg max-h-96 overflow-y-auto"
          role="listbox"
          aria-label="Search results"
        >
          {/* Error State */}
          {error && (
            <div className="p-4 text-red-600 dark:text-red-400 text-sm">
              <div className="font-medium">Search Error</div>
              <div className="mt-1">{error}</div>
              <div className="mt-2 text-gray-600 dark:text-gray-400">
                You can try searching with different terms or manually create a custom food entry.
              </div>
            </div>
          )}

          {/* No Results State */}
          {!error && !isLoading && searchResults.items.length === 0 && query.trim() && (
            <div className="p-4 text-gray-600 dark:text-gray-400 text-sm">
              <div className="font-medium">No results found</div>
              <div className="mt-1">
                No food items found for "{query}". You can manually create a custom food entry.
              </div>
            </div>
          )}

          {/* Search Results */}
          {!error && searchResults.items.length > 0 && (
            <>
              {searchResults.items.map((food, index) => (
                <div
                  key={food.id}
                  onClick={() => handleFoodSelect(food)}
                  className="p-3 hover:bg-gray-50 dark:hover:bg-gray-700 cursor-pointer border-b border-gray-100 dark:border-gray-700 last:border-b-0 transition-colors"
                  role="option"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      handleFoodSelect(food);
                    }
                  }}
                >
                  <div className="flex justify-between items-start">
                    <div className="flex-1 min-w-0">
                      {/* Food Name */}
                      <div className="font-medium text-gray-900 dark:text-gray-100 truncate">
                        {food.name}
                      </div>
                      
                      {/* Brand */}
                      {food.brand && (
                        <div className="text-sm text-gray-600 dark:text-gray-300 truncate mt-1">
                          {food.brand}
                        </div>
                      )}
                      
                      {/* Serving Size */}
                      <div className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                        Serving: {food.servingSize} {food.servingUnit}
                      </div>
                      
                      {/* Categories (if available) */}
                      {food.categories && food.categories.length > 0 && (
                        <div className="text-xs text-gray-400 dark:text-gray-500 mt-1 truncate">
                          {food.categories.slice(0, 2).join(', ')}
                          {food.categories.length > 2 && '...'}
                        </div>
                      )}
                    </div>
                    
                    {/* Nutritional Preview */}
                    <div className="ml-3 text-right text-sm text-gray-600 dark:text-gray-300 shrink-0">
                      <div>{food.nutritionalInfo.calories} cal</div>
                      <div className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                        P: {food.nutritionalInfo.protein}g
                      </div>
                      <div className="text-xs text-gray-500 dark:text-gray-400">
                        C: {food.nutritionalInfo.carbohydrates}g
                      </div>
                      <div className="text-xs text-gray-500 dark:text-gray-400">
                        F: {food.nutritionalInfo.fat}g
                      </div>
                    </div>
                  </div>
                  
                  {/* Multiple Variants Indicator */}
                  {searchResults.items.filter(item => 
                    item.name.toLowerCase().includes(food.name.toLowerCase().split(' ')[0])
                  ).length > 1 && (
                    <div className="text-xs text-blue-600 dark:text-blue-400 mt-2">
                      Multiple variants available
                    </div>
                  )}
                </div>
              ))}
              
              {/* More Results Indicator */}
              {searchResults.hasMore && (
                <div className="p-3 text-center text-sm text-gray-500 dark:text-gray-400 bg-gray-50 dark:bg-gray-700 transition-colors">
                  Showing {searchResults.items.length} of {searchResults.totalCount} results
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}