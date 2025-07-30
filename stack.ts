import { StackServerApp } from "@stackframe/stack";

// Debug: Log all environment variables that start with STACK
console.log("Environment variables starting with STACK:", Object.keys(process.env).filter(key => key.startsWith('STACK')));
console.log("STACK_SECRET_SERVER_KEY value:", process.env.STACK_SECRET_SERVER_KEY);

// Check if required environment variables are available
const projectId = process.env.NEXT_PUBLIC_STACK_PROJECT_ID;
const publishableClientKey = process.env.NEXT_PUBLIC_STACK_PUBLISHABLE_CLIENT_KEY;
const secretServerKey = process.env.STACK_SECRET_SERVER_KEY;

if (!secretServerKey) {
  throw new Error("No secret server key provided. Please copy your key from the Stack dashboard and put it in the STACK_SECRET_SERVER_KEY environment variable.");
}

if (!projectId) {
  throw new Error("No project ID provided. Please set NEXT_PUBLIC_STACK_PROJECT_ID environment variable.");
}

if (!publishableClientKey) {
  throw new Error("No publishable client key provided. Please set NEXT_PUBLIC_STACK_PUBLISHABLE_CLIENT_KEY environment variable.");
}

export const stackServerApp = new StackServerApp({
  tokenStore: "nextjs-cookie",
  projectId,
  publishableClientKey,
  secretServerKey,
});