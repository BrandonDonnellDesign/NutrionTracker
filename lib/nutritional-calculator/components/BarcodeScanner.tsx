/**
 * Barcode Scanner Component
 * Integrates Quagga2 for barcode detection with camera access
 * Supports UPC, EAN, and Code 128 formats with fallback to manual entry
 */

import React, { useEffect, useRef, useState, useCallback } from 'react';
import { BarcodeScannerProps, ScanResult } from '../types';
import { Button } from '@/lib/ui/button';
import { Input } from '@/lib/ui/input';
import { Label } from '@/lib/ui/label';
import { Camera, Keyboard, Search, Square } from 'lucide-react';

// QuaggaJS type declarations
declare global {
  interface Window {
    Quagga: any;
  }
}

interface QuaggaResult {
  codeResult: {
    code: string;
    format: string;
  };
}

interface QuaggaConfig {
  inputStream: {
    name: string;
    type: string;
    target: HTMLElement;
    constraints: {
      width: number;
      height: number;
      facingMode: string;
    };
  };
  locator: {
    patchSize: string;
    halfSample: boolean;
  };
  numOfWorkers: number;
  decoder: {
    readers: string[];
  };
  locate: boolean;
}

function isValidBarcode(code: string, format: string): boolean {
  if (!code || code.length < 6) return false;

  switch (format.toLowerCase()) {
    case 'upc_a':
    case 'upc-a':
      return /^\d{12}$/.test(code);
    case 'upc_e':
    case 'upc-e':
    case 'ean_8':
    case 'ean-8':
      return /^\d{8}$/.test(code);
    case 'ean_13':
    case 'ean-13':
      return /^\d{13}$/.test(code);
    case 'code_128':
    case 'code-128':
      return code.length <= 128;
    default:
      return true;
  }
}

