import { StackClientApp } from "@stackframe/stack";

type ReactStackClientApp = StackClientApp<true>;

declare global {
  // eslint-disable-next-line no-var
  var __STACK_CLIENT_APP__: ReactStackClientApp | undefined;
  // eslint-disable-next-line no-var
  var __STACK_MEMORY_APP__: ReactStackClientApp | undefined;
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
    const tokenStore = "nextjs-cookie" as const;

    window.__STACK_CLIENT_APP__ = new StackClientApp({
      baseUrl,
      projectId,
      publishableClientKey,
      tokenStore,
    });
  }

  return window.__STACK_CLIENT_APP__;
}

let memoryAppInstance: ReactStackClientApp | null = null;

export function createMemoryStackApp(): ReactStackClientApp {
  if (memoryAppInstance) {
    return memoryAppInstance;
  }

  const baseUrl = process.env.NEXT_PUBLIC_STACK_URL || "https://api.stack-auth.com";
  if (!projectId) {
    throw new Error("No project ID provided. Please set NEXT_PUBLIC_STACK_PROJECT_ID environment variable.");
  }
  if (!publishableClientKey) {
    throw new Error("No publishable client key provided. Please set NEXT_PUBLIC_STACK_PUBLISHABLE_CLIENT_KEY environment variable.");
  }
  const tokenStore = "memory" as const;

  memoryAppInstance = new StackClientApp({
    baseUrl,
    projectId,
    publishableClientKey,
    tokenStore,
  });

  return memoryAppInstance;
}
