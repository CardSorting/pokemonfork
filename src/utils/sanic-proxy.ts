import { NextRequest, NextResponse } from 'next/server';

const SANIC_BASE_URL = process.env.SANIC_BASE_URL || 'http://localhost:8000';

/**
 * Proxy requests to Sanic backend for performance-critical endpoints
 */
export async function proxyToSanic(request: NextRequest, endpoint: string) {
  try {
    const url = new URL(request.url);
    const searchParams = url.searchParams.toString();
    const sanicUrl = `${SANIC_BASE_URL}/api${endpoint}${searchParams ? `?${searchParams}` : ''}`;
    
    // Forward headers including authentication
    const headers: HeadersInit = {
      'Content-Type': 'application/json',
    };
    
    // Forward authorization headers
    const authHeader = request.headers.get('Authorization');
    if (authHeader) {
      headers['Authorization'] = authHeader;
    }
    
    // Forward cookies for session authentication
    const cookieHeader = request.headers.get('Cookie');
    if (cookieHeader) {
      headers['Cookie'] = cookieHeader;
    }
    
    // Prepare request options
    const fetchOptions: RequestInit = {
      method: request.method,
      headers,
    };
    
    // Add body for POST/PUT requests
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      try {
        const body = await request.json();
        fetchOptions.body = JSON.stringify(body);
      } catch (error) {
        console.warn('[sanic-proxy] Failed to parse request body:', error);
      }
    }
    
    // Make request to Sanic
    const response = await fetch(sanicUrl, fetchOptions);
    
    // Handle response
    if (!response.ok) {
      const errorText = await response.text();
      console.error(`[sanic-proxy] Sanic returned ${response.status}: ${errorText}`);
      
      return NextResponse.json(
        { error: 'Backend service error', details: errorText },
        { status: response.status }
      );
    }
    
    const responseData = await response.json();
    
    // Create NextJS response with appropriate headers
    const nextResponse = NextResponse.json(responseData, {
      status: response.status,
    });
    
    // Forward important response headers
    const headersToForward = [
      'Cache-Control',
      'X-Response-Time',
      'Vary',
      'Content-Type'
    ];
    
    headersToForward.forEach(header => {
      const value = response.headers.get(header);
      if (value) {
        nextResponse.headers.set(header, value);
      }
    });
    
    return nextResponse;
    
  } catch (error) {
    console.error('[sanic-proxy] Proxy request failed:', error);
    
    // Fallback error response
    return NextResponse.json(
      { 
        error: 'Service temporarily unavailable',
        message: 'Backend service is not responding. Please try again later.',
        fallback: true 
      },
      { status: 503 }
    );
  }
}