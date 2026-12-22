import { fmt } from "./format";

export type StorySegment = {
  start: number;
  end: number;
  label: string;
  imageUrl: string | null;
  caption: string;
};

function pickMime(): { mime: string; ext: string } {
  const candidates = ["video/mp4;codecs=avc1.42E01E,mp4a.40.2", "video/mp4", "video/webm;codecs=vp9", "video/webm;codecs=vp8", "video/webm"];
  const mime = candidates.find((item) => typeof MediaRecorder !== "undefined" && MediaRecorder.isTypeSupported(item));
  if (!mime) throw new Error("This browser cannot record a storyboard video.");
  return { mime, ext: mime.includes("mp4") ? "mp4" : "webm" };
}

function loadImage(url: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => resolve(null);
    image.src = url;
  });
}

function wrapText(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, maxWidth: number, lineHeight: number) {
  const words = text.split(/\s+/);
  let line = "";
  let cursor = y;
  for (const word of words) {
    const attempt = line ? `${line} ${word}` : word;
    if (ctx.measureText(attempt).width > maxWidth && line) {
      ctx.fillText(line, x, cursor);
      line = word;
      cursor += lineHeight;
    } else {
      line = attempt;
    }
  }
  if (line) ctx.fillText(line, x, cursor);
}

function drawFrame(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  segment: (StorySegment & { image: HTMLImageElement | null }) | undefined,
  caption: string,
  time: number,
  title: string,
) {
  ctx.clearRect(0, 0, width, height);
  const wash = ctx.createLinearGradient(0, 0, 0, height);
  wash.addColorStop(0, "#3c2a40");
  wash.addColorStop(0.45, "#241820");
  wash.addColorStop(1, "#120d12");
  ctx.fillStyle = wash;
  ctx.fillRect(0, 0, width, height);

  if (segment?.image) {
    ctx.save();
    ctx.filter = "blur(18px)";
    ctx.globalAlpha = 0.85;
    ctx.drawImage(segment.image, -40, -40, width + 80, height + 80);
    ctx.restore();
    ctx.fillStyle = "rgba(18, 10, 16, 0.28)";
    ctx.fillRect(0, 0, width, height);
    const scale = width / segment.image.width;
    const nextHeight = segment.image.height * scale;
    const y = Math.min(height * 0.42, Math.max(150, (height - nextHeight) / 2 - 30));
    ctx.drawImage(segment.image, 0, y, width, nextHeight);
  }

  ctx.strokeStyle = "rgba(232, 193, 126, 0.85)";
  ctx.lineWidth = 8;
  ctx.strokeRect(18, 18, width - 36, height - 36);

  ctx.fillStyle = "#f3d7a2";
  ctx.font = "600 34px 'Cormorant Garamond', Georgia, serif";
  ctx.fillText("PLOTLINE", 48, 78);
  ctx.fillStyle = "rgba(255,248,240,0.88)";
  ctx.font = "500 22px Outfit, sans-serif";
  const head = title.length > 42 ? `${title.slice(0, 40)}…` : title;
  ctx.fillText(head, 48, 114);
  if (segment?.label) {
    ctx.fillStyle = "#e8c17e";
    ctx.font = "600 20px Outfit, sans-serif";
    ctx.fillText(segment.label.toUpperCase(), 48, 154);
  }

  ctx.fillStyle = "rgba(16, 10, 14, 0.78)";
  ctx.fillRect(0, height - 250, width, 250);
  ctx.fillStyle = "#f7f1e8";
  ctx.font = "600 34px Outfit, sans-serif";
  wrapText(ctx, caption || segment?.label || " ", 48, height - 168, width - 96, 42);
  ctx.fillStyle = "#e8c17e";
  ctx.font = "500 22px Outfit, sans-serif";
  ctx.fillText(fmt(time), 48, height - 52);
}

export async function recordStoryboard(input: {
  segments: StorySegment[];
  title: string;
  duration: number;
  signal: { cancelled: boolean };
  onProgress: (time: number) => void;
}): Promise<{ blob: Blob; ext: string; mime: string } | null> {
  const { mime, ext } = pickMime();
  await document.fonts.load("600 34px 'Cormorant Garamond'");
  await document.fonts.load("600 34px Outfit");
  const images = new Map<string, HTMLImageElement | null>();
  await Promise.all(
    input.segments.map(async (segment) => {
      if (!segment.imageUrl || images.has(segment.imageUrl)) return;
      images.set(segment.imageUrl, await loadImage(segment.imageUrl));
    }),
  );

  const canvas = document.createElement("canvas");
  canvas.width = 720;
  canvas.height = 1280;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Could not open a canvas for the storyboard.");
  const stream = canvas.captureStream(30);
  const recorder = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 2_500_000 });
  const chunks: Blob[] = [];
  recorder.ondataavailable = (event) => {
    if (event.data.size) chunks.push(event.data);
  };
  const stopped = new Promise<void>((resolve) => {
    recorder.onstop = () => resolve();
  });

  const paint = (time: number) => {
    const segment = input.segments.find((item) => time >= item.start && time < item.end) || input.segments[input.segments.length - 1];
    const caption = segment?.caption || "";
    drawFrame(
      ctx,
      canvas.width,
      canvas.height,
      segment ? { ...segment, image: segment.imageUrl ? images.get(segment.imageUrl) || null : null } : undefined,
      caption,
      time,
      input.title,
    );
  };

  paint(0);
  recorder.start(200);
  const origin = performance.now();
  await new Promise<void>((resolve) => {
    const frame = () => {
      const time = (performance.now() - origin) / 1000;
      if (input.signal.cancelled) {
        recorder.stop();
        resolve();
        return;
      }
      const shown = Math.min(time, input.duration);
      paint(shown);
      input.onProgress(shown);
      if (time >= input.duration) {
        recorder.stop();
        resolve();
        return;
      }
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  });
  await stopped;
  stream.getTracks().forEach((track) => track.stop());
  if (input.signal.cancelled) return null;
  return { blob: new Blob(chunks, { type: mime }), ext, mime };
}
