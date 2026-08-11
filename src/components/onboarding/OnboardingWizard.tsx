// Onboarding wizard (Phase 6 task 5) — 4-step full-screen flow gating the
// app shell until workspace.completeOnboarding is called. See
// routes/index.tsx's WorkspaceApp for how this is mounted and the
// "first workspace from workspace.list" simplification it and this
// component both rely on (documented there and repeated below at the call
// site that needs it).
import { useEffect, useRef, useState } from "react";
import { Check, Upload, Plus, Trash2, Smartphone, MessageSquare } from "lucide-react";
import { trpc, apiRequest } from "@/lib/api";
import { toast } from "@/lib/toast";
import { toastError } from "@/lib/trpc-errors";
import type { InviteRow, OnboardingWizardProps, WorkspaceRoleOption, Channel } from "@/types";

const STEPS = ["Workspace", "Defaults", "Invite team", "Connect apps"] as const;
const ROLE_LABELS: Record<WorkspaceRoleOption, string> = {
  ADMIN: "Admin",
  AUTH_USER: "Auth User",
  MEMBER: "Member",
  EXTERNAL: "External",
};
const INTEGRATIONS = [
  { name: "ERP Finance", desc: "Invoicing & billing", color: "#1558D0", initials: "ER" },
  { name: "CRM Pro", desc: "Customer relationships", color: "#7C3AED", initials: "CR" },
  { name: "Recruitment ATS", desc: "Hiring pipeline", color: "#0F8A78", initials: "AT" },
];

