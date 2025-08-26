import { NextRequest } from 'next/server';
import { proxyToSanic } from '../../../../../src/utils/sanic-proxy';

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const params = await context.params;
  return proxyToSanic(request, `/booster-jobs/${params.id}/tick`);
}


