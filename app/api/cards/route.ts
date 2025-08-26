import { NextRequest } from 'next/server';
import { proxyToSanic } from '../../../src/utils/sanic-proxy';

function stringifyUnknownError(error: unknown): string {
  try {
    if (!error) return '';
    if (typeof error === 'string') return error;
    if (error instanceof Error) {
      const cause = (error as any).cause;
      const causeMsg = cause?.message || '';
      return [error.message, causeMsg].filter(Boolean).join(' | ');
    }
    return JSON.stringify(error);
  } catch {
    return '' + error;
  }
}

function isQuotaExceededError(error: unknown): boolean {
  const blob = stringifyUnknownError(error).toLowerCase();
  if (!blob) return false;
  return (
    blob.includes('exceeded the data transfer quota') ||
    blob.includes('quota') && blob.includes('neon')
  );
}

export async function GET(request: NextRequest) {
  // Proxy high-performance card queries to Sanic backend
  return proxyToSanic(request, '/cards');
}

export async function POST(request: NextRequest) {
  // Proxy card creation to Sanic backend
  return proxyToSanic(request, '/cards');
}