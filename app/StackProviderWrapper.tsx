'use client';

import { ReactNode, useEffect, useState } from 'react';
import { StackProvider, StackTheme } from "@stackframe/stack";
import { getStackClientApp } from "../stack-client";

interface StackProviderWrapperProps {
  children: ReactNode;
}

export default function StackProviderWrapper({ children }: StackProviderWrapperProps) {
  const [app, setApp] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    try {
      console.log('Stack Auth env vars:', {
        projectId: process.env.NEXT_PUBLIC_STACK_PROJECT_ID,
        publishableClientKey: process.env.NEXT_PUBLIC_STACK_PUBLISHABLE_CLIENT_KEY ? '***' : undefined
      });
      const stackApp = getStackClientApp();
      setApp(stackApp);
    } catch (error) {
      console.error('Failed to initialize Stack Auth:', error);
      console.error('Environment variables available:', {
        projectId: process.env.NEXT_PUBLIC_STACK_PROJECT_ID,
        publishableClientKey: process.env.NEXT_PUBLIC_STACK_PUBLISHABLE_CLIENT_KEY ? 'present' : 'missing'
      });
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Show a minimal loading state to prevent flash of unauthenticated content
  if (isLoading) {
    return (
      <div style={{ 
        display: 'flex', 
        justifyContent: 'center', 
        alignItems: 'center', 
        minHeight: '100vh',
        fontSize: '14px',
        color: '#666'
      }}>
        Initializing...
      </div>
    );
  }

  if (!app) {
    return (
      <div style={{ 
        display: 'flex', 
        justifyContent: 'center', 
        alignItems: 'center', 
        minHeight: '100vh',
        fontSize: '14px',
        color: '#666'
      }}>
        Authentication service unavailable
      </div>
    );
  }

  return (
    <StackProvider app={app}>
      <StackTheme>
        {children}
      </StackTheme>
    </StackProvider>
  );
}
