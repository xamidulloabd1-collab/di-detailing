import { z } from "zod";
import { uz } from "@/lib/i18n/uz";
import { normalizeUzPhone } from "@/lib/phone";

export const bookingSchema = z.object({
  customerName: z.string().trim().min(2, uz.errors.name).max(80, uz.errors.nameLong),
  customerPhone: z.string().trim().max(30, uz.errors.phone)
    .refine((v) => normalizeUzPhone(v) !== null, uz.errors.phone),
  serviceId: z.string().min(1, uz.errors.service).max(40, uz.errors.service),
  message: z.string().trim().max(1000, uz.errors.message).optional(),
  idempotencyKey: z.uuid(),
  website: z.string().max(200).optional(), // honeypot: people never see this field
});

export type BookingInput = z.infer<typeof bookingSchema>;
