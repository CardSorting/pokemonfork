import { FC, ReactNode } from 'react';
import StackProviderWrapper from './StackProviderWrapper';
import ClientLayout from './ClientLayout';

interface RootLayoutProps {
  children: ReactNode;
}

const RootLayout: FC<RootLayoutProps> = ({ children }) => {
  const isStackConfigured = Boolean(
    process.env.NEXT_PUBLIC_STACK_PROJECT_ID && 
    process.env.NEXT_PUBLIC_STACK_PUBLISHABLE_CLIENT_KEY
  );

  return (
    <html lang="en">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </head>
      <body>
        {isStackConfigured ? (
          <StackProviderWrapper>
            <ClientLayout>{children}</ClientLayout>
          </StackProviderWrapper>
        ) : (
          <ClientLayout>{children}</ClientLayout>
        )}
      </body>
    </html>
  );
};

export default RootLayout;
