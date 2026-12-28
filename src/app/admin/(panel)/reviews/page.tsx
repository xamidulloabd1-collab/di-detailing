import { ActionForm } from "@/components/admin/ActionForm";
import { Area, Check, Field, Title } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { deleteReview, saveReview } from "@/server/admin/actions";
import type { Models } from "@/prisma/contract";

type Review = Models.public_Review;

function ReviewForm({ r }: { r?: Review }) {
  return (
    <ActionForm action={saveReview} submit={r ? "Saqlash" : "Sharh qo‘shish"} className="space-y-3">
      {r && <input type="hidden" name="id" value={r.id} />}
      <Field label="Mijoz ismi" name="authorName" value={r?.authorName} required />
      <Area label="Sharh matni" name="body" value={r?.body} required maxLength={1000} />
      <label className="field"><span>Baho (mijoz bergan bo‘lsa)</span>
        <select className="input" name="rating" defaultValue={r?.rating ?? ""}>
          <option value="">Bahosiz</option>{[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n}</option>)}
        </select>
      </label>
      <Field label="Manba (masalan: Instagram izohi)" name="source" value={r?.source} />
      <Check label="Tasdiqlangan — saytda ko‘rsatilsin" name="isApproved" checked={r?.isApproved} />
    </ActionForm>
  );
}

export default async function Reviews() {
  await requireAdmin();
  const reviews = await db.orm.public.Review.orderBy((r) => r.createdAt.desc()).limit(100).all();
  return (
    <>
      <Title>Sharhlar</Title>
      <p className="mb-6 max-w-xl text-silver">Faqat haqiqiy mijozlarning fikrlarini kiriting.</p>
      <div className="max-w-2xl space-y-4">
        <details className="border border-line p-4" open={!reviews.length}><summary className="cursor-pointer font-bold">Yangi sharh</summary><div className="mt-4"><ReviewForm key={reviews.length} /></div></details>
        {reviews.map((r) => (
          <details key={r.id} className="border border-line p-4">
            <summary className="cursor-pointer">{r.authorName} <span className="text-silver">— {r.isApproved ? "saytda" : "kutilmoqda"}</span></summary>
            <div className="mt-4 space-y-4">
              <ReviewForm r={r} />
              <ActionForm action={deleteReview} submit="O‘chirish" submitClass="btn btn-line btn-sm" confirm="Sharh o‘chirilsinmi?"><input type="hidden" name="id" value={r.id} /></ActionForm>
            </div>
          </details>
        ))}
      </div>
    </>
  );
}
