import { NextRequest } from 'next/server';
import { proxyToSanic } from '../../../../../src/utils/sanic-proxy';

export async function POST(request: NextRequest) {
  return proxyToSanic(request, '/admin/withdrawals/review');
}
