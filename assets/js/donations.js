const GOALS = [23000, 57000]; /* ยอดสะสม */
const HOUR = 36e5;
const DAY = 24 * HOUR;

let loaded = false;

function formatBaht(amount) {
  return `฿${amount.toLocaleString("en-US", {
    minimumFractionDigits: Number.isInteger(amount) ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
}

const goalViews = GOALS.map((target, i) => {
  const root = el("div", "goal");
  const heading = el("p");
  const status = el("span", "st");
  const bar = el("div", "bar");
  const fill = el("div", "fill");
  const marker = sticker("cat");
  bar.setAttribute("role", "progressbar");
  bar.setAttribute("aria-label", `Goal ${i + 1}`);
  bar.setAttribute("aria-valuemin", "0");
  bar.setAttribute("aria-valuemax", "100");
  heading.append(el("span", "", `Goal ${i + 1} · ${formatBaht(target)}`), status);
  bar.append(fill, marker);
  root.append(heading, bar);
  $("goals").append(root);
  return { target, status, bar, fill, marker };
});

/* total เป็น null เมื่อยังโหลดยอดไม่ได้ */
function showGoals(total) {
  for (const { target, status, bar, fill, marker } of goalViews) {
    const percent = Math.min(100, Math.floor(((total ?? 0) / target) * 100));
    const reached = total !== null && total >= target;
    status.textContent = total === null ? "–" : reached ? "สำเร็จแล้ว 🎉" : `${percent}%`;
    bar.setAttribute("aria-valuenow", percent);
    fill.style.width = `${percent}%`;
    marker.src = `assets/${reached ? "star-yellow" : "cat"}.webp`;
    marker.style.left = `${Math.max(8, Math.min(95, percent))}%`;
  }
}

function showTimeLeft() {
  markClosed();
  const left = CLOSE_AT - Date.now();
  if (left <= 0) {
    $("left").textContent = "ปิดรับแล้ว";
    $("leftLabel").textContent = "ขอบคุณทุกคนนะคะ 💗";
  } else if (Math.ceil(left / HOUR) >= 24) {
    $("left").textContent = Math.floor(left / DAY);
  } else {
    $("left").textContent = Math.ceil(left / HOUR);
    $("leftLabel").textContent = "ชั่วโมงก่อนปิดรับ";
  }
}

async function fetchTotals() {
  const response = await fetch(`${SHEET_URL}?t=${Date.now()}`, {
    signal: AbortSignal.timeout(20000),
  });
  const data = await response.json();
  if (!data.ok || !Number.isFinite(data.total) || !Number.isFinite(data.count))
    throw new Error("bad response");
  return data;
}

function showTotals({ total, count }) {
  const time = new Date().toLocaleTimeString("th-TH", { hour: "2-digit", minute: "2-digit" });
  $("total").textContent = formatBaht(total);
  $("count").textContent = count.toLocaleString("en-US");
  $("upd").textContent = `อัปเดตล่าสุด ${time} น.`;
  $("msg").textContent = "";
  $("face").src = "assets/wonbin.webp";
  showGoals(total);
}

function showLoadError() {
  if (loaded) {
    $("msg").textContent = "อัปเดตยอดไม่สำเร็จ ยอดที่เห็นเป็นยอดล่าสุดที่โหลดได้ค่ะ";
    return;
  }
  $("total").textContent = "–";
  $("count").textContent = "–";
  $("face").src = "assets/wonbin-oops.webp";
  $("msg").textContent = "โหลดยอดไม่สำเร็จ ลองกดรีเฟรชอีกครั้งนะคะ";
}

async function refresh() {
  showTimeLeft();
  if ($("re").disabled) return;
  $("re").disabled = true;
  try {
    showTotals(await fetchTotals());
    loaded = true;
  } catch {
    showLoadError();
  } finally {
    $("re").disabled = false;
  }
}

showGoals(null);
$("re").onclick = refresh;
refresh();
setInterval(() => {
  if (!document.hidden) refresh();
}, 60000);
