import { NextRequest } from 'next/server';
import { proxyToSanic } from '../../../src/utils/sanic-proxy';

export async function POST(request: NextRequest) {
  // Proxy AI card generation to Sanic backend for better performance
  return proxyToSanic(request, '/generation/simple-card');
}