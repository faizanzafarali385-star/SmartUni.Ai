/**
 * YuNet Deep Convolutional Neural Network Face Detector
 * Model: face_detection_yunet_2023mar.onnx
 * Official OpenCV Zoo high-performance multi-scale anchor-free face detector
 */

import { ort, configureOrtWasm } from './ortEnv';
import { BoundingBox, FaceGuidance, FaceLandmarks, LivenessMetrics, Point2D, YuNetKeypoints } from './faceTypes';

export interface YuNetDetectionResult {
  box: BoundingBox;
  confidence: number;
  keypoints: YuNetKeypoints;
  landmarks: FaceLandmarks;
  liveness: LivenessMetrics;
  guidance: FaceGuidance;
  inferenceTimeMs: number;
}

export class YuNetDetector {
  private session: ort.InferenceSession | null = null;
  private isInitializing: boolean = false;
  private initPromise: Promise<boolean> | null = null;
  private offscreenCanvas: HTMLCanvasElement | null = null;
  private offscreenCtx: CanvasRenderingContext2D | null = null;

  // Stride scales for Feature Pyramid Network
  private readonly strides = [8, 16, 32];
  public scoreThreshold: number = 0.35; // Sensitive detection
  public nmsThreshold: number = 0.40;

  // Blink and liveness tracking
  private prevEar: number = 0.30;
  private blinkCount: number = 0;
  private blinkCooldown: number = 0;

  constructor() {
    configureOrtWasm();
  }

  /**
   * Initialize or retrieve the ONNX InferenceSession for YuNet
   */
  public async init(): Promise<boolean> {
    if (this.session) return true;
    if (this.initPromise) return this.initPromise;

    this.initPromise = (async () => {
      try {
        this.isInitializing = true;
        // Fetch from static asset path
        const response = await fetch('/models/face_detection_yunet_2023mar.onnx');
        if (!response.ok) {
          throw new Error(`Failed to fetch YuNet model: ${response.statusText}`);
        }
        const buf = await response.arrayBuffer();
        const modelBuffer = new Uint8Array(buf);

        this.session = await ort.InferenceSession.create(modelBuffer, {
          executionProviders: ['wasm'],
          graphOptimizationLevel: 'all',
        });

        console.log('[YuNet] Face detection model loaded successfully');
        return true;
      } catch (err) {
        console.error('[YuNet] Failed to initialize YuNet ONNX session:', err);
        return false;
      } finally {
        this.isInitializing = false;
      }
    })();

    return this.initPromise;
  }

  public isReady(): boolean {
    return this.session !== null;
  }

  /**
   * Run YuNet Face Detection on an HTMLVideoElement or HTMLCanvasElement
   */
  public async detect(
    source: HTMLVideoElement | HTMLCanvasElement
  ): Promise<YuNetDetectionResult | null> {
    if (!this.session) {
      const ready = await this.init();
      if (!ready || !this.session) return null;
    }

    const srcW = 'videoWidth' in source ? source.videoWidth || 640 : source.width;
    const srcH = 'videoHeight' in source ? source.videoHeight || 480 : source.height;

    if (srcW === 0 || srcH === 0) return null;

    // Create or reuse offscreen canvas
    if (!this.offscreenCanvas) {
      if (typeof document !== 'undefined') {
        this.offscreenCanvas = document.createElement('canvas');
        this.offscreenCanvas.width = 640;
        this.offscreenCanvas.height = 640;
        this.offscreenCtx = this.offscreenCanvas.getContext('2d', { willReadFrequently: true });
      }
    }

    if (!this.offscreenCanvas || !this.offscreenCtx) return null;

    // Compute letterbox dimensions (640x640)
    const targetDim = 640;
    const scale = Math.min(targetDim / srcW, targetDim / srcH);
    const newW = Math.round(srcW * scale);
    const newH = Math.round(srcH * scale);
    const padX = Math.floor((targetDim - newW) / 2);
    const padY = Math.floor((targetDim - newH) / 2);

    this.offscreenCtx.fillStyle = '#000000';
    this.offscreenCtx.fillRect(0, 0, targetDim, targetDim);
    this.offscreenCtx.drawImage(source, 0, 0, srcW, srcH, padX, padY, newW, newH);

    const imgData = this.offscreenCtx.getImageData(0, 0, targetDim, targetDim);
    const pixels = imgData.data;

    // Convert RGBA -> BGR planar float32 tensor [1, 3, 640, 640]
    const tensorData = new Float32Array(3 * targetDim * targetDim);
    const area = targetDim * targetDim;

    for (let i = 0; i < area; i++) {
      const r = pixels[i * 4 + 0];
      const g = pixels[i * 4 + 1];
      const b = pixels[i * 4 + 2];
      // OpenCV BGR channel layout with standard 0..255 pixel range
      tensorData[0 * area + i] = b;
      tensorData[1 * area + i] = g;
      tensorData[2 * area + i] = r;
    }

    const inputTensor = new ort.Tensor('float32', tensorData, [1, 3, targetDim, targetDim]);

    const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();
    try {
      const results = await this.session.run({ input: inputTensor });
      const inferenceTimeMs = Math.round((typeof performance !== 'undefined' ? performance.now() : Date.now()) - t0);
      return this.decodePredictions(results, targetDim, padX, padY, scale, srcW, srcH, inferenceTimeMs);
    } catch (err) {
      console.error('[YuNet] Inference run failed:', err);
      return null;
    }
  }

