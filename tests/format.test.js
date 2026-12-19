// Node test: shared contact & rich-text formatting (used by both app.js and prerender.js).
const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const root = path.join(__dirname, "..");
const ctx = { window: {} };
vm.runInNewContext(fs.readFileSync(path.join(root, "site/config.js"), "utf8"), ctx);
vm.runInNewContext(fs.readFileSync(path.join(root, "site/tel.js"), "utf8"), ctx);
vm.runInNewContext(fs.readFileSync(path.join(root, "site/format.js"), "utf8"), ctx);
const fmt = ctx.window.ConsultFormat;

test("parseContactLine pairs labels that include HHMM-HHMM hours", () => {
  const row = fmt.parseContactLine("Head and Neck* (0700-1530): SD 2170");
  assert.strictEqual(row.kind, "pair");
  assert.strictEqual(row.label, "Head and Neck* (0700-1530)");
  assert.strictEqual(row.val, "SD 2170");

  const mobileRow = fmt.parseContactLine("Trauma (0700-1530): SD 2875 / 0400 000 001");
  assert.strictEqual(mobileRow.kind, "pair");
  assert.strictEqual(mobileRow.tokens.some((t) => t.type === "tel" && t.href === "tel:0400000001"), true);
});

test("parseContactLine keeps lines full-width when label contains a real phone/pager number", () => {
  const row = fmt.parseContactLine("For ED Admissions: Admissions Medical Registrar SD 89041 (Pager: 49102)");
  assert.strictEqual(row.kind, "full");
  assert.strictEqual(row.hasTel, true);
});

test("parseContactLine marks Switch-only full lines with hasTel=true", () => {
  const row = fmt.parseContactLine("After hours via Switch > On-call Registrar");
  assert.strictEqual(row.kind, "full");
  assert.strictEqual(row.hasTel, true);
  assert.ok(row.tokens.some((t) => t.type === "tel" && t.href === "tel:0287383000"));
});

test("parseRich avoids duplicate Switch pill when switchboard number is already written", () => {
  const tokens = fmt.parseRich("SWITCH: 87383000");
  const tels = tokens.filter((t) => t.type === "tel");
  assert.strictEqual(tels.length, 1);
  assert.strictEqual(tels[0].text, "87383000");
  assert.strictEqual(tels[0].href, "tel:0287383000");
});

test("parseRich links multi-hospital switches and skips unconfigured hospitals", () => {
  const multi = fmt.parseRich("Fairfield or Bankstown via Switch");
  const tels = multi.filter((t) => t.type === "tel");
  assert.deepStrictEqual(Array.from(tels, (t) => t.text), ["Fairfield Switch", "Bankstown Switch"]);

  const unconfigured = fmt.parseRich("Bowral via Switch");
  assert.strictEqual(unconfigured.some((t) => t.type === "tel"), false);
});
