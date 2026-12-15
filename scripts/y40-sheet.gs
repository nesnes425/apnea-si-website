// Standalone Google Apps Script, V8. See agent-guides/website-code.md.
// The caller cannot select a spreadsheet, a tab, a range or a capacity.
const PROGRAMS = {
  performance: "Performance delavnica, 7.–8. februar 2027",
  izlet: "Enodnevni izlet, 8. februar 2027",
};
const CAPACITY = 12;
const COLUMNS = [
  "Timestamp", "Email Address", "Ime in priimek", "Telefonska številka",
  "Na kaj se prijavljate?", "Kateri tečaj prostega potapljanja ste že opravili?", "Komentar",
];

function doPost(event) {
  let status = "unavailable";
  try {
    const raw = event.postData.contents;
    const props = PropertiesService.getScriptProperties().getProperties();
    const input = raw.length < 12000 && JSON.parse(raw);
    if (props.Y40_OPEN === "true" && props.Y40_SECRET && props.Y40_SECRET.length >= 32 &&
        input && input.secret === props.Y40_SECRET && props.Y40_SHEET_ID && props.Y40_TAB_ID) {
      status = processRequest_(input, props);
    }
  } catch {
    // No identifiable details or provider errors go into responses or logs.
  }
  return ContentService.createTextOutput(JSON.stringify({ status }))
    .setMimeType(ContentService.MimeType.JSON);
}

function normalized_(value) {
  return String(value).trim().replace(/\s+/g, " ").normalize("NFC").toLowerCase();
}

function literal_(text) {
  // Avoid spreadsheet formulas, including when a roster is exported as CSV.
  return /^[=+@'\-]/.test(text) ? "'" + text : text;
}

function processRequest_(input, props) {
  const entry = input.entry;
  if (input.action === "register") {
    if (!entry || !["performance", "izlet"].includes(entry.program) ||
        typeof entry.fullName !== "string" || entry.fullName.length > 120 ||
        !/^\S+\s+\S+/u.test(entry.fullName.trim()) || /[\r\n\t]/.test(entry.fullName) ||
        typeof entry.email !== "string" || entry.email.length > 254 ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(entry.email) ||
        typeof entry.comment !== "string" || entry.comment.length > 1500) return "invalid";
  } else if (input.action !== "availability") {
    return "invalid";
  }

  // This project must be the only intake writer. Serialize the entire
  // read / duplicate check / capacity check / append / flush cycle.
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(8000)) return "unavailable";
  try {
    const book = SpreadsheetApp.openById(props.Y40_SHEET_ID);
    const sheet = book.getSheets().find(tab => String(tab.getSheetId()) === props.Y40_TAB_ID);
    if (!sheet) return "unavailable";
    const header = sheet.getRange(1, 1, 1, 7).getDisplayValues()[0];
    if (COLUMNS.slice(0, 6).some((title, i) => header[i] !== title)) return "unavailable";

    const last = sheet.getLastRow();
    // The original response tab has six columns. Never overwrite an existing G.
    const addHeader = sheet.getRange(1, 7, last, 1).isBlank();
    if (!addHeader && header[6] !== COLUMNS[6]) return "unavailable";
    const rows = last > 1 ? sheet.getRange(2, 2, last - 1, 4).getDisplayValues() : [];
    let count = 0;
    for (const [email, name, , choice] of rows) {
      if (!email && !name && !choice) continue;
      const program = /^performance\b/i.test(choice.trim()) ? "performance"
        : /^enodnevni izlet\b/i.test(choice.trim()) ? "izlet" : null;
      if (!program) return "unavailable";
      if (program === "performance") count++;
      // A retry after a network failure must not reserve a second seat.
      if (input.action === "register" && program === entry.program &&
          normalized_(email) === normalized_(entry.email) &&
          normalized_(name) === normalized_(entry.fullName)) return "saved";
    }
    const full = count >= CAPACITY;
    if (input.action === "availability") return full ? "full" : "open";
    if (full && entry.program === "performance") return "full";

    if (addHeader) sheet.getRange(1, 7, 1, 1).setValues([[COLUMNS[6]]]);
    sheet.getRange(last + 1, 1, 1, 7).setValues([[
      new Date(), literal_(entry.email.trim()), literal_(entry.fullName.trim()),
      "", PROGRAMS[entry.program], "", literal_(entry.comment.trim()),
    ]]);
    SpreadsheetApp.flush();
    return "saved";
  } finally {
    lock.releaseLock();
  }
}
