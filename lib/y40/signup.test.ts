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
    BREVO_API_KEY: "fake", BREVO_FROM_EMAIL: "info@apnea.si", BREVO_FROM_NAME: "Apnea.Si"
  })) {
    const old = process.env[k];
    process.env[k] = v;
    t.after(() => { if (old === undefined) delete process.env[k]; else process.env[k] = old; });
  }
  const applicant = { ...entry, email: "tina@example.org", comment: "<img> & opomba" };
  const localFetch = globalThis.fetch;
  const mock = t.mock.method(globalThis, "fetch", async (url: string, init: RequestInit) => {
    if (String(url).startsWith("data:")) return localFetch(url,init);
    const body = JSON.parse(String(init.body));
    assert.equal(url, "https://api.brevo.com/v3/smtp/email");
    if (body.to[0].email === applicant.email) {
      assert.deepEqual(body.to, [{email:applicant.email}]);
      assert.equal(body.replyTo.email,"info@apnea.si");
      assert.ok(!body.htmlContent.includes("opomba"));
      assert.ok(body.textContent.includes("Živjo Tina,"));
      assert.ok(body.htmlContent.includes("Živjo Tina,"));
      assert.match(body.textContent,/Prijava je potrjena, ko prejmemo akontacijo/);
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
  const calls = mock.mock.calls.filter(c=>!String(c.arguments[0]).startsWith("data:")).map(c=>JSON.parse(String(c.arguments[1]?.body)));
  assert.deepEqual(calls.map(c=>c.to[0].email),["info@apnea.si",applicant.email,"info@apnea.si",applicant.email,"info@apnea.si"]);
  const addresses:string[]=[];
  mock.mock.mockImplementation(async (_:string,init:RequestInit) => {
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
