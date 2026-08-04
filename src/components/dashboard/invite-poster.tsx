"use client";

import { useEffect, useRef, useState } from "react";

interface InvitePosterProps {
  userName: string;
  shareUrl: string;
}

export function InvitePoster({ userName, shareUrl }: InvitePosterProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    drawPoster(canvasRef.current, userName, shareUrl);
  }, [userName, shareUrl]);

  async function handleDownload() {
    setDownloading(true);
    try {
      const canvas = drawPoster(canvasRef.current, userName, shareUrl);
      if (!canvas) return;

      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, "image/png")
      );
      if (!blob) return;

      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "anekanta-invite.png";
      a.click();
      URL.revokeObjectURL(url);
    } finally {
      setDownloading(false);
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="border border-charcoal/10 bg-alabaster p-4 max-w-sm">
        <canvas
          ref={canvasRef}
          className="w-full h-auto"
          aria-label="Invite poster preview"
        />
      </div>
      <button
        type="button"
        onClick={handleDownload}
        disabled={downloading}
        className="text-xs font-medium uppercase tracking-[0.15em] text-alabaster bg-teal px-4 py-2 w-fit transition-colors duration-300 hover:bg-charcoal disabled:opacity-50"
      >
        {downloading ? "Preparing…" : "Download poster"}
      </button>
    </div>
  );
}

function drawPoster(
  canvas: HTMLCanvasElement | null,
  userName: string,
  shareUrl: string
) {
  if (!canvas) return null;

  const width = 1080;
  const height = 1350;
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  ctx.fillStyle = "#F7F5F0";
  ctx.fillRect(0, 0, width, height);

  ctx.fillStyle = "#2A6B5A";
  ctx.fillRect(0, 0, width, 16);

  ctx.fillStyle = "#2C2A26";
  ctx.fillRect(0, height - 16, width, 16);

  ctx.strokeStyle = "rgba(44, 42, 38, 0.15)";
  ctx.lineWidth = 2;
  ctx.strokeRect(48, 48, width - 96, height - 96);

  ctx.textAlign = "center";

  ctx.fillStyle = "#2C2A26";
  ctx.font = "500 28px 'IBM Plex Sans', sans-serif";
  ctx.fillText("ANEKANTA", width / 2, 180);

  ctx.fillStyle = "#8A8478";
  ctx.font = "500 18px 'IBM Plex Sans', sans-serif";
  ctx.fillText("STRUCTURED DIALOGUE", width / 2, 220);

  ctx.fillStyle = "#2C2A26";
  ctx.font = "400 64px Georgia, 'Source Serif 4', serif";
  ctx.fillText("Join me on", width / 2, 420);
  ctx.font = "600 72px Georgia, 'Source Serif 4', serif";
  ctx.fillText("Anekanta", width / 2, 510);

  ctx.fillStyle = "#2A6B5A";
  ctx.font = "400 32px Georgia, 'Source Serif 4', serif";
  ctx.fillText(`${userName} invites you`, width / 2, 600);

  ctx.fillStyle = "#8A8478";
  ctx.font = "400 26px 'IBM Plex Sans', sans-serif";
  wrapText(
    ctx,
    "Every meaningful issue has multiple valid perspectives.",
    width / 2,
    700,
    width - 200,
    36
  );

  ctx.fillStyle = "#2C2A26";
  ctx.font = "400 22px 'IBM Plex Sans', sans-serif";
  wrapText(ctx, shareUrl, width / 2, 900, width - 160, 30);

  ctx.fillStyle = "#8A8478";
  ctx.font = "500 16px 'IBM Plex Sans', sans-serif";
  ctx.fillText("Create an account to contribute as a Drashta", width / 2, 1080);

  return canvas;
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number
) {
  const words = text.split(" ");
  let line = "";
  let currentY = y;

  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, x, currentY);
      line = word;
      currentY += lineHeight;
    } else {
      line = test;
    }
  }
  if (line) ctx.fillText(line, x, currentY);
}
