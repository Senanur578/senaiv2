/**
 * Watermark and preview utilities.
 * Requires sharp (already in package.json).
 */
import sharp from 'sharp';

const WATERMARK_TEXT = 'posemod';
const PREVIEW_MAX_EDGE = 768;
const PREVIEW_JPEG_QUALITY = 75;
/**
 * Creates a small SVG watermark overlay with the given text.
 */
function buildWatermarkSvg(text: string, width: number, height: number): Buffer {
  const fontSize = Math.max(14, Math.round(Math.min(width, height) * 0.04));
  const padding = Math.round(fontSize * 0.6);
  const textWidth = text.length * fontSize * 0.6;
  const bgWidth = textWidth + padding * 2;
  const bgHeight = fontSize + padding * 2;
  const svg = `
    <svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
      <rect
        x="${width - bgWidth - 12}"
        y="${height - bgHeight - 12}"
        width="${bgWidth}"
        height="${bgHeight}"
        rx="4"
        fill="rgba(0,0,0,0.45)"
      />
      <text
        x="${width - textWidth / 2 - padding - 12}"
        y="${height - padding - 12 + fontSize * 0.8}"
        font-family="Arial, sans-serif"
        font-size="${fontSize}"
        font-weight="bold"
        fill="rgba(255,255,255,0.85)"
        text-anchor="middle"
      >${text}</text>
    </svg>
  `.trim();
  return Buffer.from(svg);
}
/**
 * Composites a "posemod" watermark in the bottom-right corner of the image.
 */
export async function applyWatermark(inputBuffer: Buffer): Promise<Buffer> {
  const image = sharp(inputBuffer);
  const metadata = await image.metadata();
  const width = metadata.width ?? 1024;
  const height = metadata.height ?? 1536;
  const watermarkSvg = buildWatermarkSvg(WATERMARK_TEXT, width, height);
  return image
    .composite([{ input: watermarkSvg, top: 0, left: 0 }])
    .jpeg({ quality: 90 })
    .toBuffer();
}
/**
 * Resizes image to max PREVIEW_MAX_EDGE on the long edge, applies watermark,
 * and returns JPEG at quality 75.
 */
export async function createPreview(inputBuffer: Buffer): Promise<Buffer> {
  const image = sharp(inputBuffer);
  const metadata = await image.metadata();
  const width = metadata.width ?? 1024;
  const height = metadata.height ?? 1536;
  // Calculate resize dimensions preserving aspect ratio
  let resizeWidth: number | undefined;
  let resizeHeight: number | undefined;
  if (width >= height) {
    resizeWidth = PREVIEW_MAX_EDGE;
  }
  else {
    resizeHeight = PREVIEW_MAX_EDGE;
  }
  const resized = await image
    .resize(resizeWidth, resizeHeight, { fit: 'inside', withoutEnlargement: true })
    .toBuffer();
  // Apply watermark to the resized image
  const resizedMeta = await sharp(resized).metadata();
  const rw = resizedMeta.width ?? PREVIEW_MAX_EDGE;
  const rh = resizedMeta.height ?? PREVIEW_MAX_EDGE;
  const watermarkSvg = buildWatermarkSvg(WATERMARK_TEXT, rw, rh);
  return sharp(resized)
    .composite([{ input: watermarkSvg, top: 0, left: 0 }])
    .jpeg({ quality: PREVIEW_JPEG_QUALITY })
    .toBuffer();
}
