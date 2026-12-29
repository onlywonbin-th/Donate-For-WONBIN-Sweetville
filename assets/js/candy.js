/* ลูกเล่นขนมของหน้าผู้โดเนท ปิดเองเมื่อเครื่องตั้งลดการเคลื่อนไหว */
const CANDIES = [
  "strawberry",
  "star-pink",
  "star-yellow",
  "flower",
  "star-sky",
  "star-lilac",
  "star-green",
];
const FALLING_COUNT = 9;
const reducedMotion = matchMedia("(prefers-reduced-motion:reduce)").matches;

const randomBetween = (min, max) => min + Math.random() * (max - min);

function centerOf(node) {
  const box = node.getBoundingClientRect();
  return [box.left + box.width / 2, box.top + box.height / 2];
}

function throwCandy(x, y, distance) {
  const candy = sticker(CANDIES[Math.floor(Math.random() * CANDIES.length)], "fly");
  const width = randomBetween(16, 40);
  const angle = Math.random() * Math.PI * 2;
  const reach = distance * randomBetween(0.4, 1);
  const dx = Math.cos(angle) * reach;
  const dy = Math.sin(angle) * reach - 60;

  candy.style.width = `${width}px`;
  candy.style.left = `${x - width / 2}px`;
  candy.style.top = `${y - width / 2}px`;
  document.body.append(candy);
  candy.animate(
    [
      { transform: "scale(.3)" },
      { transform: `translate(${dx}px,${dy}px) rotate(${dx * 2}deg)`, opacity: 1, offset: 0.55 },
      {
        transform: `translate(${dx * 1.2}px,${dy + 220}px) rotate(${dx * 4}deg)`,
        opacity: 0,
      },
    ],
    { duration: randomBetween(1000, 1700), easing: "ease-out" },
  ).onfinish = () => candy.remove();
}

function burst([x, y], count, distance) {
  if (reducedMotion) return;
  for (let i = 0; i < count; i++) throwCandy(x, y, distance);
}

function startFallingCandies() {
  let caught = 0;
  for (let i = 0; i < FALLING_COUNT; i++) {
    const candy = sticker(CANDIES[i % CANDIES.length]);
    const duration = randomBetween(11, 20);
    candy.style.width = `${randomBetween(26, 46)}px`;
    candy.style.left = `${i * 11 + randomBetween(0, 5)}%`;
    candy.style.animationDuration = `${duration}s`;
    candy.style.animationDelay = `${-randomBetween(0, duration)}s`;
    candy.onpointerdown = (event) => {
      caught++;
      burst([event.clientX, event.clientY], 7, 90);
      $("jar").hidden = false;
      $("jar").textContent = `🍬 ${caught}`;
      candy.style.visibility = "hidden";
      setTimeout(() => (candy.style.visibility = ""), 2500);
    };
    $("drift").append(candy);
  }
}

function jump(node) {
  burst(centerOf(node), 10, 120);
  if (reducedMotion) return;
  node.animate(
    [{ translate: "0 0" }, { translate: "0 -34px", rotate: "14deg" }, { translate: "0 0" }],
    { duration: 450, easing: "ease-out" },
  );
}

/* แยกตามอักษรพร้อมสระ/วรรณยุกต์ ให้แต่ละตัวเด้งไม่พร้อมกัน */
function splitLetters(heading) {
  if (!window.Intl?.Segmenter) return;
  const segmenter = new Intl.Segmenter("th", { granularity: "grapheme" });
  const letters = [...segmenter.segment(heading.textContent)].map(({ segment }, i) => {
    const letter = el("span", "", segment);
    letter.ariaHidden = "true";
    letter.style.setProperty("--i", i);
    return letter;
  });
  heading.replaceChildren(...letters);
}

if (!reducedMotion) startFallingCandies();
document.querySelectorAll(".scene img").forEach((img) => (img.onclick = () => jump(img)));
splitLetters(document.querySelector(".wob"));
