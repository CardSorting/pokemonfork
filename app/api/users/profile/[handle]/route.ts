import { NextRequest } from 'next/server';
import { proxyToSanic } from '../../../../../src/utils/sanic-proxy';

export const runtime = 'edge';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ handle: string }> }
) {
  const { handle } = await params;
  return proxyToSanic(request, `/users/profile/${handle}`);
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ handle: string }> }
) {
  const { handle } = await params;
  return proxyToSanic(request, `/users/profile/${handle}`);
}


