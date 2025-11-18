'use client';

import { useRef, useState } from 'react';
import Image from 'next/image';

export default function NanoCompositePage() {
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [resultImage, setResultImage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [cardName, setCardName] = useState('');
  const [saveSuccess, setSaveSuccess] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    // Validate file type
    if (!file.type.startsWith('image/')) {
      setError('Please select a valid image file');
      return;
    }

    // Validate file size (max 10MB)
    if (file.size > 10 * 1024 * 1024) {
      setError('Image file size should be less than 10MB');
      return;
    }

    const reader = new FileReader();
    reader.onload = (e: ProgressEvent<FileReader>) => {
      const result = e.target?.result as string;
      setSelectedImage(result);
      setError(null);
      setResultImage(null);
    };
    reader.readAsDataURL(file);
  };

  const handleComposite = async () => {
    if (!selectedImage) {
      setError('Please select an image first');
      return;
    }

    setIsProcessing(true);
    setError(null);
    setResultImage(null);

    try {
      const formData = new FormData();
      formData.append('secondImage', selectedImage);

      const response = await fetch('/api/nano-composite', {
        method: 'POST',
        body: formData,
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || data.error || 'Failed to composite images',
        );
      }

      if (data.success && data.imageData) {
        setResultImage(data.imageData);
      } else {
        throw new Error('No image data received');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleSaveToGallery = async () => {
    if (!resultImage) return;

    setIsSaving(true);
    setError(null);
    setSaveSuccess(null);

    try {
      const formData = new FormData();
      formData.append('imageData', resultImage);
      if (cardName.trim()) {
        formData.append('cardName', cardName.trim());
      }

      const response = await fetch('/api/nano-composite/save', {
        method: 'POST',
        body: formData,
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || data.error || 'Failed to save to gallery',
        );
      }

      if (data.success) {
        setSaveSuccess(
          `Successfully saved to your collection as "${
            data.card?.name || 'Nano Composite'
          }"!`,
        );
      } else {
        throw new Error('Save operation failed');
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to save to gallery',
      );
    } finally {
      setIsSaving(false);
    }
  };

  const resetForm = () => {
    setSelectedImage(null);
    setResultImage(null);
    setError(null);
    setSaveSuccess(null);
    setCardName('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-4">
            Nano Image Composite Studio
          </h1>
          <p className="text-lg text-gray-600">
            Combine your image with our template using AI-powered compositing
          </p>
        </div>

        <div className="bg-white rounded-lg shadow-lg p-8">
          {/* Template Preview */}
          <div className="mb-8">
            <h2 className="text-xl font-semibold mb-4">Template Image</h2>
            <div className="border-2 border-dashed border-gray-300 rounded-lg p-4 bg-gray-50">
              <Image
                src="https://f005.backblazeb2.com/file/printeregg/Screenshot+2025-11-17+at+10.01.39%E2%80%AFPM.png"
                alt="Template image"
                width={600}
                height={400}
                className="w-full h-auto rounded-lg"
                priority
              />
            </div>
          </div>

          {/* Image Upload */}
          <div className="mb-8">
            <h2 className="text-xl font-semibold mb-4">Your Image</h2>
            <div className="space-y-4">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleFileSelect}
                className="block w-full text-sm text-gray-500
                  file:mr-4 file:py-2 file:px-4
                  file:rounded-full file:border-0
                  file:text-sm file:font-semibold
                  file:bg-blue-50 file:text-blue-700
                  hover:file:bg-blue-100"
              />

              {selectedImage && (
                <div className="border-2 border-dashed border-gray-300 rounded-lg p-4 bg-gray-50">
                  <Image
                    src={selectedImage}
                    alt="Selected image"
                    width={400}
                    height={300}
                    className="w-full h-auto rounded-lg max-h-64 object-contain"
                  />
                </div>
              )}
            </div>
          </div>

          {/* Error Display */}
          {error && (
            <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg">
              <p className="text-red-800 font-medium">Error:</p>
              <p className="text-red-700">{error}</p>
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex space-x-4 mb-8">
            <button
              onClick={handleComposite}
              disabled={!selectedImage || isProcessing}
              className="flex-1 bg-blue-600 text-white px-6 py-3 rounded-lg font-medium
                hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2
                disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {isProcessing ? (
                <span className="flex items-center justify-center">
                  <svg
                    className="animate-spin -ml-1 mr-3 h-5 w-5 text-white"
                    xmlns="http://www.w3.org/2000/svg"
                    fill="none"
                    viewBox="0 0 24 24"
                  >
                    <circle
                      className="opacity-25"
                      cx="12"
                      cy="12"
                      r="10"
                      stroke="currentColor"
                      strokeWidth="4"
                    ></circle>
                    <path
                      className="opacity-75"
                      fill="currentColor"
                      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                    ></path>
                  </svg>
                  Processing...
                </span>
              ) : (
                'Create Composite'
              )}
            </button>

            <button
              onClick={resetForm}
              className="px-6 py-3 bg-gray-200 text-gray-700 rounded-lg font-medium
                hover:bg-gray-300 focus:outline-none focus:ring-2 focus:ring-gray-500 focus:ring-offset-2
                transition-colors"
            >
              Reset
            </button>
          </div>

          {/* Save Success Display */}
          {saveSuccess && (
            <div className="mb-6 p-4 bg-green-50 border border-green-200 rounded-lg">
              <p className="text-green-800 font-medium">Success!</p>
              <p className="text-green-700">{saveSuccess}</p>
            </div>
          )}

          {/* Result Display */}
          {resultImage && (
            <div className="border-t pt-8">
              <h2 className="text-xl font-semibold mb-4">Composite Result</h2>
              <div className="border-2 border-dashed border-green-300 rounded-lg p-4 bg-green-50">
                <Image
                  src={resultImage}
                  alt="Composited image"
                  width={600}
                  height={400}
                  className="w-full h-auto rounded-lg"
                />
              </div>

              {/* Save to Gallery Section */}
              <div className="mt-6 space-y-4">
                <div>
                  <label
                    htmlFor="cardName"
                    className="block text-sm font-medium text-gray-700 mb-2"
                  >
                    Card Name (optional)
                  </label>
                  <input
                    id="cardName"
                    type="text"
                    value={cardName}
                    onChange={e => setCardName(e.target.value)}
                    placeholder="Enter a name for your card"
                    maxLength={50}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  />
                  <p className="text-xs text-gray-500 mt-1">
                    If not provided, will default to Nano Composite
                  </p>
                </div>

                <div className="flex space-x-3">
                  <button
                    onClick={handleSaveToGallery}
                    disabled={isSaving}
                    className="flex-1 bg-purple-600 text-white px-6 py-3 rounded-lg font-medium
                      hover:bg-purple-700 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:ring-offset-2
                      disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  >
                    {isSaving ? (
                      <span className="flex items-center justify-center">
                        <svg
                          className="animate-spin -ml-1 mr-3 h-5 w-5 text-white"
                          xmlns="http://www.w3.org/2000/svg"
                          fill="none"
                          viewBox="0 0 24 24"
                        >
                          <circle
                            className="opacity-25"
                            cx="12"
                            cy="12"
                            r="10"
                            stroke="currentColor"
                            strokeWidth="4"
                          ></circle>
                          <path
                            className="opacity-75"
                            fill="currentColor"
                            d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                          ></path>
                        </svg>
                        Saving...
                      </span>
                    ) : (
                      'Save to Gallery'
                    )}
                  </button>

                  <a
                    href={resultImage}
                    download="nano-composite.png"
                    className="bg-green-600 text-white px-6 py-3 rounded-lg font-medium
                      hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-offset-2
                      transition-colors inline-flex items-center"
                  >
                    Download
                  </a>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
