/**
 * FoodSearch Component Tests
 * Tests for real-time search functionality, debouncing, and result display
 * Requirements: 2.1, 2.2, 2.3, 2.4, 2.5
 */

import React from 'react';
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom';
import { FoodSearch } from '../components/FoodSearch';
import { FoodItem, SearchResult } from '../types';

// Mock the food database service
jest.mock('../services/food-database.service', () => ({
  FoodDatabaseServiceImpl: jest.fn().mockImplementation(() => ({
    searchByName: jest.fn()
  }))
}));

describe('FoodSearch Component', () => {
  const mockOnFoodSelect = jest.fn();
  
  const mockFoodItems: FoodItem[] = [
    {
      id: '1',
      name: 'Apple',
      brand: 'Fresh Farms',
      servingSize: 100,
      servingUnit: 'g',
      nutritionalInfo: {
        calories: 52,
        protein: 0.3,
        carbohydrates: 14,
        fat: 0.2
      },
      categories: ['fruits', 'fresh']
    },
    {
      id: '2',
      name: 'Apple Juice',
      brand: 'Tropicana',
      servingSize: 250,
      servingUnit: 'ml',
      nutritionalInfo: {
        calories: 110,
        protein: 0.5,
        carbohydrates: 26,
        fat: 0.3
      },
      categories: ['beverages', 'juice']
    },
    {
      id: '3',
      name: 'Green Apple',
      servingSize: 100,
      servingUnit: 'g',
      nutritionalInfo: {
        calories: 48,
        protein: 0.4,
        carbohydrates: 12,
        fat: 0.1
      }
    }
  ];

  const mockSearchResult: SearchResult = {
    items: mockFoodItems,
    totalCount: 3,
    hasMore: false
  };

  beforeEach(() => {
    jest.clearAllMocks();
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.runOnlyPendingTimers();
    jest.useRealTimers();
  });

  describe('Basic Rendering', () => {
    it('renders search input with default placeholder', () => {
      render(<FoodSearch onFoodSelect={mockOnFoodSelect} />);
      
      expect(screen.getByPlaceholderText('Search for food...')).toBeInTheDocument();
      expect(screen.getByRole('combobox')).toBeInTheDocument();
    });

    it('renders search input with custom placeholder', () => {
      const customPlaceholder = 'Find your food';
      render(<FoodSearch onFoodSelect={mockOnFoodSelect} placeholder={customPlaceholder} />);
      
      expect(screen.getByPlaceholderText(customPlaceholder)).toBeInTheDocument();
    });

    it('has proper accessibility attributes', () => {
      render(<FoodSearch onFoodSelect={mockOnFoodSelect} />);
      
      const input = screen.getByRole('combobox');
      expect(input).toHaveAttribute('aria-label', 'Search for food items');
      expect(input).toHaveAttribute('aria-expanded', 'false');
      expect(input).toHaveAttribute('aria-haspopup', 'listbox');
    });
  });

  describe('Real-time Search Functionality (Requirement 2.1)', () => {
    it('performs debounced search after typing', async () => {
      const mockSearchByName = jest.fn().mockResolvedValue(mockSearchResult);
      const { FoodDatabaseServiceImpl } = require('../services/food-database.service');
      FoodDatabaseServiceImpl.mockImplementation(() => ({
        searchByName: mockSearchByName
      }));

      const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
      render(<FoodSearch onFoodSelect={mockOnFoodSelect} />);
      
      const input = screen.getByRole('combobox');
      
      // Type in search query
      await user.type(input, 'apple');
      
      // Search should not be called immediately
      expect(mockSearchByName).not.toHaveBeenCalled();
      
      // Advance timers to trigger debounced search
      act(() => {
        jest.advanceTimersByTime(300);
      });
      
      await waitFor(() => {
        expect(mockSearchByName).toHaveBeenCalledWith('apple', 10);
      });
    });

    it('shows loading indicator during search', async () => {
      const mockSearchByName = jest.fn().mockImplementation(() => 
        new Promise(resolve => setTimeout(() => resolve(mockSearchResult), 1000))
      );
      const { FoodDatabaseServiceImpl } = require('../services/food-database.service');
      FoodDatabaseServiceImpl.mockImplementation(() => ({
        searchByName: mockSearchByName
      }));

      const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
      render(<FoodSearch onFoodSelect={mockOnFoodSelect} />);
      
      const input = screen.getByRole('combobox');
      await user.type(input, 'apple');
      
      act(() => {
        jest.advanceTimersByTime(300);
      });
      
      await waitFor(() => {
        expect(screen.getByTestId('loading-spinner')).toBeInTheDocument();
      });
    });

    it('cancels previous search when new input is entered', async () => {
      const mockSearchByName = jest.fn().mockResolvedValue(mockSearchResult);
      const { FoodDatabaseServiceImpl } = require('../services/food-database.service');
      FoodDatabaseServiceImpl.mockImplementation(() => ({
        searchByName: mockSearchByName
      }));

      const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
      render(<FoodSearch onFoodSelect={mockOnFoodSelect} />);
      
      const input = screen.getByRole('combobox');
      
      // Type first query
      await user.type(input, 'apple');
      
      // Type additional characters before debounce timeout
      await user.type(input, ' juice');
      
      // Advance timers
      act(() => {
        jest.advanceTimersByTime(300);
      });
      
      await waitFor(() => {
        expect(mockSearchByName).toHaveBeenCalledTimes(1);
        expect(mockSearchByName).toHaveBeenCalledWith('apple juice', 10);
      });
    });
  });

  describe('Search Results Display (Requirements 2.2, 2.5)', () => {
    it('displays search results with food name, brand, and serving size', async () => {
      const mockSearchByName = jest.fn().mockResolvedValue(mockSearchResult);
      const { FoodDatabaseServiceImpl } = require('../services/food-database.service');
      FoodDatabaseServiceImpl.mockImplementation(() => ({
        searchByName: mockSearchByName
      }));

      const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
      render(<FoodSearch onFoodSelect={mockOnFoodSelect} />);
      
      const input = screen.getByRole('combobox');
      await user.type(input, 'apple');
      
      act(() => {
        jest.advanceTimersByTime(300);
      });
      
      await waitFor(() => {
        expect(screen.getByText('Apple')).toBeInTheDocument();
        expect(screen.getByText('Fresh Farms')).toBeInTheDocument();
        expect(screen.getAllByText(/Serving: 100 g/)[0]).toBeInTheDocument();
        
        expect(screen.getByText('Apple Juice')).toBeInTheDocument();
        expect(screen.getByText('Tropicana')).toBeInTheDocument();
        expect(screen.getByText(/Serving: 250 ml/)).toBeInTheDocument();
      });
    });

    it('displays nutritional preview for each result', async () => {
      const mockSearchByName = jest.fn().mockResolvedValue(mockSearchResult);
      const { FoodDatabaseServiceImpl } = require('../services/food-database.service');
      FoodDatabaseServiceImpl.mockImplementation(() => ({
        searchByName: mockSearchByName
      }));

      const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
      render(<FoodSearch onFoodSelect={mockOnFoodSelect} />);
      
      const input = screen.getByRole('combobox');
      await user.type(input, 'apple');
      
      act(() => {
        jest.advanceTimersByTime(300);
      });
      
      await waitFor(() => {
        expect(screen.getByText('52 cal')).toBeInTheDocument();
        expect(screen.getByText('P: 0.3g')).toBeInTheDocument();
        expect(screen.getByText('C: 14g')).toBeInTheDocument();
        expect(screen.getByText('F: 0.2g')).toBeInTheDocument();
      });
    });

    it('shows categories when available', async () => {
      const mockSearchByName = jest.fn().mockResolvedValue(mockSearchResult);
      const { FoodDatabaseServiceImpl } = require('../services/food-database.service');
      FoodDatabaseServiceImpl.mockImplementation(() => ({
        searchByName: mockSearchByName
      }));

      const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
      render(<FoodSearch onFoodSelect={mockOnFoodSelect} />);
      
      const input = screen.getByRole('combobox');
      await user.type(input, 'apple');
      
      act(() => {
        jest.advanceTimersByTime(300);
      });
      
      await waitFor(() => {
        expect(screen.getByText('fruits, fresh')).toBeInTheDocument();
        expect(screen.getByText('beverages, juice')).toBeInTheDocument();
      });
    });
  });

  describe('Multiple Variants Handling (Requirement 2.3)', () => {
    it('indicates when multiple variants are available', async () => {
      const mockSearchByName = jest.fn().mockResolvedValue(mockSearchResult);
      const { FoodDatabaseServiceImpl } = require('../services/food-database.service');
      FoodDatabaseServiceImpl.mockImplementation(() => ({
        searchByName: mockSearchByName
      }));

      const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
      render(<FoodSearch onFoodSelect={mockOnFoodSelect} />);
      
      const input = screen.getByRole('combobox');
      await user.type(input, 'apple');
      
      act(() => {
        jest.advanceTimersByTime(300);
      });
      
      await waitFor(() => {
        const variantIndicators = screen.getAllByText('Multiple variants available');
        expect(variantIndicators.length).toBeGreaterThan(0);
      });
    });

    it('presents all variants for user selection', async () => {
      const mockSearchByName = jest.fn().mockResolvedValue(mockSearchResult);
      const { FoodDatabaseServiceImpl } = require('../services/food-database.service');
      FoodDatabaseServiceImpl.mockImplementation(() => ({
        searchByName: mockSearchByName
      }));

      const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
      render(<FoodSearch onFoodSelect={mockOnFoodSelect} />);
      
      const input = screen.getByRole('combobox');
      await user.type(input, 'apple');
      
      act(() => {
        jest.advanceTimersByTime(300);
      });
      
      await waitFor(() => {
        expect(screen.getByText('Apple')).toBeInTheDocument();
        expect(screen.getByText('Apple Juice')).toBeInTheDocument();
        expect(screen.getByText('Green Apple')).toBeInTheDocument();
      });
    });
  });

  describe('Empty Results Handling (Requirement 2.4)', () => {
    it('shows no results message when search returns empty', async () => {
      const emptyResult: SearchResult = { items: [], totalCount: 0, hasMore: false };
      const mockSearchByName = jest.fn().mockResolvedValue(emptyResult);
      const { FoodDatabaseServiceImpl } = require('../services/food-database.service');
      FoodDatabaseServiceImpl.mockImplementation(() => ({
        searchByName: mockSearchByName
      }));

      const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
      render(<FoodSearch onFoodSelect={mockOnFoodSelect} />);
      
      const input = screen.getByRole('combobox');
      await user.type(input, 'nonexistent');
      
      act(() => {
        jest.advanceTimersByTime(300);
      });
      
      await waitFor(() => {
        expect(screen.getByText('No results found')).toBeInTheDocument();
        expect(screen.getByText(/No food items found for "nonexistent"/)).toBeInTheDocument();
        expect(screen.getByText(/manually create a custom food entry/)).toBeInTheDocument();
      });
    });

    it('allows manual food entry when no results found', async () => {
      const emptyResult: SearchResult = { items: [], totalCount: 0, hasMore: false };
      const mockSearchByName = jest.fn().mockResolvedValue(emptyResult);
      const { FoodDatabaseServiceImpl } = require('../services/food-database.service');
      FoodDatabaseServiceImpl.mockImplementation(() => ({
        searchByName: mockSearchByName
      }));

      const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
      render(<FoodSearch onFoodSelect={mockOnFoodSelect} />);
      
      const input = screen.getByRole('combobox');
      await user.type(input, 'custom food');
      
      act(() => {
        jest.advanceTimersByTime(300);
      });
      
      await waitFor(() => {
        expect(screen.getByText(/manually create a custom food entry/)).toBeInTheDocument();
      });
    });
  });

  describe('Food Selection', () => {
    it('calls onFoodSelect when a food item is clicked', async () => {
      const mockSearchByName = jest.fn().mockResolvedValue(mockSearchResult);
      const { FoodDatabaseServiceImpl } = require('../services/food-database.service');
      FoodDatabaseServiceImpl.mockImplementation(() => ({
        searchByName: mockSearchByName
      }));

      const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
      render(<FoodSearch onFoodSelect={mockOnFoodSelect} />);
      
      const input = screen.getByRole('combobox');
      await user.type(input, 'apple');
      
      act(() => {
        jest.advanceTimersByTime(300);
      });
      
      await waitFor(() => {
        expect(screen.getByText('Apple')).toBeInTheDocument();
      });
      
      await user.click(screen.getByText('Apple'));
      
      expect(mockOnFoodSelect).toHaveBeenCalledWith(mockFoodItems[0]);
    });

    it('updates input value and closes dropdown when food is selected', async () => {
      const mockSearchByName = jest.fn().mockResolvedValue(mockSearchResult);
      const { FoodDatabaseServiceImpl } = require('../services/food-database.service');
      FoodDatabaseServiceImpl.mockImplementation(() => ({
        searchByName: mockSearchByName
      }));

      const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
      render(<FoodSearch onFoodSelect={mockOnFoodSelect} />);
      
      const input = screen.getByRole('combobox') as HTMLInputElement;
      await user.type(input, 'apple');
      
      act(() => {
        jest.advanceTimersByTime(300);
      });
      
      await waitFor(() => {
        expect(screen.getByText('Apple')).toBeInTheDocument();
      });
      
      await user.click(screen.getByText('Apple'));
      
      expect(input.value).toBe('Apple');
      expect(input).toHaveAttribute('aria-expanded', 'false');
    });
  });

  describe('Error Handling', () => {
    it('displays error message when search fails', async () => {
      const mockSearchByName = jest.fn().mockRejectedValue(new Error('Network error'));
      const { FoodDatabaseServiceImpl } = require('../services/food-database.service');
      FoodDatabaseServiceImpl.mockImplementation(() => ({
        searchByName: mockSearchByName
      }));

      const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
      render(<FoodSearch onFoodSelect={mockOnFoodSelect} />);
      
      const input = screen.getByRole('combobox');
      await user.type(input, 'apple');
      
      act(() => {
        jest.advanceTimersByTime(300);
      });
      
      await waitFor(() => {
        expect(screen.getByText('Search Error')).toBeInTheDocument();
        expect(screen.getByText('Network error')).toBeInTheDocument();
        expect(screen.getByText(/manually create a custom food entry/)).toBeInTheDocument();
      });
    });

    it('provides fallback options when search fails', async () => {
      const mockSearchByName = jest.fn().mockRejectedValue(new Error('API unavailable'));
      const { FoodDatabaseServiceImpl } = require('../services/food-database.service');
      FoodDatabaseServiceImpl.mockImplementation(() => ({
        searchByName: mockSearchByName
      }));

      const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
      render(<FoodSearch onFoodSelect={mockOnFoodSelect} />);
      
      const input = screen.getByRole('combobox');
      await user.type(input, 'apple');
      
      act(() => {
        jest.advanceTimersByTime(300);
      });
      
      await waitFor(() => {
        expect(screen.getByText(/try searching with different terms/)).toBeInTheDocument();
      });
    });
  });

  describe('Keyboard Navigation', () => {
    it('closes dropdown when Escape key is pressed', async () => {
      const mockSearchByName = jest.fn().mockResolvedValue(mockSearchResult);
      const { FoodDatabaseServiceImpl } = require('../services/food-database.service');
      FoodDatabaseServiceImpl.mockImplementation(() => ({
        searchByName: mockSearchByName
      }));

      const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
      render(<FoodSearch onFoodSelect={mockOnFoodSelect} />);
      
      const input = screen.getByRole('combobox');
      await user.type(input, 'apple');
      
      act(() => {
        jest.advanceTimersByTime(300);
      });
      
      await waitFor(() => {
        expect(screen.getByText('Apple')).toBeInTheDocument();
      });
      
      fireEvent.keyDown(input, { key: 'Escape' });
      
      expect(input).toHaveAttribute('aria-expanded', 'false');
    });

    it('allows Enter key to select food items', async () => {
      const mockSearchByName = jest.fn().mockResolvedValue(mockSearchResult);
      const { FoodDatabaseServiceImpl } = require('../services/food-database.service');
      FoodDatabaseServiceImpl.mockImplementation(() => ({
        searchByName: mockSearchByName
      }));

      const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
      render(<FoodSearch onFoodSelect={mockOnFoodSelect} />);
      
      const input = screen.getByRole('combobox');
      await user.type(input, 'apple');
      
      act(() => {
        jest.advanceTimersByTime(300);
      });
      
      await waitFor(() => {
        expect(screen.getByText('Apple')).toBeInTheDocument();
      });
      
      const firstResult = screen.getByText('Apple').closest('[role="option"]');
      fireEvent.keyDown(firstResult!, { key: 'Enter' });
      
      expect(mockOnFoodSelect).toHaveBeenCalledWith(mockFoodItems[0]);
    });
  });

  describe('Click Outside Behavior', () => {
    it('closes dropdown when clicking outside', async () => {
      const mockSearchByName = jest.fn().mockResolvedValue(mockSearchResult);
      const { FoodDatabaseServiceImpl } = require('../services/food-database.service');
      FoodDatabaseServiceImpl.mockImplementation(() => ({
        searchByName: mockSearchByName
      }));

      const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
      render(
        <div>
          <FoodSearch onFoodSelect={mockOnFoodSelect} />
          <div data-testid="outside">Outside element</div>
        </div>
      );
      
      const input = screen.getByRole('combobox');
      await user.type(input, 'apple');
      
      act(() => {
        jest.advanceTimersByTime(300);
      });
      
      await waitFor(() => {
        expect(screen.getByText('Apple')).toBeInTheDocument();
      });
      
      await user.click(screen.getByTestId('outside'));
      
      expect(input).toHaveAttribute('aria-expanded', 'false');
    });
  });

  describe('More Results Indicator', () => {
    it('shows more results indicator when hasMore is true', async () => {
      const resultWithMore: SearchResult = {
        items: mockFoodItems.slice(0, 2),
        totalCount: 50,
        hasMore: true
      };
      
      const mockSearchByName = jest.fn().mockResolvedValue(resultWithMore);
      const { FoodDatabaseServiceImpl } = require('../services/food-database.service');
      FoodDatabaseServiceImpl.mockImplementation(() => ({
        searchByName: mockSearchByName
      }));

      const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
      render(<FoodSearch onFoodSelect={mockOnFoodSelect} />);
      
      const input = screen.getByRole('combobox');
      await user.type(input, 'apple');
      
      act(() => {
        jest.advanceTimersByTime(300);
      });
      
      await waitFor(() => {
        expect(screen.getByText('Showing 2 of 50 results')).toBeInTheDocument();
      });
    });
  });
});