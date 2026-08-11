// Typed context shapes for the 5 supported source-app kinds. The backend's
// wire contract only knows about a generic `metadata: Record<string, unknown>`
// blob (see AuthManager/WorkspaceSDK's getContext/createContext) — these types
// exist purely for consumers who want to build/read that blob with real
// field names and autocomplete instead of poking at `unknown` by hand.

export type CRMContext = {
  entityType: "crm";
  entityId: string;
  entityName: string;
  company?: string;
  dealStage?: string;
  ownerName?: string;
};

export type ATSContext = {
  entityType: "ats";
  entityId: string;
  entityName: string;
  candidateStage?: string;
  jobTitle?: string;
  recruiterName?: string;
};

export type DispatchContext = {
  entityType: "dispatch";
  entityId: string;
  entityName: string;
  jobStatus?: string;
  technicianName?: string;
  scheduledAt?: string;
};

export type FleetContext = {
  entityType: "fleet";
  entityId: string;
  entityName: string;
  vehicleId?: string;
  driverName?: string;
  status?: string;
};

export type ERPContext = {
  entityType: "erp";
  entityId: string;
  entityName: string;
  orderNumber?: string;
  accountName?: string;
  status?: string;
};

export type TypedContext = CRMContext | ATSContext | DispatchContext | FleetContext | ERPContext;
