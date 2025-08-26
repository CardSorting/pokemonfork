import { NextRequest } from 'next/server';
import { proxyToSanic } from '../../../src/utils/sanic-proxy';


export async function POST(request: NextRequest) {
  // Proxy high-performance booster opening to Sanic backend
  return proxyToSanic(request, '/booster/open');
}
