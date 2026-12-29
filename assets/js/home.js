const STEPS = ["project", "goal", "form"];
const NEXT_LABELS = ["ดูเป้าหมาย →", "ไปโดเนท →", "ส่งข้อมูล รับ Certificate 💌"];
const FORM_STEP = 2;
const RESULT_STEP = 3;
const MAX_PROOF_BYTES = 10 * 1024 * 1024;
const MAX_PROOF_SIDE = 1400;
const MIN_SENDING_MS = 900;

let lastStep = 0;
let submitted = false;
let sending = false;
let certificate = null;

const currentStep = () => Math.max(0, STEPS.indexOf(location.hash.slice(1)));

function showStep() {
  markClosed();
  const at = currentStep();
  const finished = submitted && at === FORM_STEP;
  const progress = finished ? RESULT_STEP : at;

  STEPS.forEach((id, i) => {
    $(id).classList.toggle("on", i === at);
    $(id).classList.toggle("rev", progress < lastStep);
  });
  markStepper(progress);

  $("bk").style.visibility = at ? "visible" : "hidden";
  $("bk").href = `#${STEPS[Math.max(0, at - 1)]}`;
  $("nx").textContent = NEXT_LABELS[at];
  $("nx").href = `#${STEPS[Math.min(FORM_STEP, at + 1)]}`;
  $("nx").style.display = at === FORM_STEP && isClosed() ? "none" : "";
  document.documentElement.classList.toggle("finished", finished);

  if (progress !== lastStep) scrollTo(0, 0);
  lastStep = progress;
}

function setSubmitted(value) {
  submitted = value;
  $("fc").style.display = value ? "none" : "";
  $("res").style.display = value ? "block" : "";
  showStep();
}

function localDateTime(date) {
  const pad = (n) => String(n).padStart(2, "0");
  const day = [date.getFullYear(), pad(date.getMonth() + 1), pad(date.getDate())].join("-");
  return `${day}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/* ย่อรูปสลิปเป็น JPEG แบบ data URL ก่อนส่งเข้าชีต */
async function shrinkImage(file) {
  const url = URL.createObjectURL(file);
  const img = await loadImage(url);
  URL.revokeObjectURL(url);
  if (!img) throw new Error("unreadable image");

  const scale = Math.min(1, MAX_PROOF_SIDE / Math.max(img.width, img.height));
  const canvas = el("canvas");
  canvas.width = img.width * scale;
  canvas.height = img.height * scale;
  canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg", 0.82);
}

function readForm() {
  return {
    email: $("em").value.trim(),
    account: $("ac").value.trim(),
    amount: $("am").value.trim(),
    donatedAt: $("dt").value,
    proof: $("pf").files[0],
  };
}

function findFormError({ email, account, amount, donatedAt, proof }) {
  if (!EMAIL_PATTERN.test(email)) return "กรุณากรอกอีเมลให้ถูกต้องค่ะ";
  if (!account) return "กรุณากรอกชื่อแอคทวิต (หากไม่ต้องการเปิดเผยให้ใส่ -)";
  if (!/^\d+(\.\d{1,2})?$/.test(amount) || Number(amount) <= 0) return "จำนวนเงิน กรอกเฉพาะตัวเลขค่ะ";
  if (!donatedAt) return "กรุณาเลือกวัน-เวลาที่โดเนทค่ะ";
  if (proof && (!proof.type.startsWith("image/") || proof.size > MAX_PROOF_BYTES))
    return "หลักฐานต้องเป็นรูปภาพ ขนาดไม่เกิน 10 MB ค่ะ";
  return "";
}

/* throw เมื่อส่งไม่ถึง แต่ no-cors อ่านคำตอบไม่ได้ จึงไม่รู้ถ้าฝั่งชีตบันทึกพลาด */
async function sendDonation(form, proofData) {
  const body = JSON.stringify({
    timestamp: new Date().toISOString(),
    email: form.email,
    account: form.account,
    amount: form.amount,
    donated_at: form.donatedAt.replace("T", " "),
    proof_name: form.proof ? form.proof.name : "",
    proof_data: proofData,
  });
  await fetch(SHEET_URL, {
    method: "POST",
    mode: "no-cors",
    headers: { "Content-Type": "text/plain" },
    body,
  });
}

function showError(message) {
  $("er").textContent = message;
  if (message) $("er").scrollIntoView({ block: "center" });
}

async function submitDonation() {
  if (sending) return;
  sending = true;
  try {
    const form = readForm();
    const error = findFormError(form);
    showError(error);
    if (error) return;

    let proofData = "";
    if (form.proof) {
      try {
        proofData = await shrinkImage(form.proof);
      } catch {
        return showError("อ่านรูปไม่ได้ ลองไฟล์อื่นนะคะ");
      }
    }

    $("dg").style.display = "flex";
    const minimumDelay = wait(MIN_SENDING_MS);
    try {
      await sendDonation(form, proofData);
    } catch {
      return showError("ส่งข้อมูลไม่สำเร็จ เช็กอินเทอร์เน็ตแล้วกดส่งอีกครั้งนะคะ ข้อมูลที่กรอกยังอยู่ค่ะ");
    }
    const name = form.account === "-" ? ANONYMOUS_NAME : form.account;
    const date = new Date(form.donatedAt).toLocaleDateString("en-GB", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
    certificate = await drawHomeCertificate($("cv"), name, date);
    setSubmitted(true);
    await minimumDelay;
  } finally {
    $("dg").style.display = "";
    sending = false;
  }
}

async function previewProof() {
  const file = $("pf").files[0];
  const preview = $("pv");
  preview.style.display = "";
  if (!file) return;
  try {
    preview.src = await shrinkImage(file);
    preview.style.display = "block";
  } catch {
    /* รูปที่อ่านไม่ได้จะแจ้งตอนกดส่ง */
  }
}

function startAgain() {
  $("am").value = "";
  $("pf").value = "";
  $("pv").style.display = "";
  setSubmitted(false);
}

$("nx").onclick = (event) => {
  if (currentStep() !== FORM_STEP) return;
  event.preventDefault();
  submitDonation();
};
$("pf").onchange = previewProof;
$("sv").onclick = () =>
  certificate && downloadBlob(certificate, "WONBIN-Sweetville-certificate.png");
$("nw").onclick = startAgain;
addEventListener("hashchange", () => {
  scrollTo(0, 0);
  showStep();
});

$("dt").value = localDateTime(new Date());
showStep();
