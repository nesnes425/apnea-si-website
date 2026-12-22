import test from "node:test";
import assert from "node:assert/strict";
import { register, signup } from "./signup";

const entry = { fullName: "Tina Čop", email: "tina@example.invalid", program: "performance" as const, comment: "" };

test("required fields, empty optional comment, payload limits and honeypot", () => {
  for (const invalid of [{ fullName: "Tina" }, { fullName: "   " }, { email: "x" }, { website: "spam" },
    { program: "other" }, { comment: "x".repeat(1501) }]) {
    assert.equal(signup.safeParse({ ...entry, ...invalid }).success, false);
  }
  assert.equal(signup.parse({ ...entry, comment: undefined }).comment, "");
});

test("internal notification first, personalized UPN only for real registrations", async t => {
  for (const [k,v] of Object.entries({
    PORTAL_SUPABASE_URL: "https://db.example.invalid", PORTAL_SUPABASE_SERVICE_KEY: "sb_secret_fake",
    PORTAL_SUPABASE_ANON_KEY: "fake",
    BREVO_API_KEY: "fake", BREVO_FROM_EMAIL: "info@apnea.si", BREVO_FROM_NAME: "Apnea.Si"
  })) {
    const old = process.env[k];
    process.env[k] = v;
    t.after(() => { if (old === undefined) delete process.env[k]; else process.env[k] = old; });
  }
  const applicant = { ...entry, email: "tina@example.org", comment: "<img> & opomba" };
  const localFetch = globalThis.fetch;
  const counter = "https://db.example.invalid/rest/v1/rpc/y40_performance_2027_next";
  let position = 12;
  const mock = t.mock.method(globalThis, "fetch", async (url: string, init: RequestInit) => {
    if (String(url).startsWith("data:")) return localFetch(url,init);
    if (url === counter) {
      assert.equal(init.method, "POST");
      assert.deepEqual(JSON.parse(String(init.body)), {});
      return Response.json(++position);
    }
    const body = JSON.parse(String(init.body));
    assert.equal(url, "https://api.brevo.com/v3/smtp/email");
    if (body.to[0].email === applicant.email) {
      assert.deepEqual(body.to, [{email:applicant.email}]);
      assert.equal(body.replyTo.email,"info@apnea.si");
      assert.ok(!body.htmlContent.includes("opomba"));
      assert.ok(body.textContent.includes("Živjo Tina,"));
      assert.ok(body.htmlContent.includes("Živjo Tina,"));
      assert.match(body.textContent,/Prijava je potrjena, ko prejmemo akontacijo/);
      assert.equal(body.cc,undefined);
      assert.equal(body.attachment.length,1);
      assert.equal(Buffer.from(body.attachment[0].content,"base64").subarray(0,4).toString(),"%PDF");
      const performance = body.subject.includes("Performance");
      assert.ok(body.textContent.includes(performance ? "375 EUR" : "120 EUR"));
      assert.ok(body.textContent.includes(performance ? "187,50 EUR" : "60 EUR"));
      assert.equal(body.textContent.includes("Millepini"),performance);
      return Response.json({messageId:"reply"});
    }
    assert.deepEqual(body.to, [{email:"info@apnea.si"}]);
    assert.ok(body.headers.idempotencyKey);
    if (body.subject === "TEST – Y-40") {
      assert.equal(body.replyTo, undefined);
      assert.match(body.textContent, /Enodnevni izlet/);
    } else {
      assert.equal(body.replyTo.email, applicant.email);
      for (const value of [applicant.email, applicant.fullName, applicant.comment]) {
        assert.ok(body.textContent.includes(value));
      }
      assert.match(body.htmlContent, /&lt;img&gt; &amp; opomba/);
      assert.match(body.subject, /Performance delavnica|Enodnevni izlet/);
    }
    return Response.json({messageId: "test"});
  });
  assert.equal(await register(applicant), "saved");
  assert.equal(await register({...applicant, program:"izlet"}), "saved");
  assert.equal(await register({...entry,program:"izlet"}), "saved");
  assert.equal(position,13);
  const calls = mock.mock.calls.filter(c=>String(c.arguments[0]).includes("api.brevo.com")).map(c=>JSON.parse(String(c.arguments[1]?.body)));
  assert.deepEqual(calls.map(c=>c.to[0].email),["info@apnea.si",applicant.email,"info@apnea.si",applicant.email,"info@apnea.si"]);
  const addresses:string[]=[];
  mock.mock.mockImplementation(async (url:string,init:RequestInit) => {
    if (url === counter) return Response.json(++position);
    const email = JSON.parse(String(init.body)).to[0].email;
    addresses.push(email);
    return Response.json(email === applicant.email ? {} : {messageId:"received"});
  });
  assert.equal(await register(applicant),"manual");
  assert.deepEqual(addresses,["info@apnea.si",applicant.email,"info@apnea.si"]);
  mock.mock.mockImplementation(async () => Response.json({}));
  assert.equal(await register(applicant),"unavailable");
  mock.mock.mockImplementation(async () => Response.json({}, {status:400}));
  assert.equal(await register(applicant),"unavailable");
  mock.mock.mockImplementation(async () => { throw Error("timeout"); });
  assert.equal(await register(applicant),"unavailable");
});

