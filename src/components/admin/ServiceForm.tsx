import { ActionForm } from "./ActionForm";
import { Upload } from "./Upload";
import { Area, Check, Field } from "./ui";
import { saveService } from "@/server/admin/actions";
import type { Service } from "@/generated/prisma/client";

export function ServiceForm({ service: s }: { service?: Service }) {
  return (
    <ActionForm action={saveService} submit={s ? "Saqlash" : "Xizmat qo‘shish"} className="max-w-2xl space-y-4">
      {s && <input type="hidden" name="id" value={s.id} />}
      <Field label="Nomi" name="title" value={s?.title} required />
      <Field label="Inglizcha nomi" name="titleEn" value={s?.titleEn} required />
      <Field label="Sahifa manzili (slug)" name="slug" value={s?.slug} required />
      <Field label="Qisqa tavsif" name="shortDescription" value={s?.shortDescription} required maxLength={200} />
      <Area label="To‘liq tavsif" name="description" value={s?.description} required maxLength={3000} />
      <Area label="Afzalliklar (har biri alohida qatorda)" name="benefits" value={s?.benefits.join("\n")} />

      <fieldset className="space-y-3 border border-line p-4">
        <legend className="px-1 text-sm font-semibold">Narxlar</legend>
        <label className="field">
          <span>Valyuta</span>
          <select className="input" name="currency" defaultValue={s?.currency ?? "UZS"}>
            <option value="UZS">UZS (so‘m)</option>
            <option value="USD">USD ($)</option>
          </select>
        </label>
        <p className="text-xs text-silver">USD va UZS alohida saqlanadi — avtomatik konvertatsiya yo‘q.</p>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Yengil avto — min" name="priceLightMin" value={s?.priceLightMin} inputMode="numeric" />
          <Field label="Yengil avto — max" name="priceLightMax" value={s?.priceLightMax} inputMode="numeric" />
          <Field label="Katta avto — min" name="priceLargeMin" value={s?.priceLargeMin} inputMode="numeric" />
          <Field label="Katta avto — max" name="priceLargeMax" value={s?.priceLargeMax} inputMode="numeric" />
        </div>
        <Field label="Eski bitta narx (ixtiyoriy)" name="price" value={s?.price} inputMode="numeric" />
        <Check label="Narx “…dan boshlab” ko‘rinishida" name="priceFrom" checked={s?.priceFrom} />
        <Check label="Narx o‘rniga “bog‘laning” deb ko‘rsatish" name="contactForPrice" checked={s?.contactForPrice} />
      </fieldset>

      <Upload label="Xizmat surati" name="imageUrl" initial={s?.imageUrl} />
      <Field label="Tartib raqami" name="sortOrder" type="number" min={0} value={s?.sortOrder ?? 10} />
      <Check label="Saytda faol" name="isActive" checked={s?.isActive ?? true} />
    </ActionForm>
  );
}
