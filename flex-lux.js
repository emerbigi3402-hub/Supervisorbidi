/* =====================================================================
 * การ์ด Flex สไตล์ตั๋วหรู โทนกรมท่า-ทอง ลายเหล็กดัดยุโรป (แสงทองวิ่ง)
 * ใช้ร่วมกันทั้งหน้า index.html และ share.html ของระบบพยาบาลตรวจการ
 * ลายเหล็กดัดใช้ชุดเดียวกับการ์ดของระบบปฏิทินงานกลุ่มการพยาบาล
 * ===================================================================== */
(function (global) {
  'use strict';

  var ORN_BASE = 'https://aomaree12.github.io/Nursing-Department/flex/';
  var FX = {
    navy: '#0F1B4C', navy2: '#18265F', gold: '#D4AF37', goldSoft: '#EBD28C', goldDeep: '#9C7A2E',
    cream: '#FAF5E8', cream2: '#EFE4C8', stub1: '#F3E6C1', stub2: '#E1CB93',
    ink: '#1B2559', muted: '#5E6386', line: '#E1CB93'
  };
  var DEFAULT_AVATAR = 'https://aomaree12.github.io/Nursing-Department/flex/meeting.png';
  var MAX_ITEMS = 60;

  function s(v) { return (v === undefined || v === null) ? '' : String(v); }
  function nonEmpty(v, d) { var t = s(v).trim(); return t ? t : (d || '-'); }

  /** ลิงก์ Google Drive ทุกแบบ -> ลิงก์รูปโดยตรงที่ LINE และเบราว์เซอร์เปิดได้ */
  function driveImg(url, width) {
    var u = s(url).trim();
    if (!u) return '';
    var m = u.match(/\/d\/([\w-]{20,})/) || u.match(/[?&]id=([\w-]{20,})/);
    if (m && /google/.test(u)) return 'https://lh3.googleusercontent.com/d/' + m[1] + '=w' + (width || 320);
    return /^https:\/\//i.test(u) ? u : '';
  }

  function firstName(full) {
    var t = s(full).replace(/^(นางสาว|นาง|นาย|น\.ส\.|ดร\.|พว\.)\s*/, '').trim();
    return t ? t.split(/\s+/)[0] : '';
  }

  function spaced(t) {
    return s(t).split(' ').map(function (w) { return w.split('').join(' '); }).join('   ');
  }

  function iconForLabel(label) {
    if (label.indexOf('วันที่') > -1) return '📅';
    if (label.indexOf('เวร') > -1 && label.indexOf('แพทย์') === -1) return '🕐';
    if (label.indexOf('Staff') > -1) return '👩‍⚕️';
    if (label.indexOf('Train') > -1) return '🎓';
    if (label.indexOf('แพทย์') > -1) return '👨‍⚕️';
    if (label.indexOf('Respirator') > -1) return '🫁';
    if (label.indexOf('HFNC') > -1) return '💨';
    if (label.indexOf('ตึก') > -1) return '🏥';
    if (label.indexOf('รวมยอด') > -1) return '📊';
    if (['DHF', 'DF', 'Influenza', 'Acute Diarrhea', 'TB', 'HIV', 'RSV', 'Covid', 'Monkeypox'].some(function (k) { return label.indexOf(k) > -1; })) return '🦠';
    return '✦';
  }

  /** แปลงข้อความในกล่อง (label : value) เป็นรายการแถวของการ์ด */
  function itemsFromText(rawText) {
    var lines = s(rawText).split('\n'), items = [], blank = 0, i = 0;
    function row(label, value) { items.push({ t: 'row', label: label, value: value || '-' }); }
    while (i < lines.length) {
      var tr = lines[i].trim();
      if (!tr) { blank++; if (blank === 1 && items.length) items.push({ t: 'sep' }); i++; continue; }
      blank = 0;
      var dbl = tr.match(/^(.{1,40}?)\s*:\s*(.+?)\s*\/\s*(.{1,40}?)\s*:\s*(.+)$/);
      if (dbl) { row(dbl[1].trim(), dbl[2].trim()); row(dbl[3].trim(), dbl[4].trim()); i++; continue; }
      var c = tr.indexOf(':');
      if (c > -1 && c < 40 && tr.charAt(0) !== '(') {
        var label = tr.substring(0, c).trim(), value = tr.substring(c + 1).trim();
        if (!value && i + 1 < lines.length && lines[i + 1].trim()) { value = lines[i + 1].trim(); i++; }
        row(label, value);
      } else if (tr.indexOf('(***') === 0) {
        items.push({ t: 'sub', text: tr });
      } else {
        items.push({ t: 'text', text: tr });
      }
      i++;
    }
    while (items.length && items[items.length - 1].t === 'sep') items.pop();
    return items;
  }

  /** อ่านการ์ดแบบเดิมที่ได้จากเซิร์ฟเวอร์ (flexData) กลับเป็นหัวเรื่อง + รายการแถว */
  function parseLegacyFlex(msg) {
    var out = { altText: '', title: '', subtitle: '', items: [], footerUri: '' };
    if (!msg) return out;
    out.altText = s(msg.altText);
    var b = msg.contents || {};
    if (b.type === 'carousel' && b.contents && b.contents.length) b = b.contents[0];
    try {
      var hc = (b.header && b.header.contents) || [];
      hc.forEach(function (c) {
        if (c.type === 'box') {
          var texts = (c.contents || []).filter(function (x) { return x.type === 'text'; });
          if (texts.length) out.title = texts[texts.length - 1].text;
        } else if (c.type === 'text') {
          if (!out.title) out.title = c.text; else out.subtitle = c.text;
        }
      });
    } catch (e) {}
    function walk(list) {
      (list || []).forEach(function (c) {
        if (!c) return;
        if (c.type === 'separator') { if (out.items.length && out.items[out.items.length - 1].t !== 'sep') out.items.push({ t: 'sep' }); return; }
        if (c.type === 'text') {
          if (/^…/.test(c.text)) return;
          out.items.push(/^\(\*\*\*/.test(c.text) ? { t: 'sub', text: c.text } : { t: 'text', text: c.text });
          return;
        }
        if (c.type === 'box') {
          var texts = (c.contents || []).filter(function (x) { return x.type === 'text'; });
          if (c.layout === 'baseline' && texts.length >= 2) {
            var t = texts.length >= 3 ? texts.slice(-2) : texts;
            out.items.push({ t: 'row', label: s(t[0].text), value: s(t[1].text) });
          } else {
            walk(c.contents);
          }
        }
      });
    }
    walk(b.body && b.body.contents);
    while (out.items.length && out.items[out.items.length - 1].t === 'sep') out.items.pop();
    try {
      (b.footer.contents || []).forEach(function (c) { if (c.type === 'button' && c.action && c.action.uri && !out.footerUri) out.footerUri = c.action.uri; });
    } catch (e) {}
    return out;
  }

  /** บรรทัดแบบ "ตึก 3/2   4 ราย" หรือ "วันที่ 4/12/2569" ให้แสดงเป็นแถวหัวข้อ-ค่า สวยงามแบบเดียวกัน */
  function normalizeItems(items) {
    return (items || []).map(function (it) {
      if (it.t !== 'text') return it;
      var t = s(it.text).trim(), m;
      if ((m = t.match(/^(.+?)\s+(\d+(?:\.\d+)?\s*ราย)$/))) return { t: 'row', label: m[1].trim(), value: m[2].replace(/\s+/g, ' ') };
      if ((m = t.match(/^(วันที่|เวร)\s+(.+)$/))) return { t: 'row', label: m[1], value: m[2].trim() };
      if (!/\d/.test(t) && t.length <= 60) return { t: 'head', text: t };
      return it;
    });
  }

  /** หาชื่อพยาบาลตรวจการ (Staff) จากรายการแถว */
  function supervisorFromItems(items) {
    for (var i = 0; i < (items || []).length; i++) {
      var it = items[i];
      if (it.t === 'row' && /Staff/i.test(it.label)) return s(it.value).split('/')[0].trim();
    }
    for (var j = 0; j < (items || []).length; j++) {
      var r = items[j];
      if (r.t === 'row' && r.label.indexOf('พยาบาลตรวจการ') > -1) return s(r.value).split('/')[0].trim();
    }
    return '';
  }

  /** ดึงวันที่/เวร จากรายการแถว เพื่อทำป้ายต้นขั้วตั๋ว */
  function stubFromItems(items) {
    var date = '', shift = '';
    (items || []).forEach(function (it) {
      var label = it.t === 'row' ? it.label : '', val = it.t === 'row' ? it.value : s(it.text);
      if (!date && (label.indexOf('วันที่') > -1 || /^วันที่\s/.test(val))) date = label ? val : val.replace(/^วันที่\s*/, '');
      if (!shift && (label === 'เวร' || /^เวร(เช้า|บ่าย|ดึก|\s)/.test(val))) shift = label ? val : val.replace(/^เวร\s*/, 'เวร');
    });
    return [date, shift].filter(Boolean).join('  •  ');
  }

  function rowBox(it) {
    if (it.t === 'sep') return { type: 'separator', margin: 'md', color: FX.line };
    if (it.t === 'sub') return { type: 'text', text: nonEmpty(it.text), size: 'xxs', color: FX.muted, wrap: true, margin: 'xs' };
    if (it.t === 'head') return { type: 'text', text: '❖  ' + nonEmpty(it.text), size: 'sm', color: FX.goldDeep, weight: 'bold', wrap: true, margin: 'md' };
    if (it.t === 'text') return { type: 'text', text: nonEmpty(it.text), size: 'sm', color: FX.ink, weight: 'bold', wrap: true, margin: 'sm' };
    return {
      type: 'box', layout: 'baseline', spacing: 'sm', margin: 'sm',
      contents: [
        { type: 'text', text: iconForLabel(it.label), size: 'xs', flex: 0, color: FX.goldDeep },
        { type: 'text', text: nonEmpty(it.label), size: 'xs', color: FX.muted, flex: 4, wrap: true },
        { type: 'text', text: nonEmpty(it.value), size: 'sm', color: FX.ink, weight: 'bold', flex: 6, wrap: true }
      ]
    };
  }

  function corner(name, pos) {
    var box = { type: 'box', layout: 'vertical', position: 'absolute', width: '46px', height: '46px', contents: [
      { type: 'image', url: ORN_BASE + name + '.png', size: 'full', aspectRatio: '1:1', aspectMode: 'fit', animated: true }
    ] };
    Object.keys(pos).forEach(function (k) { box[k] = pos[k]; });
    return box;
  }

  function avatarBlock(photoUrl, name) {
    var url = driveImg(photoUrl, 240) || DEFAULT_AVATAR;
    var block = {
      type: 'box', layout: 'vertical', flex: 0, width: '72px', alignItems: 'center', spacing: 'xs',
      contents: [
        { type: 'box', layout: 'vertical', width: '62px', height: '62px', cornerRadius: '31px', borderWidth: '3px', borderColor: FX.gold, backgroundColor: FX.cream, paddingAll: '0px',
          contents: [{ type: 'image', url: url, size: 'full', aspectRatio: '1:1', aspectMode: 'cover' }] }
      ]
    };
    var fn = firstName(name);
    if (fn) block.contents.push({ type: 'text', text: fn, size: 'xxs', color: FX.goldSoft, align: 'center', wrap: false });
    return block;
  }

  /**
   * สร้างข้อความ Flex
   * opts: { altText, title, subtitle, eyebrow, items | rawText, photoUrl, reporterName, footerUri, footerLabel }
   */
  function build(opts) {
    opts = opts || {};
    var items = normalizeItems(opts.items || itemsFromText(opts.rawText));
    var truncated = false;
    if (items.length > MAX_ITEMS) { items = items.slice(0, MAX_ITEMS); truncated = true; }
    var reporter = opts.reporterName || supervisorFromItems(items);
    var stub = opts.stubText || stubFromItems(items);
    if (stub) {
      items = items.filter(function (it) { return !(it.t === 'row' && (it.label === 'วันที่' || it.label === 'เวร')); });
      while (items.length && items[0].t === 'sep') items.shift();
    }

    var ticket = [];
    if (stub) {
      ticket.push({
        type: 'box', layout: 'horizontal', cornerRadius: '10px', paddingAll: '8px', margin: 'none',
        background: { type: 'linearGradient', angle: '90deg', startColor: FX.stub1, endColor: FX.stub2 },
        contents: [{ type: 'text', text: '🎫  ' + stub, size: 'xs', weight: 'bold', color: FX.ink, wrap: true, align: 'center' }]
      });
    }
    items.forEach(function (it) { ticket.push(rowBox(it)); });
    if (truncated) ticket.push({ type: 'text', text: '…ดูรายละเอียดฉบับเต็มในระบบ', size: 'xxs', color: FX.muted, style: 'italic', margin: 'md', wrap: true });
    if (!ticket.length) ticket.push({ type: 'text', text: '-', size: 'sm', color: FX.ink });

    var footer = [];
    if (opts.footerUri) {
      footer.push({
        type: 'box', layout: 'vertical', cornerRadius: '22px', paddingAll: '10px', margin: 'md',
        background: { type: 'linearGradient', angle: '90deg', startColor: FX.goldDeep, centerColor: FX.goldSoft, endColor: FX.goldDeep },
        action: { type: 'uri', label: 'share', uri: opts.footerUri },
        contents: [{ type: 'text', text: opts.footerLabel || '🔗 แชร์ต่อในไลน์', size: 'sm', weight: 'bold', color: FX.navy, align: 'center' }]
      });
    }
    footer.push({ type: 'text', text: 'ระบบบันทึกข้อมูลเวรพยาบาลตรวจการ • สถาบันบำราศนราดูร', size: 'xxs', color: FX.goldSoft, align: 'center', wrap: true, margin: 'md' });

    var frame = {
      type: 'box', layout: 'vertical', cornerRadius: '16px', borderWidth: '2px', borderColor: FX.gold, paddingAll: '0px',
      background: { type: 'linearGradient', angle: '160deg', startColor: FX.navy2, endColor: FX.navy },
      contents: [
        // หัวการ์ด
        { type: 'box', layout: 'horizontal', paddingTop: '22px', paddingStart: '44px', paddingEnd: '40px', paddingBottom: '4px', spacing: 'md',
          contents: [
            { type: 'box', layout: 'vertical', flex: 1, justifyContent: 'center', contents: [
              { type: 'text', text: opts.eyebrow || spaced('SUPERVISOR REPORT'), size: 'xxs', color: FX.goldSoft, wrap: true },
              { type: 'text', text: nonEmpty(opts.title, 'รายงานพยาบาลตรวจการ'), size: 'lg', weight: 'bold', color: FX.gold, wrap: true, margin: 'xs' },
              { type: 'text', text: nonEmpty(opts.subtitle, ' '), size: 'xxs', color: FX.cream, wrap: true, margin: 'xs' }
            ] },
            avatarBlock(opts.photoUrl, reporter)
          ] },
        // เส้นคั่นทอง
        { type: 'box', layout: 'vertical', paddingStart: '24px', paddingEnd: '24px', contents: [
          { type: 'image', url: ORN_BASE + 'divider.png', size: 'full', aspectRatio: '600:66', aspectMode: 'fit', animated: true }
        ] },
        // ตัวตั๋ว
        { type: 'box', layout: 'vertical', margin: 'none', paddingStart: '14px', paddingEnd: '14px', contents: [
          { type: 'box', layout: 'vertical', backgroundColor: FX.cream, cornerRadius: '14px', borderWidth: '1px', borderColor: FX.goldDeep, paddingAll: '14px', paddingTop: '18px', paddingBottom: '18px', contents: ticket.concat([
            { type: 'box', layout: 'vertical', position: 'absolute', offsetTop: '0px', offsetStart: '45%', width: '24px', height: '12px', contents: [
              { type: 'image', url: ORN_BASE + 'notch_top.png', size: 'full', aspectRatio: '2:1', aspectMode: 'fit' } ] },
            { type: 'box', layout: 'vertical', position: 'absolute', offsetBottom: '0px', offsetStart: '45%', width: '24px', height: '12px', contents: [
              { type: 'image', url: ORN_BASE + 'notch_bottom.png', size: 'full', aspectRatio: '2:1', aspectMode: 'fit' } ] }
          ]) }
        ] },
        // ปุ่ม + ท้ายการ์ด
        { type: 'box', layout: 'vertical', paddingStart: '44px', paddingEnd: '44px', paddingTop: '4px', paddingBottom: '30px', contents: footer },
        corner('corner_tl', { offsetTop: '2px', offsetStart: '2px' }),
        corner('corner_tr', { offsetTop: '2px', offsetEnd: '2px' }),
        corner('corner_bl', { offsetBottom: '2px', offsetStart: '2px' }),
        corner('corner_br', { offsetBottom: '2px', offsetEnd: '2px' })
      ]
    };

    return {
      type: 'flex',
      altText: nonEmpty(opts.altText, opts.title || 'รายงานพยาบาลตรวจการ').slice(0, 380),
      contents: {
        type: 'bubble', size: 'giga',
        body: { type: 'box', layout: 'vertical', paddingAll: '8px', backgroundColor: FX.navy, contents: [frame] }
      }
    };
  }

  global.SupFlex = {
    ORN_BASE: ORN_BASE, FX: FX,
    build: build, itemsFromText: itemsFromText, parseLegacyFlex: parseLegacyFlex, normalizeItems: normalizeItems,
    supervisorFromItems: supervisorFromItems, driveImg: driveImg, firstName: firstName
  };
})(typeof window !== 'undefined' ? window : this);
