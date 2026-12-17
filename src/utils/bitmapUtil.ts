import { Stroke } from '../types/vivoto';

export interface MaskAndResult {
  maskDataUrl: string;
  resultDataUrl: string;
  width: number;
  height: number;
}

/**
 * Loads an HTMLImageElement from a URL or DataURL.
 */
export function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = src;
  });
}

/**
 * Mirrors BitmapUtil.createBinaryMask + client-side patch diffusion inpainting.
 * Drawn strokes become WHITE (#FFFFFF) on a BLACK (#000000) mask canvas at exact original dimensions,
 * matching the Android BitmapUtil binary mask specification.
 */
export async function generateMaskAndInpaint(
  imageSrc: string,
  strokes: Stroke[],
  canvasDisplayWidth: number,
  canvasDisplayHeight: number
): Promise<MaskAndResult> {
  const img = await loadImage(imageSrc);
  const w = img.naturalWidth || img.width;
  const h = img.naturalHeight || img.height;

  // 1. Render original image to offscreen canvas
  const origCanvas = document.createElement('canvas');
  origCanvas.width = w;
  origCanvas.height = h;
  const origCtx = origCanvas.getContext('2d')!;
  origCtx.drawImage(img, 0, 0, w, h);

  // 2. Render binary mask at exact original dimensions (black bg, white strokes)
  const maskCanvas = document.createElement('canvas');
  maskCanvas.width = w;
  maskCanvas.height = h;
  const maskCtx = maskCanvas.getContext('2d')!;
  maskCtx.fillStyle = '#000000';
  maskCtx.fillRect(0, 0, w, h);

  const scaleX = w / Math.max(1, canvasDisplayWidth);
  const scaleY = h / Math.max(1, canvasDisplayHeight);
  const strokeScale = (scaleX + scaleY) / 2;

  maskCtx.strokeStyle = '#FFFFFF';
  maskCtx.fillStyle = '#FFFFFF';
  maskCtx.lineCap = 'round';
  maskCtx.lineJoin = 'round';

  for (const stroke of strokes) {
    if (stroke.points.length === 0) continue;
    maskCtx.lineWidth = Math.max(4, stroke.lineWidth * strokeScale);
    if (stroke.points.length === 1) {
      maskCtx.beginPath();
      maskCtx.arc(
        stroke.points[0].x * scaleX,
        stroke.points[0].y * scaleY,
        maskCtx.lineWidth / 2,
        0,
        Math.PI * 2
      );
      maskCtx.fill();
    } else {
      maskCtx.beginPath();
      maskCtx.moveTo(stroke.points[0].x * scaleX, stroke.points[0].y * scaleY);
      for (let i = 1; i < stroke.points.length; i++) {
        maskCtx.lineTo(stroke.points[i].x * scaleX, stroke.points[i].y * scaleY);
      }
      maskCtx.stroke();
    }
  }

  // 3. Inpaint masked pixels using iterative boundary diffusion (fast browser approximation)
  const workCanvas = document.createElement('canvas');
  // Work at capped resolution for fast interactive diffusion, then composite onto full-res
  const maxDim = 480;
  const downScale = Math.min(1, maxDim / Math.max(w, h));
  const dw = Math.max(1, Math.round(w * downScale));
  const dh = Math.max(1, Math.round(h * downScale));

  workCanvas.width = dw;
  workCanvas.height = dh;
  const workCtx = workCanvas.getContext('2d')!;
  workCtx.drawImage(origCanvas, 0, 0, dw, dh);

  const workMaskCanvas = document.createElement('canvas');
  workMaskCanvas.width = dw;
  workMaskCanvas.height = dh;
  const workMaskCtx = workMaskCanvas.getContext('2d')!;
  workMaskCtx.drawImage(maskCanvas, 0, 0, dw, dh);

  const imgData = workCtx.getImageData(0, 0, dw, dh);
  const maskData = workMaskCtx.getImageData(0, 0, dw, dh);
  const pixels = imgData.data;
  const mPixels = maskData.data;

  const isMasked = new Uint8Array(dw * dh);
  const known = new Uint8Array(dw * dh);
  for (let i = 0; i < dw * dh; i++) {
    const masked = mPixels[i * 4] > 127;
    isMasked[i] = masked ? 1 : 0;
    known[i] = masked ? 0 : 1;
  }

  // Iterative inward diffusion from mask boundary
  const temp = new Float32Array(dw * dh * 3);
  for (let i = 0; i < dw * dh; i++) {
    temp[i * 3] = pixels[i * 4];
    temp[i * 3 + 1] = pixels[i * 4 + 1];
    temp[i * 3 + 2] = pixels[i * 4 + 2];
  }

  const dirs = [
    [-1, 0],
    [1, 0],
    [0, -1],
    [0, 1],
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
  ];

  let remaining = 1;
  let iterations = 0;
  while (remaining > 0 && iterations < 80) {
    remaining = 0;
    const newlyKnown: number[] = [];
    for (let y = 0; y < dh; y++) {
      for (let x = 0; x < dw; x++) {
        const idx = y * dw + x;
        if (known[idx]) continue;

        let rSum = 0;
        let gSum = 0;
        let bSum = 0;
        let count = 0;
        for (const [dx, dy] of dirs) {
          const nx = x + dx;
          const ny = y + dy;
          if (nx >= 0 && nx < dw && ny >= 0 && ny < dh) {
            const nIdx = ny * dw + nx;
            if (known[nIdx]) {
              rSum += temp[nIdx * 3];
              gSum += temp[nIdx * 3 + 1];
              bSum += temp[nIdx * 3 + 2];
              count++;
            }
          }
        }

        if (count > 0) {
          temp[idx * 3] = rSum / count;
          temp[idx * 3 + 1] = gSum / count;
          temp[idx * 3 + 2] = bSum / count;
          newlyKnown.push(idx);
        } else {
          remaining++;
        }
      }
    }
    for (const idx of newlyKnown) {
      known[idx] = 1;
    }
    if (newlyKnown.length === 0) break;
    iterations++;
  }

  // Smooth the inpainted region slightly (8 passes)
  for (let pass = 0; pass < 8; pass++) {
    for (let y = 1; y < dh - 1; y++) {
      for (let x = 1; x < dw - 1; x++) {
        const idx = y * dw + x;
        if (!isMasked[idx]) continue;
        let r = 0;
        let g = 0;
        let b = 0;
        for (let dy = -1; dy <= 1; dy++) {
          for (let dx = -1; dx <= 1; dx++) {
            const nIdx = (y + dy) * dw + (x + dx);
            r += temp[nIdx * 3];
            g += temp[nIdx * 3 + 1];
            b += temp[nIdx * 3 + 2];
          }
        }
        temp[idx * 3] = r / 9;
        temp[idx * 3 + 1] = g / 9;
        temp[idx * 3 + 2] = b / 9;
      }
    }
  }

  for (let i = 0; i < dw * dh; i++) {
    if (isMasked[i]) {
      pixels[i * 4] = Math.round(temp[i * 3]);
      pixels[i * 4 + 1] = Math.round(temp[i * 3 + 1]);
      pixels[i * 4 + 2] = Math.round(temp[i * 3 + 2]);
      pixels[i * 4 + 3] = 255;
    }
  }
  workCtx.putImageData(imgData, 0, 0);

  // Composite inpainted region back onto full-resolution original canvas
  const finalCanvas = document.createElement('canvas');
  finalCanvas.width = w;
  finalCanvas.height = h;
  const finalCtx = finalCanvas.getContext('2d')!;
  finalCtx.drawImage(origCanvas, 0, 0);

  // Draw upscaled inpainted patch only where mask is white
  const patchCanvas = document.createElement('canvas');
  patchCanvas.width = w;
  patchCanvas.height = h;
  const patchCtx = patchCanvas.getContext('2d')!;
  patchCtx.drawImage(workCanvas, 0, 0, w, h);

  // Feathered composite using mask
  const fullMaskImg = maskCtx.getImageData(0, 0, w, h);
  const fullOrigImg = finalCtx.getImageData(0, 0, w, h);
  const fullPatchImg = patchCtx.getImageData(0, 0, w, h);
  for (let i = 0; i < w * h; i++) {
    if (fullMaskImg.data[i * 4] > 127) {
      fullOrigImg.data[i * 4] = fullPatchImg.data[i * 4];
      fullOrigImg.data[i * 4 + 1] = fullPatchImg.data[i * 4 + 1];
      fullOrigImg.data[i * 4 + 2] = fullPatchImg.data[i * 4 + 2];
    }
  }
  finalCtx.putImageData(fullOrigImg, 0, 0);

  return {
    maskDataUrl: maskCanvas.toDataURL('image/png'),
    resultDataUrl: finalCanvas.toDataURL('image/jpeg', 0.92),
    width: w,
    height: h,
  };
}

