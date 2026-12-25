/**
 * ยอดโดเนทรวมสำหรับหน้า donations.html
 * วางต่อท้ายโค้ดเดิม (doPost) ในโปรเจกต์ Apps Script เดียวกัน ไม่ต้องลบของเดิม
 * ถ้ามี doGet อยู่แล้ว ต้องรวมเป็นฟังก์ชันเดียว เพราะมีได้แค่อันเดียว
 *
 * ส่งออกเฉพาะยอดรวมกับจำนวนรายการ ไม่ส่งอีเมล ชื่อแอค หรือสลิป
 */
const TOTAL_SHEET_ID = "";   // เว้นว่างได้ถ้าสคริปต์สร้างจากในชีต ไม่งั้นใส่ ID ของ Google Sheet
const TOTAL_SHEET_NAME = ""; // เว้นว่าง = แท็บแรก
const TOTAL_AMOUNT_HEADERS = ["amount", "จำนวนเงิน"]; // ชื่อหัวคอลัมน์ยอดเงินในแถวที่ 1

function doGet() {
  let out;
  try {
    out = donationTotal_();
  } catch (err) {
    console.error(err); // รายละเอียดดูได้ในเมนู Executions
    out = { ok: false };
  }
  return ContentService.createTextOutput(JSON.stringify(out))
    .setMimeType(ContentService.MimeType.JSON);
}

function donationTotal_() {
  const book = TOTAL_SHEET_ID
    ? SpreadsheetApp.openById(TOTAL_SHEET_ID)
    : SpreadsheetApp.getActiveSpreadsheet();
  const sheet = TOTAL_SHEET_NAME ? book.getSheetByName(TOTAL_SHEET_NAME) : book.getSheets()[0];
  const rows = sheet.getDataRange().getValues();
  const col = rows[0].findIndex(function (h) {
    const name = String(h).trim().toLowerCase();
    return TOTAL_AMOUNT_HEADERS.some(function (a) { return name.indexOf(a) === 0; });
  });
  if (col < 0) throw new Error("ไม่พบคอลัมน์ยอดเงินในแถวที่ 1 กรุณาแก้ TOTAL_AMOUNT_HEADERS");

  let satang = 0, count = 0;
  rows.slice(1).forEach(function (r) {
    const n = Number(String(r[col]).replace(/[,\s฿]/g, ""));
    if (n > 0) { satang += Math.round(n * 100); count++; }
  });
  return { ok: true, total: satang / 100, count: count };
}
