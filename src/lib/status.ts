export const ORDER_STATUSES = ["NEW", "CONFIRMED", "IN_PROGRESS", "COMPLETED", "CANCELLED"] as const;
export type Status = (typeof ORDER_STATUSES)[number];

export const STATUS_LABEL: Record<Status, string> = {
  NEW: "Yangi",
  CONFIRMED: "Tasdiqlangan",
  IN_PROGRESS: "Jarayonda",
  COMPLETED: "Yakunlangan",
  CANCELLED: "Bekor qilingan",
};

export const isStatus = (v: unknown): v is Status => ORDER_STATUSES.includes(v as Status);
