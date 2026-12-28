import Link from "next/link";
import { STATUS_LABEL, type Status } from "@/lib/status";

export function Title({ children, action }: { children: React.ReactNode; action?: React.ReactNode }) {
  return <div className="mb-6 flex flex-wrap items-center justify-between gap-3"><h1 className="text-2xl md:text-3xl">{children}</h1>{action}</div>;
}

const TONE: Record<Status, string> = {
  NEW: "bg-red text-white", CONFIRMED: "border-white", IN_PROGRESS: "border-[#e0a82e] text-[#f2c464]",
  COMPLETED: "border-[#3f8f5f] text-[#7fd3a0]", CANCELLED: "border-line text-silver line-through",
};

export function Badge({ status }: { status: Status }) {
  return <span className={`inline-block whitespace-nowrap rounded-sm border border-transparent px-2 py-0.5 text-xs font-bold ${TONE[status]}`}>{STATUS_LABEL[status]}</span>;
}

export function Field({ label, name, value, type = "text", ...rest }: { label: string; name: string; value?: string | number | null } & Omit<React.InputHTMLAttributes<HTMLInputElement>, "value">) {
  return <label className="field"><span>{label}</span><input className="input" name={name} type={type} defaultValue={value ?? ""} {...rest} /></label>;
}

export function Area({ label, name, value, ...rest }: { label: string; name: string; value?: string | null } & Omit<React.TextareaHTMLAttributes<HTMLTextAreaElement>, "value">) {
  return <label className="field"><span>{label}</span><textarea className="input" name={name} defaultValue={value ?? ""} {...rest} /></label>;
}

export function Check({ label, name, checked }: { label: string; name: string; checked?: boolean }) {
  return <label className="flex items-center gap-2 py-1"><input type="checkbox" name={name} defaultChecked={checked} className="h-5 w-5 accent-red" />{label}</label>;
}

export function Table({ head, children, empty }: { head: string[]; children: React.ReactNode; empty?: boolean }) {
  if (empty) return <p className="border border-line p-6 text-silver">Hozircha yozuv yo‘q.</p>;
  return (
    <div className="overflow-x-auto border border-line">
      <table className="w-full text-left text-sm [&_td]:border-t [&_td]:border-line [&_td]:px-3 [&_td]:py-3 [&_th]:bg-card [&_th]:px-3 [&_th]:py-2 [&_th]:font-semibold [&_th]:text-silver">
        <thead><tr>{head.map((h) => <th key={h}>{h}</th>)}</tr></thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  );
}

export function Pager({ page, pages, base }: { page: number; pages: number; base: Record<string, string> }) {
  if (pages <= 1) return null;
  const to = (p: number) => `?${new URLSearchParams({ ...base, page: String(p) })}`;
  return (
    <nav className="mt-4 flex items-center gap-3 text-sm">
      {page > 1 && <Link className="btn btn-line btn-sm" href={to(page - 1)}>Oldingi</Link>}
      <span className="text-silver">{page} / {pages}</span>
      {page < pages && <Link className="btn btn-line btn-sm" href={to(page + 1)}>Keyingi</Link>}
    </nav>
  );
}
