// Unit costs from the team's recent priced BOQs and quote exports, read in the browser. Nothing here uploads a file:
// the Products page reads every sheet of each workbook, these functions find the priced lines and match each one to a
// product, and only the matched lines go to the backend, for a reviewer to approve. The rules are those of
// docs/prices-from-boqs.md in the service.
(function () {
  'use strict';
  const TEXT_MAX = 200;
  const REF_MAX = 80;

  // Arabic-Indic and Persian digits, and the Arabic decimal and thousands signs, as Western ones.
  function western(v) {
    return String(v == null ? '' : v)
      .replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - 0x0660))
      .replace(/[\u06f0-\u06f9]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
      .replace(/\u066b/g, '.')
      .replace(/\u066c/g, ',');
  }
  // A cell as one line of lower case text, its spaces collapsed.
  const squash = (v) => western(v).replace(/\s+/g, ' ').trim().toLowerCase();
  const plain = (v) => String(v == null ? '' : v).replace(/\s+/g, ' ').trim();

  // A part number or model to compare: lower case, with spaces, hyphens, dots, slashes and underscores taken out.
  function normPart(s) {
    return String(s == null ? '' : s).toLowerCase().replace(/[\s\-\u2010-\u2015\u2212._/]/g, '');
  }

  const round = (n) => Math.round(n * 10000) / 10000;

  // A unit cost from a cell, or null. Currency words and signs and thousands separators are taken out; what is left
  // must be a plain number above 0. A cell written another way, such as 1.061,42, gives null, so the line is skipped
  // rather than read as a wrong cost.
  function readCost(cell) {
    if (typeof cell === 'number') return isFinite(cell) && cell > 0 ? round(cell) : null;
    const s = western(cell).replace(/[\u00a0\u202f]/g, ' ')
      .replace(/\u0631\.?\s?\u0633\.?|\u0631\u064a\u0627\u0644|sar|sr|usd|\$/gi, '').trim();
    let n;
    if (/^\d+(\.\d+)?$/.test(s)) n = Number(s);
    else if (/^\d{1,3}(,\d{3})+(\.\d+)?$/.test(s)) n = Number(s.replace(/,/g, ''));
    else if (/^\d{1,3}( \d{3})+(\.\d+)?$/.test(s)) n = Number(s.replace(/ /g, ''));
    else return null;
    return isFinite(n) && n > 0 ? round(n) : null;
  }

  const two = (n) => String(n).padStart(2, '0');
  // A date from a cell, as YYYY-MM-DD, or null: dd-mm-yyyy and dd/mm/yyyy (day first always), yyyy-mm-dd, or Excel's
  // day number, which is how the xlsx reader gives a cell kept as a date.
  function readDate(cell) {
    const s = western(cell).trim();
    let x = /^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})$/.exec(s);
    let y;
    let m;
    let d;
    if (x) { d = +x[1]; m = +x[2]; y = +x[3]; }
    else if ((x = /^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/.exec(s))) { y = +x[1]; m = +x[2]; d = +x[3]; }
    else if (/^\d+(\.\d+)?$/.test(s) && Number(s) >= 30000 && Number(s) <= 60000) {
      return new Date(Date.UTC(1899, 11, 30) + Math.floor(Number(s)) * 86400000).toISOString().slice(0, 10);
    } else return null;
    const iso = y + '-' + two(m) + '-' + two(d);
    const t = Date.UTC(y, m - 1, d);
    return y >= 1900 && isFinite(t) && new Date(t).toISOString().slice(0, 10) === iso ? iso : null;
  }

  // ---- the header row

  const COST_RE = /^(u\.? ?cost|unit cost|cost per unit|unit cost price|\u062a\u0643\u0644\u0641\u0629 \u0627\u0644\u0648\u062d\u062f\u0629)/;
  // Selling price, rate, markup, discount, vendor price and profit are never the cost, even when the header says cost.
  const NOT_COST_RE = /price|rate|%|discount|vendor|profit/;
  function isCostHead(h) {
    const s = squash(h);
    return COST_RE.test(s) && !NOT_COST_RE.test(s.replace(/^unit cost price/, 'unit cost'));
  }
  function currencyOf(h) {
    const s = squash(h);
    if (/\b(sar|sr)\b|\u0631\.?\s?\u0633/.test(s)) return 'SAR';
    if (/\busd\b|\$/.test(s)) return 'USD';
    const m = /\b(eur|gbp|aed)\b/.exec(s);
    return m ? m[1].toUpperCase() : null;
  }
  const head = (h) => squash(h).replace(/\s*:$/, '');
  const PART_HEADS = ['part number', 'part no', 'part no.', 'part #', 'model', 'model number', 'model no', 'model no.', 'item code', 'product code',
    '\u0631\u0642\u0645 \u0627\u0644\u0642\u0637\u0639\u0629', '\u0627\u0644\u0637\u0631\u0627\u0632'];
  const DESC_HEADS = ['description', '\u0627\u0644\u0648\u0635\u0641'];
  const ITEM_HEADS = ['item', '\u0627\u0644\u0628\u0646\u062f'];
  const MAKER_HEADS = ['manufacturer', 'maker', 'brand', 'make', '\u0627\u0644\u0634\u0631\u0643\u0629 \u0627\u0644\u0645\u0635\u0646\u0639\u0629', '\u0627\u0644\u0635\u0627\u0646\u0639', '\u0627\u0644\u0645\u0627\u0631\u0643\u0629'];
  // The line number column, as "#" in the quote export.
  const NUMBER_HEADS = ['#', 'no', 'no.', 's/n', 'sn', 'sl', 'sl no', 'sl. no.', 'sr', 'sr no', 'sr. no.', '\u0645'];
  const DATE_RE = /^(date|\u0627\u0644\u062a\u0627\u0631\u064a\u062e)$/;
  const QUOTE_REF_RE = /^(quot\.? ?ref|quote ref|quotation ref)\.?$/;
  const REF_RE = /^ref\.?$/;
  // Rows that hold a sum, not a product.
  const SUM_RE = /^(total|sub ?total|grand total|vat|\u0627\u0644\u0625\u062c\u0645\u0627\u0644\u064a|\u0627\u0644\u0645\u062c\u0645\u0648\u0639|\u0636\u0631\u064a\u0628\u0629)/;
  const find = (cells, names) => cells.findIndex((c) => names.includes(head(c)));

  // The next filled cell to the right of a label, within a few cells.
  function rightOf(row, i) {
    for (let j = i + 1; j < row.length && j <= i + 6; j++) if (plain(row[j])) return plain(row[j]);
    return '';
  }

  // Reads every sheet of one workbook. sheets is [{ name, rows }], rows as the xlsx reader gives them. On each sheet the
  // header row is the first with a unit cost column. Returns { lines, date, ref, problem, noCost }: each line is
  // { sheet, row, part, makerText, text, cost, currency }; date and ref come from the cells right of "Date:" and
  // "Quot ref:" above a header, or are null; problem is 'no_cost_column' when no sheet has one, and noCost names the
  // sheets with content but no unit cost column. The cells right of "To:" and "Address:" are never read.
  function readPriceSheets(sheets, fileName) {
    const lines = [];
    const noCost = [];
    let date = null;
    let ref = null;
    let plainRef = null;
    let found = false;
    (sheets || []).forEach((sheet) => {
      const rows = (sheet.rows || []).map((r) => Array.from(r || [], (c) => (c == null ? '' : String(c))));
      const nums = (sheet.rows || []).map((r, i) => (r && r.n) || i + 1);
      const at = rows.findIndex((r) => r.some(isCostHead));
      if (at < 0) {
        if (rows.some((r) => r.some((c) => plain(c)))) noCost.push(String(sheet.name || ''));
        return;
      }
      found = true;
      for (let i = 0; i < at; i++) {
        rows[i].forEach((c, j) => {
          const h = head(c);
          if (!date && DATE_RE.test(h)) date = readDate(rightOf(rows[i], j));
          else if (!ref && QUOTE_REF_RE.test(h)) ref = rightOf(rows[i], j).slice(0, REF_MAX) || null;
          else if (!plainRef && REF_RE.test(h)) plainRef = rightOf(rows[i], j).slice(0, REF_MAX) || null;
        });
      }
      const cells = rows[at];
      const costCol = cells.findIndex(isCostHead);
      const currency = currencyOf(cells[costCol]);
      const partCol = find(cells, PART_HEADS);
      const makerCol = find(cells, MAKER_HEADS);
      let descCol = find(cells, DESC_HEADS);
      if (descCol < 0) descCol = find(cells, ITEM_HEADS);
      const numCol = find(cells, NUMBER_HEADS);
      // With no part number column, the line begins with its part number: the first filled cell after the line
      // number, up to the description. The quote export keeps it there, under an empty header left of Description.
      const from = numCol >= 0 ? numCol + 1 : (descCol >= 0 ? descCol : 0);
      const to = descCol >= from ? descCol : costCol - 1;
      for (let i = at + 1; i < rows.length; i++) {
        const row = rows[i];
        const cost = readCost(row[costCol]);
        if (cost === null) continue;
        const first = row.map(plain).find((c) => c && !/^\d+(\.\d+)?$/.test(western(c)));
        if (first && SUM_RE.test(squash(first))) continue;
        let partAt = -1;
        if (partCol >= 0) partAt = plain(row[partCol]) ? partCol : -1;
        else for (let j = from; j <= to && j < costCol; j++) if (plain(row[j])) { partAt = j; break; }
        if (partAt < 0) continue;
        const before = row.slice(0, costCol).map(plain);
        const makerText = makerCol >= 0 ? plain(row[makerCol]) : before.slice(partAt + 1).filter(Boolean).join(' | ');
        lines.push({
          sheet: String(sheet.name || ''), row: nums[i], part: plain(row[partAt]), makerText,
          text: before.filter(Boolean).join(' | ').slice(0, TEXT_MAX), cost, currency
        });
      }
    });
    return { lines, date, ref: ref || plainRef, problem: found ? null : 'no_cost_column', noCost };
  }

  // ---- matching

  const keyOf = (p) => (p.maker + '|' + p.model).toLowerCase().replace(/\s+/g, ' ');

  // Matches each line to a product of the list: a product matches when the line's part equals its model, or starts
  // with it and the model is 4 characters or more, spaces, hyphens, dots and slashes left out; the longest model
  // wins. When several products share that model, the maker on the line decides. Each line comes back with match
  // 'one' and its product's key, 'many' with the keys to pick from, or 'none'.
  function matchLines(lines, products) {
    const byModel = new Map();
    (products || []).forEach((p) => {
      const n = normPart(p.model);
      if (!n) return;
      if (!byModel.has(n)) byModel.set(n, []);
      byModel.get(n).push(p);
    });
    return (lines || []).map((l) => {
      const out = Object.assign({}, l, { match: 'none', candidates: [] });
      const part = normPart(l.part);
      let found = null;
      for (let len = part.length; len > 0 && !found; len--) {
        if (len < part.length && len < 4) break;
        found = byModel.get(part.slice(0, len)) || null;
      }
      if (!found) return out;
      let pick = found;
      if (found.length > 1) {
        const text = normPart(l.makerText);
        pick = found.filter((p) => normPart(p.maker) && text.includes(normPart(p.maker)));
      }
      if (pick.length === 1) return Object.assign(out, { match: 'one', key: keyOf(pick[0]) });
      return Object.assign(out, { match: 'many', candidates: (pick.length > 1 ? pick : found).map(keyOf) });
    });
  }

  window.TakeoffPrices = { readPriceSheets, matchLines, normPart, readCost, readDate };
})();
