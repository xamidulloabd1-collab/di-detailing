import { ActionForm } from "./ActionForm";
import { Upload } from "./Upload";
import { Area, Check, Field } from "./ui";
import { saveService } from "@/server/admin/actions";
import type { Scalars } from "@prisma/orm-postgres/components/runtime";
import type { Models } from "@/prisma/contract";
type Service = Scalars<Models.public_Service>;

export function ServiceForm({ service: s }: { service?: Service }) {
  return (
    <ActionForm action={saveService} submit={s ? "Saqlash" : "Xizmat qo‘shish"} className="max-w-2xl space-y-4">
      {s && <input type="hidden" name="id" value={s.id} />}
      <Field label="Nomi" name="title" value={s?.title} required />
      <Field label="Inglizcha nomi" name="titleEn" value={s?.titleEn} required />
      <Field label="Sahifa manzili (slug)" name="slug" value={s?.slug} required />
      <Field label="Qisqa tavsif" name="shortDescription" value={s?.shortDescription} required maxLength={200} />
      <Area label="To‘liq tavsif" name="description" value={s?.description} required maxLength={3000} />
      <Area label="Afzalliklar (har biri alohida qatorda)" name="benefits" value={(s?.benefits ?? []).filter((b): b is string => b !== null).join("\n")} />
      <Field label="Narx, so‘m (bo‘sh qolsa “bog‘laning” deb ko‘rsatiladi)" name="price" value={s?.price} inputMode="numeric" />
      <Check label="Narx “…dan boshlab” ko‘rinishida" name="priceFrom" checked={s?.priceFrom} />
      <Upload label="Xizmat surati" name="imageUrl" initial={s?.imageUrl} />
      <Field label="Tartib raqami" name="sortOrder" type="number" min={0} value={s?.sortOrder ?? 10} />
      <Check label="Saytda faol" name="isActive" checked={s?.isActive ?? true} />
    </ActionForm>
  );
}
