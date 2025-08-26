import { NextRequest } from 'next/server';
import { proxyToSanic } from '../../../../../src/utils/sanic-proxy';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  return proxyToSanic(request, `/animation-jobs/${id}/status`);
}