import { ActionForm } from "@/components/admin/ActionForm";
import { Upload } from "@/components/admin/Upload";
import { Area, Field, Title } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/auth";
import { changePassword, saveSettings } from "@/server/admin/actions";
import { getSettings } from "@/server/settings";

export default async function Settings() {
  await requireAdmin();
  const s = await getSettings();
  return (
    <>
      <Title>Sozlamalar</Title>
      <ActionForm action={saveSettings} submit="Saqlash" className="max-w-2xl space-y-4">
        <Field label="Biznes nomi" name="businessName" value={s.businessName} required />
        <Field label="Telefon" name="phone" value={s.phone} required />
        <Field label="Instagram havolasi" name="instagramUrl" value={s.instagramUrl} required />
        <Field label="Telegram havolasi" name="telegramUrl" value={s.telegramUrl} required />
        <Field label="Manzil" name="address" value={s.address} required />
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Kenglik (latitude)" name="latitude" value={s.latitude} inputMode="decimal" />
          <Field label="Uzunlik (longitude)" name="longitude" value={s.longitude} inputMode="decimal" />
        </div>
        <Area label="Biznes tavsifi" name="description" value={s.description} required maxLength={500} />
        <Field label="Facebook havolasi" name="facebookUrl" value={s.facebookUrl} />
        <Field label="YouTube havolasi" name="youtubeUrl" value={s.youtubeUrl} />
        <Field label="TikTok havolasi" name="tiktokUrl" value={s.tiktokUrl} />
        <Upload kind="video" label="Bosh sahifa videosi" name="heroVideoUrl" initial={s.heroVideoUrl} />
        <Upload label="Bosh sahifa surati (video yuklanguncha)" name="heroImageUrl" initial={s.heroImageUrl} />
      </ActionForm>
      <h2 className="mb-4 mt-12 text-xl">Parolni o‘zgartirish</h2>
      <ActionForm action={changePassword} submit="Parolni o‘zgartirish" className="max-w-sm space-y-4">
        <Field label="Joriy parol" name="current" type="password" autoComplete="current-password" required />
        <Field label="Yangi parol (kamida 12 belgi)" name="next" type="password" autoComplete="new-password" minLength={12} required />
      </ActionForm>
    </>
  );
}
