import { useContext } from "react";
import type { WorkspaceSDK } from "@workspace/sdk";
import { WorkspaceSDKContext } from "./WorkspaceProvider";

/** Reads the `WorkspaceSDK` instance provided by the nearest `WorkspaceProvider`. */
export function useWorkspace(): WorkspaceSDK {
  const sdk = useContext(WorkspaceSDKContext);
  if (!sdk) {
    throw new Error(
      "useWorkspace() must be called within a <WorkspaceProvider>. Wrap your app (or the " +
        "part of it that uses Workspace Chat) in <WorkspaceProvider apiKey=... apiUrl=... " +
        "hostUserId=...>.",
    );
  }
  return sdk;
}
