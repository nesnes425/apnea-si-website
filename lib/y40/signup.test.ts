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

test("either program sends only to info@apnea.si, no database, Sheets or contact writes", async t => {
  for (const [k,v] of Object.entries({
    BREVO_API_KEY: "fake", BREVO_FROM_EMAIL: "info@apnea.si", BREVO_FROM_NAME: "Apnea.Si"
  })) {
    const old = process.env[k];
    process.env[k] = v;
    t.after(() => { if (old === undefined) delete process.env[k]; else process.env[k] = old; });
  }
  const applicant = { ...entry, email: "tina@example.org", comment: "<img> & opomba" };
  const mock = t.mock.method(globalThis, "fetch", async (url: string, init: RequestInit) => {
    const body = JSON.parse(String(init.body));
    assert.equal(url, "https://api.brevo.com/v3/smtp/email");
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
  for (let i=0; i<13; i++) assert.equal(await register(applicant), "saved");
  assert.equal(await register({...applicant, program:"izlet"}), "saved");
  assert.equal(await register({...entry,program:"izlet"}), "saved");
  assert.equal(mock.mock.callCount(),15);
  mock.mock.mockImplementation(async () => Response.json({}));
  assert.equal(await register(applicant),"unavailable");
  mock.mock.mockImplementation(async () => Response.json({}, {status:400}));
  assert.equal(await register(applicant),"unavailable");
  mock.mock.mockImplementation(async () => { throw Error("timeout"); });
  assert.equal(await register(applicant),"unavailable");
});
