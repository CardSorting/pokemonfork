import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  
  // Redirect username-based card URLs to canonical gallery route
  const userCardMatch = pathname.match(/^\/u\/[^\/]+\/card\/(\d+)$/);
  if (userCardMatch) {
    const cardId = userCardMatch[1];
    const url = request.nextUrl.clone();
    url.pathname = `/gallery/${cardId}`;
    return NextResponse.redirect(url, 301); // Permanent redirect
  }
  
  const response = NextResponse.next();
  const isEmbed = pathname.startsWith('/embed/');
  if (isEmbed) {
    response.headers.set('X-Frame-Options', 'ALLOWALL');
    response.headers.set('Content-Security-Policy', 'frame-ancestors *');
  }
  return response;
}

export const config = {
  matcher: ['/embed/:path*', '/u/:path*/card/:path*'],
};


