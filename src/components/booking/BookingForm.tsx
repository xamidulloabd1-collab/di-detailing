"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { motion } from "framer-motion";
import { z } from "zod";
import { bookingSchema } from "@/lib/validation/booking";
import { uz } from "@/lib/i18n/uz";

const formSchema = bookingSchema.omit({ idempotencyKey: true });
type Values = z.input<typeof formSchema>;

// crypto.randomUUID needs a secure context; getRandomValues also works over plain http.
function uuid() {
  const b = crypto.getRandomValues(new Uint8Array(16));
  b[6] = (b[6]! & 0x0f) | 0x40;
  b[8] = (b[8]! & 0x3f) | 0x80;
  const h = [...b].map((x) => x.toString(16).padStart(2, "0")).join("");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}

export function BookingForm({ services, selected }: { services: { id: string; title: string }[]; selected?: string }) {
  const [done, setDone] = useState<{ orderNumber: number | null } | null>(null);
  const [failure, setFailure] = useState<string | null>(null);
  // Stays the same across retries of one order, so a retry can never create a second one.
  const key = useRef("");
  const result = useRef<HTMLDivElement>(null);
  const { register, handleSubmit, reset, setError, formState: { errors, isSubmitting } } = useForm<Values>({
    resolver: zodResolver(formSchema),
    defaultValues: { customerName: "", customerPhone: "+998 ", serviceId: selected ?? "", message: "", website: "" },
  });
  useEffect(() => { if (done) result.current?.focus(); }, [done]);

  const submit = handleSubmit(async (values) => {
    setFailure(null);
    key.current ||= uuid();
    try {
      const res = await fetch("/api/bookings", {
        method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ ...values, idempotencyKey: key.current }),
        signal: AbortSignal.timeout(20000),
      });
      const data = await res.json();
      if (data.ok) return setDone({ orderNumber: data.orderNumber });
      for (const [field, message] of Object.entries(data.fields ?? {})) setError(field as keyof Values, { message: String(message) });
      setFailure(data.error ?? uz.form.error);
    } catch {
      setFailure(uz.form.error);
    }
  });

  if (done) {
    return (
      <motion.div ref={result} tabIndex={-1} role="status" initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} className="bg-card p-8 outline-none">
        <p className="h3 font-bold [font-stretch:122%]">{uz.form.success}</p>
        {done.orderNumber && <p className="mt-4 text-silver">{uz.form.number}: <strong className="text-white">#{done.orderNumber}</strong></p>}
        <button type="button" className="btn btn-line mt-6" onClick={() => { key.current = ""; reset(); setDone(null); }}>{uz.form.again}</button>
      </motion.div>
    );
  }

  const a11y = (name: keyof Values) => ({ "aria-invalid": !!errors[name], "aria-describedby": errors[name] ? `${name}-error` : undefined });
  const err = (name: keyof Values) => errors[name] && <span id={`${name}-error`} className="error block !mb-0 !font-normal">{errors[name]!.message}</span>;

  return (
    <form onSubmit={submit} noValidate className="space-y-5">
      <label className="field">
        <span>{uz.form.name}</span>
        <input className="input" autoComplete="name" maxLength={80} {...register("customerName")} {...a11y("customerName")} />
        {err("customerName")}
      </label>
      <label className="field">
        <span>{uz.form.phone}</span>
        <input className="input" type="tel" inputMode="tel" autoComplete="tel" maxLength={30} {...register("customerPhone")} {...a11y("customerPhone")} />
        {err("customerPhone")}
      </label>
      <label className="field">
        <span>{uz.form.service}</span>
        <select className="input" {...register("serviceId")} {...a11y("serviceId")}>
          <option value="">{uz.form.choose}</option>
          {services.map((s) => <option key={s.id} value={s.id}>{s.title}</option>)}
        </select>
        {err("serviceId")}
      </label>
      <label className="field">
        <span>{uz.form.message}</span>
        <textarea className="input" maxLength={1000} placeholder={uz.form.messageHint} {...register("message")} {...a11y("message")} />
        {err("message")}
      </label>
      <div className="absolute -left-[9999px]" aria-hidden="true">
        <label>Website<input tabIndex={-1} autoComplete="off" {...register("website")} /></label>
      </div>
      {failure && <p role="alert" className="border border-red bg-red/10 p-3 text-sm">{failure}</p>}
      <button type="submit" className="btn btn-red w-full" disabled={isSubmitting}>{isSubmitting ? uz.form.sending : uz.form.submit}</button>
      <p className="text-sm text-silver">{uz.form.consent} <Link href="/privacy" className="link">{uz.form.consentLink}</Link> {uz.form.consentEnd}</p>
    </form>
  );
}
