import { NextRequest } from 'next/server';
import { proxyToSanic } from '../../../../src/utils/sanic-proxy';

export const runtime = 'edge';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  return proxyToSanic(request, `/marketplace/${id}`);
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  return proxyToSanic(request, `/marketplace/${id}`);
}