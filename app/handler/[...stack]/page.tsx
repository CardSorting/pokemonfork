import { StackHandler } from "@stackframe/stack";
import { stackServerApp } from "../../../stack";

export default function Handler(props: { params: any; searchParams: any }) {
  // Next.js 15 requires using routeProps instead of spreading props
  return (
    <StackHandler
      app={stackServerApp}
      routeProps={props}
      fullPage
    />
  );
}
