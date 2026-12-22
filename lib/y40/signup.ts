import { randomUUID } from "node:crypto";
import { sendTransactionalEmailWithReceipt } from "@/lib/brevo/client";
import { siteConfig } from "@/lib/config";
import { escapeHtml } from "@/lib/utils";
import { readEnv } from "@/lib/env";
import { supabase } from "@/lib/portal/http";
import { payment } from "./payment";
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
export type Status = "saved" | "manual" | "waiting" | "review" | "invalid" | "unavailable";

async function performanceMode() {
  // One atomic increment per accepted registration, including concurrent submissions.
  const position = await supabase<number>(
    "/rest/v1/rpc/y40_performance_2027_next",
    readEnv("PORTAL_SUPABASE_SERVICE_KEY"),
    {},
  );
  if (!Number.isSafeInteger(position) || position < 1) throw Error("Unknown Y-40 position");
  return position > siteConfig.y40.performanceUpnLimit ? "waiting" : "standard";
}

function notification(data: Input, ticket: string) {
  const program = siteConfig.y40.options.find(o => o.id === data.program)!;
  const test = data.email.toLowerCase().endsWith("@example.invalid");
  const p = payment(data.program,ticket);
  const fields = [
    ["ID prijave", ticket],
    ["Čas prijave", new Date().toLocaleString("sl-SI", { timeZone: "Europe/Ljubljana" })],
    ["Ime in priimek", data.fullName],
    ["E-naslov", data.email],
    ["Program", program.label],
    ["Termin", program.when],
    ["Artikel", p.item], ["Prijavnina", p.full], ["Akontacija", p.half],
    ["Sklic", p.reference], ["Komentar", data.comment || "–"],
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
  const ticket = randomUUID();
  try {
    await sendTransactionalEmailWithReceipt(notification(data, ticket));
  } catch {
    // Do not log personal details or provider errors containing form data.
    return "unavailable";
  }
  if (data.email.toLowerCase().endsWith("@example.invalid")) return "saved";
  // The registration is already recorded in the club inbox. Never request a duplicate.
  let mode: "standard" | "waiting" | "unknown" = "unknown";
  try {
    mode = data.program === "performance" ? await performanceMode() : "standard";
    const { reply } = await import("./reply");
    const email = await reply(data, payment(data.program, ticket), randomUUID(), mode);
    await sendTransactionalEmailWithReceipt(email);
    return mode === "waiting" ? "waiting" : "saved";
  } catch {
    const alert = notification(data, ticket);
    try {
      await sendTransactionalEmailWithReceipt({
        ...alert,
        subject: mode === "unknown" ? "Y-40 – preverite število prijav na Performance in odgovorite ročno"
          : mode === "waiting" ? "Y-40 – preverite dostavo obvestila o čakanju brez UPN"
          : "Y-40 – preverite dostavo UPN za obstoječo prijavo",
        idempotencyKey:randomUUID(),tags:["y40-2027-review"],
      });
    } catch { console.warn("Y-40: review email delivery for registration", ticket); }
    return mode === "standard" ? "manual" : "review";
  }
}
