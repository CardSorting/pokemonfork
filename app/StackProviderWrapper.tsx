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
      const stackApp = getStackClientApp();
      setApp(stackApp);
    } catch (error) {
      console.error('Failed to initialize Stack Auth:', error);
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
