import test from "node:test";
import assert from "node:assert/strict";
import { mod97 } from "@/lib/tuition/bank-model";
import { payment, payload } from "./payment";

test("full UPN amount, article, half price, and reference by registration", () => {
  for (const [program, amount, date, half] of [
    ["performance","00000037500","7-8.2.2027","187,50 EUR"],
    ["izlet","00000012000","8.2.2027","60 EUR"],
  ] as const) {
    const p = payment(program,"registration");
    const f = payload(p,"Žiga Čop").split("\n");
    assert.equal(f.length,21);
    assert.equal(f[5],"Žiga Čop");
    assert.equal(f[8],amount);
    assert.equal(f[12],"Vadnina za globinski trening "+date);
    assert.equal(f[14],"SI56040000277781751");
    assert.equal(f[15],p.reference);
    assert.equal(mod97(f[15].slice(4)+f[15].slice(0,4)),1);
    assert.notEqual(f[15],payment(program,"different").reference);
    assert.equal(p.half,half);
    assert.equal(Number(f[19]),f.slice(0,19).join("\n").length+1);
    assert.throws(()=>payload(p,"A".repeat(34)));
  }
});
