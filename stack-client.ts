import { StackClientApp } from "@stackframe/stack";

const projectId = process.env.NEXT_PUBLIC_STACK_PROJECT_ID;
const publishableClientKey = process.env.NEXT_PUBLIC_STACK_PUBLISHABLE_CLIENT_KEY;

if (!projectId) {
  throw new Error("No project ID provided. Please set NEXT_PUBLIC_STACK_PROJECT_ID environment variable.");
}

if (!publishableClientKey) {
  throw new Error("No publishable client key provided. Please set NEXT_PUBLIC_STACK_PUBLISHABLE_CLIENT_KEY environment variable.");
}

export const stackClientApp = new StackClientApp({
  projectId,
  publishableClientKey,
  tokenStore: "nextjs-cookie",
});