/**
 * Generates a sharpened/enhanced preview frame for SUPER_RESOL ("Improve") mode.
 */
export async function generateSuperResPreview(imageSrc: string): Promise<string> {
  const img = await loadImage(imageSrc);
  const w = img.naturalWidth || img.width;
  const h = img.naturalHeight || img.height;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.filter = 'contrast(1.08) saturate(1.12) brightness(1.03)';
  ctx.drawImage(img, 0, 0, w, h);
  return canvas.toDataURL('image/jpeg', 0.95);
}

/**
 * Creates a real playable sample WebM video clip via offscreen canvas + MediaRecorder
 * so users can test the full video trimmer & frame mask editor even without local video files.
 */
export async function createSampleVideoUrl(): Promise<string> {
  const canvas = document.createElement('canvas');
  canvas.width = 640;
  canvas.height = 360;
  const ctx = canvas.getContext('2d')!;

  const bgImage = await loadImage('/assets/main_video.jpg').catch(() => null);
  const stream = canvas.captureStream(24);
  const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp8')
    ? 'video/webm;codecs=vp8'
    : 'video/webm';
  const recorder = new MediaRecorder(stream, { mimeType });
  const chunks: BlobPart[] = [];

  recorder.ondataavailable = (e) => {
    if (e.data.size > 0) chunks.push(e.data);
  };

  return new Promise((resolve) => {
    recorder.onstop = () => {
      const blob = new Blob(chunks, { type: 'video/webm' });
      resolve(URL.createObjectURL(blob));
    };

    recorder.start();
    let frame = 0;
    const totalFrames = 96; // 4 seconds at 24fps

    const drawFrame = () => {
      const t = frame / totalFrames;
      ctx.clearRect(0, 0, 640, 360);
      if (bgImage) {
        ctx.drawImage(bgImage, 0, 0, 640, 360);
      } else {
        const grad = ctx.createLinearGradient(0, 0, 640, 360);
        grad.addColorStop(0, '#1a2a3a');
        grad.addColorStop(1, '#0f172a');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, 640, 360);
      }

      // Draw a moving target object (e.g., red buoy / ball) so user can practice masking/removing it
      const objX = 110 + Math.sin(t * Math.PI * 2) * 180 + 180;
      const objY = 180 + Math.cos(t * Math.PI * 4) * 35;

      ctx.save();
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      ctx.beginPath();
      ctx.ellipse(objX, objY + 34, 24, 8, 0, 0, Math.PI * 2);
      ctx.fill();

      const sphereGrad = ctx.createRadialGradient(objX - 8, objY - 8, 4, objX, objY, 26);
      sphereGrad.addColorStop(0, '#ff7b7b');
      sphereGrad.addColorStop(0.6, '#ef4444');
      sphereGrad.addColorStop(1, '#991b1b');
      ctx.fillStyle = sphereGrad;
      ctx.beginPath();
      ctx.arc(objX, objY, 26, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Timestamp overlay
      ctx.fillStyle = 'rgba(0,0,0,0.55)';
      ctx.fillRect(16, 16, 140, 28);
      ctx.fillStyle = '#ffffff';
      ctx.font = '14px monospace';
      ctx.fillText(`SAMPLE ${(t * 4).toFixed(2)}s`, 26, 35);

      frame++;
      if (frame <= totalFrames) {
        setTimeout(drawFrame, 32);
      } else {
        recorder.stop();
      }
    };

    drawFrame();
  });
}