export function BarcodeScanner({ onScanSuccess, onScanError, isActive }: BarcodeScannerProps) {
  const scannerRef = useRef<HTMLDivElement>(null);
  const scanningRef = useRef(false);
  const [isScanning, setIsScanning] = useState(false);
  const [hasCamera, setHasCamera] = useState(true);
  const [cameraPermission, setCameraPermission] = useState<'granted' | 'denied' | 'prompt'>('prompt');
  const [manualBarcode, setManualBarcode] = useState('');
  const [showManualEntry, setShowManualEntry] = useState(false);
  const [isQuaggaLoaded, setIsQuaggaLoaded] = useState(false);

  // Load QuaggaJS dynamically
  useEffect(() => {
    const loadQuagga = async () => {
      try {
        // Import Quagga2 dynamically to avoid SSR issues
        const Quagga = await import('@ericblade/quagga2');
        window.Quagga = Quagga.default || Quagga;
        setIsQuaggaLoaded(true);
      } catch (error) {
        console.error('Failed to load QuaggaJS:', error);
        onScanError('Failed to load barcode scanner library');
        setShowManualEntry(true);
      }
    };

    loadQuagga();
  }, [onScanError]);

  // Check camera availability and permissions
  const checkCameraAccess = useCallback(async () => {
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setHasCamera(false);
        setShowManualEntry(true);
        return false;
      }

      // Check if camera permission is already granted
      if (navigator.permissions) {
        try {
          const permission = await navigator.permissions.query({ name: 'camera' as PermissionName });
          setCameraPermission(permission.state);
          
          if (permission.state === 'denied') {
            setShowManualEntry(true);
            return false;
          }
        } catch (permError) {
          // Permissions API might not be available, continue anyway
          console.warn('Permissions API not available:', permError);
        }
      }

      return true;
    } catch (error) {
      console.error('Camera access check failed:', error);
      setHasCamera(false);
      setShowManualEntry(true);
      return false;
    }
  }, []);

  // Initialize barcode scanner
  const initializeScanner = useCallback(async () => {
    if (!isQuaggaLoaded || !window.Quagga || !scannerRef.current || scanningRef.current) {
      return;
    }

    const canUseCamera = await checkCameraAccess();
    if (!canUseCamera) {
      return;
    }

    try {
      const config: QuaggaConfig = {
        inputStream: {
          name: "Live",
          type: "LiveStream",
          target: scannerRef.current,
          constraints: {
            width: 640,
            height: 480,
            facingMode: "environment" // Use back camera on mobile
          }
        },
        locator: {
          patchSize: "medium",
          halfSample: true
        },
        numOfWorkers: 2,
        decoder: {
          readers: [
            "code_128_reader",
            "ean_reader",
            "ean_8_reader",
            "code_39_reader",
            "code_39_vin_reader",
            "codabar_reader",
            "upc_reader",
            "upc_e_reader"
          ]
        },
        locate: true
      };

      await new Promise<void>((resolve, reject) => {
        window.Quagga.init(config, (err: any) => {
          if (err) {
            console.error('QuaggaJS initialization failed:', err);
            reject(err);
            return;
          }
          resolve();
        });
      });

      // Set up barcode detection handler
      window.Quagga.onDetected((result: QuaggaResult) => {
        const code = result.codeResult.code;
        const format = result.codeResult.format;
        
        if (code && isValidBarcode(code, format)) {
          onScanSuccess(code);
          // Stop scanner after successful detection
          if (window.Quagga && scanningRef.current) {
            try {
              window.Quagga.stop();
              scanningRef.current = false;
              setIsScanning(false);
            } catch (error) {
              console.error('Error stopping scanner after detection:', error);
            }
          }
        }
      });

      window.Quagga.start();
      scanningRef.current = true;
      setIsScanning(true);
      setCameraPermission('granted');

    } catch (error) {
      console.error('Scanner initialization failed:', error);
      
      if (error instanceof Error) {
        if (error.message.includes('Permission denied') || error.message.includes('NotAllowedError')) {
          setCameraPermission('denied');
          onScanError('Camera access denied. Please allow camera access or use manual entry.');
        } else if (error.message.includes('NotFoundError') || error.message.includes('DevicesNotFoundError')) {
          setHasCamera(false);
          onScanError('No camera found. Please use manual barcode entry.');
        } else {
          onScanError('Failed to initialize barcode scanner. Please try manual entry.');
        }
      } else {
        onScanError('Failed to initialize barcode scanner. Please try manual entry.');
      }
      
      setShowManualEntry(true);
    }
  }, [isQuaggaLoaded, checkCameraAccess, onScanSuccess, onScanError]);

  // Stop barcode scanner
  const stopScanner = useCallback(() => {
    if (window.Quagga && scanningRef.current) {
      try {
        window.Quagga.stop();
        scanningRef.current = false;
        setIsScanning(false);
      } catch (error) {
        console.error('Error stopping scanner:', error);
      }
    }
  }, []);

  // Handle manual barcode entry
  const handleManualSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedCode = manualBarcode.trim();
    
    if (!trimmedCode) {
      onScanError('Please enter a barcode');
      return;
    }

    if (trimmedCode.length < 6) {
      onScanError('Barcode must be at least 6 characters long');
      return;
    }

    // Validate barcode format
    if (!/^[0-9A-Za-z]+$/.test(trimmedCode)) {
      onScanError('Barcode can only contain letters and numbers');
      return;
    }

    try {
      onScanSuccess(trimmedCode);
      setManualBarcode('');
    } catch (error) {
      onScanError('Failed to process barcode');
    }
  };

  // Effect to handle scanner activation/deactivation
  useEffect(() => {
    let cancelled = false;

    if (isActive && isQuaggaLoaded) {
      queueMicrotask(() => {
        if (!cancelled) void initializeScanner();
      });
    } else if (!isActive) {
      queueMicrotask(() => {
        if (!cancelled) stopScanner();
      });
    }

    return () => {
      cancelled = true;
      if (scanningRef.current) stopScanner();
    };
  }, [isActive, isQuaggaLoaded, initializeScanner, stopScanner]);

  if (!isActive) {
    return null;
  }

  return (
    <div className="w-full max-w-2xl mx-auto p-4">
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6">
        {/* Camera Scanner Section */}
        {hasCamera && cameraPermission !== 'denied' && !showManualEntry && (
          <div className="space-y-6">
            <div className="text-center">
              <div className="flex items-center justify-center gap-2 mb-2">
                <Camera className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Scan Barcode</h3>
              </div>
              <p className="text-sm text-gray-600 dark:text-gray-400">Position the barcode within the frame</p>
            </div>
            
            <div 
              ref={scannerRef} 
              className="w-full max-w-lg mx-auto h-80 border-2 border-blue-500 dark:border-blue-400 rounded-lg overflow-hidden bg-gray-100 dark:bg-gray-700"
            />
            
            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <Button
                onClick={() => setShowManualEntry(true)}
                variant="outline"
                className="flex items-center gap-2"
              >
                <Keyboard className="h-4 w-4" />
                Enter Manually
              </Button>
              
              {isScanning && (
                <Button
                  onClick={stopScanner}
                  variant="destructive"
                  className="flex items-center gap-2"
                >
                  <Square className="h-4 w-4" />
                  Stop Scanner
                </Button>
              )}
            </div>
          </div>
        )}

        {/* Manual Entry Section */}
        {(showManualEntry || !hasCamera || cameraPermission === 'denied') && (
          <div className="space-y-6">
            <div className="text-center">
              <div className="flex items-center justify-center gap-2 mb-2">
                <Keyboard className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Manual Barcode Entry</h3>
              </div>
              <p className="text-sm text-gray-600 dark:text-gray-400">Enter the barcode numbers manually</p>
            </div>
            
            <form onSubmit={handleManualSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="barcode-input">Barcode</Label>
                <Input
                  id="barcode-input"
                  type="text"
                  value={manualBarcode}
                  onChange={(e) => setManualBarcode(e.target.value)}
                  placeholder="Enter barcode (e.g., 123456789012)"
                  className="font-mono text-center"
                  pattern="[0-9A-Za-z]+"
                  minLength={6}
                  maxLength={128}
                />
              </div>
              
              <Button
                type="submit"
                disabled={!manualBarcode.trim() || manualBarcode.trim().length < 6}
                className="w-full flex items-center gap-2"
              >
                <Search className="h-4 w-4" />
                Look Up Food
              </Button>
            </form>

            {hasCamera && cameraPermission !== 'denied' && (
              <div className="text-center">
                <Button
                  onClick={() => setShowManualEntry(false)}
                  variant="outline"
                  className="flex items-center gap-2"
                >
                  <Camera className="h-4 w-4" />
                  Use Camera Scanner
                </Button>
              </div>
            )}
          </div>
        )}

        {/* Error States */}
        {!hasCamera && (
          <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg p-4">
            <p className="text-sm text-yellow-800 dark:text-yellow-200">
              Camera not available on this device. Please use manual barcode entry.
            </p>
          </div>
        )}

        {cameraPermission === 'denied' && (
          <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4">
            <p className="text-sm text-red-800 dark:text-red-200">
              Camera access denied. Please enable camera permissions in your browser settings or use manual entry.
            </p>
          </div>
        )}
      </div>

      {/* Supported Formats Info */}
      <div className="mt-6 text-center">
        <details className="inline-block text-left">
          <summary className="cursor-pointer text-sm text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300">
            Supported Barcode Formats
          </summary>
          <ul className="mt-2 text-xs text-gray-600 dark:text-gray-400 space-y-1 pl-4">
            <li>• UPC-A (12 digits)</li>
            <li>• UPC-E (8 digits)</li>
            <li>• EAN-13 (13 digits)</li>
            <li>• EAN-8 (8 digits)</li>
            <li>• Code 128 (variable length)</li>
          </ul>
        </details>
      </div>
    </div>
  );
}
