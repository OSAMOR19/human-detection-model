import * as tf from "@tensorflow/tfjs-node"
import * as cocoSsd from "@tensorflow-models/coco-ssd"
import NodeWebcam from "node-webcam"
import fs from "fs"
import path from "path"
import { createCanvas, loadImage } from "canvas"

// Configuration
const SHOT_DELAY = 2000 // Delay between scans in ms
const CONFIDENCE_THRESHOLD = 0.6
const OUTPUT_DIR = "./public/detections"

// Ensure output directory exists
if (!fs.existsSync(OUTPUT_DIR)) {
  fs.mkdirSync(OUTPUT_DIR)
}

// Webcam setup
const webcamOptions = {
  width: 1280,
  height: 720,
  quality: 100,
  delay: 0,
  saveShots: false,
  output: "jpeg",
  device: false, // Default device
  callbackReturn: "buffer",
  verbose: false,
}

const Webcam = NodeWebcam.create(webcamOptions)

async function runDetection() {
  console.log("[v0] Loading COCO-SSD model...")
  const model = await cocoSsd.load()
  console.log("[v0] Model loaded. Starting webcam loop...")

  const captureAndDetect = () => {
    Webcam.capture("temp_frame", async (err, data) => {
      if (err) {
        console.error("[v0] Webcam Error:", err)
        return setTimeout(captureAndDetect, SHOT_DELAY)
      }

      try {
        // Load image into a canvas-compatible format for TF.js
        const img = await loadImage(data)
        const canvas = createCanvas(img.width, img.height)
        const ctx = canvas.getContext("2d")
        ctx.drawImage(img, 0, 0)

        // Convert canvas to tensor
        const input = tf.browser.fromPixels(canvas)

        // Run detection
        const predictions = await model.detect(input)

        // Filter for "person" class
        const persons = predictions.filter((p) => p.class === "person" && p.score >= CONFIDENCE_THRESHOLD)

        if (persons.length > 0) {
          const timestamp = new Date().toISOString().replace(/[:.]/g, "-")
          const fileName = `detection_${timestamp}_${Math.round(persons[0].score * 100)}.jpg`
          const filePath = path.join(OUTPUT_DIR, fileName)

          // Save the buffer to file
          fs.writeFileSync(filePath, data)

          console.log(
            `[v0] 👤 Human Detected! Confidence: ${(persons[0].score * 100).toFixed(2)}% - Saved to ${fileName}`,
          )
        } else {
          process.stdout.write("[v0] Scanning... No humans found\r")
        }

        // Cleanup tensors
        input.dispose()
      } catch (error) {
        console.error("[v0] Detection Error:", error)
      }

      // Repeat the loop
      setTimeout(captureAndDetect, SHOT_DELAY)
    })
  }

  captureAndDetect()
}

runDetection().catch((err) => {
  console.error("[v0] Critical Initialization Error:", err)
})
