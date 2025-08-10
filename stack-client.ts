import { StackClientApp } from "@stackframe/stack";

type ReactStackClientApp = StackClientApp<true>;

declare global {
  // eslint-disable-next-line no-var
  var __STACK_CLIENT_APP__: ReactStackClientApp | undefined;
}

const projectId = process.env.NEXT_PUBLIC_STACK_PROJECT_ID;
const publishableClientKey = process.env.NEXT_PUBLIC_STACK_PUBLISHABLE_CLIENT_KEY;

export function getStackClientApp(): ReactStackClientApp {
  if (typeof window === "undefined") {
    throw new Error("getStackClientApp must only be called in the browser.");
  }

  if (!projectId) {
    throw new Error("No project ID provided. Please set NEXT_PUBLIC_STACK_PROJECT_ID environment variable.");
  }

  if (!publishableClientKey) {
    throw new Error("No publishable client key provided. Please set NEXT_PUBLIC_STACK_PUBLISHABLE_CLIENT_KEY environment variable.");
  }

  if (!window.__STACK_CLIENT_APP__) {
    const baseUrl = process.env.NEXT_PUBLIC_STACK_URL || "https://api.stack-auth.com";
    const uniqueIdentifier = "main";
    const tokenStore = "nextjs-cookie" as const;
    const urls = {} as const;
    const appJsonForCheckString = {
      baseUrl,
      projectId,
      publishableClientKey,
      tokenStore,
      urls,
      uniqueIdentifier,
    } as const;
    const checkString = JSON.stringify(appJsonForCheckString);

    window.__STACK_CLIENT_APP__ = new (StackClientApp as unknown as new (opts: any) => ReactStackClientApp)({
      baseUrl,
      projectId,
      publishableClientKey,
      tokenStore,
      urls,
      uniqueIdentifier,
      checkString,
    });
  }

  return window.__STACK_CLIENT_APP__;
}

export function createMemoryStackApp(): ReactStackClientApp {
  const baseUrl = process.env.NEXT_PUBLIC_STACK_URL || "https://api.stack-auth.com";
  if (!projectId) {
    throw new Error("No project ID provided. Please set NEXT_PUBLIC_STACK_PROJECT_ID environment variable.");
  }
  if (!publishableClientKey) {
    throw new Error("No publishable client key provided. Please set NEXT_PUBLIC_STACK_PUBLISHABLE_CLIENT_KEY environment variable.");
  }
  const uniqueIdentifier = "memory-main";
  const tokenStore = "memory" as const;
  const urls = {} as const;
  const appJsonForCheckString = {
    baseUrl,
    projectId,
    publishableClientKey,
    tokenStore,
    urls,
    uniqueIdentifier,
  } as const;
  const checkString = JSON.stringify(appJsonForCheckString);

  return new (StackClientApp as unknown as new (opts: any) => ReactStackClientApp)({
    baseUrl,
    projectId,
    publishableClientKey,
    tokenStore,
    urls,
    uniqueIdentifier,
    checkString,
  });
}
