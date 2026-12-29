const DONOR_FONTS = ["700 80px Mali", "600 40px Mali", "700 80px Fredoka"];
const FONT_TIMEOUT_MS = 5000;
const DONOR_STICKERS = [
  { name: "jelly", x: 212, y: 750, width: 200, angle: -0.1 },
  { name: "cat-mix", x: 212, y: 1010, width: 190, angle: -0.05 },
  { name: "chick", x: 866, y: 1016, width: 176, angle: 0.06 },
  { name: "strawberry", x: 864, y: 740, width: 150, angle: 0.2 },
  { name: "star-yellow", x: 884, y: 880, width: 84, angle: 0.2 },
  { name: "flower", x: 150, y: 196, width: 92, angle: -0.2 },
  { name: "star-sky", x: 930, y: 204, width: 88, angle: 0.2 },
];

function roundRectPath(ctx, x, y, width, height, radius) {
  ctx.beginPath();
  ctx.roundRect(x, y, width, height, radius);
}

function drawGingham(ctx, W, H) {
  ctx.fillStyle = "#ffd3e4";
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = "rgba(255,255,255,.5)";
  for (let x = 0; x < W; x += 108) ctx.fillRect(x, 0, 54, H);
  for (let y = 0; y < H; y += 108) ctx.fillRect(0, y, W, 54);
}

function drawAwning(ctx, ink, red) {
  ctx.lineWidth = 6;
  ctx.strokeStyle = ink;
  for (let i = 0; i < 12; i++) {
    const left = i * 90;
    ctx.fillStyle = i % 2 ? "#fffdf5" : red;
    ctx.beginPath();
    ctx.moveTo(left, 0);
    ctx.lineTo(left, 62);
    ctx.arc(left + 45, 62, 45, Math.PI, 0, true);
    ctx.lineTo(left + 90, 0);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(left + 45, 62, 45, Math.PI, 0, true);
    ctx.stroke();
  }
}

function drawPaper(ctx, W, H, ink, red) {
  roundRectPath(ctx, 82, 162, W - 140, H - 222, 46);
  ctx.fillStyle = red;
  ctx.fill();
  roundRectPath(ctx, 70, 150, W - 140, H - 222, 46);
  ctx.fillStyle = "#fffdf5";
  ctx.fill();
  ctx.lineWidth = 8;
  ctx.stroke();

  ctx.setLineDash([16, 12]);
  ctx.lineWidth = 4;
  ctx.strokeStyle = "#f29bb8";
  roundRectPath(ctx, 94, 174, W - 188, H - 270, 30);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.strokeStyle = ink;
}

function drawPhoto(ctx, photo, cx, cy) {
  const width = 396;
  const height = 528;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(-0.03);
  ctx.fillStyle = "#fff";
  ctx.lineWidth = 6;
  roundRectPath(ctx, -width / 2 - 20, -height / 2 - 20, width + 40, height + 40, 10);
  ctx.fill();
  ctx.stroke();
  ctx.drawImage(photo, -width / 2, -height / 2, width, height);
  ctx.restore();
}

function drawSticker(ctx, img, { x, y, width, angle }) {
  const height = (width * img.naturalHeight) / img.naturalWidth;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.drawImage(img, -width / 2, -height / 2, width, height);
  ctx.restore();
}

function loadDonorFonts() {
  const fonts = Promise.all(DONOR_FONTS.map((font) => document.fonts.load(font, "กA")));
  return Promise.race([fonts.catch(() => {}), wait(FONT_TIMEOUT_MS)]);
}

async function drawDonorCertificate(canvas, name) {
  const [photo, stickers] = await Promise.all([
    loadImage("assets/donor-photo.jpg"),
    Promise.all(DONOR_STICKERS.map(({ name }) => loadImage(`assets/${name}.webp`))),
    loadDonorFonts(),
  ]);
  const ctx = canvas.getContext("2d");
  const { width: W, height: H } = canvas;
  const cx = W / 2;
  const ink = "#2b2125";
  const red = "#ff4655";
  const muted = "#6b5a62";
  const text = (value, y, font, color) => {
    ctx.font = font;
    ctx.fillStyle = color;
    ctx.fillText(value, cx, y);
  };

  drawGingham(ctx, W, H);
  drawAwning(ctx, ink, red);
  drawPaper(ctx, W, H, ink, red);

  ctx.textAlign = "center";
  text("ใบประกาศขอบคุณ", 292, "700 74px Mali,sans-serif", ink);
  text("มอบให้คุณ", 356, "600 36px Mali,sans-serif", muted);
  fitFont(ctx, name, {
    size: 78,
    minSize: 30,
    step: 3,
    maxWidth: 780,
    family: "Fredoka,Mali,sans-serif",
  });
  ctx.fillStyle = red;
  ctx.fillText(name, cx, 440, 800);
  text("ที่มาช่วยเติมความหวาน ให้วันเกิดปีที่ 25", 512, "600 37px Mali,sans-serif", ink);
  text("ของวอนบินเป็นวันที่แสนพิเศษที่สุดนะคะ", 562, "600 37px Mali,sans-serif", ink);

  if (photo) drawPhoto(ctx, photo, cx, 868);
  stickers.forEach((img, i) => img && drawSticker(ctx, img, DONOR_STICKERS[i]));

  text("#25thWONBINSweetville", 1204, "700 38px Fredoka,sans-serif", red);
  text("@ONLYWONBIN_TH", 1242, "600 28px Fredoka,sans-serif", muted);

  return canvasToBlob(canvas);
}
