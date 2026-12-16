import { createHash } from "node:crypto";
import { siteConfig } from "@/lib/config";
import { mod97, validIban } from "@/lib/tuition/bank-model";
import { iso88592 } from "@/lib/tuition/upn-qr";

const options = {
  performance: { date: "7-8.2.2027", cents: 37500, label: "Performance delavnico" },
  izlet: { date: "8.2.2027", cents: 12000, label: "enodnevni izlet" },
};
export type Program = keyof typeof options;
const money = (cents: number) => (cents / 100).toFixed(2).replace(".00","").replace(".",",") + " EUR";

export function payment(program: Program, ticket: string) {
  const { date, cents, label } = options[program];
  const bank = siteConfig.tuitionBank;
  if (!validIban(bank.iban)) throw Error("Invalid club IBAN");
  const code = "Y40" + createHash("sha256").update(ticket).digest("hex").slice(0,16).toUpperCase();
  const reference = "RF" + String(98 - mod97(code + "RF00")).padStart(2,"0") + code;
  const item = "Vadnina za globinski trening " + date;
  return { bank, reference, item, label, cents, full: money(cents), half: money(cents / 2) };
}
export type Payment = ReturnType<typeof payment>;

export function payload(p: Payment, payer: string) {
  const { bank, reference, cents, item } = p;
  const name = payer.normalize("NFC").replace(/[’‘]/g,"'").replace(/\s+/gu," ").trim();
  if (!name || name.length > 33 || /[\u0000-\u001f\u007f-\u009f]/.test(name)) throw Error("Check payer name");
  // No payer address collected. No pre-filled execution date: the deposit is due now.
  const fields = ["UPNQR","","","","",name,"","",String(cents).padStart(11,"0"),"","",
    bank.purposeCode,item,"",bank.iban,reference,bank.name,bank.address,bank.city];
  const prefix = fields.join("\n") + "\n";
  const length = iso88592(prefix).length;
  if (length + 4 > 411) throw Error("UPN QR too long");
  return prefix + String(length).padStart(3,"0") + "\n";
}
