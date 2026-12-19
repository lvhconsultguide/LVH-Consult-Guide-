/* Shared contact & rich-text formatting used by both the browser (site/app.js)
 * and the static pre-renderer (scripts/prerender.js), so SSR and CSR never drift.
 *
 * Depends on window.APP_CONFIG and window.ConsultTel (site/tel.js).
 * Exposes window.ConsultFormat: { parseRich, parseContactLine, hasDeskOnly, DESK_ONLY_RE, make }.
 */
(function (root) {
  "use strict";

  var OTHER_HOSP = /\b(fairfield|campbelltown|bankstown|bowral|camden)\b/i;
  var DESK_ONLY_RE = /\b([45]\d{4}|SD\s*\d{4}|2222)\b/i;
  var TIME_RANGE_RE = /\b\d{4}\s*[-–—]\s*\d{4}\b/g;

  function fmtDial(num) {
    return num.length === 10 ? " (" + num.slice(0, 2) + ") " + num.slice(2, 6) + " " + num.slice(6) : " " + num;
  }

  function make(cfg, splitLine) {
    cfg = cfg || {};
    var SWITCH = (cfg.SWITCH_NUMBER || "").replace(/\s/g, "");
    var OTHER_SWITCHES = Object.keys(cfg.OTHER_SWITCHES || {}).map(function (name) {
      return {
        name: name,
        num: String(cfg.OTHER_SWITCHES[name] || "").replace(/\s/g, ""),
        re: new RegExp("\\b" + name + "\\b", "i"),
      };
    }).filter(function (x) { return x.num; });

    function lineSwitches(line) {
      var hits = [];
      OTHER_SWITCHES.forEach(function (sw) {
        var m = sw.re.exec(line);
        if (m) hits.push({ name: sw.name, num: sw.num, idx: m.index });
      });
      if (hits.length) {
        hits.sort(function (a, b) { return a.idx - b.idx; });
        return hits;
      }
      if (OTHER_HOSP.test(line)) return [];
      return SWITCH ? [{ name: "Liverpool", num: SWITCH }] : [];
    }

    function switchTokens(text, targets) {
      if (!targets || !targets.length) return text ? [{ type: "text", text: text }] : [];
      var out = [], re = /\bswitch(?:board)?\b/gi, pos = 0, m;
      while ((m = re.exec(text))) {
        if (m.index > pos) out.push({ type: "text", text: text.slice(pos, m.index) });
        if (targets.length === 1) {
          var t = targets[0];
          out.push({
            type: "tel",
            text: m[0],
            href: "tel:" + t.num,
            label: "Call " + t.name + " switchboard, dials" + fmtDial(t.num),
          });
        } else {
          targets.forEach(function (t, i) {
            if (i) out.push({ type: "text", text: " / " });
            out.push({
              type: "tel",
              text: t.name + " " + m[0],
              href: "tel:" + t.num,
              label: "Call " + t.name + " switchboard, dials" + fmtDial(t.num),
            });
          });
        }
        pos = m.index + m[0].length;
      }
      if (pos < text.length) out.push({ type: "text", text: text.slice(pos) });
      return out;
    }

    function parseRich(line) {
      var parts = splitLine(line);
      var explicitTels = Object.create(null);
      parts.forEach(function (p) { if (p.tel) explicitTels[p.tel] = true; });
      // Avoid turning "Switch" into a duplicate pill when that exact switchboard number
      // is already explicitly written (and linked) on the same line, e.g. "SWITCH: 87383000".
      var targets = lineSwitches(line).filter(function (t) { return !explicitTels["tel:" + t.num]; });
      var out = [];
      parts.forEach(function (p) {
        if (!p.tel) {
          out = out.concat(switchTokens(p.text, targets));
          return;
        }
        var label = "Call " + p.text;
        if (p.tel.indexOf("tel:02") === 0 && p.text.replace(/\D/g, "").length === 5) {
          label += ", dials (02) " + p.tel.slice(6, 10) + " " + p.tel.slice(10);
        }
        out.push({ type: "tel", text: p.text, href: p.tel, label: label });
      });
      return out;
    }

    // "Ward Consults: 49459" or "Head and Neck* (0700-1530): SD 2170" -> label + value pair.
    // Time ranges in the label (e.g. 0700-1530) don't disqualify pairing, while real 4+ digit
    // phone/pager numbers in the label (e.g. "SD 89041 (Pager: 49102)") keep the line full-width.
    function parseContactLine(line) {
      var i = line.lastIndexOf(": ");
      if (i > 0 && i < line.length - 2) {
        var label = line.slice(0, i), val = line.slice(i + 2);
        var labelWithoutTimes = label.replace(TIME_RANGE_RE, "");
        if (/[0-9]/.test(val) && val.length <= 28 && !/[0-9]{4,}/.test(labelWithoutTimes)) {
          return { kind: "pair", label: label, val: val, tokens: parseRich(val) };
        }
      }
      var tokens = parseRich(line);
      var hasTel = tokens.some(function (t) { return t.type === "tel"; });
      return { kind: "full", tokens: tokens, hasTel: hasTel };
    }

    function hasDeskOnly(lines) {
      return (lines || []).some(function (l) { return DESK_ONLY_RE.test(l); });
    }

    return {
      DESK_ONLY_RE: DESK_ONLY_RE,
      parseRich: parseRich,
      parseContactLine: parseContactLine,
      hasDeskOnly: hasDeskOnly,
    };
  }

  var tel = root.ConsultTel;
  if (tel && tel.splitLine) {
    root.ConsultFormat = make(root.APP_CONFIG || {}, tel.splitLine);
    root.ConsultFormat.make = make;
  } else {
    root.ConsultFormat = { make: make, DESK_ONLY_RE: DESK_ONLY_RE };
  }
})(typeof window !== "undefined" ? window : globalThis);
