// Security & Privacy screen (Phase 6 task 4) — password change, TOTP 2FA
// setup/disable, active sessions, and privacy selects. Read
// auth.generateTwoFactorSecret/verifyTwoFactorSetup/disableTwoFactor and
// auth.getSessions/revokeSession in backend/src/modules/auth for the exact
// contract this screen drives.
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { ShieldCheck, Laptop, Monitor } from "lucide-react";
import { SettingRow, Select } from "@/components/settings/SettingsFormControls";
import { ToggleRow } from "@/components/ui/toggle-row";
import { ProfileFormField } from "@/components/profile/ProfileFormControls";
import { ProfileSkeleton } from "@/components/ui/LoadingSkeleton";
import { trpc, getSelf, getSessions, updateUserPrivacy } from "@/lib/api";
import type { SessionRow } from "@/lib/api";
import { toast } from "@/lib/toast";
import { toastError } from "@/lib/trpc-errors";
import type { UserPrivacySettings } from "@/types";

const passwordSchema = z
  .object({
    currentPassword: z.string().min(1, "Required"),
    newPassword: z.string().min(8, "At least 8 characters"),
    confirmPassword: z.string().min(1, "Required"),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "Passwords don't match",
    path: ["confirmPassword"],
  });
type PasswordFormValues = z.infer<typeof passwordSchema>;

