import type { PassUserData } from "@/utils/offlinePass";

/**
 * Generates a 1080x1920 Instagram/Facebook Story Share Card PNG
 * for verified JU 52nd Batch Day attendees.
 */
export async function generateStoryShareCardBlob(
  userData: PassUserData,
  roll: string,
  eventDateText = "2027"
): Promise<Blob> {
  const width = 1080;
  const height = 1920;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Could not initialize canvas");
  }

  // Royal JU Maroon gradient backdrop
  const bg = ctx.createLinearGradient(0, 0, 0, height);
  bg.addColorStop(0, "#7F1130");
  bg.addColorStop(0.55, "#4E091E");
  bg.addColorStop(1, "#24040E");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  // Soft gold ambient glow
  const glow = ctx.createRadialGradient(width / 2, 540, 60, width / 2, 540, 600);
  glow.addColorStop(0, "rgba(251, 191, 36, 0.24)");
  glow.addColorStop(1, "rgba(251, 191, 36, 0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, width, height);

  // Subtle decorative Alpona-inspired concentric mandala rings
  ctx.save();
  ctx.translate(width / 2, 540);
  const ringRadii = [210, 290, 380, 470];
  for (const r of ringRadii) {
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.strokeStyle = "rgba(251, 191, 36, 0.14)";
    ctx.lineWidth = r === 290 ? 3 : 1.5;
    ctx.stroke();
  }
  for (let i = 0; i < 24; i++) {
    const angle = (i * Math.PI * 2) / 24;
    ctx.save();
    ctx.rotate(angle);
    ctx.beginPath();
    ctx.arc(290, 0, 10, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(253, 224, 71, 0.2)";
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(310, 0);
    ctx.quadraticCurveTo(345, -18, 375, 0);
    ctx.quadraticCurveTo(345, 18, 310, 0);
    ctx.strokeStyle = "rgba(251, 191, 36, 0.16)";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();

  // Outer double gold frame
  ctx.strokeStyle = "rgba(251, 191, 36, 0.45)";
  ctx.lineWidth = 4;
  roundRect(ctx, 56, 56, width - 112, height - 112, 48);
  ctx.stroke();

  ctx.strokeStyle = "rgba(251, 191, 36, 0.18)";
  ctx.lineWidth = 2;
  roundRect(ctx, 76, 76, width - 152, height - 152, 36);
  ctx.stroke();

  // Top university pill
  ctx.fillStyle = "rgba(251, 191, 36, 0.16)";
  roundRect(ctx, width / 2 - 280, 150, 560, 68, 34);
  ctx.fill();
  ctx.strokeStyle = "rgba(251, 191, 36, 0.5)";
  ctx.lineWidth = 2;
  roundRect(ctx, width / 2 - 280, 150, 560, 68, 34);
  ctx.stroke();

  ctx.fillStyle = "#FDE68A";
  ctx.font = "600 28px 'Plus Jakarta Sans', system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("JAHANGIRNAGAR UNIVERSITY", width / 2, 184);

  // "I'M GOING TO" kicker
  ctx.fillStyle = "rgba(255, 249, 242, 0.85)";
  ctx.font = "700 42px 'Outfit', 'Plus Jakarta Sans', sans-serif";
  ctx.fillText("I'M GOING TO", width / 2, 380);

  // Big Serif JU-52
  ctx.fillStyle = "#FFFFFF";
  ctx.font = "700 184px 'Playfair Display', Georgia, serif";
  ctx.fillText("JU-52", width / 2, 540);

  // Batch Day subtitle
  ctx.fillStyle = "#FCD34D";
  ctx.font = "600 58px 'Playfair Display', Georgia, serif";
  ctx.fillText(`Batch Day ${eventDateText}`, width / 2, 660);

  // Verified badge
  ctx.fillStyle = "#059669";
  roundRect(ctx, width / 2 - 190, 748, 380, 64, 32);
  ctx.fill();
  ctx.fillStyle = "#FFFFFF";
  ctx.font = "700 28px 'Outfit', 'Plus Jakarta Sans', sans-serif";
  ctx.fillText("✓  VERIFIED PASS", width / 2, 780);

  // Glassmorphism student card
  ctx.fillStyle = "rgba(255, 249, 242, 0.1)";
  roundRect(ctx, 110, 930, width - 220, 540, 44);
  ctx.fill();
  ctx.strokeStyle = "rgba(251, 191, 36, 0.35)";
  ctx.lineWidth = 2.5;
  roundRect(ctx, 110, 930, width - 220, 540, 44);
  ctx.stroke();

  // Name label
  ctx.fillStyle = "rgba(253, 230, 138, 0.75)";
  ctx.font = "600 24px 'Plus Jakarta Sans', sans-serif";
  ctx.fillText("ATTENDEE", width / 2, 1020);

  // Student Name (auto-fit font size)
  const displayName = (userData.name || "JU-52 Student").toUpperCase();
  let nameSize = 62;
  ctx.font = `800 ${nameSize}px 'Outfit', 'Plus Jakarta Sans', sans-serif`;
  while (ctx.measureText(displayName).width > width - 290 && nameSize > 34) {
    nameSize -= 2;
    ctx.font = `800 ${nameSize}px 'Outfit', 'Plus Jakarta Sans', sans-serif`;
  }
  ctx.fillStyle = "#FFFFFF";
  ctx.fillText(displayName, width / 2, 1100);

  // Divider line
  ctx.strokeStyle = "rgba(251, 191, 36, 0.25)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(220, 1175);
  ctx.lineTo(width - 220, 1175);
  ctx.stroke();

  // Department
  ctx.fillStyle = "rgba(253, 230, 138, 0.75)";
  ctx.font = "600 22px 'Plus Jakarta Sans', sans-serif";
  ctx.fillText("DEPARTMENT", width / 2, 1235);
  ctx.fillStyle = "#FFF9F2";
  ctx.font = "600 36px 'Plus Jakarta Sans', sans-serif";
  ctx.fillText(truncateText(ctx, userData.department || "—", width - 280), width / 2, 1290);

  // Hall & Roll row
  ctx.fillStyle = "rgba(253, 230, 138, 0.75)";
  ctx.font = "600 22px 'Plus Jakarta Sans', sans-serif";
  ctx.fillText("HALL  •  ROLL", width / 2, 1365);
  ctx.fillStyle = "#FCD34D";
  ctx.font = "700 34px 'JetBrains Mono', monospace";
  ctx.fillText(
    `${truncateText(ctx, userData.hall || "—", 460)}  •  #${roll}`,
    width / 2,
    1418
  );

  // Tagline
  ctx.fillStyle = "rgba(255, 249, 242, 0.85)";
  ctx.font = "italic 500 54px 'Caveat', cursive";
  ctx.fillText("Memories, friendship & timeless celebration", width / 2, 1615);

  // Bottom footer pill
  ctx.fillStyle = "rgba(251, 191, 36, 0.14)";
  roundRect(ctx, width / 2 - 260, 1705, 520, 64, 32);
  ctx.fill();
  ctx.fillStyle = "#FDE68A";
  ctx.font = "600 28px 'JetBrains Mono', monospace";
  ctx.fillText("ju52-batchday.pages.dev", width / 2, 1737);

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error("Failed to export share card PNG"));
      },
      "image/png",
      0.95
    );
  });
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function truncateText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let out = text;
  while (out.length > 3 && ctx.measureText(`${out}…`).width > maxWidth) {
    out = out.slice(0, -1);
  }
  return `${out}…`;
}
