import { StackHandler } from "@stackframe/stack";
import { stackServerApp } from "../../../stack";

export default function Handler(props: { params: any; searchParams: any }) {
  // Newer versions of StackHandler accept params/searchParams directly
  return (
    <StackHandler
      app={stackServerApp}
      params={props.params}
      searchParams={props.searchParams}
    />
  );
}