export function SecurityPrivacy() {
  const [privacy, setPrivacy] = useState<UserPrivacySettings | null>(null);
  const [twoFactorEnabled, setTwoFactorEnabled] = useState(false);
  const [sessions, setSessions] = useState<SessionRow[]>([]);
  const [loading, setLoading] = useState(true);

  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [secret, setSecret] = useState<string | null>(null);
  const [twoFactorCode, setTwoFactorCode] = useState("");
  const [twoFactorBusy, setTwoFactorBusy] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<PasswordFormValues>({ resolver: zodResolver(passwordSchema) });

  useEffect(() => {
    let cancelled = false;
    Promise.all([getSelf(), getSessions()])
      .then(([self, sessionRows]) => {
        if (cancelled) return;
        setPrivacy(self.privacy ?? {});
        setTwoFactorEnabled(self.twoFactorEnabled);
        setSessions(sessionRows);
      })
      .catch((err) => toastError(err, "Couldn't load security settings"))
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const onSubmitPassword = async (values: PasswordFormValues) => {
    try {
      await trpc.auth.changePassword.mutate({
        currentPassword: values.currentPassword,
        newPassword: values.newPassword,
      });
      toast.success("Password updated");
      reset();
    } catch (err) {
      toastError(err, "Couldn't change your password");
    }
  };

  const startTwoFactorSetup = async () => {
    setTwoFactorBusy(true);
    try {
      const { secret: newSecret, otpauthUrl } = await trpc.auth.generateTwoFactorSecret.mutate();
      setSecret(newSecret);
      const QRCode = await import("qrcode");
      setQrDataUrl(await QRCode.toDataURL(otpauthUrl));
    } catch (err) {
      toastError(err, "Couldn't start 2FA setup");
    } finally {
      setTwoFactorBusy(false);
    }
  };

  const verifyTwoFactorSetup = async () => {
    setTwoFactorBusy(true);
    try {
      await trpc.auth.verifyTwoFactorSetup.mutate({ code: twoFactorCode });
      setTwoFactorEnabled(true);
      setQrDataUrl(null);
      setSecret(null);
      setTwoFactorCode("");
      toast.success("Two-factor authentication enabled");
    } catch (err) {
      toastError(err, "Invalid verification code");
    } finally {
      setTwoFactorBusy(false);
    }
  };

  const disableTwoFactor = async () => {
    setTwoFactorBusy(true);
    try {
      await trpc.auth.disableTwoFactor.mutate({ code: twoFactorCode });
      setTwoFactorEnabled(false);
      setTwoFactorCode("");
      toast.success("Two-factor authentication disabled");
    } catch (err) {
      toastError(err, "Couldn't disable 2FA");
    } finally {
      setTwoFactorBusy(false);
    }
  };

  const revokeSession = async (sessionId: string) => {
    try {
      await trpc.auth.revokeSession.mutate({ sessionId });
      setSessions((prev) => prev.filter((s) => s.id !== sessionId));
      toast.success("Session revoked");
    } catch (err) {
      toastError(err, "Couldn't revoke that session");
    }
  };

  const handlePrivacyChange = async <K extends keyof UserPrivacySettings>(
    key: K,
    value: UserPrivacySettings[K],
  ) => {
    const previous = privacy;
    setPrivacy((prev) => ({ ...prev, [key]: value }));
    try {
      await updateUserPrivacy({ [key]: value } as Partial<UserPrivacySettings>);
      toast.success("Privacy settings saved");
    } catch (err) {
      toastError(err, "Couldn't save that setting");
      setPrivacy(previous);
    }
  };

  if (loading || !privacy) return <ProfileSkeleton />;

  return (
    <div className="space-y-6">
      <section>
        <div className="text-[13px] font-semibold mb-2">Change password</div>
        <form
          onSubmit={handleSubmit(onSubmitPassword)}
          className="rounded-lg border bg-card p-4 space-y-3"
        >
          <ProfileFormField label="Current password" error={errors.currentPassword?.message}>
            <input
              type="password"
              {...register("currentPassword")}
              className="w-full rounded-md border px-3 py-1.5 text-[13px] outline-none focus:border-primary"
            />
          </ProfileFormField>
          <ProfileFormField label="New password" error={errors.newPassword?.message}>
            <input
              type="password"
              {...register("newPassword")}
              className="w-full rounded-md border px-3 py-1.5 text-[13px] outline-none focus:border-primary"
            />
          </ProfileFormField>
          <ProfileFormField label="Confirm new password" error={errors.confirmPassword?.message}>
            <input
              type="password"
              {...register("confirmPassword")}
              className="w-full rounded-md border px-3 py-1.5 text-[13px] outline-none focus:border-primary"
            />
          </ProfileFormField>
          <div className="flex justify-end pt-1">
            <button
              type="submit"
              disabled={isSubmitting}
              className="rounded-md bg-primary text-white px-3 py-1.5 text-[12px] font-medium hover:bg-primary/90 disabled:opacity-60"
            >
              {isSubmitting ? "Updating…" : "Update password"}
            </button>
          </div>
        </form>
      </section>

      <section>
        <div className="text-[13px] font-semibold mb-2 flex items-center gap-1.5">
          <ShieldCheck className="h-3.5 w-3.5 text-text-3" /> Two-factor authentication
        </div>
        <div className="rounded-lg border bg-card p-4 space-y-3">
          {twoFactorEnabled ? (
            <>
              <div className="flex items-center gap-2">
                <span className="rounded-pill bg-success/10 text-success text-[10px] font-semibold px-2 py-0.5">
                  Enabled
                </span>
                <span className="text-[12px] text-text-3">
                  Your account is protected with an authenticator app.
                </span>
              </div>
              <div className="flex items-center gap-2">
                <input
                  value={twoFactorCode}
                  onChange={(e) => setTwoFactorCode(e.target.value)}
                  maxLength={6}
                  placeholder="6-digit code"
                  className="w-32 rounded-md border px-3 py-1.5 text-[13px] outline-none focus:border-primary"
                />
                <button
                  onClick={disableTwoFactor}
                  disabled={twoFactorBusy || twoFactorCode.length !== 6}
                  className="rounded-md border border-error/30 text-error px-3 py-1.5 text-[12px] font-medium hover:bg-error/5 disabled:opacity-50"
                >
                  Disable 2FA
                </button>
              </div>
            </>
          ) : qrDataUrl ? (
            <>
              <p className="text-[12px] text-text-3">
                Scan this QR code with your authenticator app, then enter the 6-digit code it shows.
              </p>
              <img src={qrDataUrl} alt="2FA QR code" className="h-40 w-40 rounded-md border" />
              {secret && (
                <div className="text-[11px] text-text-3">
                  Can't scan? <span className="font-mono text-text-2 select-all">{secret}</span>
                </div>
              )}
              <div className="flex items-center gap-2">
                <input
                  value={twoFactorCode}
                  onChange={(e) => setTwoFactorCode(e.target.value)}
                  maxLength={6}
                  placeholder="6-digit code"
                  className="w-32 rounded-md border px-3 py-1.5 text-[13px] outline-none focus:border-primary"
                />
                <button
                  onClick={verifyTwoFactorSetup}
                  disabled={twoFactorBusy || twoFactorCode.length !== 6}
                  className="rounded-md bg-primary text-white px-3 py-1.5 text-[12px] font-medium hover:bg-primary/90 disabled:opacity-50"
                >
                  Verify & enable
                </button>
              </div>
            </>
          ) : (
            <>
              <p className="text-[12px] text-text-3">
                Add an extra layer of security with a time-based one-time code.
              </p>
              <button
                onClick={startTwoFactorSetup}
                disabled={twoFactorBusy}
                className="rounded-md bg-primary text-white px-3 py-1.5 text-[12px] font-medium hover:bg-primary/90 disabled:opacity-60"
              >
                Enable 2FA
              </button>
            </>
          )}
        </div>
      </section>

      <section>
        <div className="text-[13px] font-semibold mb-2 flex items-center gap-1.5">
          <Laptop className="h-3.5 w-3.5 text-text-3" /> Active sessions
        </div>
        <div className="rounded-lg border bg-card overflow-hidden">
          {sessions.map((s, i) => (
            <div
              key={s.id}
              className={`flex items-center gap-3 px-4 py-2.5 ${i ? "border-t" : ""}`}
            >
              <Monitor className="h-4 w-4 text-text-3 shrink-0" />
              <div className="min-w-0 flex-1">
                <div className="text-[13px] font-medium truncate">
                  {s.deviceLabel || s.userAgent || "Unknown device"}
                  {s.current && (
                    <span className="ml-1.5 rounded-pill bg-primary-soft text-primary text-[9px] font-semibold px-1.5 py-0.5">
                      This device
                    </span>
                  )}
                </div>
                <div className="text-[11px] text-text-3">
                  {new Date(s.createdAt).toLocaleString()}
                </div>
              </div>
              {!s.current && (
                <button
                  onClick={() => revokeSession(s.id)}
                  className="rounded-md border border-error/30 text-error px-2 py-1 text-[11px] font-medium hover:bg-error/5"
                >
                  Revoke
                </button>
              )}
            </div>
          ))}
        </div>
      </section>

      <section>
        <div className="text-[13px] font-semibold mb-2">Privacy</div>
        <div className="rounded-lg border bg-card px-4">
          <SettingRow label="Profile visibility">
            <Select
              value={privacy.profileVisibility ?? "workspace"}
              options={["everyone", "workspace", "nobody"]}
              onChange={(v) =>
                handlePrivacyChange(
                  "profileVisibility",
                  v as UserPrivacySettings["profileVisibility"],
                )
              }
            />
          </SettingRow>
          <SettingRow label="Presence visibility">
            <Select
              value={privacy.presenceVisibility ?? "workspace"}
              options={["everyone", "workspace", "nobody"]}
              onChange={(v) =>
                handlePrivacyChange(
                  "presenceVisibility",
                  v as UserPrivacySettings["presenceVisibility"],
                )
              }
            />
          </SettingRow>
          <SettingRow label="Read receipts">
            <ToggleRow
              label="Enabled"
              checked={!!privacy.readReceiptsEnabled}
              onChange={(v) => handlePrivacyChange("readReceiptsEnabled", v)}
            />
          </SettingRow>
        </div>
      </section>
    </div>
  );
}