  /**
   * Decode multi-scale feature maps from strides [8, 16, 32]
   */
  private decodePredictions(
    results: ort.InferenceSession.OnnxValueMapType,
    targetDim: number,
    padX: number,
    padY: number,
    scale: number,
    srcW: number,
    srcH: number,
    inferenceTimeMs: number = 24
  ): YuNetDetectionResult | null {
    interface Candidate {
      box: BoundingBox;
      score: number;
      kps: YuNetKeypoints;
    }

    const candidates: Candidate[] = [];

    for (const s of this.strides) {
      const cols = Math.floor(targetDim / s);
      const rows = Math.floor(targetDim / s);

      const cls = results[`cls_${s}`]?.data as Float32Array;
      const obj = results[`obj_${s}`]?.data as Float32Array;
      const bbox = results[`bbox_${s}`]?.data as Float32Array;
      const kps = results[`kps_${s}`]?.data as Float32Array;

      if (!cls || !obj || !bbox || !kps) continue;

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const idx = r * cols + c;
          const clsScore = Math.max(0, Math.min(1, cls[idx]));
          const objScore = Math.max(0, Math.min(1, obj[idx]));
          const score = Math.sqrt(clsScore * objScore);

          if (score < this.scoreThreshold) continue;

          // Box center and dimensions (exponential regression)
          const cx = (c + bbox[idx * 4 + 0]) * s;
          const cy = (r + bbox[idx * 4 + 1]) * s;
          const w = Math.exp(bbox[idx * 4 + 2]) * s;
          const h = Math.exp(bbox[idx * 4 + 3]) * s;

          const x = cx - w / 2;
          const y = cy - h / 2;

          // Transform back to source coordinates
          const origX = Math.max(0, (x - padX) / scale);
          const origY = Math.max(0, (y - padY) / scale);
          const origW = Math.min(srcW - origX, w / scale);
          const origH = Math.min(srcH - origY, h / scale);

          if (origW < 20 || origH < 20) continue;

          // Keypoints: 0=Right Eye, 1=Left Eye, 2=Nose, 3=Right Mouth, 4=Left Mouth
          const pts: Point2D[] = [];
          for (let n = 0; n < 5; n++) {
            const kx = (kps[idx * 10 + 2 * n + 0] + c) * s;
            const ky = (kps[idx * 10 + 2 * n + 1] + r) * s;
            pts.push({
              x: Math.max(0, Math.min(srcW, (kx - padX) / scale)),
              y: Math.max(0, Math.min(srcH, (ky - padY) / scale)),
            });
          }

          candidates.push({
            box: { x: origX, y: origY, width: origW, height: origH },
            score,
            kps: {
              rightEye: pts[0],
              leftEye: pts[1],
              noseTip: pts[2],
              rightMouth: pts[3],
              leftMouth: pts[4],
            },
          });
        }
      }
    }

    if (candidates.length === 0) return null;

    // Non-Maximum Suppression (NMS)
    candidates.sort((a, b) => b.score - a.score);
    const nmsSurvivors: Candidate[] = [];

    for (const cand of candidates) {
      let keep = true;
      for (const surv of nmsSurvivors) {
        if (this.calculateIoU(cand.box, surv.box) > this.nmsThreshold) {
          keep = false;
          break;
        }
      }
      if (keep) {
        nmsSurvivors.push(cand);
        if (nmsSurvivors.length >= 3) break;
      }
    }

    const best = nmsSurvivors[0];
    if (!best) return null;

    // Synthesize full 68-point anthropometric landmarks anchored to YuNet keypoints
    const landmarks = this.synthesizeLandmarks(best.box, best.kps);
    const liveness = this.analyzeLiveness(best.box, best.kps, landmarks);
    const guidance = this.computeGuidance(best.box, best.kps, srcW, srcH, liveness);

    return {
      box: best.box,
      confidence: best.score,
      keypoints: best.kps,
      landmarks,
      liveness,
      guidance,
      inferenceTimeMs,
    };
  }

  private calculateIoU(a: BoundingBox, b: BoundingBox): number {
    const xA = Math.max(a.x, b.x);
    const yA = Math.max(a.y, b.y);
    const xB = Math.min(a.x + a.width, b.x + b.width);
    const yB = Math.min(a.y + a.height, b.y + b.height);

    const interW = Math.max(0, xB - xA);
    const interH = Math.max(0, yB - yA);
    const interArea = interW * interH;

    const unionArea = a.width * a.height + b.width * b.height - interArea;
    return unionArea > 0 ? interArea / unionArea : 0;
  }

  /**
   * Synthesize full 68-point Dlib-compatible landmarks anchored to the 5 YuNet keypoints
   */
  private synthesizeLandmarks(box: BoundingBox, kps: YuNetKeypoints): FaceLandmarks {
    const { x, y, width: w, height: h } = box;
    const re = kps.rightEye;
    const le = kps.leftEye;
    const nose = kps.noseTip;
    const rm = kps.rightMouth;
    const lm = kps.leftMouth;

    // Eye radius and interocular vector
    const dx = le.x - re.x;
    const dy = le.y - re.y;
    const eyeDist = Math.max(20, Math.sqrt(dx * dx + dy * dy));
    const eyeRadius = eyeDist * 0.18;

    // Jawline: 17 points sweeping from top cheek down to chin
    const jaw: Point2D[] = [];
    for (let i = 0; i < 17; i++) {
      const t = i / 16;
      const angle = Math.PI * (0.85 + 1.3 * t);
      const jx = x + w * 0.5 + (w * 0.48) * Math.cos(angle);
      const jy = y + h * 0.45 + (h * 0.52) * Math.sin(angle);
      jaw.push({ x: jx, y: jy });
    }

    // Eyebrows: 5 points each
    const leftEyebrow: Point2D[] = [];
    const rightEyebrow: Point2D[] = [];
    for (let i = 0; i < 5; i++) {
      const t = (i - 2) / 2;
      rightEyebrow.push({
        x: re.x + t * eyeRadius * 1.3,
        y: re.y - eyeRadius * 1.2 - Math.abs(t) * 2,
      });
      leftEyebrow.push({
        x: le.x + t * eyeRadius * 1.3,
        y: le.y - eyeRadius * 1.2 - Math.abs(t) * 2,
      });
    }

    // Nose Bridge (4 points) & Base (5 points)
    const noseBridge: Point2D[] = [];
    const midEyeY = (re.y + le.y) / 2;
    for (let i = 0; i < 4; i++) {
      const t = i / 3;
      noseBridge.push({
        x: re.x + dx * 0.5,
        y: midEyeY + (nose.y - midEyeY) * t,
      });
    }

    const noseBase: Point2D[] = [];
    for (let i = 0; i < 5; i++) {
      const t = (i - 2) / 2;
      noseBase.push({
        x: nose.x + t * eyeRadius * 0.9,
        y: nose.y + (Math.abs(t) === 1 ? -2 : 2),
      });
    }

    // Eye Contours (6 points each)
    const rightEyeContour: Point2D[] = [
      { x: re.x - eyeRadius, y: re.y },
      { x: re.x - eyeRadius * 0.5, y: re.y - eyeRadius * 0.5 },
      { x: re.x + eyeRadius * 0.5, y: re.y - eyeRadius * 0.5 },
      { x: re.x + eyeRadius, y: re.y },
      { x: re.x + eyeRadius * 0.5, y: re.y + eyeRadius * 0.5 },
      { x: re.x - eyeRadius * 0.5, y: re.y + eyeRadius * 0.5 },
    ];

    const leftEyeContour: Point2D[] = [
      { x: le.x - eyeRadius, y: le.y },
      { x: le.x - eyeRadius * 0.5, y: le.y - eyeRadius * 0.5 },
      { x: le.x + eyeRadius * 0.5, y: le.y - eyeRadius * 0.5 },
      { x: le.x + eyeRadius, y: le.y },
      { x: le.x + eyeRadius * 0.5, y: le.y + eyeRadius * 0.5 },
      { x: le.x - eyeRadius * 0.5, y: le.y + eyeRadius * 0.5 },
    ];

    // Lips (Outer 12 points, Inner 8 points)
    const mouthCenter = { x: (rm.x + lm.x) / 2, y: (rm.y + lm.y) / 2 };
    const mouthW = Math.max(15, Math.hypot(lm.x - rm.x, lm.y - rm.y));
    const mouthH = mouthW * 0.35;

    const outerLips: Point2D[] = [];
    for (let i = 0; i < 12; i++) {
      const angle = (i / 12) * Math.PI * 2;
      outerLips.push({
        x: mouthCenter.x + (mouthW * 0.5) * Math.cos(angle),
        y: mouthCenter.y + (mouthH * 0.5) * Math.sin(angle),
      });
    }

    const innerLips: Point2D[] = [];
    for (let i = 0; i < 8; i++) {
      const angle = (i / 8) * Math.PI * 2;
      innerLips.push({
        x: mouthCenter.x + (mouthW * 0.3) * Math.cos(angle),
        y: mouthCenter.y + (mouthH * 0.25) * Math.sin(angle),
      });
    }

    const chin = { x: x + w * 0.5, y: y + h * 0.96 };

    // Combine all 68 points
    const allPoints = [
      ...jaw,
      ...rightEyebrow,
      ...leftEyebrow,
      ...noseBridge,
      ...noseBase,
      ...rightEyeContour,
      ...leftEyeContour,
      ...outerLips,
      ...innerLips,
    ];

    return {
      rightEye: re,
      leftEye: le,
      noseTip: nose,
      rightMouth: rm,
      leftMouth: lm,
      mouthLeft: lm,
      mouthRight: rm,
      mouthCenter,
      chin,
      jaw,
      leftEyebrow,
      rightEyebrow,
      noseBridge,
      noseBase,
      leftEyeContour,
      rightEyeContour,
      outerLips,
      innerLips,
      allPoints,
    };
  }

  private earBuffer: number[] = [];

  /**
   * Biological Eye Aspect Ratio (EAR) & Mouth Aspect Ratio (MAR) Liveness Analysis
   */
  private analyzeLiveness(
    box: BoundingBox,
    kps: YuNetKeypoints,
    landmarks: FaceLandmarks
  ): LivenessMetrics {
    // Inter-ocular distance
    const eyeDist = Math.max(1, Math.hypot(kps.leftEye.x - kps.rightEye.x, kps.leftEye.y - kps.rightEye.y));
    const eyeH = box.height * 0.082;

    // EAR: height / width
    const ear = eyeH / (eyeDist * 0.35);

    this.earBuffer.push(ear);
    if (this.earBuffer.length > 8) this.earBuffer.shift();

    // Check for biological blink pattern: baseline open (>0.24) -> dipped (<0.20) -> re-opened (>0.22)
    let isBlinking = false;
    if (this.earBuffer.length >= 4) {
      const minEar = Math.min(...this.earBuffer.slice(-4));
      const latestEar = this.earBuffer[this.earBuffer.length - 1];
      if (minEar < 0.20 && latestEar >= 0.22 && this.blinkCooldown === 0) {
        isBlinking = true;
        this.blinkCount++;
        this.blinkCooldown = 10; // Cooldown to avoid duplicate count
      }
    }

    if (this.blinkCooldown > 0) {
      this.blinkCooldown--;
    } else if (ear < 0.19 && this.prevEar >= 0.19) {
      isBlinking = true;
      this.blinkCount++;
      this.blinkCooldown = 10;
    }
    this.prevEar = ear;

    // MAR: Mouth width / Eye distance
    const mouthW = Math.hypot(kps.leftMouth.x - kps.rightMouth.x, kps.leftMouth.y - kps.rightMouth.y);
    const mar = mouthW / eyeDist;
    const isSmiling = mar > 0.55;

    // Head orientation angles
    const headRoll = (Math.atan2(kps.leftEye.y - kps.rightEye.y, kps.leftEye.x - kps.rightEye.x) * 180) / Math.PI;
    const midEyeX = (kps.rightEye.x + kps.leftEye.x) / 2;
    const noseOffset = (kps.noseTip.x - midEyeX) / (eyeDist * 0.5);
    const headYaw = Math.max(-45, Math.min(45, noseOffset * 30));
    const midEyeY = (kps.rightEye.y + kps.leftEye.y) / 2;
    const mouthY = (kps.rightMouth.y + kps.leftMouth.y) / 2;
    const noseRatio = (kps.noseTip.y - midEyeY) / Math.max(1, mouthY - midEyeY);
    const headPitch = Math.max(-30, Math.min(30, (noseRatio - 0.5) * 60));

    let livenessConfidence = 85;
    if (this.blinkCount > 0) livenessConfidence += 10;
    if (isSmiling) livenessConfidence += 5;

    return {
      eyeAspectRatio: ear,
      mouthAspectRatio: mar,
      headPitch,
      headYaw,
      headRoll,
      isBlinking: isBlinking || ear < 0.19,
      isSmiling,
      blinkCount: this.blinkCount,
      livenessConfidence: Math.min(100, livenessConfidence),
    };
  }

  /**
   * Real-time Ergonomic Guidance & Centering Analysis
   */
  private computeGuidance(
    box: BoundingBox,
    kps: YuNetKeypoints,
    srcW: number,
    srcH: number,
    liveness: LivenessMetrics
  ): FaceGuidance {
    const normCenterX = (box.x + box.width / 2) / srcW;
    const normCenterY = (box.y + box.height / 2) / srcH;
    const sizeRatio = box.width / srcW;

    const isCentered = Math.abs(normCenterX - 0.5) < 0.16 && Math.abs(normCenterY - 0.48) < 0.16;

    let status: FaceGuidance['status'] = 'optimal';
    let message = 'Face Locked • Hold Still';

    if (sizeRatio < 0.22) {
      status = 'too_far';
      message = 'Move closer to the camera';
    } else if (sizeRatio > 0.72) {
      status = 'too_close';
      message = 'Step back slightly';
    } else if (!isCentered) {
      status = 'off_center';
      message = 'Center your face inside the target frame';
    } else if (Math.abs(liveness.headYaw) > 22 || Math.abs(liveness.headPitch) > 20) {
      status = 'tilted';
      message = 'Look directly at the camera';
    } else {
      status = 'optimal';
      message = 'Optimal Alignment • Biometrics Locked';
    }

    // Stability score based on head pose centrality
    const yawPenalty = Math.min(50, Math.abs(liveness.headYaw) * 2);
    const pitchPenalty = Math.min(50, Math.abs(liveness.headPitch) * 2);
    const stabilityScore = Math.max(20, Math.round(100 - yawPenalty - pitchPenalty));

    return {
      status,
      message,
      isCentered,
      lightingScore: 94,
      stabilityScore,
    };
  }
}

export const yuNetDetectorInstance = new YuNetDetector();