function slugify(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

export function OnboardingWizard({ workspaceId, onComplete }: OnboardingWizardProps) {
  const [step, setStep] = useState(1);

  // Step 1: workspace identity + logo.
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [slugTouched, setSlugTouched] = useState(false);
  const [slugAvailable, setSlugAvailable] = useState<boolean | null>(null);
  const [checkingSlug, setCheckingSlug] = useState(false);
  const [logoUrl, setLogoUrl] = useState<string | null>(null);
  const [savingStep1, setSavingStep1] = useState(false);
  const logoInputRef = useRef<HTMLInputElement>(null);

  // Step 2: messaging defaults. No backend endpoint exists yet for this
  // (see task list — only workspace/onboarding/calls settings were added
  // this phase), so it's local-only, matching DefaultsSettings.tsx's own
  // current non-persisted state. Documented simplification.
  const [defaultChannel, setDefaultChannel] = useState<Channel>("inapp");

  // Step 3: invites.
  const [invites, setInvites] = useState<InviteRow[]>([{ email: "", name: "", role: "MEMBER" }]);
  const [sendingInvites, setSendingInvites] = useState(false);

  const [completing, setCompleting] = useState(false);

  // Debounced live slug-availability check.
  useEffect(() => {
    if (!slugTouched || !slug) {
      setSlugAvailable(null);
      return;
    }
    setCheckingSlug(true);
    const timer = setTimeout(() => {
      trpc.workspace.checkSlugAvailable
        .query({ slug, excludeWorkspaceId: workspaceId })
        .then(setSlugAvailable)
        .catch((err) => toastError(err, "Couldn't check that URL"))
        .finally(() => setCheckingSlug(false));
    }, 400);
    return () => clearTimeout(timer);
  }, [slug, slugTouched, workspaceId]);

  const handleLogoSelect = async (file: File | undefined) => {
    if (!file) return;
    try {
      const form = new FormData();
      form.append("file", file);
      const result = await apiRequest<{ id: string; logoUrl: string }>(
        `/workspace/${workspaceId}/logo`,
        { method: "POST", body: form },
      );
      if ("error" in result) throw new Error(result.error);
      setLogoUrl(result.data.logoUrl);
      toast.success("Logo uploaded");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Logo upload failed");
    } finally {
      if (logoInputRef.current) logoInputRef.current.value = "";
    }
  };

  const goNext = async () => {
    if (step === 1) {
      setSavingStep1(true);
      try {
        if (name || slug) {
          await trpc.workspace.update.mutate({
            workspaceId,
            ...(name ? { name } : {}),
            ...(slug ? { slug } : {}),
          });
        }
        setStep(2);
      } catch (err) {
        toastError(err, "Couldn't save workspace details");
      } finally {
        setSavingStep1(false);
      }
      return;
    }
    setStep((s) => Math.min(s + 1, STEPS.length));
  };

  const addInviteRow = () =>
    setInvites((prev) => [...prev, { email: "", name: "", role: "MEMBER" }]);
  const removeInviteRow = (index: number) =>
    setInvites((prev) => prev.filter((_, i) => i !== index));
  const updateInviteRow = (index: number, patch: Partial<InviteRow>) =>
    setInvites((prev) => prev.map((row, i) => (i === index ? { ...row, ...patch } : row)));

  const sendInvites = async () => {
    const valid = invites.filter((r) => r.email.trim() && r.name.trim());
    if (valid.length === 0) {
      setStep(4);
      return;
    }
    setSendingInvites(true);
    try {
      await trpc.workspace.sendInvites.mutate({
        workspaceId,
        invites: valid.map((r) => ({ email: r.email.trim(), name: r.name.trim(), role: r.role })),
      });
      toast.success(`Sent ${valid.length} invite${valid.length === 1 ? "" : "s"}`);
      setStep(4);
    } catch (err) {
      toastError(err, "Couldn't send invites");
    } finally {
      setSendingInvites(false);
    }
  };

  const finish = async () => {
    setCompleting(true);
    try {
      await trpc.workspace.completeOnboarding.mutate({ workspaceId });
      toast.success("You're all set!");
      onComplete();
    } catch (err) {
      toastError(err, "Couldn't finish onboarding");
    } finally {
      setCompleting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-surface flex items-center justify-center p-4">
      <div className="w-[560px] max-w-[94vw] max-h-[90vh] rounded-xl bg-card shadow-2xl overflow-hidden flex flex-col">
        <div className="px-6 pt-5 pb-4 border-b">
          <div className="text-[16px] font-semibold mb-3">
            Welcome — let's set up your workspace
          </div>
          <div className="flex items-center gap-2">
            {STEPS.map((label, i) => {
              const n = i + 1;
              const done = n < step;
              const active = n === step;
              return (
                <div key={label} className="flex-1 flex items-center gap-2">
                  <div
                    className={`grid h-6 w-6 shrink-0 place-items-center rounded-full text-[11px] font-semibold ${
                      done
                        ? "bg-primary text-white"
                        : active
                          ? "bg-primary-soft text-primary border border-primary"
                          : "bg-surface text-text-3 border"
                    }`}
                  >
                    {done ? <Check className="h-3 w-3" /> : n}
                  </div>
                  <span
                    className={`text-[11px] font-medium ${active || done ? "text-text-1" : "text-text-3"}`}
                  >
                    {label}
                  </span>
                  {n < STEPS.length && <div className="flex-1 h-px bg-border" />}
                </div>
              );
            })}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          {step === 1 && (
            <div className="space-y-4">
              <div>
                <div className="text-[11px] font-medium text-text-3 mb-1">Workspace name</div>
                <input
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (!slugTouched) setSlug(slugify(e.target.value));
                  }}
                  placeholder="Acme Corp"
                  className="w-full rounded-md border px-3 py-1.5 text-[13px] outline-none focus:border-primary"
                />
              </div>
              <div>
                <div className="text-[11px] font-medium text-text-3 mb-1">Workspace URL</div>
                <div className="flex items-center gap-2 rounded-md border px-3 py-1.5">
                  <span className="text-[13px] text-text-3 shrink-0">workspace.app/</span>
                  <input
                    value={slug}
                    onChange={(e) => {
                      setSlug(slugify(e.target.value));
                      setSlugTouched(true);
                    }}
                    className="flex-1 bg-transparent outline-none text-[13px] min-w-0"
                  />
                </div>
                {checkingSlug && <div className="text-[11px] text-text-3 mt-1">Checking…</div>}
                {!checkingSlug && slugAvailable === true && (
                  <div className="text-[11px] text-success mt-1">Available</div>
                )}
                {!checkingSlug && slugAvailable === false && (
                  <div className="text-[11px] text-error mt-1">That URL is already taken</div>
                )}
              </div>
              <div>
                <div className="text-[11px] font-medium text-text-3 mb-1">Logo</div>
                <div className="flex items-center gap-3">
                  {logoUrl ? (
                    <img
                      src={logoUrl}
                      alt=""
                      className="h-12 w-12 rounded-md object-cover border"
                    />
                  ) : (
                    <div className="h-12 w-12 rounded-md bg-surface border grid place-items-center text-text-3">
                      <Upload className="h-4 w-4" />
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={() => logoInputRef.current?.click()}
                    className="rounded-md border px-3 py-1.5 text-[12px] hover:bg-surface"
                  >
                    Upload logo
                  </button>
                  <input
                    ref={logoInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => handleLogoSelect(e.target.files?.[0])}
                  />
                </div>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-3">
              <div className="text-[13px] font-medium mb-1">
                Default channel for new conversations
              </div>
              {[
                { id: "inapp" as const, icon: Smartphone, label: "In-App messaging" },
                { id: "sms" as const, icon: MessageSquare, label: "SMS" },
              ].map((o) => (
                <button
                  key={o.id}
                  onClick={() => setDefaultChannel(o.id)}
                  className={`w-full flex items-center gap-3 rounded-md border px-3 py-2.5 text-left transition ${defaultChannel === o.id ? "border-primary bg-primary-soft" : "hover:bg-surface"}`}
                >
                  <span
                    className={`h-4 w-4 rounded-full border-2 grid place-items-center ${defaultChannel === o.id ? "border-primary" : "border-text-3"}`}
                  >
                    {defaultChannel === o.id && (
                      <span className="h-2 w-2 rounded-full bg-primary" />
                    )}
                  </span>
                  <o.icon className="h-4 w-4 text-text-2" />
                  <span className="text-[13px] font-medium">{o.label}</span>
                </button>
              ))}
              <p className="text-[11px] text-text-3">
                You can change this any time from a conversation's channel toggle.
              </p>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-3">
              <div className="text-[13px] font-medium mb-1">Invite your team</div>
              {invites.map((row, i) => (
                <div key={i} className="flex items-center gap-2">
                  <input
                    value={row.name}
                    onChange={(e) => updateInviteRow(i, { name: e.target.value })}
                    placeholder="Name"
                    className="w-1/3 rounded-md border px-3 py-1.5 text-[13px] outline-none focus:border-primary"
                  />
                  <input
                    value={row.email}
                    onChange={(e) => updateInviteRow(i, { email: e.target.value })}
                    placeholder="email@company.com"
                    className="flex-1 rounded-md border px-3 py-1.5 text-[13px] outline-none focus:border-primary"
                  />
                  <select
                    value={row.role}
                    onChange={(e) =>
                      updateInviteRow(i, { role: e.target.value as WorkspaceRoleOption })
                    }
                    className="rounded-md border px-2 py-1.5 text-[13px] outline-none focus:border-primary bg-card"
                  >
                    {Object.entries(ROLE_LABELS).map(([value, label]) => (
                      <option key={value} value={value}>
                        {label}
                      </option>
                    ))}
                  </select>
                  <button
                    onClick={() => removeInviteRow(i)}
                    disabled={invites.length === 1}
                    className="grid h-8 w-8 shrink-0 place-items-center rounded-md text-text-3 hover:bg-surface disabled:opacity-30"
                    aria-label="Remove row"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
              <button
                onClick={addInviteRow}
                className="flex items-center gap-1.5 text-[12px] text-primary hover:underline"
              >
                <Plus className="h-3.5 w-3.5" /> Add another
              </button>
            </div>
          )}

          {step === 4 && (
            <div className="space-y-3">
              <div className="text-[13px] font-medium mb-1">Connect your tools</div>
              <p className="text-[11px] text-text-3 mb-2">
                Optional — you can always connect apps later from Settings → Integrations. Real
                OAuth flows are out of scope for this wizard.
              </p>
              {INTEGRATIONS.map((app) => (
                <div
                  key={app.name}
                  className="flex items-center gap-3 rounded-md border px-3 py-2.5"
                >
                  <div
                    className="grid h-9 w-9 place-items-center rounded-md text-white text-[11px] font-semibold shrink-0"
                    style={{ backgroundColor: app.color }}
                  >
                    {app.initials}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-[13px] font-medium">{app.name}</div>
                    <div className="text-[11px] text-text-3">{app.desc}</div>
                  </div>
                  <button
                    onClick={() => toast.info("Coming soon")}
                    className="rounded-md border px-3 py-1.5 text-[12px] hover:bg-surface"
                  >
                    Connect
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="flex items-center justify-between px-6 py-4 border-t shrink-0">
          <button
            onClick={() => setStep((s) => Math.max(1, s - 1))}
            disabled={step === 1}
            className="text-[12px] text-text-2 hover:text-text-1 disabled:opacity-30"
          >
            ← Back
          </button>
          {step < 3 && (
            <button
              onClick={goNext}
              disabled={savingStep1}
              className="rounded-md bg-primary text-white px-3 py-1.5 text-[12px] font-medium hover:bg-primary/90 disabled:opacity-60"
            >
              {savingStep1 ? "Saving…" : "Next →"}
            </button>
          )}
          {step === 3 && (
            <button
              onClick={sendInvites}
              disabled={sendingInvites}
              className="rounded-md bg-primary text-white px-3 py-1.5 text-[12px] font-medium hover:bg-primary/90 disabled:opacity-60"
            >
              {sendingInvites ? "Sending…" : "Send invites →"}
            </button>
          )}
          {step === 4 && (
            <button
              onClick={finish}
              disabled={completing}
              className="rounded-md bg-primary text-white px-3 py-1.5 text-[12px] font-medium hover:bg-primary/90 disabled:opacity-60"
            >
              {completing ? "Finishing…" : "Finish setup"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
