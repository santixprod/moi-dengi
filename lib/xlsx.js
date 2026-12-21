// Минимальный генератор .xlsx (без сжатия) с фирменными стилями приложения.
// xlsx([{name, rows, widths}], {accent:'#6c5ce7', cur:'₸'}) -> Blob
// Ячейка: значение или {v, s}, где s — имя стиля из ST ниже. Первая строка листа — шапка (если sheet.head !== false).
(function () {
  const enc = new TextEncoder();
  const T = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  const crc = b => { let c = 0xFFFFFFFF; for (let i = 0; i < b.length; i++) c = T[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
  function zip(files) {
    const parts = [], cen = []; let off = 0;
    const u16 = v => [v & 255, (v >>> 8) & 255], u32 = v => [v & 255, (v >>> 8) & 255, (v >>> 16) & 255, (v >>> 24) & 255];
    files.forEach(([name, text]) => {
      const nb = enc.encode(name), db = enc.encode(text), c = crc(db);
      const head = [...u16(20), ...u16(0x0800), ...u16(0), ...u16(0), ...u16(0x21), ...u32(c), ...u32(db.length), ...u32(db.length), ...u16(nb.length), ...u16(0)];
      const loc = new Uint8Array([...u32(0x04034b50), ...head]);
      parts.push(loc, nb, db);
      cen.push(new Uint8Array([...u32(0x02014b50), ...u16(20), ...head, ...u16(0), ...u16(0), ...u16(0), ...u32(0), ...u32(off)]), nb);
      off += loc.length + nb.length + db.length;
    });
    const cs = cen.reduce((s, b) => s + b.length, 0);
    const end = new Uint8Array([...u32(0x06054b50), ...u16(0), ...u16(0), ...u16(files.length), ...u16(files.length), ...u32(cs), ...u32(off), ...u16(0)]);
    return new Blob([...parts, ...cen, end], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  }
  const x = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '');
  const col = i => { let s = ''; i++; while (i) { const m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = (i - m - 1) / 26; } return s; };
  // стили: [numFmt, font, fill]
  const ST = { def: [0, 0, 0], head: [0, 1, 2], money: [164, 0, 0], plus: [164, 2, 0], minus: [164, 3, 0], bold: [0, 4, 0], title: [0, 5, 0], sub: [0, 6, 0], total: [164, 4, 3], totalL: [0, 4, 3], pct: [165, 0, 0], kpi: [164, 7, 0], tint: [0, 0, 3] };
  const SN = Object.keys(ST);
  function styles(accent, cur) {
    const a = 'FF' + accent.replace('#', '').toUpperCase(), h = accent.replace('#', ''), mix = (v, k) => Math.round(v + (255 - v) * k);
    const tint = 'FF' + [0, 2, 4].map(i => mix(parseInt(h.substr(i, 2), 16), .88).toString(16).padStart(2, '0')).join('').toUpperCase();
    const cf = `#,##0 &quot;${x(cur).replace(/"/g, '')}&quot;;\\-#,##0 &quot;${x(cur).replace(/"/g, '')}&quot;`;
    return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
<numFmts count="2"><numFmt numFmtId="164" formatCode="${cf}"/><numFmt numFmtId="165" formatCode="0.0&quot;%&quot;"/></numFmts>
<fonts count="8"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font><font><sz val="11"/><color rgb="FF00A67E"/><name val="Calibri"/></font><font><sz val="11"/><color rgb="FFE5484D"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="18"/><color rgb="${a}"/><name val="Calibri"/></font><font><sz val="11"/><color rgb="FF8A87A0"/><name val="Calibri"/></font><font><b/><sz val="14"/><name val="Calibri"/></font></fonts>
<fills count="4"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="${a}"/><bgColor indexed="64"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="${tint}"/><bgColor indexed="64"/></patternFill></fill></fills>
<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>
<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
<cellXfs count="${SN.length}">${SN.map(k => { const [n, f, l] = ST[k]; return `<xf numFmtId="${n}" fontId="${f}" fillId="${l}" borderId="0" xfId="0"${n ? ' applyNumberFormat="1"' : ''}${f ? ' applyFont="1"' : ''}${l ? ' applyFill="1"' : ''}${k == 'head' ? ' applyAlignment="1"><alignment vertical="center"/></xf>' : '/>'}`; }).join('')}</cellXfs>
<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`;
  }
  function sheet(sh) {
    const cols = sh.widths ? '<cols>' + sh.widths.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join('') + '</cols>' : '';
    const head = sh.head !== false;
    const rows = sh.rows.map((r, ri) => `<row r="${ri + 1}"${head && ri === 0 ? ' ht="22" customHeight="1"' : ''}>` + r.map((c, ci) => {
      const o = c && typeof c === 'object' ? c : { v: c }, v = o.v, ref = col(ci) + (ri + 1);
      let s = o.s || (head && ri === 0 ? 'head' : typeof v === 'number' ? 'money' : 'def');
      const st = SN.indexOf(s) > 0 ? ` s="${SN.indexOf(s)}"` : '';
      if (v == null || v === '') return st ? `<c r="${ref}"${st}/>` : '';
      return typeof v === 'number' && isFinite(v) ? `<c r="${ref}"${st}><v>${v}</v></c>` : `<c r="${ref}" t="inlineStr"${st}><is><t xml:space="preserve">${x(v)}</t></is></c>`;
    }).join('') + '</row>').join('');
    const pane = head ? '<sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>' : '<sheetViews><sheetView workbookViewId="0" showGridLines="0"/></sheetViews>';
    return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">${pane}${cols}<sheetData>${rows}</sheetData>${head && sh.rows.length > 1 ? `<autoFilter ref="A1:${col(sh.rows[0].length - 1)}${sh.rows.length}"/>` : ''}</worksheet>`;
  }
  window.xlsx = function (sheets, opt = {}) {
    const f = [
      ['[Content_Types].xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${sheets.map((s, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}</Types>`],
      ['_rels/.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
      ['xl/workbook.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>${sheets.map((s, i) => `<sheet name="${x(s.name).slice(0, 31)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets>${sheets.some(s => s.head !== false && s.rows.length > 1) ? `<definedNames>${sheets.map((s, i) => s.head !== false && s.rows.length > 1 ? `<definedName name="_xlnm._FilterDatabase" localSheetId="${i}" hidden="1">'${x(s.name).slice(0, 31)}'!$A$1:$${col(s.rows[0].length - 1)}$${s.rows.length}</definedName>` : '').join('')}</definedNames>` : ''}</workbook>`],
      ['xl/_rels/workbook.xml.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${sheets.map((s, i) => `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}<Relationship Id="rId${sheets.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`],
      ['xl/styles.xml', styles(opt.accent || '#6c5ce7', opt.cur || '')],
      ...sheets.map((s, i) => [`xl/worksheets/sheet${i + 1}.xml`, sheet(s)])
    ];
    return zip(f);
  };
})();
