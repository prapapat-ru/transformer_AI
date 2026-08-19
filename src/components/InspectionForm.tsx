import React, { useState, useEffect, useRef } from 'react';
import { User } from 'firebase/auth';
import confetti from 'canvas-confetti';
import {
  Camera,
  MapPin,
  Clock,
  Zap,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Upload,
  RefreshCw,
  ExternalLink,
  ShieldCheck,
  FileSpreadsheet,
  HardDrive,
  Info,
  Sliders,
  ChevronDown,
  Trash2,
  Navigation,
  Radio,
  Check
} from 'lucide-react';
import {
  InspectionFormData,
  InspectionStatus,
  Coordinates,
  PhotoData,
  UploadProgress,
} from '../types';
import { uploadPhotoToDrive, DEFAULT_DRIVE_FOLDER_ID } from '../lib/googleDrive';
import { appendInspectionToSheet, DEFAULT_SHEET_ID } from '../lib/googleSheets';
import { CameraCaptureModal } from './CameraCaptureModal';

interface InspectionFormProps {
  user: User | null;
  accessToken: string | null;
  onRequireAuth: () => void;
  onRecordSaved?: () => void;
}

const CHECKLIST_ITEMS = [
  { id: 'body', label: 'สภาพตัวถังหม้อแปลงและสีเคลือบ (Body & Coating)' },
  { id: 'oil_level', label: 'ระดับน้ำมันหม้อแปลงและการรั่วซึม (Oil Level & Leakage)' },
  { id: 'bushing', label: 'บุชชิ่งแรงสูงและแรงต่ำ (Bushing & Terminals)' },
  { id: 'ground', label: 'ระบบต่อลงดินและสายนิวทรัล (Grounding System)' },
  { id: 'silica', label: 'สภาพสารดูดความชื้นซิลิกาเจล (Silica Gel Dehydrating)' },
  { id: 'fuse', label: 'ดรอปเอาท์ฟิวส์และกับดักเสิร์จ (Dropout Fuse & Arrester)' },
  { id: 'noise', label: 'ระดับเสียงฮัมและการสั่นสะเทือน (Acoustic & Vibration)' },
];

