import { randomUUID } from "node:crypto";
import { sendTransactionalEmailWithReceipt } from "@/lib/brevo/client";
import { siteConfig } from "@/lib/config";
import { escapeHtml } from "@/lib/utils";
import { z } from "zod";

export const signup = z.object({
  fullName: z.string().trim().min(3).max(120).regex(/^\S+\s+\S+/u)
    .refine((value) => !/[\r\n\t]/.test(value)),
  email: z.string().trim().max(254).pipe(z.email()),
  program: z.enum(["performance", "izlet"]),
  comment: z.string().trim().max(1500).default(""),
  // Spam trap.
  website: z.literal("").optional(),
});

type Input = z.output<typeof signup>;
export type Status = "saved" | "invalid" | "unavailable";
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
  try {
    await sendTransactionalEmailWithReceipt(notification(data, randomUUID()));
    return "saved";
  } catch {
    // Do not log personal details or provider errors containing form data.
    return "unavailable";
  }
}
