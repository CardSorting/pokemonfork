import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';

export function middleware(request: NextRequest) {
  const response = NextResponse.next();
  const isEmbed = request.nextUrl.pathname.startsWith('/embed/');
  if (isEmbed) {
    response.headers.set('X-Frame-Options', 'ALLOWALL');
    response.headers.set('Content-Security-Policy', 'frame-ancestors *');
  }
  return response;
}

export const config = {
  matcher: ['/embed/:path*'],
};


