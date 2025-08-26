import { NextRequest } from 'next/server';
import { proxyToSanic } from '../../../../../src/utils/sanic-proxy';

export async function GET(request: NextRequest) {
  return proxyToSanic(request, '/cards/feed/animated');
}