/**
 * Unit tests for BarcodeScanner component
 * Tests camera error handling and manual entry functionality
 */

import React from 'react';
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { BarcodeScanner } from '../components/BarcodeScanner';

// Mock QuaggaJS
const mockQuagga = {
  init: jest.fn(),
  start: jest.fn(),
  stop: jest.fn(),
  onDetected: jest.fn(),
};

// Mock dynamic import
jest.mock('quagga', () => ({
  __esModule: true,
  default: mockQuagga,
}));

// Mock navigator.mediaDevices
const mockGetUserMedia = jest.fn();
const mockPermissionsQuery = jest.fn();

// Helper to setup navigator mocks
const setupNavigatorMocks = (hasMediaDevices = true, permissionState = 'granted') => {
  if (hasMediaDevices) {
    Object.defineProperty(navigator, 'mediaDevices', {
      writable: true,
      configurable: true,
      value: {
        getUserMedia: mockGetUserMedia,
      },
    });
  } else {
    Object.defineProperty(navigator, 'mediaDevices', {
      writable: true,
      configurable: true,
      value: undefined,
    });
  }

  Object.defineProperty(navigator, 'permissions', {
    writable: true,
    configurable: true,
    value: {
      query: mockPermissionsQuery,
    },
  });

  mockPermissionsQuery.mockResolvedValue({ state: permissionState });
};

