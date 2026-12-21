/* 极简 XLSX 生成器（无依赖、纯前端）：只产出「各类型资源峰值时段」这一张工作表。
 * 导出样式与 tools/export_peak_hours.py（openpyxl）保持一致：
 *   · 字体 Microsoft YaHei 10；表头加粗白色字、填充 1F4E79
 *   · 数据行斑马纹 F7F9FC / FFFFFF，细边框 D9DEE7
 *   · 表头居中换行、行高 34、冻结首行；列宽 14/18/44/52/30/32/32
 *   · 数据行高 = 15 × 最大换行数 + 6；日期/机型居中，其余左对齐，垂直居中并换行
 * 文件结构：store 方式 ZIP（不压缩）+ 最小 OOXML（workbook / styles / sheet1），
 * 单元格用 inlineStr 写入，避免引入共享字符串表。
 */
(function (root) {
  'use strict';

  var XML_HEAD = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';

  /* ---------- UTF-8 / CRC32 / ZIP(store) ---------- */
  function utf8(str) {
    if (typeof TextEncoder !== 'undefined') {
      return new TextEncoder().encode(str);
    }
    var out = [];
    for (var i = 0; i < str.length; i++) {
      var c = str.charCodeAt(i);
      if (c < 0x80) {
        out.push(c);
      } else if (c < 0x800) {
        out.push(0xC0 | (c >> 6), 0x80 | (c & 63));
      } else if (c >= 0xD800 && c <= 0xDBFF && i + 1 < str.length) {
        var c2 = str.charCodeAt(++i);
        var cp = 0x10000 + ((c - 0xD800) << 10) + (c2 - 0xDC00);
        out.push(0xF0 | (cp >> 18), 0x80 | ((cp >> 12) & 63),
          0x80 | ((cp >> 6) & 63), 0x80 | (cp & 63));
      } else {
        out.push(0xE0 | (c >> 12), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));
      }
    }
    return new Uint8Array(out);
  }

  var CRC_TABLE = null;
  function crcTable() {
    if (CRC_TABLE) { return CRC_TABLE; }
    var t = new Uint32Array(256);
    for (var n = 0; n < 256; n++) {
      var c = n;
      for (var k = 0; k < 8; k++) {
        c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
      }
      t[n] = c >>> 0;
    }
    CRC_TABLE = t;
    return t;
  }

  function crc32(bytes) {
    var t = crcTable();
    var c = 0xFFFFFFFF;
    for (var i = 0; i < bytes.length; i++) {
      c = t[(c ^ bytes[i]) & 0xFF] ^ (c >>> 8);
    }
    return (c ^ 0xFFFFFFFF) >>> 0;
  }

  function zipStore(files) {
    var now = new Date();
    var year = now.getFullYear();
    if (year < 1980) { year = 1980; }
    var dosTime = (now.getHours() << 11) | (now.getMinutes() << 5) | (now.getSeconds() >> 1);
    var dosDate = ((year - 1980) << 9) | ((now.getMonth() + 1) << 5) | now.getDate();

    var entries = files.map(function (f) {
      var name = utf8(f.name);
      var data = f.data;
      return { name: name, data: data, crc: crc32(data), offset: 0 };
    });

    var total = 0;
    var cdSize = 0;
    entries.forEach(function (e) {
      e.offset = total;
      total += 30 + e.name.length + e.data.length;
      cdSize += 46 + e.name.length;
    });

    var out = new Uint8Array(total + cdSize + 22);
    var pos = 0;
    function u16(v) {
      out[pos++] = v & 0xFF;
      out[pos++] = (v >>> 8) & 0xFF;
    }
    function u32(v) {
      out[pos++] = v & 0xFF;
      out[pos++] = (v >>> 8) & 0xFF;
      out[pos++] = (v >>> 16) & 0xFF;
      out[pos++] = (v >>> 24) & 0xFF;
    }
    function raw(arr) {
      out.set(arr, pos);
      pos += arr.length;
    }

    entries.forEach(function (e) {
      u32(0x04034b50);
      u16(20); u16(0x0800); u16(0);
      u16(dosTime); u16(dosDate);
      u32(e.crc); u32(e.data.length); u32(e.data.length);
      u16(e.name.length); u16(0);
      raw(e.name);
      raw(e.data);
    });

    var cdStart = pos;
    entries.forEach(function (e) {
      u32(0x02014b50);
      u16(20); u16(20); u16(0x0800); u16(0);
      u16(dosTime); u16(dosDate);
      u32(e.crc); u32(e.data.length); u32(e.data.length);
      u16(e.name.length); u16(0); u16(0);
      u16(0); u16(0); u32(0);
      u32(e.offset);
      raw(e.name);
    });

    u32(0x06054b50);
    u16(0); u16(0);
    u16(entries.length); u16(entries.length);
    u32(cdSize); u32(cdStart);
    u16(0);
    return out;
  }

  /* ---------- 样式（对应 openpyxl 产出的 6 个 cellXfs） ---------- */
  var STYLES_XML = XML_HEAD +
    '<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
    '<numFmts count="0"/>' +
    '<fonts count="3">' +
      '<font><name val="Calibri"/><family val="2"/><color rgb="FF000000"/><sz val="11"/></font>' +
      '<font><name val="Microsoft YaHei"/><b val="1"/><color rgb="00FFFFFF"/><sz val="10"/></font>' +
      '<font><name val="Microsoft YaHei"/><sz val="10"/></font>' +
    '</fonts>' +
    '<fills count="5">' +
      '<fill><patternFill/></fill>' +
      '<fill><patternFill patternType="gray125"/></fill>' +
      '<fill><patternFill patternType="solid"><fgColor rgb="001F4E79"/></patternFill></fill>' +
      '<fill><patternFill patternType="solid"><fgColor rgb="00F7F9FC"/></patternFill></fill>' +
      '<fill><patternFill patternType="solid"><fgColor rgb="00FFFFFF"/></patternFill></fill>' +
    '</fills>' +
    '<borders count="2">' +
      '<border><left/><right/><top/><bottom/><diagonal/></border>' +
      '<border><left style="thin"><color rgb="00D9DEE7"/></left>' +
        '<right style="thin"><color rgb="00D9DEE7"/></right>' +
        '<top style="thin"><color rgb="00D9DEE7"/></top>' +
        '<bottom style="thin"><color rgb="00D9DEE7"/></bottom><diagonal/></border>' +
    '</borders>' +
    '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>' +
    '<cellXfs count="6">' +
      '<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>' +
      /* 1：表头 */
      '<xf numFmtId="0" fontId="1" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1">' +
        '<alignment horizontal="center" vertical="center" wrapText="1"/></xf>' +
      /* 2/3：斑马纹第 1 行（居中 / 左对齐） */
      '<xf numFmtId="0" fontId="2" fillId="3" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1">' +
        '<alignment horizontal="center" vertical="center" wrapText="1"/></xf>' +
      '<xf numFmtId="0" fontId="2" fillId="3" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1">' +
        '<alignment horizontal="left" vertical="center" wrapText="1"/></xf>' +
      /* 4/5：斑马纹第 2 行（居中 / 左对齐） */
      '<xf numFmtId="0" fontId="2" fillId="4" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1">' +
        '<alignment horizontal="center" vertical="center" wrapText="1"/></xf>' +
      '<xf numFmtId="0" fontId="2" fillId="4" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1">' +
        '<alignment horizontal="left" vertical="center" wrapText="1"/></xf>' +
    '</cellXfs>' +
    '<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>' +
    '</styleSheet>';

  /* ---------- 工作表 ---------- */
  function numText(v) {
    var n = Number(v);
    if (!isFinite(n)) { return String(v); }
    return String(parseFloat(n.toFixed(6)));
  }

  function headDefs(overall, single, run) {
    return [
      { name: '日期(按天)', width: 14, center: true },
      { name: 'NPU类型', width: 18, center: true },
      { name: '整体峰值时间段（占用 ÷ 该卡总资源 ≥ ' + numText(overall) + '%）', width: 44 },
      { name: '单一产品峰值时间段（占用 ÷ 该卡总资源 ≥ ' + numText(single) + '%）', width: 52 },
      { name: '单产品 ≥' + numText(single) + '% 总时长（各产品累计）', width: 30 },
      { name: '单产品最长连续 ≥' + numText(single) + '% 总时长', width: 32 },
      { name: '单产品最长连续 ≥' + numText(run) + '% 总时长', width: 32 }
    ];
  }

  function colName(i) {
    return String.fromCharCode(65 + i);
  }

  function xmlEsc(s) {
    return String(s)
      .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  function cellXml(ref, style, text) {
    var s = (text == null) ? '' : String(text);
    var preserve = /[\n\r]/.test(s) || /^\s|\s$/.test(s);
    return '<c r="' + ref + '" s="' + style + '" t="inlineStr"><is><t' +
      (preserve ? ' xml:space="preserve"' : '') + '>' + xmlEsc(s) + '</t></is></c>';
  }

  function buildSheet(rows, opts) {
    var heads = headDefs(opts.overall, opts.single, opts.run);
    var lastCol = colName(heads.length - 1);
    var lastRow = rows.length + 1;
    var out = [];
    out.push(XML_HEAD);
    out.push('<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">');
    out.push('<dimension ref="A1:' + lastCol + lastRow + '"/>');
    out.push('<sheetViews><sheetView workbookViewId="0">' +
      '<pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/>' +
      '<selection pane="bottomLeft" activeCell="A2" sqref="A2"/></sheetView></sheetViews>');
    out.push('<sheetFormatPr baseColWidth="8" defaultRowHeight="15"/>');
    out.push('<cols>');
    heads.forEach(function (h, i) {
      out.push('<col min="' + (i + 1) + '" max="' + (i + 1) + '" width="' + h.width +
        '" customWidth="1"/>');
    });
    out.push('</cols><sheetData>');
    out.push('<row r="1" ht="34" customHeight="1">');
    heads.forEach(function (h, i) {
      out.push(cellXml(colName(i) + '1', 1, h.name));
    });
    out.push('</row>');
    rows.forEach(function (row, ri) {
      var r = ri + 2;
      var vals = [row.date, row.model, row.overall, row.single, row.acc50, row.run50, row.run70];
      var lines = 1;
      vals.forEach(function (v) {
        var n = String(v == null ? '' : v).split('\n').length;
        if (n > lines) { lines = n; }
      });
      var zebra = (r - 2) % 2;
      var centerStyle = zebra === 0 ? 2 : 4;
      var leftStyle = zebra === 0 ? 3 : 5;
      out.push('<row r="' + r + '" ht="' + (15 * lines + 6) + '" customHeight="1">');
      vals.forEach(function (v, i) {
        out.push(cellXml(colName(i) + r, heads[i].center ? centerStyle : leftStyle,
          v == null ? '' : v));
      });
      out.push('</row>');
    });
    out.push('</sheetData>');
    out.push('<pageMargins left="0.75" right="0.75" top="1" bottom="1" header="0.5" footer="0.5"/>');
    out.push('</worksheet>');
    return out.join('');
  }

  function buildWorkbook(rows, opts) {
    opts = opts || {};
    var o = {
      overall: opts.overall == null ? 70 : opts.overall,
      single: opts.single == null ? 50 : opts.single,
      run: opts.run == null ? 70 : opts.run
    };
    var files = [
      { name: '[Content_Types].xml', data: utf8(XML_HEAD +
        '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
        '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
        '<Default Extension="xml" ContentType="application/xml"/>' +
        '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>' +
        '<Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>' +
        '<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>' +
        '</Types>') },
      { name: '_rels/.rels', data: utf8(XML_HEAD +
        '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
        '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>' +
        '</Relationships>') },
      { name: 'xl/workbook.xml', data: utf8(XML_HEAD +
        '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" ' +
        'xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">' +
        '<workbookPr/>' +
        '<bookViews><workbookView xWindow="0" yWindow="0" windowWidth="24000" windowHeight="12000"/></bookViews>' +
        '<sheets><sheet name="峰值时段" sheetId="1" r:id="rId1"/></sheets>' +
        '</workbook>') },
      { name: 'xl/_rels/workbook.xml.rels', data: utf8(XML_HEAD +
        '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
        '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>' +
        '<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>' +
        '</Relationships>') },
      { name: 'xl/styles.xml', data: utf8(STYLES_XML) },
      { name: 'xl/worksheets/sheet1.xml', data: utf8(buildSheet(rows || [], o)) }
    ];
    return zipStore(files);
  }

  root.XlsxPeak = { build: buildWorkbook, zipStore: zipStore, utf8: utf8 };
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = root.XlsxPeak;
  }
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this));
