export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { startRetryWorker } = await import("./server/worker");
  startRetryWorker();
}