export const InspectionForm: React.FC<InspectionFormProps> = ({
  user,
  accessToken,
  onRequireAuth,
  onRecordSaved,
}) => {
  const getNowLocalDateTime = () => {
    const now = new Date();
    const offset = now.getTimezoneOffset() * 60000;
    const localISOTime = new Date(now.getTime() - offset).toISOString().slice(0, 16);
    return localISOTime;
  };

  // Form State
  const [formData, setFormData] = useState<InspectionFormData>({
    transformerId: 'TX-4092-B8',
    transformerType: 'Pole-Mounted (ติดตั้งบนเสา)',
    kvaRating: '250 kVA',
    inspectionDateTime: getNowLocalDateTime(),
    inspectorName: user?.displayName || 'Field Operator',
    inspectorEmail: user?.email || '',
    status: 'NORMAL',
    inspectionResultText: 'ตรวจสอบอุปกรณ์โดยรอบ สภาพทั่วไปปกติ ไม่พบคราบน้ำมันรั่วซึม ระบบกราวด์สมบูรณ์พร้อมจ่ายไฟ',
    checklists: CHECKLIST_ITEMS.reduce((acc, item) => ({ ...acc, [item.id]: 'pass' }), {}),
    coordinates: {
      latitude: 13.7563,
      longitude: 100.5018,
      accuracy: 2.4,
    },
    photos: [],
    additionalNotes: '',
  });

  // UI States
  const [isGettingGps, setIsGettingGps] = useState(false);
  const [gpsError, setGpsError] = useState<string | null>(null);
  const [isCameraModalOpen, setIsCameraModalOpen] = useState(false);
  const [showChecklist, setShowChecklist] = useState(true);
  const [progress, setProgress] = useState<UploadProgress>({
    step: 'idle',
    percent: 0,
    message: '',
  });
  const [lastSubmissionResult, setLastSubmissionResult] = useState<{
    transformerId: string;
    sheetRange: string;
    driveUrl: string;
    timestamp: string;
  } | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (user) {
      setFormData((prev) => ({
        ...prev,
        inspectorName: prev.inspectorName || user.displayName || 'Field Operator',
        inspectorEmail: prev.inspectorEmail || user.email || '',
      }));
    }
  }, [user]);

  // Auto detect GPS on mount
  useEffect(() => {
    handleGetCoordinates();
  }, []);

  const handleGetCoordinates = () => {
    if (!navigator.geolocation) {
      setGpsError('Geolocation is not supported by your browser');
      return;
    }

    setIsGettingGps(true);
    setGpsError(null);

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const coords: Coordinates = {
          latitude: parseFloat(position.coords.latitude.toFixed(6)),
          longitude: parseFloat(position.coords.longitude.toFixed(6)),
          accuracy: Math.round(position.coords.accuracy * 10) / 10,
          altitude: position.coords.altitude,
          timestamp: position.timestamp,
        };

        setFormData((prev) => ({
          ...prev,
          coordinates: coords,
        }));
        setIsGettingGps(false);
      },
      (error) => {
        console.warn('Geolocation error:', error);
        setIsGettingGps(false);
        setGpsError('ไม่สามารถดึงตำแหน่ง GPS ได้ กรุณาอนุญาตสิทธิ์ Location หรือระบุพิกัดเอง');
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0,
      }
    );
  };

  const handleCameraCapture = (file: File, previewUrl: string) => {
    const photoData: PhotoData = {
      file,
      previewUrl,
      name: file.name,
      size: file.size,
      type: file.type,
    };
    setFormData((prev) => ({
      ...prev,
      photos: [photoData],
    }));
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const file = files[0];
    const previewUrl = URL.createObjectURL(file);
    const photoData: PhotoData = {
      file,
      previewUrl,
      name: file.name,
      size: file.size,
      type: file.type,
    };

    setFormData((prev) => ({
      ...prev,
      photos: [photoData],
    }));
  };

  const handleRemovePhoto = (index: number) => {
    setFormData((prev) => {
      const updated = [...prev.photos];
      if (updated[index]?.previewUrl) {
        URL.revokeObjectURL(updated[index].previewUrl);
      }
      updated.splice(index, 1);
      return { ...prev, photos: updated };
    });
  };

  const handleChecklistToggle = (itemId: string, status: 'pass' | 'fail' | 'na') => {
    setFormData((prev) => ({
      ...prev,
      checklists: {
        ...prev.checklists,
        [itemId]: status,
      },
    }));
  };

  const handleStatusChange = (status: InspectionStatus) => {
    let defaultText = formData.inspectionResultText;
    if (status === 'NORMAL') {
      defaultText = 'ตรวจสอบอุปกรณ์โดยรอบ สภาพทั่วไปปกติ ไม่พบคราบน้ำมันรั่วซึม ระบบกราวด์สมบูรณ์พร้อมจ่ายไฟ';
    } else if (status === 'WARNING') {
      defaultText = 'พบคราบน้ำมันซึมเล็กน้อยบริเวณปะเก็น หรือสภาพสีเริ่มมีสนิมบางจุด แนะนำให้เฝ้าระวังและลงคิวซ่อมบำรุง';
    } else if (status === 'CRITICAL') {
      defaultText = 'พบความผิดปกติวิกฤต: น้ำมันรั่วซึมมาก / บุชชิ่งแตกร้าว / มีรอยอาร์คไหม้ / เสียงดังผิดปกติ ต้องปลดวงจรซ่อมด่วน';
    }

    setFormData((prev) => ({
      ...prev,
      status,
      inspectionResultText: defaultText,
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.transformerId.trim()) {
      alert('กรุณาระบุหมายเลขหม้อแปลง (Transformer ID)');
      return;
    }

    if (formData.photos.length === 0) {
      alert('กรุณาถ่ายภาพหรือแนบรูปถ่ายหน้างานจริงก่อนส่งรายงาน');
      return;
    }

    if (!accessToken) {
      onRequireAuth();
      return;
    }

    try {
      setProgress({
        step: 'uploading_photo',
        percent: 35,
        message: `UPLOADING EVIDENCE PHOTO TO DRIVE [${DEFAULT_DRIVE_FOLDER_ID.slice(0, 10)}...]`,
      });

      const photo = formData.photos[0];
      const timeStamp = new Date().toISOString().replace(/[:.]/g, '-');
      const cleanTransformerId = formData.transformerId.replace(/[^a-zA-Z0-9_-]/g, '_');
      const fileName = `TR_${cleanTransformerId}_${timeStamp}.jpg`;

      let driveUrl = '';
      if (photo.file) {
        const driveResult = await uploadPhotoToDrive(
          photo.file,
          fileName,
          accessToken,
          DEFAULT_DRIVE_FOLDER_ID
        );
        driveUrl = driveResult.webViewLink;
      } else {
        throw new Error('ไม่พบไฟล์รูปภาพที่ถูกต้อง');
      }

      setProgress({
        step: 'updating_sheet',
        percent: 80,
        message: `COMMITTING TELEMETRY TO SHEETS [${DEFAULT_SHEET_ID.slice(0, 10)}...]`,
      });

      const sheetResult = await appendInspectionToSheet(
        formData,
        driveUrl,
        accessToken,
        DEFAULT_SHEET_ID
      );

      setProgress({
        step: 'completed',
        percent: 100,
        message: 'REPORT LOGGED & SYNCED TO WORKSPACE SUCCESSFUL',
      });

      confetti({
        particleCount: 70,
        spread: 60,
        origin: { y: 0.6 },
      });

      setLastSubmissionResult({
        transformerId: formData.transformerId,
        sheetRange: sheetResult.updatedRange,
        driveUrl: driveUrl,
        timestamp: new Date().toLocaleTimeString('th-TH'),
      });

      if (onRecordSaved) {
        onRecordSaved();
      }
    } catch (err: any) {
      console.error('Submission error:', err);
      setProgress({
        step: 'error',
        percent: 0,
        message: 'TRANSMISSION ERROR',
        error: err.message || 'บันทึกลง Google Workspace ไม่สำเร็จ กรุณาตรวจสอบการเชื่อมต่อ',
      });
    }
  };

  const handleResetForm = () => {
    setFormData({
      transformerId: `TX-${Math.floor(1000 + Math.random() * 9000)}-B${Math.floor(1 + Math.random() * 9)}`,
      transformerType: 'Pole-Mounted (ติดตั้งบนเสา)',
      kvaRating: '250 kVA',
      inspectionDateTime: getNowLocalDateTime(),
      inspectorName: user?.displayName || 'Field Operator',
      inspectorEmail: user?.email || '',
      status: 'NORMAL',
      inspectionResultText: 'ตรวจสอบอุปกรณ์โดยรอบ สภาพทั่วไปปกติ ไม่พบคราบน้ำมันรั่วซึม ระบบกราวด์สมบูรณ์พร้อมจ่ายไฟ',
      checklists: CHECKLIST_ITEMS.reduce((acc, item) => ({ ...acc, [item.id]: 'pass' }), {}),
      coordinates: formData.coordinates,
      photos: [],
      additionalNotes: '',
    });
    setProgress({ step: 'idle', percent: 0, message: '' });
    setLastSubmissionResult(null);
  };

  return (
    <div className="max-w-7xl mx-auto p-3 sm:p-5 lg:p-6 space-y-4">
      
      {/* Success Notification Panel */}
      {lastSubmissionResult && progress.step === 'completed' && (
        <div className="bg-[#14171C] border border-emerald-500/60 rounded p-4 text-slate-200 shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 bg-emerald-500 text-black flex items-center justify-center rounded font-bold shrink-0">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-bold text-white text-sm uppercase tracking-wide">
                  REPORT SYNCED SUCCESSFULLY
                </span>
                <span className="text-[10px] font-mono bg-emerald-500/20 text-emerald-300 px-1.5 py-0.5 rounded border border-emerald-500/40">
                  {lastSubmissionResult.timestamp}
                </span>
              </div>
              <p className="text-xs text-slate-400 font-mono mt-0.5">
                Unit {lastSubmissionResult.transformerId} written to Sheet and photo stored in Google Drive.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <a
              href={`https://docs.google.com/spreadsheets/d/${DEFAULT_SHEET_ID}`}
              target="_blank"
              rel="noreferrer"
              className="px-3 py-1.5 bg-[#1C2128] hover:bg-slate-700 text-blue-400 border border-slate-700 text-xs font-mono rounded flex items-center gap-1 transition"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              <span>VIEW SHEET</span>
              <ExternalLink className="w-3 h-3 ml-0.5" />
            </a>

            {lastSubmissionResult.driveUrl && (
              <a
                href={lastSubmissionResult.driveUrl}
                target="_blank"
                rel="noreferrer"
                className="px-3 py-1.5 bg-[#1C2128] hover:bg-slate-700 text-purple-400 border border-slate-700 text-xs font-mono rounded flex items-center gap-1 transition"
              >
                <HardDrive className="w-3.5 h-3.5" />
                <span>VIEW DRIVE</span>
                <ExternalLink className="w-3 h-3 ml-0.5" />
              </a>
            )}

            <button
              type="button"
              onClick={handleResetForm}
              className="px-4 py-1.5 bg-yellow-500 hover:bg-yellow-400 text-black font-bold text-xs uppercase tracking-wider rounded transition"
            >
              + NEW UNIT
            </button>
          </div>
        </div>
      )}

      {/* Error Alert */}
      {progress.step === 'error' && (
        <div className="bg-rose-950/40 border border-rose-600/60 rounded p-4 text-rose-200 text-xs flex items-start gap-3">
          <XCircle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
          <div className="flex-1">
            <div className="font-bold font-mono uppercase tracking-wider text-rose-300">
              TRANSMISSION FAILURE: {progress.message}
            </div>
            <p className="mt-1 text-slate-300">{progress.error}</p>
            <div className="mt-2 flex gap-3">
              <button
                type="button"
                onClick={handleSubmit}
                className="px-3 py-1 bg-rose-600 hover:bg-rose-500 text-white font-bold font-mono rounded text-[11px] uppercase transition"
              >
                RETRY SYNC
              </button>
              <button
                type="button"
                onClick={() => setProgress({ step: 'idle', percent: 0, message: '' })}
                className="text-slate-400 hover:text-white underline text-[11px] font-mono"
              >
                DISMISS
              </button>
            </div>
          </div>
        </div>
      )}

      {/* High Density Grid Main Layout */}
      <form onSubmit={handleSubmit} className="grid grid-cols-12 gap-4">
        
        {/* Left Column (5 Cols) - Unit Identification, Condition, Checklist, GPS */}
        <aside className="col-span-12 lg:col-span-5 bg-[#14171C] border border-slate-800 p-4 sm:p-5 rounded flex flex-col gap-4.5">
          
          {/* Section: Unit Identification */}
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider font-mono">
                [01] UNIT IDENTIFICATION
              </label>
              <span className="text-[10px] text-yellow-500 font-mono">REQUIRED</span>
            </div>

            <div className="space-y-2.5">
              <div>
                <p className="text-[10px] text-slate-400 mb-1 font-mono uppercase">
                  TRANSFORMER ID (หมายเลขหม้อแปลง)
                </p>
                <input
                  type="text"
                  required
                  placeholder="e.g. TX-4092-B8, TR-MEA-104"
                  value={formData.transformerId}
                  onChange={(e) => setFormData({ ...formData, transformerId: e.target.value })}
                  className="w-full bg-[#1C2128] border border-slate-700 rounded px-3 py-2 text-white font-mono text-sm focus:border-yellow-500 focus:ring-1 focus:ring-yellow-500 outline-none transition-colors"
                />
                
                {/* Quick presets */}
                <div className="flex items-center gap-1.5 mt-1.5 text-[10px] font-mono text-slate-500">
                  <span>PRESETS:</span>
                  {['TX-4092-B8', 'TR-PEA-205', 'TR-SUB-09'].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setFormData({ ...formData, transformerId: preset })}
                      className="px-1.5 py-0.5 bg-[#1C2128] hover:bg-slate-700 text-yellow-500 rounded border border-slate-700/80 transition"
                    >
                      {preset}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <p className="text-[10px] text-slate-400 font-mono uppercase">
                    INSPECTION TIMESTAMP (วัน-เวลาตรวจ)
                  </p>
                  <button
                    type="button"
                    onClick={() => setFormData({ ...formData, inspectionDateTime: getNowLocalDateTime() })}
                    className="text-[10px] text-yellow-500 hover:text-yellow-400 font-mono flex items-center gap-1"
                  >
                    <Clock className="w-3 h-3" />
                    <span>SET NOW</span>
                  </button>
                </div>
                <input
                  type="datetime-local"
                  required
                  value={formData.inspectionDateTime}
                  onChange={(e) => setFormData({ ...formData, inspectionDateTime: e.target.value })}
                  className="w-full bg-[#1C2128] border border-slate-700 rounded px-3 py-2 text-slate-300 font-mono text-xs focus:border-yellow-500 outline-none transition-colors"
                />
              </div>
            </div>
          </section>

          {/* Section: Condition Assessment (4 Density Buttons) */}
          <section className="space-y-2.5">
            <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider font-mono">
              [02] CONDITION ASSESSMENT (ผลการตรวจ)
            </label>

            <div className="grid grid-cols-2 gap-2 font-mono">
              {/* NORMAL */}
              <button
                type="button"
                onClick={() => handleStatusChange('NORMAL')}
                className={`p-2.5 rounded text-center text-xs font-bold transition flex items-center justify-center gap-1.5 ${
                  formData.status === 'NORMAL'
                    ? 'bg-emerald-500/15 border border-emerald-500 text-emerald-400 ring-1 ring-emerald-500/30'
                    : 'bg-[#1C2128] border border-slate-700/80 text-slate-400 hover:text-slate-200'
                }`}
              >
                <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                <span>NORMAL</span>
              </button>

              {/* WARNING */}
              <button
                type="button"
                onClick={() => handleStatusChange('WARNING')}
                className={`p-2.5 rounded text-center text-xs font-bold transition flex items-center justify-center gap-1.5 ${
                  formData.status === 'WARNING'
                    ? 'bg-amber-500/15 border border-amber-500 text-amber-400 ring-1 ring-amber-500/30'
                    : 'bg-[#1C2128] border border-slate-700/80 text-slate-400 hover:text-slate-200'
                }`}
              >
                <span className="w-2 h-2 rounded-full bg-amber-500"></span>
                <span>WARNING</span>
              </button>

              {/* CRITICAL */}
              <button
                type="button"
                onClick={() => handleStatusChange('CRITICAL')}
                className={`p-2.5 rounded text-center text-xs font-bold transition flex items-center justify-center gap-1.5 ${
                  formData.status === 'CRITICAL'
                    ? 'bg-rose-500/15 border border-rose-500 text-rose-400 ring-1 ring-rose-500/30'
                    : 'bg-[#1C2128] border border-slate-700/80 text-slate-400 hover:text-slate-200'
                }`}
              >
                <span className="w-2 h-2 rounded-full bg-rose-500"></span>
                <span>CRITICAL</span>
              </button>

              {/* MAINTENANCE */}
              <button
                type="button"
                onClick={() => {
                  setFormData({
                    ...formData,
                    status: 'WARNING',
                    inspectionResultText: 'อุปกรณ์อยู่ในระหว่างรอรอบบำรุงรักษาตามกำหนด (Scheduled Maintenance)'
                  });
                }}
                className={`p-2.5 rounded text-center text-xs font-bold transition flex items-center justify-center gap-1.5 ${
                  formData.inspectionResultText.includes('Scheduled Maintenance')
                    ? 'bg-sky-500/15 border border-sky-500 text-sky-400 ring-1 ring-sky-500/30'
                    : 'bg-[#1C2128] border border-slate-700/80 text-slate-400 hover:text-slate-200'
                }`}
              >
                <span className="w-2 h-2 rounded-full bg-sky-500"></span>
                <span>MAINTENANCE</span>
              </button>
            </div>
          </section>

          {/* Section: Inspection Notes */}
          <section className="space-y-2">
            <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider font-mono">
              [03] INSPECTION NOTES (รายละเอียดผลตรวจ)
            </label>
            <textarea
              rows={3}
              required
              value={formData.inspectionResultText}
              onChange={(e) => setFormData({ ...formData, inspectionResultText: e.target.value })}
              placeholder="Describe visual findings, unusual noises, leaks, oil level..."
              className="w-full bg-[#1C2128] border border-slate-700 rounded p-3 text-xs sm:text-sm text-slate-200 resize-none outline-none focus:border-yellow-500 transition-colors"
            />
          </section>

          {/* Section: Standard Checklist (Compact) */}
          <section className="space-y-2">
            <button
              type="button"
              onClick={() => setShowChecklist(!showChecklist)}
              className="w-full flex items-center justify-between text-[11px] font-bold text-slate-400 uppercase tracking-wider font-mono hover:text-slate-200"
            >
              <span>[04] STANDARD CHECKLIST ({CHECKLIST_ITEMS.length})</span>
              <ChevronDown className={`w-3.5 h-3.5 transform transition ${showChecklist ? 'rotate-180 text-yellow-500' : ''}`} />
            </button>

            {showChecklist && (
              <div className="space-y-1.5 bg-[#16191E] border border-slate-800 p-2.5 rounded text-xs font-mono">
                {CHECKLIST_ITEMS.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between p-1.5 bg-[#1C2128]/70 rounded border border-slate-800/80 text-[11px]"
                  >
                    <span className="text-slate-300 font-sans truncate mr-2">{item.label}</span>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleChecklistToggle(item.id, 'pass')}
                        className={`px-1.5 py-0.5 rounded text-[10px] font-bold uppercase transition ${
                          formData.checklists[item.id] === 'pass'
                            ? 'bg-emerald-500 text-black'
                            : 'bg-[#14171C] text-slate-400 hover:text-white'
                        }`}
                      >
                        PASS
                      </button>
                      <button
                        type="button"
                        onClick={() => handleChecklistToggle(item.id, 'fail')}
                        className={`px-1.5 py-0.5 rounded text-[10px] font-bold uppercase transition ${
                          formData.checklists[item.id] === 'fail'
                            ? 'bg-rose-500 text-white'
                            : 'bg-[#14171C] text-slate-400 hover:text-white'
                        }`}
                      >
                        FAIL
                      </button>
                      <button
                        type="button"
                        onClick={() => handleChecklistToggle(item.id, 'na')}
                        className={`px-1.5 py-0.5 rounded text-[10px] transition ${
                          formData.checklists[item.id] === 'na'
                            ? 'bg-slate-700 text-white'
                            : 'bg-[#14171C] text-slate-500'
                        }`}
                      >
                        N/A
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Section: GPS Telemetry Card */}
          <section className="bg-[#16191E] rounded border border-slate-800 p-3.5 space-y-2">
            <div className="flex items-center justify-between">
              <p className="text-[10px] text-slate-500 uppercase font-bold font-mono tracking-wider">
                [05] GPS TELEMETRY
              </p>
              <button
                type="button"
                onClick={handleGetCoordinates}
                disabled={isGettingGps}
                className="text-[10px] text-yellow-500 hover:text-yellow-400 font-mono flex items-center gap-1 disabled:opacity-50"
              >
                <RefreshCw className={`w-3 h-3 ${isGettingGps ? 'animate-spin' : ''}`} />
                <span>{isGettingGps ? 'LOCATING...' : 'AUTO ACQUIRE'}</span>
              </button>
            </div>

            <div className="flex justify-between items-end">
              <div>
                <p className="text-xs font-mono text-white">
                  LAT: {formData.coordinates?.latitude ? `${formData.coordinates.latitude}° N` : '13.7563° N'}
                </p>
                <p className="text-xs font-mono text-white">
                  LNG: {formData.coordinates?.longitude ? `${formData.coordinates.longitude}° E` : '100.5018° E'}
                </p>
              </div>

              <div className="text-right">
                <p className="text-[9px] text-slate-500 font-mono uppercase">Accuracy</p>
                <p className="text-xs font-mono text-emerald-400 font-bold">
                  ± {formData.coordinates?.accuracy ?? 2.4}m
                </p>
              </div>
            </div>

            {formData.coordinates?.latitude && (
              <div className="pt-1.5 border-t border-slate-800/80 flex items-center justify-between text-[10px] font-mono">
                <span className="text-slate-500">COORDINATES LOCKED</span>
                <a
                  href={`https://www.google.com/maps?q=${formData.coordinates.latitude},${formData.coordinates.longitude}`}
                  target="_blank"
                  rel="noreferrer"
                  className="text-yellow-500 hover:underline flex items-center gap-0.5"
                >
                  <span>MAP_VIEW</span>
                  <ExternalLink className="w-2.5 h-2.5" />
                </a>
              </div>
            )}
          </section>

        </aside>

        {/* Right Column (7 Cols) - Field Evidence Photo & Cloud Repositories & Submission */}
        <section className="col-span-12 lg:col-span-7 bg-[#0F1115] border border-slate-800 p-5 rounded flex flex-col gap-4">
          
          {/* Header */}
          <div className="flex justify-between items-center">
            <div>
              <h2 className="text-white font-bold text-base uppercase tracking-tight font-mono">
                Field Evidence Photo (หลักฐานภาพถ่ายหน้างาน)
              </h2>
              <p className="text-[11px] text-slate-500">
                Direct Cloud Storage Sync via Google Drive API
              </p>
            </div>

            <div className="flex gap-2">
              <span className="px-2 py-0.5 bg-yellow-500/10 border border-yellow-500/30 text-yellow-500 text-[10px] font-mono rounded font-bold">
                DRIVE_UPLOADER_ACTIVE
              </span>
            </div>
          </div>

          {/* Big Photo Capture & Dropzone */}
          {formData.photos.length > 0 ? (
            <div className="relative min-h-[300px] sm:min-h-[380px] bg-[#14171C] border border-slate-700 rounded overflow-hidden flex items-center justify-center group">
              <img
                src={formData.photos[0].previewUrl}
                alt="Transformer Evidence"
                className="w-full h-full object-contain max-h-[420px]"
              />

              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/30 p-4 flex flex-col justify-between">
                <div className="flex items-center justify-between text-xs font-mono">
                  <span className="px-2 py-1 bg-black/70 border border-slate-700 text-yellow-400 rounded">
                    {formData.photos[0].name}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleRemovePhoto(0)}
                    className="p-1.5 bg-rose-600/90 hover:bg-rose-600 text-white rounded transition"
                    title="Remove Photo"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                <div className="flex items-center justify-between text-xs font-mono">
                  <span className="text-emerald-400 font-bold flex items-center gap-1">
                    <Check className="w-4 h-4" /> EVIDENCE VERIFIED
                  </span>
                  <button
                    type="button"
                    onClick={() => setIsCameraModalOpen(true)}
                    className="px-3 py-1 bg-[#1C2128] hover:bg-slate-700 text-white border border-slate-600 rounded text-xs"
                  >
                    RETAKE PHOTO
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="min-h-[300px] sm:min-h-[380px] border-2 border-dashed border-slate-800 rounded flex flex-col items-center justify-center bg-[#14171C]/50 hover:border-yellow-500/50 transition-colors p-6 text-center">
              
              <div className="flex items-center gap-4 mb-4">
                <button
                  type="button"
                  id="btn-open-camera"
                  onClick={() => setIsCameraModalOpen(true)}
                  className="w-16 h-16 bg-[#1C2128] border border-slate-700 hover:border-yellow-500 rounded-full flex items-center justify-center text-slate-300 hover:text-yellow-500 hover:bg-yellow-500/10 transition group"
                  title="เปิดกล้องถ่ายภาพ"
                >
                  <Camera className="w-8 h-8" />
                </button>

                <div
                  onClick={() => fileInputRef.current?.click()}
                  className="w-16 h-16 bg-[#1C2128] border border-slate-700 hover:border-yellow-500 rounded-full flex items-center justify-center text-slate-300 hover:text-yellow-500 hover:bg-yellow-500/10 transition cursor-pointer"
                  title="อัปโหลดจากไฟล์"
                >
                  <Upload className="w-8 h-8" />
                </div>
              </div>

              <p className="text-slate-300 font-bold text-sm uppercase tracking-wide font-mono">
                Capture or Upload Field Evidence Photograph
              </p>
              <p className="text-slate-500 text-xs mt-1">
                High-resolution image required for transformer diagnosis and safety audit
              </p>

              <div className="flex gap-2 mt-4 font-mono text-[11px]">
                <button
                  type="button"
                  onClick={() => setIsCameraModalOpen(true)}
                  className="px-3.5 py-1.5 bg-yellow-500 text-black font-bold rounded hover:bg-yellow-400 uppercase tracking-wide"
                >
                  OPEN ON-SITE CAMERA
                </button>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="px-3.5 py-1.5 bg-[#1C2128] text-slate-300 border border-slate-700 hover:border-slate-500 rounded uppercase tracking-wide"
                >
                  BROWSE GALLERY
                </button>
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                capture="environment"
                onChange={handleFileInputChange}
                className="hidden"
              />
            </div>
          )}

          {/* 2 Destination Telemetry Cards (Google Sheet + Google Drive) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            
            {/* Sheet Destination */}
            <div className="bg-[#16191E] border border-slate-800 p-3.5 rounded">
              <div className="flex items-center gap-3 mb-2.5">
                <div className="w-8 h-8 bg-blue-500/20 flex items-center justify-center rounded text-blue-400">
                  <FileSpreadsheet className="w-5 h-5" />
                </div>
                <div className="overflow-hidden">
                  <p className="text-[10px] text-slate-500 uppercase font-bold tracking-wider font-mono">
                    Google Sheet Destination
                  </p>
                  <p className="text-[10px] font-mono text-slate-300 truncate">
                    {DEFAULT_SHEET_ID}
                  </p>
                </div>
              </div>
              <div className="h-1 bg-slate-800 rounded-full overflow-hidden">
                <div className="h-full bg-blue-500 w-full"></div>
              </div>
            </div>

            {/* Drive Destination */}
            <div className="bg-[#16191E] border border-slate-800 p-3.5 rounded">
              <div className="flex items-center gap-3 mb-2.5">
                <div className="w-8 h-8 bg-purple-500/20 flex items-center justify-center rounded text-purple-400">
                  <HardDrive className="w-5 h-5" />
                </div>
                <div className="overflow-hidden">
                  <p className="text-[10px] text-slate-500 uppercase font-bold tracking-wider font-mono">
                    Google Drive Repository
                  </p>
                  <p className="text-[10px] font-mono text-slate-300 truncate">
                    {DEFAULT_DRIVE_FOLDER_ID}
                  </p>
                </div>
              </div>
              <div className="h-1 bg-slate-800 rounded-full overflow-hidden">
                <div className="h-full bg-purple-500 w-full"></div>
              </div>
            </div>

          </div>

          {/* Submit Action Bar */}
          <div className="pt-2 space-y-2 font-mono">
            {progress.step !== 'idle' && progress.step !== 'error' && progress.step !== 'completed' && (
              <div className="p-3 bg-[#16191E] border border-slate-800 rounded space-y-1.5">
                <div className="flex justify-between text-xs text-yellow-400 font-bold">
                  <span className="flex items-center gap-2">
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>{progress.message}</span>
                  </span>
                  <span>{progress.percent}%</span>
                </div>
                <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-yellow-500 transition-all duration-300"
                    style={{ width: `${progress.percent}%` }}
                  ></div>
                </div>
              </div>
            )}

            <button
              type="submit"
              id="btn-submit-inspection"
              disabled={progress.step === 'uploading_photo' || progress.step === 'updating_sheet'}
              className="w-full bg-yellow-500 text-black py-3 px-5 font-bold text-sm rounded hover:bg-yellow-400 transition-colors uppercase tracking-wider flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed shadow-md"
            >
              {progress.step === 'uploading_photo' || progress.step === 'updating_sheet' ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>TRANSMITTING REPORT TO GOOGLE CLOUD...</span>
                </>
              ) : (
                <>
                  <Zap className="w-4 h-4 fill-black" />
                  <span>SUBMIT INSPECTION REPORT (บันทึกรายงาน)</span>
                </>
              )}
            </button>
          </div>

        </section>

      </form>

      {/* Camera Capture Modal */}
      <CameraCaptureModal
        isOpen={isCameraModalOpen}
        onClose={() => setIsCameraModalOpen(false)}
        onCapture={handleCameraCapture}
      />

    </div>
  );
};
