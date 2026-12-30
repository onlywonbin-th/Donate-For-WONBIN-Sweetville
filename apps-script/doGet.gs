/**
 * ยอดโดเนทรวมสำหรับหน้า donations.html และเช็กอีเมล/โหวตสำหรับหน้า donor.html
 * วางต่อท้ายโค้ดเดิม (doPost) ในโปรเจกต์ Apps Script เดียวกัน (มี doGet ได้แค่อันเดียว)
 * หน้ายอดได้เฉพาะยอดรวมกับจำนวนรายการ ส่วนการเช็กอีเมลตอบแค่ว่าเคยโดเนทไหม ชื่อแอค และผลโหวตของอีเมลนั้น
 */
const TOTAL_SHEET_ID = "";              // ใช้เมื่อสคริปต์ไม่ได้ผูกกับชีต
const TOTAL_SHEET_NAME = "ที่กรอกมา";
const TOTAL_CELL = "L3";                // Total Donation Amount
const TOTAL_AMOUNT_COLUMN = "D:D";      // ยอดของแต่ละรายการ ใช้นับจำนวน

const VOTE_SHEET_NAME = "โหวต";         // สร้างให้เองเมื่อมีคนโหวตครั้งแรก
const VOTE_BOARDS = ["central", "mbk"]; // ต้องตรงกับ id ใน assets/vote-config.js

function doGet(e) {
  const p = (e && e.parameter) || {};
  let out;
  try {
    if (p.action === "donor") out = donorInfo_(p.email);
    else if (p.action === "vote") out = castVote_(p.email, p.board, p.option);
    else out = donationTotal_();
  } catch (err) {
    console.error(err); // รายละเอียดดูได้ในเมนู Executions
    out = { ok: false };
  }
  return ContentService.createTextOutput(JSON.stringify(out))
    .setMimeType(ContentService.MimeType.JSON);
}

function book_() {
  return SpreadsheetApp.getActiveSpreadsheet() || SpreadsheetApp.openById(TOTAL_SHEET_ID);
}

function normEmail_(v) {
  return String(v || "").trim().toLowerCase();
}

/** หาอีเมลในคอลัมน์ B ที่มียอดในคอลัมน์ D คืนชื่อแอค (คอลัมน์ C) ล่าสุด หรือ null ถ้าไม่เคยโดเนท */
function findDonor_(email) {
  if (!/^\S+@\S+\.\S+$/.test(email)) return null;
  const sheet = book_().getSheetByName(TOTAL_SHEET_NAME);
  const rows = sheet.getRange(1, 2, sheet.getLastRow(), 3).getValues()
    .filter(function (r) { return normEmail_(r[0]) === email && Number(r[2]) > 0; });
  if (!rows.length) return null;
  const names = rows.map(function (r) { return String(r[1]).trim(); })
    .filter(function (n) { return n && n !== "-"; });
  return { name: names.length ? names[names.length - 1] : "" };
}

function voteRows_(sheet) {
  return sheet ? sheet.getRange(1, 1, Math.max(1, sheet.getLastRow()), 4).getValues() : [];
}

function votesOf_(rows, email) {
  const votes = {};
  rows.forEach(function (r) { if (normEmail_(r[1]) === email) votes[r[2]] = r[3]; });
  return votes;
}

function donorInfo_(rawEmail) {
  const email = normEmail_(rawEmail), donor = findDonor_(email);
  if (!donor) return { ok: true, donor: false };
  return { ok: true, donor: true, name: donor.name,
    votes: votesOf_(voteRows_(book_().getSheetByName(VOTE_SHEET_NAME)), email) };
}

/** 1 อีเมล โหวตได้ 1 ครั้งต่อป้าย ถ้าเคยโหวตแล้วจะคืนโหวตเดิมและไม่บันทึกซ้ำ */
function castVote_(rawEmail, board, option) {
  const email = normEmail_(rawEmail);
  if (VOTE_BOARDS.indexOf(board) < 0 || !/^[a-z]$/.test(option || "")) throw new Error("โหวตไม่ถูกต้อง");
  if (!findDonor_(email)) return { ok: true, donor: false };

  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const book = book_();
    let sheet = book.getSheetByName(VOTE_SHEET_NAME);
    if (!sheet) {
      sheet = book.insertSheet(VOTE_SHEET_NAME, book.getSheets().length);
      sheet.getRange(1, 1, 1, 4).setValues([["เวลา", "อีเมล", "ป้าย", "ผลงาน"]]);
      sheet.getRange("F1").setFormula(
        '=QUERY(A:D,"select C, D, count(B) where B is not null group by C, D label count(B) \'คะแนน\'",1)');
    }
    const rows = voteRows_(sheet);
    const votes = votesOf_(rows, email);
    if (votes[board]) return { ok: true, donor: true, votes: votes };

    let at = rows.findIndex(function (r) { return r[1] === ""; });
    if (at < 0) at = rows.length;
    if (at >= sheet.getMaxRows()) sheet.insertRowsAfter(sheet.getMaxRows(), 100);
    sheet.getRange(at + 1, 1, 1, 4).setValues([[new Date(), email, board, option]]);
    SpreadsheetApp.flush();
    votes[board] = option;
    return { ok: true, donor: true, votes: votes };
  } finally {
    lock.releaseLock();
  }
}

function donationTotal_() {
  const book = book_();
  const sheet = book.getSheetByName(TOTAL_SHEET_NAME);
  if (!sheet) throw new Error("ไม่พบแท็บ " + TOTAL_SHEET_NAME);

  const total = sheet.getRange(TOTAL_CELL).getValue();
  if (typeof total !== "number") throw new Error("ช่อง " + TOTAL_CELL + " ไม่ใช่ตัวเลข");

  const count = sheet.getRange(TOTAL_AMOUNT_COLUMN).getValues()
    .filter(function (r) { return typeof r[0] === "number" && r[0] > 0; }).length;
  return { ok: true, total: Math.round(total * 100) / 100, count: count };
}
