import { escapeHtml, splitName } from "@/lib/utils";
import type { TransactionalEmail } from "@/lib/brevo/client";
import type { Payment, Program } from "./payment";
import { upnPdf } from "./upn";
import { siteConfig } from "@/lib/config";

export async function reply(data: {fullName:string; email:string; program:Program}, p: Payment, key:string, mode: "standard" | "waiting" = "standard"): Promise<TransactionalEmail> {
  const performance = data.program === "performance";
  const waiting = performance && mode === "waiting";
  const title = performance ? "Performance delavnica, 7. in 8. februarja" : "Enodnevni izlet, 8. februarja";
  const first = splitName(data.fullName).first;
  const lines: string[] = [];
  const blocks: string[] = [];
  function paragraph(text:string) {
    lines.push(text);
    blocks.push('<p style="margin:0 0 15px">' + escapeHtml(text).replaceAll("\n","<br>") + '</p>');
  }
  function heading(text:string) {
    lines.push(text);
    blocks.push('<h2 style="font-size:19px;color:#304a96;margin:24px 0 8px">' + text + '</h2>');
  }
  function link(label:string,url:string) {
    lines.push(label+"\n"+url);
    blocks.push('<p><a style="color:#304a96" href="'+url+'">'+label+'</a></p>');
  }
  paragraph(/^[\p{L}\p{M}'’-]+$/u.test(first) ? "Živjo "+first+"," : "Živjo,");
  if (waiting) {
    paragraph("iskrena hvala za prijavo na Performance delavnico v Y-40!");
    paragraph("Za vsa mesta na delavnici smo že prejeli prijave, vendar še niso vse potrjene. V najkrajšem možnem času vam sporočim, ali se nam lahko pridružite.");
    paragraph("Za zdaj vam ni treba ničesar plačati.");
  } else {
    paragraph("iskrena hvala za prijavo na "+p.label+" v Y-40! Zelo se veselim skupnih potopov.");
  }
  heading("Plačilo in potrditev prijave");
  const paymentIntro = waiting
    ? "Če vam bomo lahko ponudili mesto, vam bom poslal"
    : "V prilogi vam pošiljam";
  paragraph(paymentIntro+" plačilni nalog UPN s kodo QR za celotno prijavnino v višini "+p.full+". Poravnate jo lahko v celoti ali v dveh enakih obrokih.");
  paragraph("Prijava je potrjena, ko prejmemo akontacijo v višini "+p.half+" ali celotno prijavnino.");
  paragraph("Če se odločite za dva obroka, po skeniranju kode QR znesek pri vsakem plačilu spremenite na "+p.half+". Obakrat uporabite isti sklic. Drugi obrok poravnajte najkasneje do 22. januarja 2027.");
  heading("Odjava in vračilo prijavnine");
  paragraph("Če se odjavite do ponedeljka, 25. januarja 2027, do 12.00, vam vrnemo celoten vplačani znesek. Pri kasnejši odpovedi vam vrnemo 50 % prijavnine.");
  heading(performance ? "Nastanitev in prevoz" : "Prevoz");
  if (performance) {
    paragraph("Nastanitev in prevoz sta v lastni režiji. Inštruktorji bomo nastanjeni v hotelu Millepini, v sklopu katerega je tudi bazen Y-40. Za rezervacijo lahko pišete neposredno na info@millepini.it. V bližini bazena so na voljo tudi druge nastanitve.");
    paragraph("Pred odhodom vas bomo povezali, da se boste lahko dogovorili za skupen prevoz in po želji tudi za skupno nastanitev.");
  } else {
    paragraph("Za prevoz poskrbite sami. Pred odhodom vas bomo povezali, da se boste lahko dogovorili za skupen prevoz.");
  }
  heading("Priprava na dogodek");
  paragraph("Za lažjo pripravo vam priporočam ogled dveh posnetkov.");
  link("Lanskoletno predavanje o tehnikah izenačevanja","https://youtu.be/NXAQclZMHPo");
  link("Vaja za nadzor jezika in epiglotisa","https://youtu.be/cevELCxQ-3E");
  paragraph("V četrtek, 4. februarja 2027, od 18.00 do 19.30 se dobimo še na spletnem predavanju o tehnikah izenačevanja. Povezavo vam pošljem naknadno.");
  heading("Oprema");
  paragraph("S seboj vzemite kopalke, masko, dihalko, plavuti, opremo za obisk bazena, potapljaško ali drugo športno uro in rehidracijske napitke.");
  paragraph("Priporočam tudi ključavnico za garderobno omarico, varnostno vrvico (lanyard), akcijsko kamero, beležko in prigrizke. Če varnostne vrvice nimate, si jo boste lahko izposodili pri meni.");
  heading("Obvezna registracija v sistem Y-40");
  link("Registrirajte se v sistem Y-40","https://www.y-40.com/en/accountdetails/registercontact/");
  paragraph("Če imate potapljaški certifikat, ga vnesite v sistem. Sicer označite, da se boste potapljali z inštruktorjem.");
  paragraph("O preostalih podrobnostih vas bom sproti obveščal. Če imate kakšno vprašanje, mi kar odgovorite na to sporočilo ali me pokličite. :)");
  paragraph("Lep pozdrav\nSamo Jeranko");
  const delivery = waiting
    ? { cc: [{ email: siteConfig.y40.performanceWaitlistCc }] }
    : { attachments: [{
        name: "UPN-Y40-"+data.program+".pdf",
        contentBase64: (await upnPdf(p, data.fullName)).toString("base64"),
      }] };
  return {
    subject:"Y-40 – "+title+" 2027 – prejem prijave"+(waiting ? "" : " in plačilo"),
    to:{email:data.email},replyTo:{email:"info@apnea.si"},
    html:'<div lang="sl" style="max-width:600px;margin:auto;color:#24354a;font:16px/1.55 Arial,sans-serif">'+blocks.join("")+'</div>',
    text:lines.join("\n\n"),tags:["y40-2027-reply"],idempotencyKey:key,
    ...delivery,
  };
}
