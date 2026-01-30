/**
 * FoodLog Component Tests
 * Tests for the food log display and editing functionality
 */

import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import { FoodLog } from '../components/FoodLog';
import { LogEntry, FoodItem, NutritionalInfo } from '../types';

// Mock data for testing
const mockNutritionalInfo: NutritionalInfo = {
  calories: 250,
  protein: 20,
  carbohydrates: 30,
  fat: 8,
  fiber: 5,
  sugar: 10,
  sodium: 400,
};

const mockFoodItem: FoodItem = {
  id: 'test-food-1',
  name: 'Test Food Item',
  brand: 'Test Brand',
  barcode: '1234567890123',
  servingSize: 100,
  servingUnit: 'g',
  nutritionalInfo: mockNutritionalInfo,
};

const mockLogEntry: LogEntry = {
  id: 'entry-1',
  foodItem: mockFoodItem,
  servingSize: 150,
  servingUnit: 'g',
  timestamp: new Date('2024-01-15T10:30:00'),
  nutritionalValues: {
    calories: 375, // 250 * 1.5
    protein: 30,   // 20 * 1.5
    carbohydrates: 45, // 30 * 1.5
    fat: 12,       // 8 * 1.5
    fiber: 7.5,    // 5 * 1.5
    sugar: 15,     // 10 * 1.5
    sodium: 600,   // 400 * 1.5
  },
};

const mockLogEntry2: LogEntry = {
  id: 'entry-2',
  foodItem: {
    ...mockFoodItem,
    id: 'test-food-2',
    name: 'Another Food Item',
    brand: 'Another Brand',
  },
  servingSize: 200,
  servingUnit: 'g',
  timestamp: new Date('2024-01-15T14:15:00'),
  nutritionalValues: {
    calories: 500, // 250 * 2
    protein: 40,   // 20 * 2
    carbohydrates: 60, // 30 * 2
    fat: 16,       // 8 * 2
  },
};

