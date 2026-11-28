/**
 * Centralized ONNX Runtime Web WASM configuration
 * Ensures unified wasmPaths, single-threaded execution, and reliable CDN loading
 */

import * as ort from 'onnxruntime-web';

let isConfigured = false;

export function configureOrtWasm(): void {
  if (isConfigured) return;
  if (typeof window === 'undefined') return;

  try {
    // Pin to official jsDelivr CDN distribution for onnxruntime-web v1.31.1
    // This loads the pre-built web assembly binaries without bundling them into Vite assets
    ort.env.wasm.wasmPaths = 'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.31.1/dist/';
    // 1 thread avoids requiring SharedArrayBuffer and Cross-Origin-Opener-Policy (COOP) headers
    ort.env.wasm.numThreads = 1;
    // Disable proxy workers to prevent cross-origin worker script execution blocks
    ort.env.wasm.proxy = false;
    isConfigured = true;
    console.log('[ONNX Runtime Web] Configured CDN WASM backend (v1.31.1, numThreads=1, proxy=false)');
  } catch (err) {
    console.warn('[ONNX Runtime Web] Configuration warning:', err);
  }
}

// Automatically configure upon module evaluation
configureOrtWasm();
export { ort };
