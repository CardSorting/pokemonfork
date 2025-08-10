import { ReactNode } from 'react';
import './stack-auth.css';

interface HandlerLayoutProps {
  children: ReactNode;
}

export default function HandlerLayout({ children }: HandlerLayoutProps) {
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        minHeight: 'calc(100vh - 64px)', // Subtract header height
        justifyContent: 'center',
        alignItems: 'center',
        padding: '32px 24px',
      }}
    >
      <div 
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          maxWidth: '600px',
          width: '100%',
        }}
      >
        {children}
      </div>
    </div>
  );
}
