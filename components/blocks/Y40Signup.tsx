"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { siteConfig } from "@/lib/config";
import { submitY40, y40Availability } from "@/lib/y40/actions";

const { y40, email } = siteConfig;

export function Y40Signup({ preview }: { preview: boolean }) {
  const [availability, setAvailability] = useState<"loading" | "open" | "full" | "unavailable">("loading");
  const [selected, setSelected] = useState("");
  const [sending, setSending] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);
  const message = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    let active = true;
    y40Availability().then((status) => {
      if (active) setAvailability(status === "open" || status === "full" ? status : "unavailable");
    }).catch(() => {
      if (active) setAvailability("unavailable");
    });
    return () => { active = false; };
  }, [retry]);

  useEffect(() => {
    if (error || saved) message.current?.focus();
  }, [error, saved]);

  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending || !selected) return;
    const data = new FormData(event.currentTarget);
    setSending(true);
    setError("");
    try {
      const status = await submitY40(data);
      if (status === "saved") {
        setSaved(true);
      } else if (status === "full") {
        setAvailability("full");
        setSelected("");
        setError("Zadnje mesto na Performance delavnici se je pravkar zapolnilo. Če želite, se lahko prijavite na izlet.");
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

  const full = availability === "full";
  return (
    <section id={y40.anchor} aria-labelledby="y40-title" className="my-10 scroll-mt-24 border border-border-custom bg-surface p-5 sm:p-8">
      <h2 id="y40-title" className="mb-4 text-2xl font-semibold">Prijava na Y-40</h2>
      {preview && (
        <p className="mb-4 text-sm text-navy">Predogled brez prave prijave. Uporabite izmišljene podatke in e-naslov s končnico @example.invalid.</p>
      )}
      {saved ? (
        <p ref={message} role="status" tabIndex={-1} className="text-navy">
          {preview ? "Preizkus je uspel. Prijava ni bila poslana." :
            selected === "performance" ? "Hvala! Prejeli smo vašo prijavo na Performance delavnico." :
              "Hvala! Prejeli smo vašo prijavo na enodnevni izlet."}
        </p>
      ) : availability === "loading" ? (
        <p role="status">Preverjamo prosta mesta …</p>
      ) : availability === "unavailable" ? (
        <div role="alert">
          <p className="mb-4">Trenutno ne moremo preveriti prostih mest. Poskusite znova ali nam pišite na <a className="underline" href={"mailto:" + email}>{email}</a>.</p>
          <Button type="button" onClick={() => { setAvailability("loading"); setRetry(retry + 1); }}>Poskusi znova</Button>
        </div>
      ) : (
        <form onSubmit={send} aria-busy={sending}>
          <fieldset disabled={sending} className="space-y-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <Input name="fullName" label="Ime in priimek" required autoComplete="name" maxLength={120} pattern={"\\S+\\s+.*\\S.*"} title="Vpišite ime in priimek." />
              <Input name="email" label="E-naslov" type="email" required autoComplete="email" maxLength={254}
                pattern={preview ? ".+@example\\.invalid" : undefined} title={preview ? "Uporabite naslov s končnico @example.invalid." : undefined} />
            </div>
            <fieldset>
              <legend className="mb-2 text-sm font-medium text-navy">Izbira programa</legend>
              <div className="grid gap-3 sm:grid-cols-2">
                {y40.options.map((option) => {
                  const disabled = full && option.id === "performance";
                  return (
                    <label key={option.id} className="flex items-start gap-3 border border-border-custom bg-white p-4 text-navy has-checked:border-navy has-disabled:cursor-not-allowed has-disabled:bg-surface cursor-pointer">
                      <input type="radio" name="program" required value={option.id} disabled={disabled}
                        checked={selected === option.id} onChange={() => { setSelected(option.id); setError(""); }}
                        className="mt-1 size-4 shrink-0 accent-navy" />
                      <span>
                        <strong className="block font-medium">{option.label}</strong>
                        <span className="text-sm">{option.when}</span>
                        {disabled && <span className="block text-sm font-medium">Vsa mesta so zasedena.</span>}
                      </span>
                    </label>
                  );
                })}
              </div>
            </fieldset>
            <div>
              <label htmlFor="y40-comment" className="mb-2 block text-sm font-medium text-navy">Komentar (neobvezno)</label>
              <textarea name="comment" id="y40-comment" maxLength={1500} rows={3}
                className="block w-full border border-border-custom bg-white px-4 py-3 text-navy focus:border-gold focus:outline-none" />
            </div>
            <div hidden aria-hidden="true"><input name="website" tabIndex={-1} autoComplete="off" /></div>
            <p className="text-sm">Podatke bomo uporabili za organizacijo dogodka. <a className="underline" href="/zasebnost" target="_blank" rel="noopener noreferrer">Politika zasebnosti</a></p>
            {error && <p role="alert" ref={message} tabIndex={-1} className="text-red-700">{error} <a className="underline" href={"mailto:" + email}>{email}</a></p>}
            <Button type="submit" disabled={sending} fullWidth className="!text-navy !font-semibold">
              {sending ? "Pošiljamo …" : preview ? "Preizkusi prijavo" : "Oddaj prijavo"}
            </Button>
          </fieldset>
        </form>
      )}
    </section>
  );
}