describe('FoodLog', () => {
  const mockOnEntryUpdate = jest.fn();
  const mockOnEntryDelete = jest.fn();
  const testDate = new Date('2024-01-15');

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('Display', () => {
    it('should render empty state when no entries', () => {
      render(
        <FoodLog
          date={testDate}
          entries={[]}
          onEntryUpdate={mockOnEntryUpdate}
          onEntryDelete={mockOnEntryDelete}
        />
      );

      expect(screen.getByText('No food entries for this day.')).toBeInTheDocument();
      expect(screen.getByText('Start by adding some food items to track your nutrition!')).toBeInTheDocument();
    });

    it('should render food entries with correct information', () => {
      render(
        <FoodLog
          date={testDate}
          entries={[mockLogEntry]}
          onEntryUpdate={mockOnEntryUpdate}
          onEntryDelete={mockOnEntryDelete}
        />
      );

      // Check food name and brand
      expect(screen.getByText('Test Food Item')).toBeInTheDocument();
      expect(screen.getByText('Test Brand')).toBeInTheDocument();

      // Check serving size
      expect(screen.getByText('150 g')).toBeInTheDocument();

      // Check nutritional values
      expect(screen.getByText('375 kcal')).toBeInTheDocument();
      expect(screen.getByText('30g')).toBeInTheDocument(); // protein
      expect(screen.getByText('45g')).toBeInTheDocument(); // carbs
      expect(screen.getByText('12g')).toBeInTheDocument(); // fat

      // Check timestamp
      expect(screen.getByText('10:30 AM')).toBeInTheDocument();
    });

    it('should group entries by meal time', () => {
      const breakfastEntry = {
        ...mockLogEntry,
        id: 'breakfast-entry',
        timestamp: new Date('2024-01-15T08:00:00'), // 8 AM - breakfast
      };

      const lunchEntry = {
        ...mockLogEntry2,
        id: 'lunch-entry',
        timestamp: new Date('2024-01-15T12:30:00'), // 12:30 PM - lunch
      };

      render(
        <FoodLog
          date={testDate}
          entries={[breakfastEntry, lunchEntry]}
          onEntryUpdate={mockOnEntryUpdate}
          onEntryDelete={mockOnEntryDelete}
        />
      );

      expect(screen.getByText('Breakfast')).toBeInTheDocument();
      expect(screen.getByText('Lunch')).toBeInTheDocument();
    });

    it('should display daily summary when entries exist', () => {
      render(
        <FoodLog
          date={testDate}
          entries={[mockLogEntry, mockLogEntry2]}
          onEntryUpdate={mockOnEntryUpdate}
          onEntryDelete={mockOnEntryDelete}
        />
      );

      expect(screen.getByText('Daily Summary')).toBeInTheDocument();
      expect(screen.getByText('Total Entries:')).toBeInTheDocument();
      expect(screen.getByText('2')).toBeInTheDocument();
      expect(screen.getByText('Total Calories:')).toBeInTheDocument();
      expect(screen.getByText('875 kcal')).toBeInTheDocument(); // 375 + 500
    });
  });

  describe('Date Navigation', () => {
    it('should display formatted date', () => {
      render(
        <FoodLog
          date={testDate}
          entries={[]}
          onEntryUpdate={mockOnEntryUpdate}
          onEntryDelete={mockOnEntryDelete}
        />
      );

      expect(screen.getByText('Monday, January 15, 2024')).toBeInTheDocument();
    });

    it('should have navigation buttons', () => {
      render(
        <FoodLog
          date={testDate}
          entries={[]}
          onEntryUpdate={mockOnEntryUpdate}
          onEntryDelete={mockOnEntryDelete}
        />
      );

      expect(screen.getByText('← Previous')).toBeInTheDocument();
      expect(screen.getByText('Next →')).toBeInTheDocument();
    });
  });

  describe('Entry Editing', () => {
    it('should show edit and delete buttons for each entry', () => {
      render(
        <FoodLog
          date={testDate}
          entries={[mockLogEntry]}
          onEntryUpdate={mockOnEntryUpdate}
          onEntryDelete={mockOnEntryDelete}
        />
      );

      expect(screen.getByTitle('Edit serving size')).toBeInTheDocument();
      expect(screen.getByTitle('Delete entry')).toBeInTheDocument();
    });

    it('should enter edit mode when edit button is clicked', () => {
      render(
        <FoodLog
          date={testDate}
          entries={[mockLogEntry]}
          onEntryUpdate={mockOnEntryUpdate}
          onEntryDelete={mockOnEntryDelete}
        />
      );

      const editButton = screen.getByTitle('Edit serving size');
      fireEvent.click(editButton);

      // Should show input field and save/cancel buttons
      expect(screen.getByDisplayValue('150')).toBeInTheDocument();
      expect(screen.getByTitle('Save changes')).toBeInTheDocument();
      expect(screen.getByTitle('Cancel editing')).toBeInTheDocument();
    });

    it('should call onEntryUpdate when saving edited serving size', async () => {
      render(
        <FoodLog
          date={testDate}
          entries={[mockLogEntry]}
          onEntryUpdate={mockOnEntryUpdate}
          onEntryDelete={mockOnEntryDelete}
        />
      );

      // Enter edit mode
      const editButton = screen.getByTitle('Edit serving size');
      fireEvent.click(editButton);

      // Change serving size
      const input = screen.getByDisplayValue('150');
      fireEvent.change(input, { target: { value: '200' } });

      // Save changes
      const saveButton = screen.getByTitle('Save changes');
      fireEvent.click(saveButton);

      await waitFor(() => {
        expect(mockOnEntryUpdate).toHaveBeenCalledWith(
          expect.objectContaining({
            id: 'entry-1',
            servingSize: 200,
            nutritionalValues: expect.objectContaining({
              calories: 500, // 250 * 2
              protein: 40,   // 20 * 2
            }),
          })
        );
      });
    });

    it('should cancel editing when cancel button is clicked', () => {
      render(
        <FoodLog
          date={testDate}
          entries={[mockLogEntry]}
          onEntryUpdate={mockOnEntryUpdate}
          onEntryDelete={mockOnEntryDelete}
        />
      );

      // Enter edit mode
      const editButton = screen.getByTitle('Edit serving size');
      fireEvent.click(editButton);

      // Cancel editing
      const cancelButton = screen.getByTitle('Cancel editing');
      fireEvent.click(cancelButton);

      // Should return to display mode
      expect(screen.getByText('150 g')).toBeInTheDocument();
      expect(screen.queryByDisplayValue('150')).not.toBeInTheDocument();
    });
  });

  describe('Entry Deletion', () => {
    it('should call onEntryDelete when delete is confirmed', () => {
      // Mock window.confirm to return true
      const originalConfirm = window.confirm;
      window.confirm = jest.fn(() => true);

      render(
        <FoodLog
          date={testDate}
          entries={[mockLogEntry]}
          onEntryUpdate={mockOnEntryUpdate}
          onEntryDelete={mockOnEntryDelete}
        />
      );

      const deleteButton = screen.getByTitle('Delete entry');
      fireEvent.click(deleteButton);

      expect(window.confirm).toHaveBeenCalledWith(
        'Are you sure you want to delete "Test Food Item" from your food log?'
      );
      expect(mockOnEntryDelete).toHaveBeenCalledWith('entry-1');

      // Restore original confirm
      window.confirm = originalConfirm;
    });

    it('should not call onEntryDelete when delete is cancelled', () => {
      // Mock window.confirm to return false
      const originalConfirm = window.confirm;
      window.confirm = jest.fn(() => false);

      render(
        <FoodLog
          date={testDate}
          entries={[mockLogEntry]}
          onEntryUpdate={mockOnEntryUpdate}
          onEntryDelete={mockOnEntryDelete}
        />
      );

      const deleteButton = screen.getByTitle('Delete entry');
      fireEvent.click(deleteButton);

      expect(window.confirm).toHaveBeenCalled();
      expect(mockOnEntryDelete).not.toHaveBeenCalled();

      // Restore original confirm
      window.confirm = originalConfirm;
    });
  });

  describe('Error Handling', () => {
    it('should prevent saving invalid serving sizes', () => {
      // Mock alert
      const originalAlert = window.alert;
      window.alert = jest.fn();

      render(
        <FoodLog
          date={testDate}
          entries={[mockLogEntry]}
          onEntryUpdate={mockOnEntryUpdate}
          onEntryDelete={mockOnEntryDelete}
        />
      );

      // Enter edit mode
      const editButton = screen.getByTitle('Edit serving size');
      fireEvent.click(editButton);

      // Set invalid serving size (0)
      const input = screen.getByDisplayValue('150');
      fireEvent.change(input, { target: { value: '0' } });

      // Try to save
      const saveButton = screen.getByTitle('Save changes');
      fireEvent.click(saveButton);

      expect(window.alert).toHaveBeenCalledWith('Serving size must be greater than 0');
      expect(mockOnEntryUpdate).not.toHaveBeenCalled();

      // Restore original alert
      window.alert = originalAlert;
    });
  });
});