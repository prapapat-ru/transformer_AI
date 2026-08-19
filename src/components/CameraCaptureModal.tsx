import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Camera, X, RefreshCw, Check, AlertCircle, Zap, ShieldCheck } from 'lucide-react';

interface CameraCaptureModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCapture: (file: File, previewUrl: string) => void;
}

export const CameraCaptureModal: React.FC<CameraCaptureModalProps> = ({
  isOpen,
  onClose,
  onCapture,
}) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [isLoadingCamera, setIsLoadingCamera] = useState(false);

  const startCamera = useCallback(async () => {
    setIsLoadingCamera(true);
    setCameraError(null);

    // Stop existing stream if any
    if (stream) {
      stream.getTracks().forEach((track) => track.stop());
    }

    try {
      const constraints: MediaStreamConstraints = {
        video: {
          facingMode: { ideal: facingMode },
          width: { ideal: 1920 },
          height: { ideal: 1080 },
        },
        audio: false,
      };

      const newStream = await navigator.mediaDevices.getUserMedia(constraints);
      setStream(newStream);

      if (videoRef.current) {
        videoRef.current.srcObject = newStream;
        await videoRef.current.play();
      }
    } catch (err: any) {
      console.error('Camera access error:', err);
      setCameraError(
        err.name === 'NotAllowedError'
          ? 'เบราว์เซอร์ไม่ได้รับอนุญาตให้เข้าถึงกล้องถ่ายภาพ กรุณากดอนุญาตสิทธิ์กล้อง'
          : `ไม่สามารถเปิดกล้องได้ (${err.message || 'Unknown error'})`
      );
    } finally {
      setIsLoadingCamera(false);
    }
  }, [facingMode]);

  useEffect(() => {
    if (isOpen) {
      setCapturedImage(null);
      startCamera();
    } else {
      // Clean up stream on close
      if (stream) {
        stream.getTracks().forEach((track) => track.stop());
        setStream(null);
      }
    }
    return () => {
      if (stream) {
        stream.getTracks().forEach((track) => track.stop());
      }
    };
  }, [isOpen, startCamera]);

  const toggleFacingMode = () => {
    setFacingMode((prev) => (prev === 'environment' ? 'user' : 'environment'));
  };

  const handleCaptureSnapshot = () => {
    if (!videoRef.current || !canvasRef.current) return;

    const video = videoRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Set canvas dimensions to match video stream
    const width = video.videoWidth || 1280;
    const height = video.videoHeight || 720;
    canvas.width = width;
    canvas.height = height;

    // Draw current video frame to canvas
    ctx.drawImage(video, 0, 0, width, height);

    // Add HUD timestamp overlay watermark on image
    const now = new Date();
    const dateStr = now.toLocaleDateString('th-TH');
    const timeStr = now.toLocaleTimeString('th-TH');
    const watermarkText = `TRANSFORMER INSPECTION • ${dateStr} ${timeStr} • FIELD VERIFIED`;

    ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
    ctx.fillRect(0, height - 42, width, 42);

    ctx.font = 'bold 16px monospace';
    ctx.fillStyle = '#EAB308';
    ctx.fillText(watermarkText, 20, height - 16);

    // Export to data url
    const dataUrl = canvas.toDataURL('image/jpeg', 0.9);
    setCapturedImage(dataUrl);

    // Stop live stream after capture
    if (stream) {
      stream.getTracks().forEach((track) => track.stop());
      setStream(null);
    }
  };

  const handleConfirmImage = () => {
    if (!capturedImage || !canvasRef.current) return;

    canvasRef.current.toBlob(
      (blob) => {
        if (blob) {
          const fileName = `inspection_${Date.now()}.jpg`;
          const file = new File([blob], fileName, { type: 'image/jpeg' });
          onCapture(file, capturedImage);
          onClose();
        }
      },
      'image/jpeg',
      0.9
    );
  };

  const handleRetake = () => {
    setCapturedImage(null);
    startCamera();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/90 backdrop-blur-md flex items-center justify-center p-3 sm:p-5 font-mono">
      <div className="bg-[#14171C] border border-slate-800 rounded max-w-2xl w-full flex flex-col overflow-hidden shadow-2xl">
        
        {/* Modal Top Bar */}
        <div className="px-4 py-3 bg-[#16191E] border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Camera className="w-4 h-4 text-yellow-500" />
            <h3 className="text-xs font-bold text-white uppercase tracking-wider">
              ON-SITE FIELD CAMERA (กล้องถ่ายภาพหน้างาน)
            </h3>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded bg-[#1C2128] text-slate-400 hover:text-white transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Viewport / Live Stream */}
        <div className="relative aspect-video sm:aspect-4/3 bg-black flex items-center justify-center overflow-hidden">
          {cameraError ? (
            <div className="p-6 text-center text-rose-400 max-w-sm space-y-3 font-sans">
              <AlertCircle className="w-10 h-10 mx-auto text-rose-500" />
              <p className="text-xs">{cameraError}</p>
              <button
                type="button"
                onClick={startCamera}
                className="px-3 py-1.5 bg-[#1C2128] hover:bg-slate-800 text-slate-200 border border-slate-700 text-xs font-mono uppercase rounded transition"
              >
                RETRY CAMERA
              </button>
            </div>
          ) : capturedImage ? (
            <img
              src={capturedImage}
              alt="Snapshot"
              className="w-full h-full object-contain"
            />
          ) : (
            <>
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className="w-full h-full object-cover"
              />

              {/* Viewfinder Reticle */}
              <div className="absolute inset-8 border border-yellow-500/30 pointer-events-none rounded flex items-center justify-center">
                <div className="w-8 h-8 border-t-2 border-l-2 border-yellow-500 absolute top-0 left-0"></div>
                <div className="w-8 h-8 border-t-2 border-r-2 border-yellow-500 absolute top-0 right-0"></div>
                <div className="w-8 h-8 border-b-2 border-l-2 border-yellow-500 absolute bottom-0 left-0"></div>
                <div className="w-8 h-8 border-b-2 border-r-2 border-yellow-500 absolute bottom-0 right-0"></div>
                <div className="w-3 h-3 bg-yellow-500/30 rounded-full"></div>
              </div>

              {/* Top HUD */}
              <div className="absolute top-3 left-3 px-2 py-0.5 bg-black/70 border border-slate-700 rounded text-[10px] text-yellow-400 font-mono">
                LIVE_FEED: {facingMode.toUpperCase()}
              </div>

              {/* Camera Switch button */}
              <button
                type="button"
                onClick={toggleFacingMode}
                className="absolute top-3 right-3 p-2 bg-black/70 hover:bg-black text-white border border-slate-700 rounded transition"
                title="สลับกล้องหน้า/หลัง"
              >
                <RefreshCw className="w-4 h-4" />
              </button>
            </>
          )}

          {/* Hidden Canvas for Processing */}
          <canvas ref={canvasRef} className="hidden" />
        </div>

        {/* Action Controls */}
        <div className="p-4 bg-[#16191E] border-t border-slate-800 flex items-center justify-between gap-3">
          {capturedImage ? (
            <>
              <button
                type="button"
                onClick={handleRetake}
                className="flex-1 py-2.5 px-4 rounded bg-[#1C2128] hover:bg-slate-700 text-slate-300 text-xs font-bold uppercase transition flex items-center justify-center gap-1.5"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>RETAKE (ถ่ายใหม่)</span>
              </button>
              <button
                type="button"
                onClick={handleConfirmImage}
                className="flex-1 py-2.5 px-4 rounded bg-yellow-500 hover:bg-yellow-400 text-black text-xs font-bold uppercase tracking-wider transition flex items-center justify-center gap-1.5 shadow"
              >
                <Check className="w-4 h-4" />
                <span>CONFIRM PHOTO (ใช้รูปนี้)</span>
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={onClose}
                className="py-2.5 px-4 rounded bg-[#1C2128] hover:bg-slate-700 text-slate-300 text-xs uppercase"
              >
                CANCEL
              </button>
              <button
                type="button"
                onClick={handleCaptureSnapshot}
                disabled={isLoadingCamera || !!cameraError}
                className="flex-1 py-2.5 px-4 rounded bg-yellow-500 hover:bg-yellow-400 text-black text-xs font-bold uppercase tracking-wider transition flex items-center justify-center gap-2 shadow disabled:opacity-50"
              >
                <Camera className="w-4 h-4" />
                <span>CAPTURE EVIDENCE (ถ่ายภาพ)</span>
              </button>
            </>
          )}
        </div>

      </div>
    </div>
  );
};
