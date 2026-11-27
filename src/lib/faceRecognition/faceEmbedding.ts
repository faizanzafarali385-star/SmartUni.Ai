/**
 * 128-Dimensional Biometric Face Embedding Extractor
 * Transforms facial crops and landmark geometry into an L2-normalized 128-d representation.
 */

import { BoundingBox, FaceLandmarks } from './faceTypes';

const EMBEDDING_DIM = 128;

export function extractFaceEmbedding(
  source: HTMLVideoElement | HTMLCanvasElement,
  box: BoundingBox,
  landmarks: FaceLandmarks
): Float32Array {
  const vector = new Float32Array(EMBEDDING_DIM);

  // 1. Geometric landmark ratio features (Indices 0 - 15)
  const bw = Math.max(1, box.width);
  const bh = Math.max(1, box.height);

  const eyeDist = Math.hypot(landmarks.rightEye.x - landmarks.leftEye.x, landmarks.rightEye.y - landmarks.leftEye.y);
  const mouthW = Math.hypot(landmarks.mouthRight.x - landmarks.mouthLeft.x, landmarks.mouthRight.y - landmarks.mouthLeft.y);
  const noseLen = Math.hypot(landmarks.noseTip.x - (landmarks.leftEye.x + landmarks.rightEye.x) / 2, landmarks.noseTip.y - (landmarks.leftEye.y + landmarks.rightEye.y) / 2);
  const chinDist = Math.hypot(landmarks.chin.x - landmarks.noseTip.x, landmarks.chin.y - landmarks.noseTip.y);

  vector[0] = eyeDist / bw;
  vector[1] = mouthW / bw;
  vector[2] = noseLen / bh;
  vector[3] = chinDist / bh;
  vector[4] = eyeDist / (mouthW || 1);
  vector[5] = (landmarks.leftEye.y - box.y) / bh;
  vector[6] = (landmarks.rightEye.y - box.y) / bh;
  vector[7] = (landmarks.mouthCenter.y - landmarks.noseTip.y) / bh;
  vector[8] = (landmarks.chin.y - landmarks.mouthCenter.y) / bh;
  vector[9] = Math.abs(landmarks.leftEye.x - box.x) / bw;
  vector[10] = Math.abs(box.x + bw - landmarks.rightEye.x) / bw;
  vector[11] = (vector[9] - vector[10]) / (vector[9] + vector[10] + 0.001); // Symmetry
  vector[12] = (landmarks.mouthLeft.y - landmarks.leftEye.y) / bh;
  vector[13] = (landmarks.mouthRight.y - landmarks.rightEye.y) / bh;
  vector[14] = eyeDist / (chinDist || 1);
  vector[15] = (bw / bh); // Aspect ratio

  // 2. Spatial pixel gradient and intensity histograms (Indices 16 - 127 = 112 features)
  // Divide face into 4x4 spatial grid (16 cells), 7 gradient/intensity bins per cell (16 * 7 = 112)
  const cropW = 64;
  const cropH = 64;

  const canvas = document.createElement('canvas');
  canvas.width = cropW;
  canvas.height = cropH;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });

  if (ctx) {
    try {
      ctx.drawImage(source, box.x, box.y, box.width, box.height, 0, 0, cropW, cropH);
      const imgData = ctx.getImageData(0, 0, cropW, cropH).data;

      // Illumination-normalized grayscale conversion
      const gray = new Float32Array(cropW * cropH);
      let sum = 0;
      for (let i = 0; i < cropW * cropH; i++) {
        const idx = i * 4;
        const val = 0.299 * imgData[idx] + 0.587 * imgData[idx + 1] + 0.114 * imgData[idx + 2];
        gray[i] = val;
        sum += val;
      }
      const mean = sum / (cropW * cropH);

      // Contrast normalization
      let varSum = 0;
      for (let i = 0; i < cropW * cropH; i++) {
        varSum += (gray[i] - mean) ** 2;
      }
      const std = Math.sqrt(varSum / (cropW * cropH)) + 0.001;
      for (let i = 0; i < cropW * cropH; i++) {
        gray[i] = (gray[i] - mean) / std;
      }

      // Compute 4x4 cell histograms
      const cellW = 16;
      const cellH = 16;
      let featIdx = 16;

      for (let cy = 0; cy < 4; cy++) {
        for (let cx = 0; cx < 4; cx++) {
          if (featIdx >= EMBEDDING_DIM) break;

          let cellSum = 0;
          let cellGradX = 0;
          let cellGradY = 0;
          let cellEnergy = 0;

          for (let y = cy * cellH; y < (cy + 1) * cellH; y++) {
            for (let x = cx * cellW; x < (cx + 1) * cellW; x++) {
              const p = gray[y * cropW + x];
              const px = x < cropW - 1 ? gray[y * cropW + (x + 1)] : p;
              const py = y < cropH - 1 ? gray[(y + 1) * cropW + x] : p;

              cellSum += p;
              cellGradX += Math.abs(px - p);
              cellGradY += Math.abs(py - p);
              cellEnergy += p * p;
            }
          }

          const count = cellW * cellH;
          vector[featIdx++] = cellSum / count;
          if (featIdx < EMBEDDING_DIM) vector[featIdx++] = cellGradX / count;
          if (featIdx < EMBEDDING_DIM) vector[featIdx++] = cellGradY / count;
          if (featIdx < EMBEDDING_DIM) vector[featIdx++] = Math.sqrt(cellEnergy / count);
          if (featIdx < EMBEDDING_DIM) vector[featIdx++] = Math.atan2(cellGradY, cellGradX + 0.001);
          if (featIdx < EMBEDDING_DIM) vector[featIdx++] = (cellGradX + cellGradY) / count;
          if (featIdx < EMBEDDING_DIM) vector[featIdx++] = (cellSum > 0 ? 1 : -1) * (cellEnergy / count);
        }
      }
    } catch {
      // Fallback in case of CORS or canvas security restriction
    }
  }

  // 3. L2 Unit Normalization (sum(x_i^2) = 1)
  let norm = 0;
  for (let i = 0; i < EMBEDDING_DIM; i++) {
    norm += vector[i] * vector[i];
  }
  norm = Math.sqrt(norm);
  if (norm > 0) {
    for (let i = 0; i < EMBEDDING_DIM; i++) {
      vector[i] /= norm;
    }
  }

  return vector;
}

/**
 * Compute Cosine Similarity between two 128-d vectors (-1 to +1)
 */
export function cosineSimilarity(a: Float32Array | number[], b: Float32Array | number[]): number {
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < EMBEDDING_DIM; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  const denom = Math.sqrt(normA) * Math.sqrt(normB);
  if (denom === 0) return 0;
  return dot / denom;
}