test("Performance 14 gets a UPN, 15+ gets a CC without UPN, other programs and tests bypass the counter", async t => {
  for (const [k,v] of Object.entries({
    PORTAL_SUPABASE_URL: "https://db.example.invalid", PORTAL_SUPABASE_SERVICE_KEY: "sb_secret_fake",
    PORTAL_SUPABASE_ANON_KEY: "fake", BREVO_API_KEY: "fake", BREVO_FROM_EMAIL: "info@apnea.si",
    BREVO_FROM_NAME: "Apnea.Si",
  })) {
    const old = process.env[k];
    process.env[k] = v;
    t.after(() => { if (old === undefined) delete process.env[k]; else process.env[k] = old; });
  }
  let count = 13;
  let failCounter = false;
  let failDelivery = false;
  const localFetch = globalThis.fetch;
  const messages: {to: {email: string}[]; cc?: {email: string}[]; subject: string; attachment?: unknown[]; htmlContent: string; textContent: string}[] = [];
  t.mock.method(globalThis, "fetch", async (url: string, init: RequestInit) => {
    if (String(url).startsWith("data:")) return localFetch(url,init);
    if (url === "https://db.example.invalid/rest/v1/rpc/y40_performance_2027_next") {
      return Response.json(failCounter ? null : ++count);
    }
    assert.equal(url, "https://api.brevo.com/v3/smtp/email");
    const msg = JSON.parse(String(init.body));
    messages.push(msg);
    if (failDelivery && msg.cc) throw Error("delivery unavailable");
    return Response.json({messageId:"ok"});
  });
  const a = { ...entry, email:"ana@example.org",fullName:"Ana Novak" };
  const b = { ...entry, email:"rok@example.org",fullName:"Rok Test" };
  await register(entry);
  assert.equal(count,13);
  const statuses = await Promise.all([register(a),register(b)]);
  assert.deepEqual(statuses.sort(),["saved","waiting"]);
  const regular = messages.find(m=>m.attachment);
  assert.equal(regular?.cc,undefined);
  assert.equal(regular?.attachment?.length,1);
  const waiting = messages.find(m=>m.cc);
  assert.ok(waiting);
  assert.equal(waiting.attachment, undefined);
  assert.deepEqual(waiting.cc,[{email:"samo.jeranko@apnea.si"}]);
  assert.notEqual(waiting.to[0].email,regular?.to[0].email);
  assert.doesNotMatch(waiting.subject,/plačilo/);
  for (const body of [waiting.htmlContent, waiting.textContent]) {
    assert.match(body,/še niso vse potrjene/);
    assert.match(body,/Za zdaj vam ni treba ničesar plačati/);
    assert.doesNotMatch(body,/V prilogi|Zelo se veselim skupnih potopov/);
    assert.match(body,/375 EUR/);
    assert.match(body,/187,50 EUR/);
    assert.match(body,/Millepini/);
    assert.match(body,/4. februarja 2027/);
  }
  assert.equal(await register({...a,program:"izlet"}),"saved");
  assert.equal(messages.at(-1)?.cc,undefined);
  assert.equal(messages.at(-1)?.attachment?.length,1);
  assert.equal(count,15);
  assert.equal(await register(a),"waiting");
  assert.equal(messages.at(-1)?.attachment,undefined);
  assert.deepEqual(messages.at(-1)?.cc,waiting.cc);
  failDelivery=true;
  assert.equal(await register(b),"review");
  assert.match(messages.at(-1)!.subject,/čakanju brez UPN/);
  failCounter=true;
  const before=messages.length;
  assert.equal(await register(a),"review");
  assert.match(messages.at(-1)!.subject,/preverite število/);
  assert.ok(messages.slice(before).every(m=>m.to[0].email==="info@apnea.si" && !m.cc && !m.attachment));
});
