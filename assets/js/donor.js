const BOARD_LOOKS = [
  { color: "lilac", left: "strawberry", right: "icecream" },
  { color: "yel", left: "jelly", right: "cat-burst" },
  { color: "pink", left: "tray", right: "flower" },
];
const GIFT_HINTS = ["แตะถุงขนม 3 ครั้งเพื่อเปิดนะคะ 🍬", "อีก 2 ครั้ง! ✨", "อีกนิดเดียว! 💥"];
const CERTIFICATE_STEP = 1;

/* ดูตัวอย่างก่อนวันเปิดได้ที่ donor.html?preview */
const isPreview = new URLSearchParams(location.search).has("preview");
const isLocked = () => !isClosed() && !isPreview;

let email = "";
let votes = {};
let selected = {};
let step = 0;
let locked = null;
let busy = false;
let certificate = null;

function createBoard(board, index) {
  const look = BOARD_LOOKS[index % BOARD_LOOKS.length];
  const section = el("section", `z ${look.color}`);
  const wrapper = el("div", "w");
  const card = el("div", "c");
  const screen = el("div", "screen");
  const options = el("div", "opts");
  const voteButton = el("button", "vote");
  const status = el("p", "st");
  const view = { ...board, section, screen, voteButton, status, shown: null, confirming: false };

  section.id = `b-${board.id}`;
  status.setAttribute("role", "status");
  view.buttons = board.options.map((option, i) => {
    const button = el("button", "", option.name);
    button.prepend(sticker(CANDIES[i % CANDIES.length]));
    button.onclick = () => {
      selected[board.id] = option.id;
      view.confirming = false;
      status.textContent = "";
      renderBoard(view);
    };
    return button;
  });
  voteButton.onclick = () => pressVote(view);

  options.append(...view.buttons);
  card.append(
    el("span", "tag", `★ Goal ${board.goal} ★`),
    el("h2", "", board.name),
    screen,
    options,
    voteButton,
    status,
  );
  wrapper.append(card);
  section.append(sticker(look.left, "side a"), sticker(look.right, "side d"), wrapper);
  $("boards").append(section);
  return view;
}

function createPlayer({ clip, name }) {
  const youtube = clip.match(
    /(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/))([\w-]{11})/,
  );
  if (youtube) {
    const frame = el("iframe");
    frame.src = `https://www.youtube-nocookie.com/embed/${youtube[1]}`;
    frame.title = name;
    frame.allow = "fullscreen; picture-in-picture";
    frame.allowFullscreen = true;
    return frame;
  }
  if (/\.(mp4|webm|mov)(\?|$)/i.test(clip)) {
    const video = el("video");
    video.src = clip;
    video.controls = true;
    video.playsInline = true;
    video.preload = "metadata";
    video.setAttribute("aria-label", name);
    return video;
  }
  const image = el("img", "pic");
  image.src = clip;
  image.alt = name;
  return image;
}

function createComingSoon({ name }) {
  const placeholder = el("div", "soon");
  placeholder.append(sticker("cat-mix", "bob"), `คลิป ${name} กำลังมาค่ะ 🎬`);
  return placeholder;
}

const optionName = ({ options }, id) => options.find((option) => option.id === id)?.name;

function voteLabel(view, option, votedId) {
  if (busy) return "กำลังส่งโหวต...";
  if (votedId) return `โหวต ${optionName(view, votedId)} แล้ว 💗`;
  if (!option.clip) return "เปิดโหวตเมื่อคลิปมาแล้ว";
  return view.confirming ? `ยืนยันโหวต ${option.name} ✔` : `โหวต ${option.name} 🗳`;
}

function renderBoard(view) {
  const { id, options, buttons, screen, voteButton } = view;
  const votedId = votes[id];
  selected[id] ||= votedId || options[0].id;
  const option = options.find((o) => o.id === selected[id]) || options[0];

  buttons.forEach((button, i) => {
    button.setAttribute("aria-pressed", options[i].id === option.id);
    button.classList.toggle("mine", options[i].id === votedId);
  });
  if (view.shown !== option.id) {
    view.shown = option.id;
    screen.replaceChildren(option.clip ? createPlayer(option) : createComingSoon(option));
  }
  screen.querySelector(".stamp")?.remove();
  if (votedId === option.id) screen.append(el("div", "stamp", "โหวตแล้ว 💗"));
  voteButton.disabled = busy || Boolean(votedId) || !option.clip;
  voteButton.textContent = voteLabel(view, option, votedId);
}

const boards = VOTE_BOARDS.map(createBoard);
const steps = [
  { section: $("gate"), label: "ยืนยันอีเมล", next: "ยืนยันอีเมล →" },
  { section: $("cert"), label: "ใบประกาศ", next: "ไปโหวตผลงาน 🗳" },
  ...boards.map((board, i) => ({
    section: board.section,
    label: `โหวต Goal ${board.goal}`,
    next: i === boards.length - 1 ? "ดูยอดโดเนทรวม 🍓" : "ถัดไป →",
    board,
  })),
];

function createStepLink({ label }, index) {
  const item = el("li");
  const link = el("a");
  link.append(el("i", "", String(index + 1)), label);
  link.onclick = (event) => {
    event.preventDefault();
    if (email) showStep(index);
  };
  item.append(link);
  return item;
}
const stepItems = steps.map(createStepLink);
document.querySelector("#stepper ol").append(...stepItems);

