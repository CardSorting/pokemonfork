'use client';

import { CacheProvider, ThemeProvider } from '@emotion/react';
import { CssBaseline } from '@mui/material';
import { FC, ReactNode, Suspense, useEffect, useMemo } from 'react';
import theme from '@utils/theme';
import { createEmotionCache } from '@css';
import { CardOptionsProvider } from '@cardEditor/cardOptions';
import { CardStylesProvider } from '@cardEditor/cardStyles';
import { CardLogicProvider } from '@cardEditor/cardLogic';
import { CardDebugProvider } from '@cardEditor/cardDebug';
import { Footer } from '@layout';
import dynamic from 'next/dynamic';
const Header = dynamic(() => import('../src/layout/Header'), { ssr: false });
import { AnalyticsProvider } from '@features/analytics';
import CookieConsent from '@components/CookieConsent';
import GoatCounter from '@features/analytics/components/GoatCounter';
import { GoogleTagManagerScript } from '@features/analytics/components/GTM';
import { usePathname } from 'next/navigation';
import { Background, MainContainer } from './styles';
import { StackProvider, StackTheme } from "@stackframe/stack";
import { createMemoryStackApp, getStackClientApp } from "../stack-client";

const clientSideCache = createEmotionCache();

interface RootLayoutProps {
  children: ReactNode;
}

const RootLayout: FC<RootLayoutProps> = ({
  children,
}) => {
  const emotionCache = clientSideCache;
  const pathname = usePathname();
  const isClient = typeof window !== 'undefined';
  const isStackConfigured = useMemo(() => Boolean(process.env.NEXT_PUBLIC_STACK_PROJECT_ID && process.env.NEXT_PUBLIC_STACK_PUBLISHABLE_CLIENT_KEY), []);

  useEffect(() => {
    const handleRouteChange = () => {
      window.goatcounter?.count();
    };

    // Count page view on pathname change
    handleRouteChange();
  }, [pathname]);

  const isEmbedRoute = pathname?.startsWith('/embed/');

  const appTree = (
    <CacheProvider value={emotionCache}>
      <ThemeProvider theme={theme}>
        <CardOptionsProvider>
          <CardDebugProvider>
            <CardLogicProvider>
              <CardStylesProvider>
                <AnalyticsProvider>
                  <GoogleTagManagerScript />
                  <GoatCounter />
                  <CssBaseline />
                  <Background>
                    <CookieConsent />
                    {!isEmbedRoute && (
                      <Suspense fallback={null}>
                        <Header />
                      </Suspense>
                    )}
                    <MainContainer as="main">
                      {children}
                    </MainContainer>
                    {!isEmbedRoute && <Footer />}
                  </Background>
                </AnalyticsProvider>
              </CardStylesProvider>
            </CardLogicProvider>
          </CardDebugProvider>
        </CardOptionsProvider>
      </ThemeProvider>
    </CacheProvider>
  );

  const stackApp = isStackConfigured ? (isClient ? getStackClientApp() : createMemoryStackApp()) : null;

  return (
    <html lang="en">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </head>
      <body>
        {stackApp ? (
          <StackProvider app={stackApp}>
            <StackTheme>
              {appTree}
            </StackTheme>
          </StackProvider>
        ) : (
          appTree
        )}
      </body>
    </html>
  );
};

export default RootLayout;
