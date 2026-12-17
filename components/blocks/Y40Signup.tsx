"use client";

import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { siteConfig } from "@/lib/config";
import type { Status } from "@/lib/y40/signup";
import { submitY40 } from "@/lib/y40/actions";

const { y40, email } = siteConfig;

export function Y40Signup({ preview, children }: { preview: boolean; children: ReactNode }) {
  const [fields, setFields] = useState({ fullName: "", email: "", comment: "" });
  const [activeForm, setActiveForm] = useState(y40.anchor + "-form");
  const [selected, setSelected] = useState("");
  const [sending, setSending] = useState(false);
  const [saved, setSaved] = useState<Exclude<Status, "invalid" | "unavailable">>();
  const [error, setError] = useState("");
  const message = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    if (error || saved) message.current?.focus();
  }, [error, saved]);

  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending || !selected) return;
    setActiveForm(event.currentTarget.id);
    const data = new FormData(event.currentTarget);
    setSending(true);
    setError("");
    try {
      const status = await submitY40(data);
      if (status === "saved" || status === "manual" || status === "waiting" || status === "review") {
        setSaved(status);
      } else if (status === "invalid") {
        setError("Vpišite ime in priimek, preverite e-naslov in izberite program.");
      } else {
        setError("Prijave nismo mogli potrditi. Poskusite znova z istimi podatki ali nam pišite.");
      }
    } catch {
      setError("Povezava se je prekinila. Ponovite prijavo z istimi podatki ali nam pišite.");
    } finally {
      setSending(false);
    }
  }

  // Both positions share one draft and submission.
  function renderSignup(anchor: string) {
    return (
      <section id={anchor} aria-labelledby={anchor + "-title"} className="my-10 scroll-mt-24 border border-border-custom bg-surface p-5 sm:p-8">
        <h2 id={anchor + "-title"} className="mb-4 text-2xl font-semibold">Prijava na Y-40</h2>
        {preview && (
          <p className="mb-4 text-sm text-navy">Predogled brez prave prijave. Uporabite izmišljene podatke in e-naslov s končnico @example.invalid.</p>
        )}
        {saved ? (
          <p ref={activeForm === anchor + "-form" ? message : null} role="status" tabIndex={-1} className="text-navy">
            {preview ? "Preizkus je uspel. Prijava ni bila poslana." :
              saved === "waiting" ? "Hvala za prijavo na Performance delavnico! Za vsa mesta smo že prejeli prijave, vendar še niso vse potrjene. Čim prej vam sporočimo, ali se nam lahko pridružite. Za zdaj vam ni treba ničesar plačati." :
              saved === "review" ? "Prijavo smo prejeli. O možnosti udeležbe vas bomo obvestili po e-pošti. Prijave ne oddajajte ponovno." :
              saved === "manual" ? "Prijavo smo prejeli. Pošiljanja UPN nismo mogli potrditi. Če ga ne prejmete, pišite na info@apnea.si. Prijave ne oddajajte ponovno." :
              selected === "performance" ? "Hvala! Prejeli smo vašo prijavo na Performance delavnico." :
                "Hvala! Prejeli smo vašo prijavo na enodnevni izlet."}
            {!preview && (saved === "saved" || saved === "manual") && <span className="block mt-2">{saved === "saved" && "Plačilni nalog UPN smo poslali na vaš e-naslov. "}Prijava je potrjena po prejemu akontacije ({selected === "performance" ? "187,50" : "60"} EUR) ali celotne prijavnine.</span>}
          </p>
        ) : (
          <form id={anchor + "-form"} onSubmit={send} aria-busy={sending}>
            <fieldset disabled={sending} className="space-y-5">
              <div className="grid gap-4 sm:grid-cols-2">
                <Input name="fullName" id={anchor + "-fullName"}
                  value={fields.fullName} onChange={(e) => setFields({ ...fields, fullName: e.target.value })}
                  label="Ime in priimek" required autoComplete="name" maxLength={120} pattern={"\\S+\\s+.*\\S.*"} title="Vpišite ime in priimek." />
                <Input name="email" id={anchor + "-email"}
                  value={fields.email} onChange={(e) => setFields({ ...fields, email: e.target.value })}
                  label="E-naslov" type="email" required autoComplete="email" maxLength={254}
                  pattern={preview ? ".+@example\\.invalid" : undefined} title={preview ? "Uporabite naslov s končnico @example.invalid." : undefined} />
              </div>
              <fieldset aria-label="Delavnica ali izlet">
                <div className="grid gap-3 sm:grid-cols-2">
                  {y40.options.map((option) => (
                    <label key={option.id} className="flex items-center gap-3 border border-border-custom bg-white p-4 text-navy has-checked:border-navy cursor-pointer">
                      <input type="radio" name="program" required value={option.id}
                        checked={selected === option.id} onChange={() => { setSelected(option.id); setError(""); }}
                        className="size-4 shrink-0 accent-navy" />
                      <strong className="font-medium">{option.label}</strong>
                    </label>
                  ))}
                </div>
              </fieldset>
              <div>
                <label htmlFor={anchor + "-comment"} className="mb-2 block text-sm font-medium text-navy">Komentar (neobvezno)</label>
                <textarea name="comment" id={anchor + "-comment"}
                  value={fields.comment} onChange={(e) => setFields({ ...fields, comment: e.target.value })}
                  maxLength={1500} rows={3}
                  className="block w-full border border-border-custom bg-white px-4 py-3 text-navy focus:border-gold focus:outline-none" />
              </div>
              <div hidden aria-hidden="true"><input name="website" tabIndex={-1} autoComplete="off" /></div>
              <p className="text-sm">Podatke bomo uporabili za organizacijo dogodka. <a className="underline" href="/zasebnost" target="_blank" rel="noopener noreferrer">Politika zasebnosti</a></p>
              {error && <p role="alert" ref={activeForm === anchor + "-form" ? message : null} tabIndex={-1} className="text-red-700">{error} <a className="underline" href={"mailto:" + email}>{email}</a></p>}
              <Button type="submit" disabled={sending} fullWidth className="!text-navy !font-semibold">
                {sending ? "Pošiljamo …" : preview ? "Preizkusi prijavo" : "Oddaj prijavo"}
              </Button>
            </fieldset>
          </form>
        )}
      </section>
    );
  }

  return (
    <>
      {renderSignup(y40.anchor)}
      {children}
      {renderSignup(y40.anchor + "-konec")}
    </>
  );
}
