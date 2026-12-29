export async function rpc<T>(
  op: string,
  loc = "",
  arg = "",
  detail = "",
  payload: Record<string, unknown> = {},
): Promise<T> {
  const res = await fetch("/api/counter", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ op, loc, arg, detail, payload }),
    signal: AbortSignal.timeout(15000),
  });
  let data: { error?: string; incident?: string } = {};
  try {
    data = await res.json();
  } catch {}
  if (!res.ok)
    throw Error(
      (data.error || "unavailable") + " · " + (data.incident || "RL-NET"),
    );
  return data as T;
}

export function rpcCode(error: unknown) {
  const message = error instanceof Error ? error.message : "";
  return message.split(" · ")[0] || "unavailable";
}
