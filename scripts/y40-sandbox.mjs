// Local, in-memory harness for the exact Apps Script used on the response tab.
import { readFileSync } from "node:fs";
import { createServer } from "node:http";
import { runInNewContext } from "node:vm";
import { pathToFileURL } from "node:url";

const source = readFileSync(new URL("./y40-sheet.gs", import.meta.url), "utf8");
export const testSecret = "local-synthetic-preview-only-0000";
export function sandbox(initialCount = 1) {
  const rows = [
    ["Timestamp", "Email Address", "Ime in priimek", "Telefonska številka",
      "Na kaj se prijavljate?", "Kateri tečaj prostega potapljanja ste že opravili?"],
    ...Array.from({ length: initialCount }, (_, i) =>
      ["", "demo" + i + "@example.invalid", "Test Primer " + i, "", "Performance delavnica, 7.–8. februar 2027", ""]),
  ];
  let locked = false;
  const lock = {
    tryLock() { if (locked) return false; locked = true; return true; },
    releaseLock() { locked = false; },
  };
  const props = { Y40_OPEN: "true", Y40_SHEET_ID: "dummy", Y40_TAB_ID: "1", Y40_SECRET: testSecret };
  const sheet = {
    getSheetId: () => 1,
    getLastRow: () => rows.length,
    getRange(row, column, height, width) {
      if (!locked) throw Error("Read without lock");
      const values = () => rows.slice(row - 1, row - 1 + height)
        .map(cells => cells.slice(column - 1, column - 1 + width));
      return {
        getDisplayValues: values,
        isBlank: () => !values().flat().some(Boolean),
        setValues([cells]) {
          if (!locked || cells.length !== width || height !== 1) throw Error("Invalid write");
          rows[row - 1] ??= [];
          rows[row - 1].splice(column - 1, width, ...cells);
        },
      };
    },
  };
  const doPost = runInNewContext(source + "\ndoPost", {
    LockService: { getScriptLock: () => lock },
    PropertiesService: { getScriptProperties: () => ({ getProperties: () => props }) },
    SpreadsheetApp: {
      openById: id => ({ getSheets: () => id === "dummy" ? [sheet] : [] }),
      flush() { if (!locked) throw Error("Flush without lock"); },
    },
    ContentService: {
      MimeType: { JSON: "application/json" },
      createTextOutput: body => ({ setMimeType: () => JSON.parse(body) }),
    },
  });
  const request = data => doPost({ postData: { contents: JSON.stringify({ secret: testSecret, ...data }) } });
  return { request, rows, props, lock };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { request } = sandbox(Number(process.argv[2] ?? 1));
  createServer(async (req, res) => {
    res.setHeader("Content-Type", "application/json");
    try {
      if (req.method !== "POST" || req.headers.origin) throw Error();
      let raw = "";
      for await (const chunk of req.setEncoding("utf8")) {
        raw += chunk;
        if (raw.length > 12000) throw Error();
      }
      const input = JSON.parse(raw);
      if (input.entry && !input.entry.email?.endsWith("@example.invalid")) throw Error();
      if (input.secret !== testSecret) throw Error();
      res.end(JSON.stringify(request(input)));
    } catch {
      res.writeHead(400).end("{}");
    }
  }).listen(41740, "127.0.0.1", () => console.log("Y-40 synthetic sheet ready on loopback"));
}
