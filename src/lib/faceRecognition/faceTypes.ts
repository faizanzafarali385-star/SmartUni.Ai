/**
 * Biometric Face Detection & Recognition Types
 * Supports YuNet (OpenCV DNN Face Detector) & ArcFace (512-D InsightFace Metric Learning)
 */

export interface Point2D {
  x: number;
  y: number;
}

export interface BoundingBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface YuNetKeypoints {
  rightEye: Point2D;
  leftEye: Point2D;
  noseTip: Point2D;
  rightMouth: Point2D;
  leftMouth: Point2D;
}

export interface FaceLandmarks extends YuNetKeypoints {
  mouthLeft: Point2D;
  mouthRight: Point2D;
  mouthCenter: Point2D;
  chin: Point2D;
  jaw: Point2D[]; // 17 points
  leftEyebrow: Point2D[]; // 5 points
  rightEyebrow: Point2D[]; // 5 points
  noseBridge: Point2D[]; // 4 points
  noseBase: Point2D[]; // 5 points
  leftEyeContour: Point2D[]; // 6 points
  rightEyeContour: Point2D[]; // 6 points
  outerLips: Point2D[]; // 12 points
  innerLips: Point2D[]; // 8 points
  allPoints: Point2D[]; // Complete landmark points
}

export interface LivenessMetrics {
  eyeAspectRatio: number; // EAR: ~0.28 open, < 0.16 closed
  mouthAspectRatio: number; // MAR: mouth width / eye distance
  smileScore: number; // 0 - 100% genuine smile intensity
  headPitch: number; // degrees vertical
  headYaw: number; // degrees horizontal
  headRoll: number; // degrees tilt
  isBlinking: boolean;
  isSmiling: boolean;
  blinkCount: number;
  livenessConfidence: number; // 0 - 100%
}

export interface FaceGuidance {
  status: 'optimal' | 'too_far' | 'too_close' | 'off_center' | 'tilted' | 'low_light' | 'hold_still';
  message: string;
  isCentered: boolean;
  lightingScore: number; // 0 - 100%
  stabilityScore: number; // 0 - 100%
}

export interface DetectedFace {
  box: BoundingBox;
  confidence: number;
  landmarks: FaceLandmarks;
  liveness: LivenessMetrics;
  embedding: Float32Array; // 512-d ArcFace or 128-d fallback
  arcfaceEmbedding?: Float32Array; // 512-dimensional normalized deep feature vector
  modelUsed?: 'yunet_arcface' | 'hybrid_cv';
  guidance?: FaceGuidance;
  inferenceTimeMs?: number;
}

export interface StudentIdentity {
  studentId: string;
  name: string;
  rollNumber: string;
  department: string;
  enrolledSamplesCount: number;
  centroidVector: number[]; // 512-dimensional ArcFace centroid or 128-d
  arcfaceCentroid?: number[]; // 512-dimensional ArcFace normalized prototype
  isRealEnrolled?: boolean; // True when enrolled from real webcam 512D embeddings
}

export interface ModelTrainingSample {
  studentId: string;
  studentName: string;
  embedding: number[];
  labelIndex: number;
  tag?: string; // 'neutral' | 'smile' | 'left' | 'right' | 'up'
}

export interface TrainedModelWeights {
  version: string;
  architecture: string; // 'YuNet-2023 + ArcFace-MobileFaceNet-512D'
  trainedAt: string;
  classes: StudentIdentity[];
  weights: number[][];
  biases: number[];
  threshold: number; // cosine similarity threshold (e.g. 0.45 or 75%)
  metrics: {
    epochs: number;
    finalLoss: number;
    trainingAccuracy: number;
    samplesCount: number;
  };
}

export interface FaceRecognitionResult {
  recognized: boolean;
  isMatchWithTarget: boolean;
  matchedStudent: StudentIdentity | null;
  confidence: number; // 0 - 100%
  distance: number; // Cosine distance (0 = identical, 2 = opposite)
  similarity?: number; // Raw ArcFace Cosine Similarity [-1.0, 1.0]
  threshold: number;
  message: string;
  livenessPassed: boolean;
  modelArchitecture?: string;
}
