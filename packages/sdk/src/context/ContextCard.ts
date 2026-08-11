import type { TypedContext } from "./ContextTypes";

// One or two extra metadata fields per source-app kind, shown under the
// entity name/type in the compact card. Deliberately a small, curated
// subset (not a dump of every optional field) — this is a glanceable card,
// not a debug view.
function metaFields(context: TypedContext): [string, string][] {
  switch (context.entityType) {
    case "crm":
      return [
        ["Company", context.company ?? "—"],
        ["Stage", context.dealStage ?? "—"],
      ];
    case "ats":
      return [
        ["Job", context.jobTitle ?? "—"],
        ["Stage", context.candidateStage ?? "—"],
      ];
    case "dispatch":
      return [
        ["Status", context.jobStatus ?? "—"],
        ["Technician", context.technicianName ?? "—"],
      ];
    case "fleet":
      return [
        ["Vehicle", context.vehicleId ?? "—"],
        ["Driver", context.driverName ?? "—"],
      ];
    case "erp":
      return [
        ["Order", context.orderNumber ?? "—"],
        ["Account", context.accountName ?? "—"],
      ];
    default:
      return [];
  }
}

const KIND_LABEL: Record<TypedContext["entityType"], string> = {
  crm: "CRM",
  ats: "ATS",
  dispatch: "Dispatch",
  fleet: "Fleet",
  erp: "ERP",
};

/**
 * Renders a compact context card into `container` — entity name/type plus a
 * couple of relevant metadata fields, or a neutral empty state when there's
 * no linked context yet.
 */
export function renderContextCard(container: HTMLElement, context: TypedContext | null): void {
  container.innerHTML = "";
  container.style.border = "1px solid var(--wcsdk-border, #e2e5ea)";
  container.style.borderRadius = "var(--wcsdk-radius, 12px)";
  container.style.padding = "10px 12px";
  container.style.background = "var(--wcsdk-card, #ffffff)";
  container.style.fontSize = "13px";
  container.style.lineHeight = "1.4";

  if (!context) {
    const empty = document.createElement("div");
    empty.textContent = "No linked context";
    empty.style.color = "var(--wcsdk-text-3, #9aa1ac)";
    container.appendChild(empty);
    return;
  }

  const title = document.createElement("div");
  title.style.fontWeight = "600";
  title.style.color = "var(--wcsdk-text-1, #0f1115)";
  title.textContent = context.entityName;
  container.appendChild(title);

  const kind = document.createElement("div");
  kind.style.color = "var(--wcsdk-text-3, #9aa1ac)";
  kind.style.fontSize = "11px";
  kind.style.textTransform = "uppercase";
  kind.style.letterSpacing = "0.04em";
  kind.style.marginTop = "2px";
  kind.textContent = KIND_LABEL[context.entityType];
  container.appendChild(kind);

  const fields = metaFields(context);
  if (fields.length > 0) {
    const meta = document.createElement("div");
    meta.style.marginTop = "6px";
    meta.style.display = "flex";
    meta.style.flexDirection = "column";
    meta.style.gap = "2px";
    meta.style.color = "var(--wcsdk-text-2, #4b5563)";
    for (const [label, value] of fields) {
      const row = document.createElement("div");
      row.textContent = `${label}: ${value}`;
      meta.appendChild(row);
    }
    container.appendChild(meta);
  }
}
