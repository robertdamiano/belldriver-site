// ============================================================
// REGISTRATION PDF (paper form layout)
// ============================================================

const JSPDF_SRC = 'https://cdn.jsdelivr.net/npm/jspdf@4.2.1/dist/jspdf.umd.min.js';
const JSPDF_SRI = 'sha384-qovJwSBbRDPP5cEjCp8S0UP66wrvnjaa60XMOGzTNanrThcrGfXfnZkvgY8N1KT3';

// Loaded on submit only, so the page itself stays light
const loadJsPdf = () => {
  if (window.jspdf) return Promise.resolve(window.jspdf.jsPDF);
  return new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = JSPDF_SRC;
    s.integrity = JSPDF_SRI;
    s.crossOrigin = 'anonymous';
    s.onload = () => resolve(window.jspdf.jsPDF);
    s.onerror = () => reject(new Error('Could not load PDF library'));
    document.head.appendChild(s);
  });
};

const buildRegistrationPdf = async (d) => {
  const JsPDF = await loadJsPdf();
  const doc = new JsPDF({ unit: 'pt', format: 'letter' });
  const L = 40, R = 572, W = R - L;
  const pad = (n) => String(n).padStart(2, '0');
  const now = d.submitted_at;

  // Label in bold, value in normal text, underline to the end of the box
  const field = (label, value, x, y, width) => {
    doc.setFont('helvetica', 'bold').setFontSize(8.5);
    doc.text(label, x, y);
    const start = x + doc.getTextWidth(label) + 4;
    const end = x + width - 8;
    doc.setLineWidth(0.5).line(start, y + 2, end, y + 2);
    if (!value) return;
    let size = 10.5;
    doc.setFont('helvetica', 'normal').setFontSize(size);
    while (size > 6.5 && doc.getTextWidth(value) > end - start - 4) doc.setFontSize(size -= 0.5);
    doc.text(value, start + 2, y);
  };
  const row = (y, ...cols) => {
    const total = cols.reduce((s, c) => s + (c[2] || 1), 0);
    let x = L;
    cols.forEach(([label, value, share = 1]) => {
      const w = W * share / total;
      field(label, value, x, y, w);
      x += w;
    });
  };
  // Box at a fixed x, label right-aligned before it, so stacked boxes line up
  const box = (label, checked, bx, y) => {
    doc.setFont('helvetica', 'bold').setFontSize(8.5).text(label, bx - 6, y, { align: 'right' });
    doc.rect(bx, y - 8, 10, 10);
    if (checked) doc.setFontSize(10).text('X', bx + 2, y);
  };
  // Labelled date parts ("DATE: DD __ MM __ YYYY __"), right-aligned to xEnd
  const dateParts = (parts, xEnd, y, labelSize, valueSize) => {
    const gap = 3, space = 6;
    doc.setFont('helvetica', 'bold').setFontSize(labelSize);
    const total = parts.reduce((s, [label, , lw]) => s + doc.getTextWidth(label) + gap + lw + space, 0) - space;
    let x = xEnd - total;
    parts.forEach(([label, value, lw]) => {
      doc.setFont('helvetica', 'bold').setFontSize(labelSize).text(label, x, y);
      x += doc.getTextWidth(label) + gap;
      if (lw) doc.setLineWidth(0.5).line(x, y + 2, x + lw, y + 2);
      if (value) doc.setFont('helvetica', 'normal').setFontSize(valueSize).text(value, x + lw / 2, y, { align: 'center' });
      x += lw + space;
    });
    return total;
  };

  // Header
  doc.setFont('helvetica', 'bold').setFontSize(16).text('BELL DRIVER EDUCATION INC.', L, 50);
  doc.setFont('helvetica', 'normal').setFontSize(9);
  doc.text('686 WILSON AVENUE TORONTO, ONTARIO. M3K 1E1', L, 64);
  doc.text('TEL: 416-551-1818     email: info@belldriver.ca', L, 76);
  dateParts([['DATE:', '', 0], ['DD', pad(now.getDate()), 22], ['MM', pad(now.getMonth() + 1), 22], ['YYYY', String(now.getFullYear()), 32]], R - 8, 50, 8, 8);
  doc.setFont('helvetica', 'bold').setFontSize(14).text('REGISTRATION FORM', L, 104);
  field('NAME OF HIGH SCHOOL:', d.high_school, 290, 104, R - 290);

  // Student section
  let y = 130;
  const step = 21;
  row(y, ['STUDENT NAME:', d.student_name]); y += step;
  row(y, ['ADDRESS:', d.address, 3], ['APT', d.apt, 1]); y += step;
  row(y, ['CITY:', d.city], ['POSTAL CODE:', d.postal_code]); y += step;
  row(y, ['MAIN INTERSECTION:', d.intersection_1, 1.25], ['&', d.intersection_2, 0.75]); y += step;
  row(y, ['HOME PHONE #', d.phone], ["STUDENT'S CELL #", d.cell]); y += step;
  const [ey, em, ed] = (d.license_expiry || '').split('/');
  const expW = dateParts([['DATE:', '', 0], ['YYYY', ey, 34], ['MM', em, 24], ['DD', ed, 24]], R - 8, y, 8.5, 10);
  field("DRIVER'S LIC #", d.license_number, L, y, W - expW - 4); y += step;
  row(y, ['STUDENT E-MAIL:', d.email]); y += step;
  row(y, ['HOW DID YOU HEAR ABOUT US?', d.how_heard]); y += step;
  row(y, ['COURSE REQUESTED:', d.course_label]); y += step - 4;

  // Terms
  doc.setFont('helvetica', 'normal').setFontSize(8);
  const terms = doc.splitTextToSize(d.terms_text, W - 16);
  const termsH = terms.length * 9.5 + 10;
  doc.setLineWidth(0.5).rect(L, y, W, termsH);
  doc.text(terms, L + 8, y + 13);
  y += termsH + 14;

  doc.setFont('helvetica', 'italic').setFontSize(8.5);
  const time = now.toLocaleTimeString('en-CA', { hour: 'numeric', minute: '2-digit' });
  doc.text(`Submitted online at belldriver.ca on ${now.getFullYear()}/${pad(now.getMonth() + 1)}/${pad(now.getDate())}, ${time.replace(/\.$/, '')}. Terms accepted by checkbox.`, L, y);
  y += 13;

  if (d.deposit_text) {
    doc.setFont('helvetica', 'bold').setFontSize(8).text('DEPOSIT AND COURSE CONFIRMATION:', L, y);
    doc.setFont('helvetica', 'normal');
    const dep = doc.splitTextToSize(d.deposit_text, W);
    doc.text(dep, L, y + 10);
    y += dep.length * 9.5 + 10;
  }
  y += 12;

  const online = d.program_type === 'Online';
  field('STUDENT SIGNATURE:', '', L, y, 400); box('IN CLASS:', !online, R - 10, y); y += 22;
  field('PARENT SIGNATURE:', '', L, y, 400); box('ONLINE:', online, R - 10, y); y += 18;

  // Office use (left blank for the office)
  doc.setLineWidth(1).line(L, y, R, y); y += 16;
  doc.setFont('helvetica', 'bold').setFontSize(10).text('OFFICE USE ONLY', L, y);
  doc.setFont('helvetica', 'normal').setFontSize(8).text('(red ink only)', L + 100, y);
  y += 20;
  row(y, ['COURSE#'], ['START DATE:'], ['END DATE:']); y += 20;
  row(y, ['CLASS INSTRUCTOR:'], ['APPT CARD GIVEN:']); y += 20;
  row(y, ['IN-CAR INSTRUCTOR:'], ['WORKSHEET GIVEN:']); y += 20;
  doc.setFont('helvetica', 'bold').setFontSize(8.5).text('PAYMENT', L, y); y += 16;
  for (let i = 1; i <= 4; i++) {
    row(y, [`${i}- cash`, '', 0.8], ['chq#', '', 1.1], ['amount', '', 1.1], ['DATE:', '', 1.6]); y += 18;
  }
  field('COMMENTS:', '', L, y, W); y += 18;
  field('', '', L, y, W); y += 18;
  field('', '', L, y, W); y += 22;
  row(y, ['ENROLLED:'], ['UPDATED:'], ['CERTIFIED:']);

  return doc.output('blob');
};
