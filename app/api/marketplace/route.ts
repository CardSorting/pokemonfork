import { NextRequest } from 'next/server';
import { proxyToSanic } from '../../../src/utils/sanic-proxy';

export const dynamic = 'force-dynamic';
export const fetchCache = 'force-no-store';
export const runtime = 'edge';

export async function GET(request: NextRequest) {
  // Proxy high-performance marketplace queries to Sanic backend
  return proxyToSanic(request, '/marketplace');
}

export async function POST(request: NextRequest) {
  // Proxy marketplace listing creation to Sanic backend  
  return proxyToSanic(request, '/marketplace');
}