function stopClips(section) {
  section.querySelectorAll("video").forEach((video) => video.pause());
  section.querySelectorAll("iframe").forEach((frame) => (frame.src = frame.src));
}

function showStep(next) {
  if (next !== step) stopClips(steps[step].section);
  steps.forEach(({ section }, i) => {
    section.classList.toggle("on", i === next);
    section.classList.toggle("rev", next < step);
  });
  step = next;
  markStepper(step);
  if (email) stepItems.forEach((item) => (item.firstElementChild.href = "#"));
  $("bk").textContent = step ? "← ย้อนกลับ" : "← หน้าแรก";
  $("nx").textContent = locked ? "ดูยอดโดเนทรวม 🍓" : steps[step].next;
  if (steps[step].board) renderBoard(steps[step].board);
  scrollTo(0, 0);
}

function updateLock() {
  if (locked === isLocked()) return;
  locked = isLocked();
  document.documentElement.classList.toggle("locked", locked);
  showStep(0);
}

async function callSheet(params) {
  const query = new URLSearchParams({ ...params, t: Date.now() });
  const response = await fetch(`${SHEET_URL}?${query}`, { signal: AbortSignal.timeout(30000) });
  const data = await response.json();
  if (!data.ok || typeof data.donor !== "boolean") throw new Error("bad response");
  return data;
}

/* คืนข้อความผิดพลาด หรือ "" เมื่อเป็นผู้โดเนท */
async function verifyDonor(address) {
  if (!EMAIL_PATTERN.test(address)) return "กรุณากรอกอีเมลให้ถูกต้องค่ะ";
  try {
    const donor = await callSheet({ action: "donor", email: address });
    if (!donor.donor) return "ไม่พบอีเมลนี้ในรายชื่อผู้โดเนทค่ะ ลองเช็กตัวสะกด หรือใช้อีเมลที่กรอกตอนแจ้งโดเนทนะคะ";
    email = address;
    votes = donor.votes || {};
    selected = {};
    certificate = await drawDonorCertificate($("cv"), donor.name || ANONYMOUS_NAME);
    wrapGift();
    return "";
  } catch {
    return "เช็กอีเมลไม่สำเร็จ ลองใหม่อีกครั้งนะคะ";
  }
}

async function submitEmail() {
  if (busy || locked) return;
  busy = true;
  $("er").textContent = "";
  $("nx").disabled = true;
  $("nx").textContent = "กำลังเช็ก...";
  document.body.classList.add("checking");

  const error = await verifyDonor($("em").value.trim().toLowerCase());

  busy = false;
  $("er").textContent = error;
  $("nx").disabled = false;
  document.body.classList.remove("checking");
  showStep(error ? 0 : CERTIFICATE_STEP);
}

/* โหวตแล้วแก้ไม่ได้ จึงให้กดยืนยันอีกครั้งก่อนส่ง */
function pressVote(view) {
  if (view.confirming) return submitVote(view);
  view.confirming = true;
  view.status.textContent = "โหวตได้ครั้งเดียว เปลี่ยนไม่ได้นะคะ กดอีกครั้งเพื่อยืนยัน";
  renderBoard(view);
}

async function submitVote(view) {
  if (busy) return;
  busy = true;
  view.confirming = false;
  view.status.textContent = "";
  renderBoard(view);
  try {
    const result = await callSheet({
      action: "vote",
      email,
      board: view.id,
      option: selected[view.id],
    });
    if (!result.donor) throw new Error("not a donor");
    votes = result.votes || {};
    const savedId = votes[view.id];
    if (savedId === selected[view.id]) {
      burst(centerOf(view.screen), 34, 260);
      view.status.textContent = "บันทึกโหวตแล้ว ขอบคุณนะคะ 💗";
    } else {
      selected[view.id] = savedId;
      view.status.textContent = "อีเมลนี้โหวตป้ายนี้ไปแล้ว โหวตซ้ำไม่ได้นะคะ";
    }
  } catch {
    view.status.textContent = "โหวตไม่สำเร็จ ลองใหม่อีกครั้งนะคะ";
  }
  busy = false;
  renderBoard(view);
}

function setGiftTaps(taps) {
  $("gift").dataset.n = taps;
  $("giftHint").textContent = GIFT_HINTS[taps];
}

function wrapGift() {
  $("cert").classList.add("wrapped");
  setGiftTaps(0);
}

function tapGift() {
  const taps = Number($("gift").dataset.n) + 1;
  const center = centerOf($("gift").firstElementChild);
  if (taps < GIFT_HINTS.length) {
    setGiftTaps(taps);
    burst(center, 8, 130);
  } else {
    $("cert").classList.remove("wrapped");
    burst(center, 44, 320);
    $("sv").focus({ preventScroll: true });
  }
}

function goNext() {
  if (locked || step === steps.length - 1) location.href = "donations.html";
  else if (step === 0) submitEmail();
  else showStep(step + 1);
}

function goBack() {
  if (step) showStep(step - 1);
  else location.href = "index.html";
}

$("f").onsubmit = (event) => {
  event.preventDefault();
  submitEmail();
};
$("nx").onclick = goNext;
$("bk").onclick = goBack;
$("gift").onclick = tapGift;
$("sv").onclick = () => certificate && downloadBlob(certificate, "WONBIN-Sweetville-thank-you.png");

updateLock();
setInterval(updateLock, 30000);
