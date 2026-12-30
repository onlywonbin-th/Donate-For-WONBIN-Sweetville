const SHEET_URL =
  "https://script.google.com/macros/s/AKfycbz_SwtHk1kldsRcztgwh78zjde2NInlfHqAT2TMzmefDWXqWHnbrKTq260ilXirYt8I/exec";
const CLOSE_AT = new Date("2027-01-24T23:59:00+07:00");
const EMAIL_PATTERN = /^\S+@\S+\.\S+$/;
const ANONYMOUS_NAME = "Sweet Supporter";

const $ = (id) => document.getElementById(id);
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const isClosed = () => Date.now() >= CLOSE_AT;

/* html.closed คุมการแสดง .after-close / .before-close ใน shared.css */
function markClosed() {
  document.documentElement.classList.toggle("closed", isClosed());
}
markClosed();

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

function sticker(name, className) {
  const img = el("img", className);
  img.src = `assets/${name}.webp`;
  img.alt = "";
  return img;
}

function markStepper(current) {
  document.querySelectorAll("#stepper li").forEach((item, i) => {
    item.className = i < current ? "done" : i === current ? "now" : "";
    const label = item.firstElementChild;
    if (i === current) label.setAttribute("aria-current", "step");
    else label.removeAttribute("aria-current");
  });
}

/* คืน null เมื่อโหลดรูปไม่ได้ ใบประกาศจะวาดต่อโดยข้ามรูปนั้น */
function loadImage(src) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

/* Safari บน iPhone วัดและจัดกลางข้อความไทยใน canvas ผิด จึงวัดความกว้างจาก DOM แทน */
function textWidth(text, font) {
  const probe = el("span", "", text);
  probe.style.cssText = "position:absolute;visibility:hidden;white-space:pre";
  probe.style.font = font;
  document.body.append(probe);
  const { width } = probe.getBoundingClientRect();
  probe.remove();
  return width;
}

function fillCentered(ctx, text, cx, y, maxWidth = Infinity) {
  const width = textWidth(text, ctx.font);
  ctx.save();
  ctx.textAlign = "left";
  if (width > maxWidth) ctx.fillText(text, cx - maxWidth / 2, y, maxWidth);
  else ctx.fillText(text, cx - width / 2, y);
  ctx.restore();
}

/* ลดขนาดฟอนต์จนข้อความกว้างไม่เกิน maxWidth */
function fitFont(ctx, text, { size, minSize, step, maxWidth, family }) {
  const apply = () => (ctx.font = `700 ${size}px ${family}`);
  apply();
  while (textWidth(text, ctx.font) > maxWidth && size > minSize) {
    size -= step;
    apply();
  }
}

const canvasToBlob = (canvas) => new Promise((resolve) => canvas.toBlob(resolve, "image/png"));

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = el("a");
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
