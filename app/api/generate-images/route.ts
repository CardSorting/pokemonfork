import { NextRequest } from 'next/server';
import { proxyToSanic } from '../../../src/utils/sanic-proxy';

type GenerateImagesRequest = {
  prompt: string;
  negativePrompt?: string;
  numberOfImages?: number;
  model?: string;
  enforceStorage?: boolean;
};

export async function POST(request: NextRequest) {
  // Proxy image generation to Sanic backend for better performance
  return proxyToSanic(request, '/generation/images');
}


