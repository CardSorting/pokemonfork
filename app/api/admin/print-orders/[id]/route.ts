import { NextRequest } from 'next/server';
import { proxyToSanic } from '../../../../../src/utils/sanic-proxy';

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  return proxyToSanic(request, `/admin/print-orders/${id}`);
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  return proxyToSanic(request, `/admin/print-orders/${id}`);
}
