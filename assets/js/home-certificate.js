const posterImage = loadImage("assets/poster.jpg");

function drawStar(ctx, cx, cy, size, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const radius = i % 2 ? size * 0.45 : size;
    const angle = (i * Math.PI) / 5 - Math.PI / 2;
    ctx.lineTo(cx + radius * Math.cos(angle), cy + radius * Math.sin(angle));
  }
  ctx.closePath();
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = "#2b2125";
  ctx.stroke();
}

/* คืนตำแหน่ง y ของบรรทัดสุดท้าย */
function fillWrappedText(ctx, text, cx, y, maxWidth, lineHeight) {
  let line = "";
  for (const word of text.split(" ")) {
    const next = line ? `${line} ${word}` : word;
    if (line && ctx.measureText(next).width > maxWidth) {
      ctx.fillText(line, cx, y);
      y += lineHeight;
      line = word;
    } else {
      line = next;
    }
  }
  ctx.fillText(line, cx, y);
  return y;
}

function drawPoster(ctx, poster, cx, top, maxHeight) {
  const height = Math.max(180, Math.min(375, maxHeight));
  const width = (height * poster.naturalWidth) / poster.naturalHeight;
  const frame = [-width / 2 - 12, -height / 2 - 12, width + 24, height + 24];
  ctx.save();
  ctx.translate(cx, top + height / 2);
  ctx.rotate(-0.03);
  ctx.fillStyle = "#fff";
  ctx.fillRect(...frame);
  ctx.lineWidth = 4;
  ctx.strokeStyle = "#2b2125";
  ctx.strokeRect(...frame);
  ctx.drawImage(poster, -width / 2, -height / 2, width, height);
  ctx.restore();
}

async function drawHomeCertificate(canvas, name, date) {
  const [poster] = await Promise.all([
    posterImage,
    document.fonts.load("700 80px Fredoka").catch(() => {}),
    document.fonts.load("italic 500 40px Lora").catch(() => {}),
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
    fillCentered(ctx, value, cx, y);
  };

  ctx.fillStyle = "#fffdf5";
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = "#fde3ee";
  ctx.fillRect(30, 30, W - 60, H - 60);
  ctx.fillStyle = "#fffdf5";
  ctx.fillRect(55, 55, W - 110, H - 110);
  ctx.lineWidth = 8;
  ctx.strokeStyle = ink;
  ctx.strokeRect(55, 55, W - 110, H - 110);
  ctx.lineWidth = 4;
  ctx.strokeStyle = red;
  ctx.strokeRect(75, 75, W - 150, H - 150);

  drawStar(ctx, 150, 160, 40, "#fbf29a");
  drawStar(ctx, 930, 160, 40, "#fbf29a");
  drawStar(ctx, 150, 1200, 34, "#cdf3ff");
  drawStar(ctx, 930, 1200, 34, "#e0cff5");

  ctx.textAlign = "center";
  text("Dreamy Sweetville", 170, "italic 700 62px Lora,serif", ink);
  ctx.font = "700 120px Fredoka,sans-serif";
  ctx.lineWidth = 14;
  ctx.strokeStyle = ink;
  ctx.strokeText("WONBIN's", cx + 5, 295);
  text("WONBIN's", 290, "700 120px Fredoka,sans-serif", red);
  text("Confectionery", 365, "italic 700 58px Lora,serif", ink);
  text("★  CERTIFICATE OF SWEETNESS  ★", 440, "600 34px Fredoka,sans-serif", muted);
  text("Thank you", 520, "italic 500 44px Lora,serif", ink);

  fitFont(ctx, name, {
    size: 84,
    minSize: 36,
    step: 4,
    maxWidth: 880,
    family: "Fredoka,sans-serif",
  });
  ctx.fillStyle = red;
  fillCentered(ctx, name, cx, 620, 900);

  ctx.fillStyle = ink;
  ctx.font = "italic 500 40px Lora,serif";
  const messageEnd = fillWrappedText(
    ctx,
    "for making Wonbin's 25th birthday an even more special year. Wishing you a lovely day!",
    cx,
    700,
    820,
    58,
  );
  text("#25thWONBINSweetville", messageEnd + 80, "600 38px Fredoka,sans-serif", red);
  if (poster) drawPoster(ctx, poster, cx, messageEnd + 110, H - 212 - (messageEnd + 110));
  text(`@ONLYWONBIN_TH  ·  ${date}`, H - 125, "italic 500 28px Lora,serif", muted);

  return canvasToBlob(canvas);
}
