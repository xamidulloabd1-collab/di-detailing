import path from "node:path";

export const uploadDir = () => path.resolve(/* turbopackIgnore: true */ process.env.UPLOAD_DIR ?? "./storage/uploads");
export const UPLOAD_NAME = /^[a-f0-9-]{36}\.(webp|mp4|webm)$/;
export const UPLOAD_TYPES: Record<string, string> = { webp: "image/webp", mp4: "video/mp4", webm: "video/webm" };
