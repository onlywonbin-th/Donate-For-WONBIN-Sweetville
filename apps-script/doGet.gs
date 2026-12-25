/**
 * ยอดโดเนทรวมสำหรับหน้า donations.html
 * วางต่อท้ายโค้ดเดิม (doPost) ในโปรเจกต์ Apps Script เดียวกัน (มี doGet ได้แค่อันเดียว)
 * ส่งออกเฉพาะยอดรวมกับจำนวนรายการ ไม่ส่งอีเมล ชื่อแอค หรือสลิป
 */
const TOTAL_SHEET_ID = "";              // ใช้เมื่อสคริปต์ไม่ได้ผูกกับชีต
const TOTAL_SHEET_NAME = "ที่กรอกมา";
const TOTAL_CELL = "L3";                // Total Donation Amount
const TOTAL_AMOUNT_COLUMN = "D:D";      // ยอดของแต่ละรายการ ใช้นับจำนวน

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
  const book = SpreadsheetApp.getActiveSpreadsheet() || SpreadsheetApp.openById(TOTAL_SHEET_ID);
  const sheet = book.getSheetByName(TOTAL_SHEET_NAME);
  if (!sheet) throw new Error("ไม่พบแท็บ " + TOTAL_SHEET_NAME);

  const total = sheet.getRange(TOTAL_CELL).getValue();
  if (typeof total !== "number") throw new Error("ช่อง " + TOTAL_CELL + " ไม่ใช่ตัวเลข");

  const count = sheet.getRange(TOTAL_AMOUNT_COLUMN).getValues()
    .filter(function (r) { return typeof r[0] === "number" && r[0] > 0; }).length;
  return { ok: true, total: Math.round(total * 100) / 100, count: count };
}
