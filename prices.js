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
    const s = western(cell).replace(/[\u00a0\u202f]/g, ' ').replace(MARKS_RE, '').trim();
    let n;
    if (/^\d+(\.\d+)?$/.test(s)) n = Number(s);
    else if (/^\d{1,3}(,\d{3})+(\.\d+)?$/.test(s)) n = Number(s.replace(/,/g, ''));
    else if (/^\d{1,3}( \d{3})+(\.\d+)?$/.test(s)) n = Number(s.replace(/ /g, ''));
    else return null;
    return isFinite(n) && n > 0 ? round(n) : null;
  }

  // Currency words and signs, as written beside a cost: the riyal's code, Arabic abbreviation, word and both signs
  // (U+FDFC and the new U+20C1), and the codes and signs of the other currencies taken.
  const MARKS_RE = /\u0631\.?\s?\u0633\.?|\u0631\u064a\u0627\u0644|[\ufdfc\u20c1]|\u062f\.?\s?\u0625\.?|\u062f\u0631\u0647\u0645|us\$|sar|sr|usd|eur|gbp|aed|[$\u20ac\u00a3]/gi;
  // A currency code on its own: no Latin letter right before or after it, so it may touch the digits (USD530, 530SR)
  // but is never part of a word.
  const code = (c) => new RegExp('(^|[^a-z])(' + c + ')([^a-z]|$)');
  const SAR_RE = code('sar|sr');
  const USD_RE = code('usd');
  const EUR_RE = code('eur');
  const GBP_RE = code('gbp');
  const AED_RE = code('aed');
  // The currency a piece of text names, or null: SAR, USD, EUR, GBP or AED, by code, sign or Arabic name, beside the
  // number or stuck to it on either side.
  function textCurrency(v) {
    const s = squash(v);
    if (SAR_RE.test(s) || /\u0631\.?\s?\u0633|\u0631\u064a\u0627\u0644|[\ufdfc\u20c1]/.test(s)) return 'SAR';
    if (USD_RE.test(s) || /\$/.test(s)) return 'USD';
    if (EUR_RE.test(s) || /\u20ac/.test(s)) return 'EUR';
    if (GBP_RE.test(s) || /\u00a3/.test(s)) return 'GBP';
    if (AED_RE.test(s) || /\u062f\.?\s?\u0625|\u062f\u0631\u0647\u0645/.test(s)) return 'AED';
    return null;
  }
  // The currency a cell's number format shows, or null: the sign in [$...-409], a quoted word, or a bare $, euro or
  // pound sign. A format with only a locale, such as [$-409], or none at all, names no currency.
  function formatCurrency(code) {
    if (!code) return null;
    const c = String(code);
    const named = [];
    c.replace(/\[\$([^\]-]*)(?:-[^\]]*)?\]/g, (m, sign) => { named.push(sign); return m; });
    c.replace(/"([^"]*)"/g, (m, word) => { named.push(word); return m; });
    for (const x of named) { const cur = textCurrency(x); if (cur) return cur; }
    const bare = c.replace(/\[[^\]]*\]/g, '').replace(/"[^"]*"/g, '');
    if (/\$/.test(bare)) return 'USD';
    if (/\u20ac/.test(bare)) return 'EUR';
    if (/\u00a3/.test(bare)) return 'GBP';
    return null;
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
  const currencyOf = (h) => textCurrency(h);
  const head = (h) => squash(h).replace(/\s*:$/, '');
  const PART_HEADS = ['part number', 'part no', 'part no.', 'part #', 'model', 'model number', 'model no', 'model no.', 'item code', 'product code',
    '\u0631\u0642\u0645 \u0627\u0644\u0642\u0637\u0639\u0629', '\u0627\u0644\u0637\u0631\u0627\u0632'];
  const DESC_HEADS = ['description', '\u0627\u0644\u0648\u0635\u0641'];
  const ITEM_HEADS = ['item', '\u0627\u0644\u0628\u0646\u062f'];
  const MAKER_HEADS = ['manufacturer', 'maker', 'brand', 'make', '\u0627\u0644\u0634\u0631\u0643\u0629 \u0627\u0644\u0645\u0635\u0646\u0639\u0629', '\u0627\u0644\u0635\u0627\u0646\u0639', '\u0627\u0644\u0645\u0627\u0631\u0643\u0629'];
  // The line number column, as "#" in the quote export.
  const NUMBER_HEADS = ['#', 'no', 'no.', 's/n', 'sn', 'sl', 'sl no', 'sl. no.', 'sr', 'sr no', 'sr. no.', '\u0645'];
  const QTY_HEADS = ['qty', 'qty.', 'quantity', "q'ty", '\u0627\u0644\u0643\u0645\u064a\u0629'];
  const UNIT_HEADS = ['unit', 'units', 'uom', 'u/m', '\u0627\u0644\u0648\u062d\u062f\u0629'];
  const DATE_RE = /^(date|\u0627\u0644\u062a\u0627\u0631\u064a\u062e)$/;
  const QUOTE_REF_RE = /^(quot\.? ?ref|quote ref|quotation ref)\.?$/;
  const REF_RE = /^ref\.?$/;
  // Rows that hold a sum, not a product.
  const SUM_RE = /^(total|sub ?total|grand total|vat|\u0627\u0644\u0625\u062c\u0645\u0627\u0644\u064a|\u0627\u0644\u0645\u062c\u0645\u0648\u0639|\u0636\u0631\u064a\u0628\u0629)/;
  const find = (cells, names) => cells.findIndex((c) => names.includes(head(c)));

  // A header row: a unit cost column, and beside it a description, part number, quantity or unit column. A note that
  // only starts with "Unit cost" is not one.
  const isHeader = (cells) => cells.some(isCostHead) && cells.some((c) => [DESC_HEADS, ITEM_HEADS, PART_HEADS, QTY_HEADS, UNIT_HEADS].some((names) => names.includes(head(c))));
  // The next filled cell to the right of a label, within a few cells, and where it is. With f, the row's formula
  // cells, a formula counts as filled even when the file kept no result for it.
  function rightOf(row, i, f) {
    for (let j = i + 1; j <= i + 6; j++) if (plain(row[j]) || (f && f[j])) return { text: plain(row[j]), at: j };
    return { text: '', at: -1 };
  }
  // The columns of one table, from its header row.
  function tableOf(cells) {
    const costCol = cells.findIndex(isCostHead);
    const partCol = find(cells, PART_HEADS);
    let descCol = find(cells, DESC_HEADS);
    if (descCol < 0) descCol = find(cells, ITEM_HEADS);
    const numCol = find(cells, NUMBER_HEADS);
    // With no part number column, the line begins with its part number: the first filled cell after the line
    // number, up to the description. The quote export keeps it there, under an empty header left of Description.
    const from = numCol >= 0 ? numCol + 1 : (descCol >= 0 ? descCol : 0);
    return { costCol, currency: currencyOf(cells[costCol]), partCol, makerCol: find(cells, MAKER_HEADS), descCol, from, to: descCol >= from ? descCol : costCol - 1 };
  }

  // Reads every sheet of one workbook. sheets is [{ name, rows }], rows as the xlsx reader gives them: every cell as
  // text, each row with its number in the sheet as n, the number format of a formatted cell in fmt, the cells in
  // one of Excel's own currency formats in localCur and the cells that hold a formula in f, each by column. A header row (see isHeader) starts a table, which runs to the next
  // header. Returns { lines, refused, date, dateFormula, ref, problem, noCost }:
  // - each line is { sheet, row, part, from, makerText, text, cost, currency, curFrom }, from saying whether its part
  //   came from a part number column ('part') or from the start of its text ('text'); part, text and sheet are cut to
  //   200 characters; a line needs a cost, and a part or a description; curFrom is 'header' or 'sender' when its cost
  //   cell is in one of Excel's own currency formats (the row's localCur), whose currency the file cannot say;
  // - refused lists { sheet, row, why: 'currency' }, the lines whose cost names another currency than its column;
  // - date and ref come from the cells right of "Date:" and "Quot ref:" above the first header, or are null; a date
  //   written by a formula is not read (dateFormula), as it gives the day the file was last saved;
  // - problem is 'no_cost_column' when no sheet has one, and noCost names the sheets with content but no header.
  // The cells right of "To:" and "Address:" are never read.
  function readPriceSheets(sheets, fileName) {
    const lines = [];
    const refused = [];
    const noCost = [];
    let date = null;
    let dateFormula = false;
    let ref = null;
    let plainRef = null;
    let found = false;
    (sheets || []).forEach((sheet) => {
      const raw = sheet.rows || [];
      const rows = raw.map((r) => Array.from(r || [], (c) => (c == null ? '' : String(c))));
      const nums = raw.map((r, i) => (r && r.n) || i + 1);
      const at = rows.findIndex(isHeader);
      if (at < 0) {
        if (rows.some((r) => r.some((c) => plain(c)))) noCost.push(String(sheet.name || ''));
        return;
      }
      found = true;
      for (let i = 0; i < at; i++) {
        rows[i].forEach((c, j) => {
          const h = head(c);
          if (!date && !dateFormula && DATE_RE.test(h)) {
            const x = rightOf(rows[i], j, raw[i].f);
            if (x.at >= 0 && raw[i].f && raw[i].f[x.at]) dateFormula = true;
            else date = readDate(x.text);
          } else if (!ref && QUOTE_REF_RE.test(h)) ref = rightOf(rows[i], j).text.slice(0, REF_MAX) || null;
          else if (!plainRef && REF_RE.test(h)) plainRef = rightOf(rows[i], j).text.slice(0, REF_MAX) || null;
        });
      }
      let tab = null;
      for (let i = at; i < rows.length; i++) {
        const row = rows[i];
        if (isHeader(row)) { tab = tableOf(row); continue; }
        const cost = readCost(row[tab.costCol]);
        if (cost === null) continue;
        const first = row.map(plain).find((c) => c && !/^\d+(\.\d+)?$/.test(western(c)));
        if (first && SUM_RE.test(squash(first))) continue;
        let partAt = -1;
        let from = 'text';
        if (tab.partCol >= 0 && plain(row[tab.partCol])) { partAt = tab.partCol; from = 'part'; }
        else if (tab.partCol >= 0) partAt = tab.descCol >= 0 && plain(row[tab.descCol]) ? tab.descCol : -1;
        else for (let j = tab.from; j <= tab.to && j < tab.costCol; j++) if (plain(row[j])) { partAt = j; break; }
        if (partAt < 0) continue;
        // The cell's own currency, from its text or its number format, must agree with its column's. One of Excel's
        // own currency formats (localCur) shows the currency of the computer that opens the file, so it says nothing:
        // the column's currency counts, or the sender's choice, and the line is marked so for the reviewer.
        const said = textCurrency(row[tab.costCol]);
        const local = !said && !!(raw[i].localCur && raw[i].localCur[tab.costCol]);
        const own = said || (local ? null : formatCurrency(raw[i].fmt && raw[i].fmt[tab.costCol]));
        if (own && tab.currency && own !== tab.currency) { refused.push({ sheet: String(sheet.name || '').slice(0, TEXT_MAX), row: nums[i], why: 'currency' }); continue; }
        const before = row.slice(0, tab.costCol).map(plain);
        const makerText = tab.makerCol >= 0 ? plain(row[tab.makerCol]) : before.slice(partAt + 1).filter(Boolean).join(' | ');
        const line = {
          sheet: String(sheet.name || '').slice(0, TEXT_MAX), row: nums[i], part: plain(row[partAt]).slice(0, TEXT_MAX), from, makerText,
          text: before.filter(Boolean).join(' | ').slice(0, TEXT_MAX), cost, currency: tab.currency || own || null
        };
        if (local) line.curFrom = tab.currency ? 'header' : 'sender';
        lines.push(line);
      }
    });
    return { lines, refused, date, dateFormula, ref: ref || plainRef, problem: found ? null : 'no_cost_column', noCost };
  }

  // ---- matching

  const keyOf = (p) => (p.maker + '|' + p.model).toLowerCase().replace(/\s+/g, ' ');

  // How many characters of raw text make up the first n characters of its normPart, or -1 when it is shorter.
  function rawLength(raw, n) {
    let got = 0;
    for (let i = 0; i < raw.length; i++) {
      if (normPart(raw[i])) got++;
      if (got === n) return i + 1;
    }
    return -1;
  }
  // A model found at the start of a line's text must end there: at the end of the text, a space, or punctuation
  // other than - _ / and dot, so a suffix letter (350C) or a suffix after a dash (350-W) is another product.
  function endsThere(raw, n) {
    const k = rawLength(raw, n);
    if (k < 0) return false;
    const next = raw.charAt(k);
    return !next || /\s/.test(next) || !/[\p{L}\p{N}\-_/.\u2010-\u2015\u2212]/u.test(next);
  }

  // Matches each line to a product of the list. A part from a part number column matches only a model that is the
  // same once spaces, hyphens, dots, slashes and underscores are left out. A part taken from a line's text also
  // matches a model of 4 characters or more at its start that ends there (see endsThere), the longest first; such a
  // match is not exact, and the page flags it. When several products share the model, the maker on the line
  // decides. Each line comes back with match 'one', its product's key and exact, 'many' with the keys to pick from,
  // or 'none'.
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
      const raw = String(l.part == null ? '' : l.part);
      const part = normPart(raw);
      let found = byModel.get(part) || null;
      const exact = !!found;
      if (!found && l.from !== 'part') {
        for (let len = part.length - 1; len >= 4 && !found; len--) {
          if (byModel.has(part.slice(0, len)) && endsThere(raw, len)) found = byModel.get(part.slice(0, len));
        }
      }
      if (!found) return out;
      let pick = found;
      if (found.length > 1) {
        const text = normPart(l.makerText);
        pick = found.filter((p) => normPart(p.maker) && text.includes(normPart(p.maker)));
      }
      if (pick.length === 1) return Object.assign(out, { match: 'one', key: keyOf(pick[0]), exact });
      return Object.assign(out, { match: 'many', candidates: (pick.length > 1 ? pick : found).map(keyOf), exact });
    });
  }

  window.TakeoffPrices = { readPriceSheets, matchLines, normPart, readCost, readDate, textCurrency, formatCurrency };
})();
