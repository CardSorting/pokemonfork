'use client';

import React from 'react';
import { ImageGenerationStudio } from '@features/imageGeneration';
import AuthWrapper from '../../src/components/AuthWrapper';

export default function GenerateImagePage() {
  return (
    <AuthWrapper fallbackMessage="Please sign in to access the AI Image Generator.">
      <ImageGenerationStudio />
    </AuthWrapper>
  );
}
