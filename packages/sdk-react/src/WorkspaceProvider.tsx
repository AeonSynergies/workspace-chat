import { createContext, useEffect, useMemo, useRef } from "react";
import type { ReactNode } from "react";
import { WorkspaceSDK } from "@workspace/sdk";

export type WorkspaceProviderProps = {
  apiKey: string;
  apiUrl: string;
  hostUserId: string;
  hostUserName?: string;
  children?: ReactNode;
};

export const WorkspaceSDKContext = createContext<WorkspaceSDK | null>(null);

/**
 * Constructs one memoized `WorkspaceSDK` instance for the lifetime of this
 * provider and makes it available to `useWorkspace()`/`<WorkspaceEmbed />`
 * further down the tree. The SDK is torn down (`sdk.destroy()`) on unmount
 * or whenever the config props change and a new instance has to be built.
 */
export function WorkspaceProvider({
  apiKey,
  apiUrl,
  hostUserId,
  hostUserName,
  children,
}: WorkspaceProviderProps) {
  // Memoized on the actual config values (not object identity) so a parent
  // re-render with the same literal config doesn't tear down and rebuild
  // the SDK (and re-run the token exchange) on every render.
  const sdk = useMemo(
    () => new WorkspaceSDK({ apiKey, apiUrl, hostUserId, hostUserName }),
    [apiKey, apiUrl, hostUserId, hostUserName],
  );

  // Track the previous instance so we can destroy exactly that one, even
  // though `sdk` in the effect closure below is always the *current* one.
  const sdkRef = useRef<WorkspaceSDK | null>(null);
  sdkRef.current = sdk;

  useEffect(() => {
    const instance = sdkRef.current;
    return () => {
      instance?.destroy();
    };
  }, [sdk]);

  return <WorkspaceSDKContext.Provider value={sdk}>{children}</WorkspaceSDKContext.Provider>;
}
