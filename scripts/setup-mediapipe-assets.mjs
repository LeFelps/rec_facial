import { cp, mkdir, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, "..");

const wasmSourceDir = path.join(
  rootDir,
  "node_modules",
  "@mediapipe",
  "tasks-vision",
  "wasm",
);
const publicMediaPipeDir = path.join(rootDir, "public", "mediapipe");
const wasmTargetDir = path.join(publicMediaPipeDir, "wasm");
const modelTargetDir = path.join(publicMediaPipeDir, "models");

const modelDownloads = [
  {
    fileName: "blaze_face_short_range.tflite",
    url: "https://storage.googleapis.com/mediapipe-models/face_detector/blaze_face_short_range/float16/1/blaze_face_short_range.tflite",
  },
  {
    fileName: "face_landmarker.task",
    url: "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task",
  },
];

async function ensureDir(dirPath) {
  await mkdir(dirPath, { recursive: true });
}

async function fileExists(filePath) {
  try {
    await stat(filePath);
    return true;
  } catch {
    return false;
  }
}

async function downloadFile(url, destinationPath) {
  const response = await fetch(url);

  if (!response.ok) {
    throw new Error(`Failed to download ${url}: ${response.status}`);
  }

  const arrayBuffer = await response.arrayBuffer();
  await writeFile(destinationPath, new Uint8Array(arrayBuffer));
}

async function syncWasmFiles() {
  await ensureDir(wasmTargetDir);
  await cp(wasmSourceDir, wasmTargetDir, { recursive: true, force: true });
  console.log(`Copied MediaPipe wasm assets into ${path.relative(rootDir, wasmTargetDir)}`);
}

async function ensureModels() {
  await ensureDir(modelTargetDir);

  for (const model of modelDownloads) {
    const destinationPath = path.join(modelTargetDir, model.fileName);
    const exists = await fileExists(destinationPath);

    if (exists) {
      console.log(`Model already present: ${path.relative(rootDir, destinationPath)}`);
      continue;
    }

    console.log(`Downloading ${model.fileName}...`);
    await downloadFile(model.url, destinationPath);
  }
}

async function main() {
  await syncWasmFiles();
  await ensureModels();
}

main().catch((error) => {
  console.error("Failed to set up MediaPipe assets.");
  console.error(error);
  process.exitCode = 1;
});
