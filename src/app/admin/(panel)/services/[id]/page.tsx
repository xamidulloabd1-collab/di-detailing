import { notFound } from "next/navigation";
import { ActionForm } from "@/components/admin/ActionForm";
import { ServiceForm } from "@/components/admin/ServiceForm";
import { Title } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { deleteService } from "@/server/admin/actions";

export default async function EditService({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const service = id === "new" ? undefined : await db.service.findUnique({ where: { id } });
  if (service === null) notFound();
  return (
    <>
      <Title>{service ? service.title : "Yangi xizmat"}</Title>
      <ServiceForm key={service?.id ?? "new"} service={service} />
      {service && (
        <ActionForm action={deleteService} submit="Xizmatni o‘chirish" submitClass="btn btn-line btn-sm" confirm="Xizmat o‘chirilsinmi?" className="mt-10">
          <input type="hidden" name="id" value={service.id} />
        </ActionForm>
      )}
    </>
  );
}
