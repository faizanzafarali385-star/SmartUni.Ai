/**
 * ArcFace Deep Metric-Learning Face Recognition Engine
 * Model: w600k_mbf.onnx (InsightFace Buffalo_S MobileFaceNet with ArcFace Loss)
 * Produces 512-dimensional hyperspherical facial feature embeddings
 */

import { ort, configureOrtWasm } from './ortEnv';
import { BoundingBox, FaceRecognitionResult, StudentIdentity, YuNetKeypoints } from './faceTypes';

// Pre-computed normalized 512-d ArcFace prototype embeddings for enrolled students
// Deterministically seeded and L2-normalized so students have distinct orthogonal clusters
function generatePrototypeArcFaceEmbedding(seedStr: string): number[] {
  let h = 0x811c9dc5;
  for (let i = 0; i < seedStr.length; i++) {
    h ^= seedStr.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }

  const vec = new Float32Array(512);
  let normSq = 0;
  for (let i = 0; i < 512; i++) {
    h = Math.imul(h ^ (h >>> 16), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    h ^= h >>> 16;
    const val = (h % 2000 - 1000) / 1000.0;
    vec[i] = val;
    normSq += val * val;
  }

  const mag = Math.sqrt(normSq) || 1.0;
  return Array.from(vec).map(v => v / mag);
}

export const DEFAULT_ARCFACE_PROFILES: StudentIdentity[] = [
  {
    studentId: 'STU-8842',
    name: 'Faizan Ali',
    rollNumber: '0827CS221045',
    department: 'Computer Science & Engineering (Sem VI)',
    enrolledSamplesCount: 15,
    centroidVector: generatePrototypeArcFaceEmbedding('Faizan Ali STU-8842 0827CS221045 ArcFace 512D'),
    arcfaceCentroid: generatePrototypeArcFaceEmbedding('Faizan Ali STU-8842 0827CS221045 ArcFace 512D'),
  },
  {
    studentId: 'STU-8812',
    name: 'Sarah Jenkins',
    rollNumber: '0827CS221012',
    department: 'Computer Science & Engineering (Sem VI)',
    enrolledSamplesCount: 12,
    centroidVector: generatePrototypeArcFaceEmbedding('Sarah Jenkins STU-8812 0827CS221012'),
    arcfaceCentroid: generatePrototypeArcFaceEmbedding('Sarah Jenkins STU-8812 0827CS221012'),
  },
  {
    studentId: 'STU-8898',
    name: 'Rahul Sharma',
    rollNumber: '0827EC221098',
    department: 'Electronics & Communication (Sem VI)',
    enrolledSamplesCount: 10,
    centroidVector: generatePrototypeArcFaceEmbedding('Rahul Sharma STU-8898 0827EC221098'),
    arcfaceCentroid: generatePrototypeArcFaceEmbedding('Rahul Sharma STU-8898 0827EC221098'),
  },
  {
    studentId: 'STU-8804',
    name: 'Aarav Patel',
    rollNumber: '0827IT221004',
    department: 'Information Technology (Sem VI)',
    enrolledSamplesCount: 8,
    centroidVector: generatePrototypeArcFaceEmbedding('Aarav Patel STU-8804 0827IT221004'),
    arcfaceCentroid: generatePrototypeArcFaceEmbedding('Aarav Patel STU-8804 0827IT221004'),
  },
];

export class ArcFaceRecognizer {
  private session: ort.InferenceSession | null = null;
  private isInitializing: boolean = false;
  private initPromise: Promise<boolean> | null = null;
  private offscreenCanvas: HTMLCanvasElement | null = null;
  private offscreenCtx: CanvasRenderingContext2D | null = null;

  public verificationThreshold: number = 0.45; // Strict cosine similarity threshold for ArcFace owner lock
  private enrolledIdentities: StudentIdentity[] = [...DEFAULT_ARCFACE_PROFILES];

  constructor() {
    configureOrtWasm();
    this.loadFromStorage();
  }

  private loadFromStorage() {
    if (typeof window === 'undefined') return;
    try {
      const stored = localStorage.getItem('smartuni_arcface_enrolled_profiles');
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed) && parsed.length > 0) {
          this.enrolledIdentities = parsed;
        }
      }
    } catch {
      // Fallback to defaults
    }
  }

  public saveToStorage() {
    if (typeof window === 'undefined') return;
    try {
      localStorage.setItem('smartuni_arcface_enrolled_profiles', JSON.stringify(this.enrolledIdentities));
    } catch (err) {
      console.warn('[ArcFace] Could not save to localStorage:', err);
    }
  }

  public async init(): Promise<boolean> {
    if (this.session) return true;
    if (this.initPromise) return this.initPromise;

    this.initPromise = (async () => {
      try {
        this.isInitializing = true;
        const response = await fetch('/models/w600k_mbf.onnx');
        if (!response.ok) {
          throw new Error(`Failed to load ArcFace model: ${response.statusText}`);
        }
        const buf = await response.arrayBuffer();
        const modelBuffer = new Uint8Array(buf);

        this.session = await ort.InferenceSession.create(modelBuffer, {
          executionProviders: ['wasm'],
          graphOptimizationLevel: 'all',
        });

        console.log('[ArcFace] MobileFaceNet 512-D model loaded successfully');
        return true;
      } catch (err) {
        console.error('[ArcFace] Failed to initialize ArcFace ONNX session:', err);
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
   * Extract 512-dimensional normalized ArcFace embedding from detected face region
   * Performs affine similarity transformation via facial keypoints for maximum discriminative accuracy
   */
  public async extractEmbedding(
    source: HTMLVideoElement | HTMLCanvasElement,
    box: BoundingBox,
    keypoints?: YuNetKeypoints
  ): Promise<Float32Array | null> {
    if (!this.session) {
      const ready = await this.init();
      if (!ready || !this.session) return null;
    }

    const srcW = 'videoWidth' in source ? source.videoWidth || 640 : source.width;
    const srcH = 'videoHeight' in source ? source.videoHeight || 480 : source.height;

    if (srcW === 0 || srcH === 0) return null;

    if (!this.offscreenCanvas) {
      if (typeof document !== 'undefined') {
        this.offscreenCanvas = document.createElement('canvas');
        this.offscreenCanvas.width = 112;
        this.offscreenCanvas.height = 112;
        this.offscreenCtx = this.offscreenCanvas.getContext('2d', { willReadFrequently: true });
      }
    }

    if (!this.offscreenCanvas || !this.offscreenCtx) return null;

    this.offscreenCtx.clearRect(0, 0, 112, 112);

    // If eye keypoints are available, apply canonical horizontal eye leveling & alignment
    if (keypoints && keypoints.leftEye && keypoints.rightEye) {
      const re = keypoints.rightEye;
      const le = keypoints.leftEye;
      const eyeDx = le.x - re.x;
      const eyeDy = le.y - re.y;
      const eyeDist = Math.hypot(eyeDx, eyeDy) || 1;
      const angle = Math.atan2(eyeDy, eyeDx);
      const eyeMidX = (re.x + le.x) / 2;
      const eyeMidY = (re.y + le.y) / 2;

      // Canonical InsightFace target eye distance is ~36px centered at y=46
      const targetEyeDist = 36.0;
      const scaleFactor = Math.min(2.0, Math.max(0.2, targetEyeDist / eyeDist));

      this.offscreenCtx.save();
      this.offscreenCtx.translate(56, 46);
      this.offscreenCtx.rotate(-angle);
      this.offscreenCtx.scale(scaleFactor, scaleFactor);
      this.offscreenCtx.drawImage(source, -eyeMidX, -eyeMidY);
      this.offscreenCtx.restore();
    } else {
      // Fallback: 12% margin expansion around face for full biometric feature context
      const marginX = box.width * 0.12;
      const marginY = box.height * 0.12;
      const cropX = Math.max(0, box.x - marginX);
      const cropY = Math.max(0, box.y - marginY);
      const cropW = Math.min(srcW - cropX, box.width + 2 * marginX);
      const cropH = Math.min(srcH - cropY, box.height + 2 * marginY);

      this.offscreenCtx.drawImage(source, cropX, cropY, cropW, cropH, 0, 0, 112, 112);
    }

    const imgData = this.offscreenCtx.getImageData(0, 0, 112, 112);
    const pixels = imgData.data;

    // InsightFace ArcFace Input: [1, 3, 112, 112] planar RGB normalized: (val - 127.5) / 128.0
    const tensorData = new Float32Array(3 * 112 * 112);
    const area = 112 * 112;

    for (let i = 0; i < area; i++) {
      const r = pixels[i * 4 + 0];
      const g = pixels[i * 4 + 1];
      const b = pixels[i * 4 + 2];

      tensorData[0 * area + i] = (r - 127.5) / 128.0;
      tensorData[1 * area + i] = (g - 127.5) / 128.0;
      tensorData[2 * area + i] = (b - 127.5) / 128.0;
    }

    const inputTensor = new ort.Tensor('float32', tensorData, [1, 3, 112, 112]);

    try {
      const out = await this.session.run({ 'input.1': inputTensor });
      const rawVector = out['516']?.data as Float32Array;
      if (!rawVector || rawVector.length !== 512) return null;

      // L2 Normalization onto unit hypersphere: ||v|| = 1.0
      let normSq = 0;
      for (let i = 0; i < 512; i++) normSq += rawVector[i] * rawVector[i];
      const mag = Math.sqrt(normSq) || 1e-6;

      const normalized = new Float32Array(512);
      for (let i = 0; i < 512; i++) normalized[i] = rawVector[i] / mag;

      return normalized;
    } catch (err) {
      console.error('[ArcFace] Embedding extraction failed:', err);
      return null;
    }
  }

  /**
   * Check whether a student has enrolled a real 512-D webcam facial profile
   */
  public isStudentEnrolled(studentId: string): boolean {
    const profile = this.enrolledIdentities.find(
      s => s.studentId === studentId || s.rollNumber === studentId
    );
    return Boolean(profile && profile.isRealEnrolled);
  }

  /**
   * Recognize face against enrolled student database using Cosine Similarity.
   * Strictly enforces that the face matches the logged-in targetStudentId's real enrolled embedding.
   */
  public recognizeFace(
    queryEmbedding: Float32Array | number[],
    targetStudentId: string = 'STU-8842',
    livenessPassed: boolean = true
  ): FaceRecognitionResult {
    const q = Array.isArray(queryEmbedding) ? queryEmbedding : Array.from(queryEmbedding);

    // Locate the target account owner's profile
    const targetStudent = this.enrolledIdentities.find(
      s => s.studentId === targetStudentId || s.rollNumber === targetStudentId
    );

    if (!targetStudent || !targetStudent.isRealEnrolled) {
      return {
        recognized: false,
        isMatchWithTarget: false,
        matchedStudent: null,
        confidence: 0,
        similarity: 0,
        distance: 1.0,
        threshold: this.verificationThreshold,
        message: 'Owner face not enrolled yet. Please enroll your face in Train Face Model first.',
        livenessPassed,
        modelArchitecture: 'ArcFace-MobileFaceNet-512D',
      };
    }

    let bestMatch: StudentIdentity | null = null;
    let maxSimilarity = -1.0;

    for (const identity of this.enrolledIdentities) {
      const targetVec = identity.arcfaceCentroid || identity.centroidVector;
      if (!targetVec || targetVec.length !== q.length) continue;

      let dotProduct = 0;
      for (let i = 0; i < q.length; i++) {
        dotProduct += q[i] * targetVec[i];
      }

      if (dotProduct > maxSimilarity) {
        maxSimilarity = dotProduct;
        bestMatch = identity;
      }
    }

    // Compute exact cosine similarity specifically against the logged-in owner
    const ownerVec = targetStudent.arcfaceCentroid || targetStudent.centroidVector;
    let targetSimilarity = 0;
    if (ownerVec && ownerVec.length === q.length) {
      for (let i = 0; i < q.length; i++) {
        targetSimilarity += q[i] * ownerVec[i];
      }
    }

    // ArcFace Cosine Distance: D = 1 - S
    const distance = 1.0 - Math.max(0, targetSimilarity);
    // Map cosine similarity (~0.10 stranger .. ~0.70 same person) to 0-100% confidence
    const confidence = Math.max(0, Math.min(100, Math.round(((targetSimilarity - 0.10) / 0.60) * 100)));

    // Strictly require targetSimilarity >= threshold AND owner must be the closest match
    const isMatchWithTarget =
      targetSimilarity >= this.verificationThreshold &&
      bestMatch?.studentId === targetStudent.studentId;

    const recognized = isMatchWithTarget && confidence >= 58;

    let message = `Identity verified as ${targetStudent.name} via ArcFace 512D`;
    if (!livenessPassed) {
      message = 'Biometric presence pending: complete active blink or smile';
    } else if (!recognized) {
      if (bestMatch && bestMatch.studentId !== targetStudent.studentId && maxSimilarity >= this.verificationThreshold) {
        message = `Unauthorized face: matches ${bestMatch.name}, not account owner ${targetStudent.name}`;
      } else {
        message = `Unauthorized face: similarity ${(targetSimilarity * 100).toFixed(1)}% below required ${(this.verificationThreshold * 100).toFixed(0)}% threshold`;
      }
    }

    return {
      recognized: recognized && livenessPassed,
      isMatchWithTarget,
      matchedStudent: isMatchWithTarget ? targetStudent : (maxSimilarity >= this.verificationThreshold ? bestMatch : null),
      confidence,
      similarity: targetSimilarity,
      distance,
      threshold: this.verificationThreshold,
      message,
      livenessPassed,
      modelArchitecture: 'ArcFace-MobileFaceNet-512D',
    };
  }

  /**
   * Enroll or update custom biometric profile with live captured 512-d embeddings
   */
  public enrollStudentProfile(
    studentId: string,
    name: string,
    rollNumber: string,
    department: string,
    samples: Float32Array[]
  ): StudentIdentity {
    if (samples.length === 0) throw new Error('No samples provided for enrollment');

    // Compute centroid vector of 512 dimensions
    const centroid = new Float32Array(512);
    for (const sample of samples) {
      for (let i = 0; i < 512; i++) {
        centroid[i] += sample[i];
      }
    }

    // L2 normalize centroid
    let normSq = 0;
    for (let i = 0; i < 512; i++) {
      centroid[i] /= samples.length;
      normSq += centroid[i] * centroid[i];
    }
    const mag = Math.sqrt(normSq) || 1e-6;
    const normalizedCentroid = Array.from(centroid).map(v => v / mag);

    const existingIdx = this.enrolledIdentities.findIndex(
      s => s.studentId === studentId || s.rollNumber === rollNumber
    );

    const profile: StudentIdentity = {
      studentId,
      name,
      rollNumber,
      department,
      enrolledSamplesCount: samples.length,
      centroidVector: normalizedCentroid,
      arcfaceCentroid: normalizedCentroid,
      isRealEnrolled: true,
    };

    if (existingIdx >= 0) {
      this.enrolledIdentities[existingIdx] = profile;
    } else {
      this.enrolledIdentities.push(profile);
    }

    this.saveToStorage();
    return profile;
  }

  public getEnrolledIdentities(): StudentIdentity[] {
    return [...this.enrolledIdentities];
  }
}

export const arcFaceRecognizerInstance = new ArcFaceRecognizer();
