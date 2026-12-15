import { z } from "zod";

export const signup = z.object({
  fullName: z.string().trim().min(3).max(120).regex(/^\S+\s+\S+/u)
    .refine((value) => !/[\r\n\t]/.test(value)),
  email: z.string().trim().max(254).pipe(z.email()),
  program: z.enum(["performance", "izlet"]),
  comment: z.string().trim().max(1500).default(""),
  // Spam trap. Never include it in the spreadsheet request.
  website: z.literal("").optional(),
});

type Input = z.output<typeof signup>;
type Request = { action: "availability" } | { action: "register"; entry: Input };
type Config = { url: string; secret: string; preview?: boolean };
const results = z.object({
  status: z.enum(["open", "full", "saved", "invalid", "unavailable"]),
});
export type Status = z.infer<typeof results>["status"];

export async function callSheet(request: Request, config: Config): Promise<Status> {
  const validUrl = config.preview
    ? config.url === "http://127.0.0.1:41740/"
    : /^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(config.url);
  if (!validUrl || config.secret.length < 32) return "unavailable";
  try {
    const response = await fetch(config.url, {
      method: "POST",
      cache: "no-store",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...request, secret: config.secret }),
      signal: AbortSignal.timeout(15000),
    });
    if (!response.ok) return "unavailable";
    const { status } = results.parse(await response.json());
    if (request.action === "register" && status === "open") return "unavailable";
    if (request.action === "availability" && status !== "open" && status !== "full") return "unavailable";
    return status;
  } catch {
    // A timeout may happen after a write. Retrying the same details is safe.
    return "unavailable";
  }
}
