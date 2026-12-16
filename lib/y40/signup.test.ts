import test from "node:test";
import assert from "node:assert/strict";
import { callSheet, signup } from "./signup";
import { sandbox, testSecret } from "../../scripts/y40-sandbox.mjs";

const entry = { fullName: "Tina Čop", email: "tina@example.invalid", program: "performance" as const, comment: "" };
const check = { action: "availability" };
const add = (data = {}) => ({ action: "register", entry: { ...entry, ...data } });

test("required fields, empty optional comment, payload limits and honeypot", () => {
  for (const invalid of [{ fullName: "Tina" }, { fullName: "   " }, { email: "x" }, { website: "spam" },
    { program: "other" }, { comment: "x".repeat(1501) }]) {
    assert.equal(signup.safeParse({ ...entry, ...invalid }).success, false);
  }
  assert.equal(signup.parse({ ...entry, comment: undefined }).comment, "");
});

test("old entries count, a second simultaneous writer cannot acquire the lock, only Performance fills", () => {
  const { rows, request, lock } = sandbox(11);
  assert.equal(request(check).status, "open");
  assert.equal(lock.tryLock(), true);
  assert.equal(request(add()).status, "unavailable");
  lock.releaseLock();
  assert.equal(request(add()).status, "saved");
  assert.equal(request(check).status, "full");
  assert.equal(request(add({ fullName: "TINA  Čop", email: "Tina@example.invalid" })).status, "saved");
  assert.equal(rows.length, 13);
  assert.equal(request(add({ fullName: "Lana Čop" })).status, "full");
  assert.equal(request(add({ program: "izlet" })).status, "saved");
  assert.equal(rows.length, 14);
  assert.equal(request(check).status, "full");
});

test("only A, B, C, E and G are populated, formulas remain text and family members can share an email", () => {
  const { rows, request } = sandbox(0);
  assert.equal(request(check).status, "open");
  assert.equal(rows[0].length, 6);
  assert.equal(request(add({ comment: "=A1" })).status, "saved");
  assert.equal(rows[0][6], "Komentar");
  assert.deepEqual(rows[1].slice(1), [entry.email, entry.fullName, "",
    "Performance delavnica, 7.–8. februar 2027", "", "'=A1"]);
  assert.equal(request(add({ fullName: "Ana Čop" })).status, "saved");
  assert.equal(rows.length, 3);
});

test("bad authentication, closed signups, unexpected destination or headings cannot write", () => {
  const { rows, props, request } = sandbox(0);
  assert.equal(request({ ...add(), secret: "bad" }).status, "unavailable");
  assert.equal(request(add({ program: "other" })).status, "invalid");
  props.Y40_OPEN = "false";
  assert.equal(request(add()).status, "unavailable");
  props.Y40_OPEN = "true";
  props.Y40_TAB_ID = "2";
  assert.equal(request(add()).status, "unavailable");
  props.Y40_TAB_ID = "1";
  rows[0][6] = "Existing";
  assert.equal(request(add()).status, "unavailable");
  assert.equal(rows.length, 1);
});

test("the server never treats an unavailable or malformed response as a registration", async t => {
  const mock = t.mock.method(globalThis, "fetch", async () => Response.json({ status: "open" }));
  const payload = { action: "register" as const, entry };
  const config = { url: "https://script.google.com/macros/s/test/exec", secret: testSecret };
  assert.equal(await callSheet(payload, { ...config, url: "https://example.invalid" }), "unavailable");
  assert.equal(mock.mock.callCount(), 0);
  assert.equal(await callSheet(payload, config), "unavailable");
  mock.mock.mockImplementation(async () => { throw Error("timeout"); });
  assert.equal(await callSheet(payload, config), "unavailable");
  mock.mock.mockImplementation(async () => Response.json({ status: "saved" }));
  assert.equal(await callSheet(payload, config), "saved");
});
