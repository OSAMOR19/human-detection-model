"use client"

import React, { useRef, useState, useEffect, useCallback } from "react"
import Webcam from "react-webcam"
import * as tf from "@tensorflow/tfjs"
import * as cocoSsd from "@tensorflow-models/coco-ssd"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Camera, RefreshCw, Loader2, Target, Scan } from "lucide-react"

export default function ObjectDetectionPage() {
  const webcamRef = useRef<Webcam>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [model, setModel] = useState<cocoSsd.ObjectDetection | null>(null)
  const [loading, setLoading] = useState(true)
  const [detections, setDetections] = useState<cocoSsd.DetectedObject[]>([])
  const [cameraError, setCameraError] = useState<string | null>(null)

  // Load the COCO-SSD model
  useEffect(() => {
    const loadModel = async () => {
      try {
        await tf.ready()
        const loadedModel = await cocoSsd.load()
        setModel(loadedModel)
        setLoading(false)
      } catch (err) {
        console.error("Failed to load model:", err)
        setCameraError("Failed to load detection model. Please refresh.")
        setLoading(false)
      }
    }
    loadModel()
  }, [])

  // Detection loop
  const detect = useCallback(async () => {
    if (
      webcamRef.current &&
      webcamRef.current.video &&
      webcamRef.current.video.readyState === 4 &&
      model &&
      canvasRef.current
    ) {
      const video = webcamRef.current.video
      const videoWidth = video.videoWidth
      const videoHeight = video.videoHeight

      // Force video and canvas to match dimensions
      webcamRef.current.video.width = videoWidth
      webcamRef.current.video.height = videoHeight
      canvasRef.current.width = videoWidth
      canvasRef.current.height = videoHeight

      // Make detections
      const predictions = await model.detect(video)

      // Draw detections
      const ctx = canvasRef.current.getContext("2d")
      if (ctx) {
        ctx.clearRect(0, 0, videoWidth, videoHeight)

        predictions.forEach((prediction) => {
          const [x, y, width, height] = prediction.bbox
          const text = `${prediction.class} ${Math.round(prediction.score * 100)}%`

          // Box styling
          const color = getColorForClass(prediction.class)
          ctx.strokeStyle = color
          ctx.lineWidth = 4
          ctx.beginPath()
          ctx.roundRect(x, y, width, height, 8) // Rounded corners for modern look
          ctx.stroke()

          // Label background
          ctx.fillStyle = color
          const textWidth = ctx.measureText(text).width
          ctx.beginPath()
          ctx.roundRect(x, y - 30, textWidth + 20, 30, [8, 8, 0, 0])
          ctx.fill()

          // Label text
          ctx.fillStyle = "#000000"
          ctx.font = "bold 16px Inter, sans-serif"
          ctx.fillText(text, x + 10, y - 10)
        })
      }

      setDetections(predictions)
    }
    requestAnimationFrame(detect)
  }, [model])

  // Start loop when model is ready
  useEffect(() => {
    if (model) {
      detect()
    }
  }, [model, detect])

  const videoConstraints = {
    width: 1280,
    height: 720,
    facingMode: "user",
  }

  return (
    <div className="min-h-screen bg-black text-white p-4 md:p-8 flex flex-col items-center">
      <header className="w-full max-w-6xl mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-4xl font-extrabold tracking-tight bg-gradient-to-r from-orange-500 to-amber-700 bg-clip-text text-transparent">
            HASH GUARD
          </h1>
          <p className="text-zinc-400 mt-2">
            Real-time multi-object recognition engine
          </p>
        </div>
        <div className="flex gap-4">
          {loading ? (
            <Badge variant="outline" className="animate-pulse border-orange-500 text-orange-400">
              <Loader2 className="w-3 h-3 mr-2 animate-spin" />
              Loading Model...
            </Badge>
          ) : (
            <Badge variant="outline" className="border-amber-600 text-amber-500 bg-amber-500/10">
              <Target className="w-3 h-3 mr-2" />
              System Ready
            </Badge>
          )}
        </div>
      </header>

      {cameraError && (
        <Alert variant="destructive" className="max-w-2xl mb-8">
          <AlertTitle>System Error</AlertTitle>
          <AlertDescription>{cameraError}</AlertDescription>
        </Alert>
      )}

      <main className="w-full max-w-6xl grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Feed */}
        <div className="lg:col-span-2 relative h-[65vh] min-h-[600px] rounded-3xl overflow-hidden border border-white/10 shadow-2xl bg-zinc-900 group">
          {loading && (
            <div className="absolute inset-0 flex items-center justify-center z-20 bg-zinc-900">
              <div className="flex flex-col items-center gap-4">
                <div className="relative">
                  <div className="w-16 h-16 rounded-full border-4 border-orange-500/30 animate-spin border-t-orange-500" />
                  <div className="absolute inset-0 flex items-center justify-center">
                    <Scan className="w-6 h-6 text-orange-500" />
                  </div>
                </div>
                <p className="text-zinc-400 font-medium">Initializing Neural Network...</p>
              </div>
            </div>
          )}

          <Webcam
            ref={webcamRef}
            muted={true}
            className="absolute inset-0 w-full h-full object-cover"
            videoConstraints={videoConstraints}
            onUserMediaError={(e) => setCameraError("Could not access webcam. Please check permissions.")}
          />

          <canvas
            ref={canvasRef}
            className="absolute inset-0 w-full h-full object-cover z-10"
          />

          <div className="absolute bottom-4 left-4 z-20 flex gap-2">
            <Badge className="bg-black/60 backdrop-blur-md border-0 text-orange-500 font-bold">
              {Math.round(detections.length)} Objects Detected
            </Badge>
          </div>
        </div>

        {/* Live Feed Sidebar */}
        <div className="space-y-4 h-[85vh] min-h-[600px] flex flex-col">
          <Card className="flex-1 bg-zinc-900/50 border-white/10 backdrop-blur-sm flex flex-col overflow-hidden">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg text-white">
                <Scan className="w-5 h-5 text-orange-500" />
                Live Feed
              </CardTitle>
            </CardHeader>
            <CardContent className="flex-1 overflow-y-auto pr-2 custom-scrollbar">
              {detections.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-zinc-500 space-y-4">
                  <div className="w-16 h-16 rounded-2xl border-2 border-dashed border-zinc-700 flex items-center justify-center">
                    <Camera className="w-8 h-8 opacity-50" />
                  </div>
                  <p className="text-center text-sm max-w-[200px]">
                    Point your camera at objects to see them appear here
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {detections.map((d, i) => (
                    <div
                      key={i}
                      className="group flex items-center justify-between p-3 rounded-xl bg-white/5 border border-white/5 hover:bg-white/10 hover:border-white/20 transition-all"
                    >
                      <div className="flex items-center gap-3">
                        <div
                          className="w-2 h-10 rounded-full"
                          style={{ backgroundColor: getColorForClass(d.class) }}
                        />
                        <div>
                          <p className="font-bold capitalize text-white">{d.class}</p>
                          <p className="text-xs text-zinc-400">
                            Confidence: {Math.round(d.score * 100)}%
                          </p>
                        </div>
                      </div>
                      <Target className="w-4 h-4 text-zinc-600 group-hover:text-white transition-colors" />
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  )
}

// Warm / Burnt Orange Palette for objects
function getColorForClass(className: string) {
  const colors = [
    "#CC5500", // Burnt Orange
    "#E67E22", // Carrot
    "#D35400", // Pumpkin
    "#F39C12", // Orange
    "#A04000", // Dark warm brown
    "#E59866", // Light burnt
    "#BA4A00", // Darker orange
    "#873600", // Deep brown
    "#FFBF00", // Amber
    "#FF7F50"  // Coral
  ];
  let hash = 0;
  for (let i = 0; i < className.length; i++) {
    hash = className.charCodeAt(i) + ((hash << 5) - hash);
  }
  const index = Math.abs(hash) % colors.length;
  return colors[index];
}