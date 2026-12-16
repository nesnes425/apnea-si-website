import { createHash } from "node:crypto";
import { BrevoRequestError, sendTransactionalEmailWithReceipt } from "@/lib/brevo/client";
import { siteConfig } from "@/lib/config";
import { supabase } from "@/lib/portal/http";
import { escapeHtml } from "@/lib/utils";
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
export type Status = "open" | "full" | "saved" | "invalid" | "unavailable";
type Result = { status: string; ticket?: string };

async function booking(operation: string, identity_hash?: string, chosen?: string, ticket?: string) {
  const key = process.env.PORTAL_SUPABASE_SERVICE_KEY;
  if (!key || !process.env.BREVO_API_KEY || !process.env.BREVO_FROM_NAME || !process.env.BREVO_FROM_EMAIL) {
    throw new Error("Missing Y-40 notification configuration");
  }
  return supabase<Result>("/rest/v1/rpc/y40_2027_mail", key, { operation, identity_hash, chosen, ticket });
}

export async function availability(): Promise<Status> {
  try {
    const { status } = await booking("availability");
    return status === "open" || status === "full" ? status : "unavailable";
  } catch {
    return "unavailable";
  }
}

function notification(data: Input, ticket: string) {
  const program = siteConfig.y40.options.find(o => o.id === data.program)!;
  const test = data.email.toLowerCase().endsWith("@example.invalid");
  const fields = [
    ["ID prijave", ticket],
    ["Čas prijave", new Date().toLocaleString("sl-SI", { timeZone: "Europe/Ljubljana" })],
    ["Ime in priimek", data.fullName],
    ["E-naslov", data.email],
    ["Program", program.label],
    ["Termin", program.when],
    ["Komentar", data.comment || "—"],
  ];
  return {
    to: { email: "info@apnea.si" },
    subject: test ? "TEST – Y-40" : "Y-40 2027 – prijava – " + program.label,
    replyTo: test ? undefined : { email: data.email },
    text: fields.map(([k, v]) => k + ": " + v).join("\n"),
    html: fields.map(([k, v]) => "<p><strong>" + k + ":</strong> " +
      escapeHtml(v).replace(/\r?\n/g, "<br>") + "</p>").join(""),
    idempotencyKey: ticket,
    tags: ["y40-2027"],
  };
}

export async function register(data: Input): Promise<Status> {
  if (data.email.toLowerCase().endsWith(".invalid") &&
      (data.email !== "test-y40-2027@example.invalid" || data.program !== "izlet" || data.fullName !== "Test Prijava")) return "invalid";
  const identity = [data.program, data.email, data.fullName].map(
    v => v.normalize("NFC").toLowerCase().replace(/\s+/g, " ").trim()
  );
  const hash = createHash("sha256").update(JSON.stringify(identity)).digest("hex");
  try {
    const { status, ticket } = await booking("reserve", hash, data.program);
    if (status === "full" || status === "saved") return status;
    if (status !== "send" || !ticket) return "unavailable";
    try {
      await sendTransactionalEmailWithReceipt(notification(data, ticket));
    } catch (e) {
      // A timeout can follow acceptance. Keep the reservation and reuse its key.
      if (e instanceof BrevoRequestError && e.providerCode === "duplicate_parameter") return "unavailable";
      if (e instanceof BrevoRequestError && [400, 401, 403, 422, 429].includes(e.status)) {
        await booking("rejected", hash, data.program, ticket);
      }
      return "unavailable";
    }
    const result = await booking("sent", hash, data.program, ticket);
    return result.status === "saved" ? "saved" : "unavailable";
  } catch {
    return "unavailable";
  }
}
