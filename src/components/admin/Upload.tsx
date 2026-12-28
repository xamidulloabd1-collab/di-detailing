"use client";
import { useState } from "react";

export function Upload({ name, label, kind = "image", initial }: { name: string; label: string; kind?: "image" | "video"; initial?: string | null }) {
  const [url, setUrl] = useState(initial ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function upload(file: File) {
    setBusy(true); setError("");
    const body = new FormData();
    body.set("file", file);
    body.set("kind", kind);
    try {
      const res = await fetch("/api/admin/upload", { method: "POST", body });
      const data = await res.json();
      if (res.ok) setUrl(data.url); else setError(data.error);
    } catch {
      setError("Yuklanmadi. Internetni tekshiring.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="field">
      <span>{label}</span>
      <input type="hidden" name={name} value={url} />
      <div className="flex flex-wrap items-center gap-3">
        {url && (kind === "image"
          // eslint-disable-next-line @next/next/no-img-element
          ? <img src={url} alt="" className="h-24 w-20 object-cover" />
          : <video src={url} muted playsInline controls className="h-32 w-24 bg-black object-cover" />)}
        <input type="file" aria-label={label} disabled={busy} className="max-w-full text-sm"
          accept={kind === "image" ? "image/jpeg,image/png,image/webp" : "video/mp4,video/webm"}
          onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])} />
        {url && <button type="button" className="btn btn-line btn-sm" onClick={() => setUrl("")}>Olib tashlash</button>}
      </div>
      {busy && <p className="text-sm text-silver" role="status">Yuklanmoqda…</p>}
      {error && <p className="error" role="alert">{error}</p>}
    </div>
  );
}