describe('BarcodeScanner', () => {
  const mockOnScanSuccess = jest.fn();
  const mockOnScanError = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
    mockQuagga.init.mockImplementation((config, callback) => callback(null));
    mockQuagga.start.mockImplementation(() => {});
    mockQuagga.stop.mockImplementation(() => {});
    
    // Setup default navigator mocks
    setupNavigatorMocks(true, 'granted');
    
    // Mock window.Quagga - ensure it's the same reference as our mock
    Object.defineProperty(global.window, 'Quagga', {
      writable: true,
      configurable: true,
      value: mockQuagga,
    });
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  describe('Camera Error Handling', () => {
    it('should handle camera access denied error', async () => {
      setupNavigatorMocks(true, 'denied');

      await act(async () => {
        render(
          <BarcodeScanner
            onScanSuccess={mockOnScanSuccess}
            onScanError={mockOnScanError}
            isActive={true}
          />
        );
      });

      await waitFor(() => {
        expect(screen.getByText(/camera access denied/i)).toBeInTheDocument();
      });

      expect(screen.getByText('Manual Barcode Entry')).toBeInTheDocument();
      expect(screen.getByPlaceholderText(/enter barcode/i)).toBeInTheDocument();
    });

    it('should handle camera not available error', async () => {
      setupNavigatorMocks(false);

      await act(async () => {
        render(
          <BarcodeScanner
            onScanSuccess={mockOnScanSuccess}
            onScanError={mockOnScanError}
            isActive={true}
          />
        );
      });

      await waitFor(() => {
        expect(screen.getByText(/camera not available/i)).toBeInTheDocument();
      });

      expect(screen.getByText('Manual Barcode Entry')).toBeInTheDocument();
    });

    it('should handle QuaggaJS initialization failure', async () => {
      const initError = new Error('QuaggaJS init failed');
      mockQuagga.init.mockImplementation((config, callback) => callback(initError));

      await act(async () => {
        render(
          <BarcodeScanner
            onScanSuccess={mockOnScanSuccess}
            onScanError={mockOnScanError}
            isActive={true}
          />
        );
      });

      await waitFor(() => {
        expect(mockOnScanError).toHaveBeenCalledWith(
          expect.stringContaining('Failed to initialize barcode scanner')
        );
      });

      expect(screen.getByText('Manual Barcode Entry')).toBeInTheDocument();
    });

    it('should handle camera permission denied during initialization', async () => {
      const permissionError = new Error('Permission denied');
      mockQuagga.init.mockImplementation((config, callback) => callback(permissionError));

      await act(async () => {
        render(
          <BarcodeScanner
            onScanSuccess={mockOnScanSuccess}
            onScanError={mockOnScanError}
            isActive={true}
          />
        );
      });

      await waitFor(() => {
        expect(mockOnScanError).toHaveBeenCalledWith(
          expect.stringContaining('Camera access denied')
        );
      });
    });

    it('should handle camera not found error', async () => {
      const notFoundError = new Error('NotFoundError: Camera not found');
      mockQuagga.init.mockImplementation((config, callback) => callback(notFoundError));

      await act(async () => {
        render(
          <BarcodeScanner
            onScanSuccess={mockOnScanSuccess}
            onScanError={mockOnScanError}
            isActive={true}
          />
        );
      });

      await waitFor(() => {
        expect(mockOnScanError).toHaveBeenCalledWith(
          expect.stringContaining('No camera found')
        );
      });
    });
  });

  describe('Manual Barcode Entry', () => {
    it('should allow manual barcode entry when camera is not available', async () => {
      setupNavigatorMocks(false);
      const user = userEvent.setup();

      await act(async () => {
        render(
          <BarcodeScanner
            onScanSuccess={mockOnScanSuccess}
            onScanError={mockOnScanError}
            isActive={true}
          />
        );
      });

      await waitFor(() => {
        expect(screen.getByPlaceholderText(/enter barcode/i)).toBeInTheDocument();
      });

      const input = screen.getByPlaceholderText(/enter barcode/i);
      const submitButton = screen.getByText('Look Up Food');

      await user.type(input, '123456789012');
      await user.click(submitButton);

      expect(mockOnScanSuccess).toHaveBeenCalledWith('123456789012');
    });

    it('should validate manual barcode input', async () => {
      setupNavigatorMocks(false);
      const user = userEvent.setup();

      await act(async () => {
        render(
          <BarcodeScanner
            onScanSuccess={mockOnScanSuccess}
            onScanError={mockOnScanError}
            isActive={true}
          />
        );
      });

      await waitFor(() => {
        expect(screen.getByPlaceholderText(/enter barcode/i)).toBeInTheDocument();
      });

      const input = screen.getByPlaceholderText(/enter barcode/i);
      const submitButton = screen.getByText('Look Up Food');

      // Test empty input - click the disabled button
      expect(submitButton).toBeDisabled();
      
      // Test too short input
      await user.type(input, '123');
      
      // Now the button should be enabled, click it
      expect(submitButton).not.toBeDisabled();
      await user.click(submitButton);
      
      expect(mockOnScanError).toHaveBeenCalledWith('Barcode must be at least 6 characters long');
    });

    it('should clear manual input after successful submission', async () => {
      setupNavigatorMocks(false);
      const user = userEvent.setup();

      await act(async () => {
        render(
          <BarcodeScanner
            onScanSuccess={mockOnScanSuccess}
            onScanError={mockOnScanError}
            isActive={true}
          />
        );
      });

      await waitFor(() => {
        expect(screen.getByPlaceholderText(/enter barcode/i)).toBeInTheDocument();
      });

      const input = screen.getByPlaceholderText(/enter barcode/i) as HTMLInputElement;
      const submitButton = screen.getByText('Look Up Food');

      await user.type(input, '123456789012');
      await user.click(submitButton);

      expect(input.value).toBe('');
    });

    it('should toggle between camera and manual entry modes', async () => {
      setupNavigatorMocks(true, 'granted');
      const user = userEvent.setup();

      await act(async () => {
        render(
          <BarcodeScanner
            onScanSuccess={mockOnScanSuccess}
            onScanError={mockOnScanError}
            isActive={true}
          />
        );
      });

      // Should start with camera scanner
      await waitFor(() => {
        expect(screen.getByText('Scan Barcode')).toBeInTheDocument();
      });

      // Switch to manual entry
      const manualButton = screen.getByText('Enter Barcode Manually');
      await user.click(manualButton);

      expect(screen.getByText('Manual Barcode Entry')).toBeInTheDocument();
      expect(screen.getByPlaceholderText(/enter barcode/i)).toBeInTheDocument();

      // Switch back to camera
      const cameraButton = screen.getByText('Use Camera Scanner');
      await user.click(cameraButton);

      expect(screen.getByText('Scan Barcode')).toBeInTheDocument();
    });
  });

  describe('Barcode Detection', () => {
    it('should handle successful barcode detection', async () => {
      let detectionCallback: (result: any) => void;
      mockQuagga.onDetected.mockImplementation((callback) => {
        detectionCallback = callback;
      });

      // Mock the stop function to track calls
      mockQuagga.stop.mockImplementation(() => {
        // Simulate successful stop
      });

      await act(async () => {
        render(
          <BarcodeScanner
            onScanSuccess={mockOnScanSuccess}
            onScanError={mockOnScanError}
            isActive={true}
          />
        );
      });

      await waitFor(() => {
        expect(mockQuagga.onDetected).toHaveBeenCalled();
        expect(mockQuagga.start).toHaveBeenCalled();
      });

      // Wait a bit for the component to be fully initialized
      await new Promise(resolve => setTimeout(resolve, 100));

      // Simulate barcode detection
      const mockResult = {
        codeResult: {
          code: '123456789012',
          format: 'upc_a'
        }
      };

      act(() => {
        detectionCallback!(mockResult);
      });

      expect(mockOnScanSuccess).toHaveBeenCalledWith('123456789012');
      
      // Wait for the stop call to be made
      await waitFor(() => {
        expect(mockQuagga.stop).toHaveBeenCalled();
      });
    });

    it('should validate detected barcodes', async () => {
      let detectionCallback: (result: any) => void;
      mockQuagga.onDetected.mockImplementation((callback) => {
        detectionCallback = callback;
      });

      await act(async () => {
        render(
          <BarcodeScanner
            onScanSuccess={mockOnScanSuccess}
            onScanError={mockOnScanError}
            isActive={true}
          />
        );
      });

      await waitFor(() => {
        expect(mockQuagga.onDetected).toHaveBeenCalled();
      });

      // Simulate invalid barcode detection
      const mockResult = {
        codeResult: {
          code: '123', // Too short
          format: 'upc_a'
        }
      };

      act(() => {
        detectionCallback!(mockResult);
      });

      expect(mockOnScanSuccess).not.toHaveBeenCalled();
    });
  });

  describe('Component Lifecycle', () => {
    it('should not render when inactive', () => {
      render(
        <BarcodeScanner
          onScanSuccess={mockOnScanSuccess}
          onScanError={mockOnScanError}
          isActive={false}
        />
      );

      expect(screen.queryByText('Scan Barcode')).not.toBeInTheDocument();
      expect(screen.queryByText('Manual Barcode Entry')).not.toBeInTheDocument();
    });

    it('should stop scanner when component becomes inactive', async () => {
      const { rerender } = render(
        <BarcodeScanner
          onScanSuccess={mockOnScanSuccess}
          onScanError={mockOnScanError}
          isActive={true}
        />
      );

      await waitFor(() => {
        expect(mockQuagga.start).toHaveBeenCalled();
      });

      act(() => {
        rerender(
          <BarcodeScanner
            onScanSuccess={mockOnScanSuccess}
            onScanError={mockOnScanError}
            isActive={false}
          />
        );
      });

      expect(mockQuagga.stop).toHaveBeenCalled();
    });

    it('should clean up on unmount', async () => {
      const { unmount } = render(
        <BarcodeScanner
          onScanSuccess={mockOnScanSuccess}
          onScanError={mockOnScanError}
          isActive={true}
        />
      );

      await waitFor(() => {
        expect(mockQuagga.start).toHaveBeenCalled();
      });

      act(() => {
        unmount();
      });

      expect(mockQuagga.stop).toHaveBeenCalled();
    });
  });

  describe('Barcode Format Support', () => {
    it('should display supported barcode formats', async () => {
      await act(async () => {
        render(
          <BarcodeScanner
            onScanSuccess={mockOnScanSuccess}
            onScanError={mockOnScanError}
            isActive={true}
          />
        );
      });

      const formatDetails = screen.getByText('Supported Barcode Formats');
      expect(formatDetails).toBeInTheDocument();

      // Click to expand details
      fireEvent.click(formatDetails);

      expect(screen.getByText('UPC-A (12 digits)')).toBeInTheDocument();
      expect(screen.getByText('UPC-E (8 digits)')).toBeInTheDocument();
      expect(screen.getByText('EAN-13 (13 digits)')).toBeInTheDocument();
      expect(screen.getByText('EAN-8 (8 digits)')).toBeInTheDocument();
      expect(screen.getByText('Code 128 (variable length)')).toBeInTheDocument();
    });
  });
});