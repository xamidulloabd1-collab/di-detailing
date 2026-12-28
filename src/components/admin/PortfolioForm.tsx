"use client";
import { useState } from "react";
import { ActionForm } from "./ActionForm";
import { Upload } from "./Upload";
import { Area, Check, Field } from "./ui";
import { savePortfolio } from "@/server/admin/actions";
import type { Scalars } from "@prisma/orm-postgres/components/runtime";
import type { Models } from "@/prisma/contract";
type PortfolioItem = Scalars<Models.public_PortfolioItem>;

export function PortfolioForm({ item: p, categories }: { item?: PortfolioItem; categories: { id: string; name: string }[] }) {
  const [type, setType] = useState<string>(p?.type ?? "IMAGE");
  return (
    <ActionForm action={savePortfolio} submit={p ? "Saqlash" : "Qo‘shish"} className="max-w-2xl space-y-4">
      {p && <input type="hidden" name="id" value={p.id} />}
      <label className="field"><span>Turi</span>
        <select className="input" name="type" value={type} onChange={(e) => setType(e.target.value)}>
          <option value="IMAGE">Surat</option><option value="VIDEO">Video</option><option value="BEFORE_AFTER">Oldin / keyin</option>
        </select>
      </label>
      <Field label="Sarlavha" name="title" value={p?.title} required maxLength={140} />
      <Area label="Tavsif" name="description" value={p?.description} maxLength={1000} />
      <label className="field"><span>Kategoriya</span>
        <select className="input" name="categoryId" defaultValue={p?.categoryId ?? ""}>
          <option value="">Kategoriyasiz</option>
          {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </label>
      {type === "IMAGE" && <Upload key="img" label="Surat" name="mediaUrl" initial={p?.type === "IMAGE" ? p.mediaUrl : ""} />}
      {type === "VIDEO" && (
        <>
          <Upload key="vid" kind="video" label="Video (MP4 yoki WEBM, 100 MB gacha)" name="mediaUrl" initial={p?.type === "VIDEO" ? p.mediaUrl : ""} />
          <Upload label="Video muqovasi (ixtiyoriy)" name="posterUrl" initial={p?.posterUrl} />
        </>
      )}
      {type === "BEFORE_AFTER" && (
        <>
          <Upload label="Oldin" name="beforeUrl" initial={p?.beforeUrl} />
          <Upload label="Keyin" name="afterUrl" initial={p?.afterUrl} />
          <p className="text-sm text-silver">Eng yaxshi natija uchun ikkala suratni bir xil joydan, bir xil o‘lchamda oling.</p>
        </>
      )}
      <Field label="Tartib raqami" name="sortOrder" type="number" min={0} value={p?.sortOrder ?? 0} />
      <Check label="Bosh sahifada ko‘rsatilsin" name="isFeatured" checked={p?.isFeatured} />
      <Check label="Saytda e’lon qilingan" name="isPublished" checked={p?.isPublished ?? true} />
    </ActionForm>
  );
}
