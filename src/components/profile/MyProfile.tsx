// My Profile screen (Phase 6 task 1) — avatar upload, editable profile
// fields via react-hook-form + zod, persisted through members.me /
// members.updateProfile / POST /members/avatar (see backend/src/modules/
// members). Opened from ProfileMenu as a full-screen overlay.
import { useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Camera } from "lucide-react";
import { apiRequest, getSelf, updateProfile, type SelfRecord } from "@/lib/api";
import { toast } from "@/lib/toast";
import { toastError } from "@/lib/trpc-errors";
import { ProfileSkeleton } from "@/components/ui/LoadingSkeleton";
import { ProfileFormField } from "@/components/profile/ProfileFormControls";

const profileSchema = z.object({
  name: z.string().min(1, "Name is required"),
  bio: z.string().max(280, "Keep it under 280 characters"),
  phone: z.string(),
  timezone: z.string(),
  language: z.string(),
});
type ProfileFormValues = z.infer<typeof profileSchema>;

export function MyProfile() {
  const [self, setSelf] = useState<SelfRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ProfileFormValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: { name: "", bio: "", phone: "", timezone: "", language: "" },
  });

  useEffect(() => {
    let cancelled = false;
    getSelf()
      .then((data) => {
        if (cancelled) return;
        setSelf(data);
        reset({
          name: data.name,
          bio: data.bio ?? "",
          phone: data.phone ?? "",
          timezone: data.timezone ?? "",
          language: data.language ?? "",
        });
      })
      .catch((err) => toastError(err, "Couldn't load your profile"))
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [reset]);

  const onSubmit = async (values: ProfileFormValues) => {
    try {
      const updated = await updateProfile({
        name: values.name,
        bio: values.bio || undefined,
        phone: values.phone || undefined,
        timezone: values.timezone || undefined,
        language: values.language || undefined,
      });
      setSelf(updated);
      toast.success("Profile updated");
    } catch (err) {
      toastError(err, "Couldn't save your profile");
    }
  };

  const handleAvatarSelect = async (file: File | undefined) => {
    if (!file) return;
    setUploading(true);
    try {
      const form = new FormData();
      form.append("file", file);
      const result = await apiRequest<{ id: string; avatarUrl: string }>("/members/avatar", {
        method: "POST",
        body: form,
      });
      if ("error" in result) throw new Error(result.error);
      setSelf((prev) => (prev ? { ...prev, avatarUrl: result.data.avatarUrl } : prev));
      toast.success("Avatar updated");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Avatar upload failed");
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  if (loading) return <ProfileSkeleton />;

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          disabled={uploading}
          className="group relative h-16 w-16 shrink-0 rounded-full overflow-hidden disabled:opacity-70"
          aria-label="Change avatar"
        >
          {self?.avatarUrl ? (
            <img src={self.avatarUrl} alt="" className="h-full w-full object-cover" />
          ) : (
            <div
              className="grid h-full w-full place-items-center text-white text-lg font-semibold"
              style={{ backgroundColor: self?.color ?? "#1558D0" }}
            >
              {self?.initials}
            </div>
          )}
          <div className="absolute inset-0 grid place-items-center bg-black/0 group-hover:bg-black/40 transition">
            <Camera className="h-4 w-4 text-white opacity-0 group-hover:opacity-100 transition" />
          </div>
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => handleAvatarSelect(e.target.files?.[0])}
        />
        <div>
          <div className="text-[14px] font-semibold">{self?.name}</div>
          <div className="text-[12px] text-text-3">{self?.email}</div>
        </div>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <ProfileFormField label="Name" error={errors.name?.message}>
          <input
            {...register("name")}
            className="w-full rounded-md border px-3 py-1.5 text-[13px] outline-none focus:border-primary"
          />
        </ProfileFormField>
        <ProfileFormField label="Bio" error={errors.bio?.message}>
          <textarea
            {...register("bio")}
            rows={3}
            placeholder="Tell your team a bit about yourself"
            className="w-full rounded-md border px-3 py-1.5 text-[13px] outline-none focus:border-primary resize-none"
          />
        </ProfileFormField>
        <ProfileFormField label="Phone" error={errors.phone?.message}>
          <input
            {...register("phone")}
            placeholder="+1 555 000 0000"
            className="w-full rounded-md border px-3 py-1.5 text-[13px] outline-none focus:border-primary"
          />
        </ProfileFormField>
        <div className="grid grid-cols-2 gap-4">
          <ProfileFormField label="Timezone" error={errors.timezone?.message}>
            <input
              {...register("timezone")}
              placeholder="America/New_York"
              className="w-full rounded-md border px-3 py-1.5 text-[13px] outline-none focus:border-primary"
            />
          </ProfileFormField>
          <ProfileFormField label="Language" error={errors.language?.message}>
            <input
              {...register("language")}
              placeholder="en"
              className="w-full rounded-md border px-3 py-1.5 text-[13px] outline-none focus:border-primary"
            />
          </ProfileFormField>
        </div>

        <div className="flex justify-end pt-2">
          <button
            type="submit"
            disabled={isSubmitting}
            className="rounded-md bg-primary text-white px-3 py-1.5 text-[12px] font-medium hover:bg-primary/90 disabled:opacity-60"
          >
            {isSubmitting ? "Saving…" : "Save changes"}
          </button>
        </div>
      </form>
    </div>
  );
}
