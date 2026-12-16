import test from "node:test";
import assert from "node:assert/strict";
import { register, availability, signup } from "./signup";

const entry = { fullName: "Tina Čop", email: "tina@example.invalid", program: "performance" as const, comment: "" };

test("required fields, empty optional comment, payload limits and honeypot", () => {
  for (const invalid of [{ fullName: "Tina" }, { fullName: "   " }, { email: "x" }, { website: "spam" },
    { program: "other" }, { comment: "x".repeat(1501) }]) {
    assert.equal(signup.safeParse({ ...entry, ...invalid }).success, false);
  }
  assert.equal(signup.parse({ ...entry, comment: undefined }).comment, "");
});

test("fixed inbox, no contacts, one message, safe presentation, no personal fields in the counter", async t => {
  for (const [k,v] of Object.entries({
    PORTAL_SUPABASE_URL: "https://db.example.invalid", PORTAL_SUPABASE_ANON_KEY: "mock",
    PORTAL_SUPABASE_SERVICE_KEY: "mock-service", BREVO_API_KEY: "fake",
    BREVO_FROM_EMAIL: "info@apnea.si", BREVO_FROM_NAME: "Apnea.Si"
  })) {
    const old = process.env[k];
    process.env[k] = v;
    t.after(() => { if (old === undefined) delete process.env[k]; else process.env[k] = old; });
  }
  const ticket = "b41d5dd2-ff7a-45a6-935a-d08b03f9d525";
  const applicant = { ...entry, email: "tina@example.org", comment: "<img> & opomba" };
  let mode = "send";
  const events: string[] = [];
  const hashes: string[] = [];
  t.mock.method(globalThis, "fetch", async (url: string, init: RequestInit) => {
    const body = JSON.parse(String(init.body));
    if (url === "https://api.brevo.com/v3/smtp/email") {
      events.push("mail");
      assert.deepEqual(body.to, [{email:"info@apnea.si"}]);
      assert.equal(body.headers.idempotencyKey, ticket);
      if (body.subject === "TEST – Y-40") {
        assert.equal(body.replyTo, undefined);
        assert.match(body.textContent, /Enodnevni izlet/);
      } else {
        assert.equal(body.replyTo.email, applicant.email);
        for (const value of [applicant.email, applicant.fullName, "Performance delavnica", applicant.comment]) {
          assert.ok(body.textContent.includes(value));
        }
        assert.match(body.htmlContent, /&lt;img&gt; &amp; opomba/);
      }
      if (mode === "error") return Response.json({code:"invalid_parameter"},{status:400});
      if (mode === "timeout") throw Error("timeout");
      return Response.json({messageId: "test"});
    }
    assert.equal(url, "https://db.example.invalid/rest/v1/rpc/y40_2027_mail");
    assert.doesNotMatch(String(init.body), /Tina|@|opomba/);
    events.push(body.operation);
    if (body.operation === "availability") return Response.json({status:"open"});
    if (body.operation === "reserve") {
      hashes.push(body.identity_hash);
      return Response.json({status: ["error","timeout"].includes(mode) ? "send" : mode, ticket});
    }
    assert.equal(body.ticket,ticket);
    return Response.json({status:"saved"});
  });
  assert.equal(await availability(), "open");
  assert.equal(await register(applicant), "saved");
  mode = "saved";
  assert.equal(await register({...applicant, fullName: "Tina   ČOP", email:"TINA@example.org"}), "saved");
  assert.equal(hashes[0],hashes[1]);
  mode = "full";
  assert.equal(await register(applicant), "full");
  assert.deepEqual(events, ["availability","reserve","mail","sent","reserve","reserve"]);
  mode = "error";
  assert.equal(await register(applicant), "unavailable");
  assert.equal(events.at(-1), "rejected");
  mode = "timeout";
  assert.equal(await register(applicant), "unavailable");
  assert.equal(events.at(-1), "mail");
  mode = "send";
  assert.equal(await register({...entry,fullName:"Test Prijava",email:"test-y40-2027@example.invalid",program:"izlet"}), "saved");
  assert.equal(await register(entry), "invalid");
});
