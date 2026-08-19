import React from 'react';
import { 
  BarChart3, 
  CheckCircle2, 
  AlertTriangle, 
  XCircle, 
  Zap, 
  TrendingUp, 
  MapPin, 
  FileSpreadsheet,
  HardDrive,
  Activity,
  ShieldAlert
} from 'lucide-react';
import { SavedInspectionRecord } from '../types';
import { DEFAULT_SHEET_ID } from '../lib/googleSheets';
import { DEFAULT_DRIVE_FOLDER_ID } from '../lib/googleDrive';

interface DashboardStatsProps {
  records: SavedInspectionRecord[];
  onNewInspection: () => void;
}

export const DashboardStats: React.FC<DashboardStatsProps> = ({
  records,
  onNewInspection,
}) => {
  const total = records.length;
  const normalCount = records.filter((r) => r.status === 'NORMAL').length;
  const warningCount = records.filter((r) => r.status === 'WARNING').length;
  const criticalCount = records.filter((r) => r.status === 'CRITICAL').length;

  const normalPct = total > 0 ? Math.round((normalCount / total) * 100) : 0;
  const warningPct = total > 0 ? Math.round((warningCount / total) * 100) : 0;
  const criticalPct = total > 0 ? Math.round((criticalCount / total) * 100) : 0;

  return (
    <div className="max-w-7xl mx-auto p-3 sm:p-5 lg:p-6 space-y-4 font-mono">
      
      {/* Title Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-[#14171C] border border-slate-800 p-4 sm:p-5 rounded shadow-lg">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-base font-bold text-white uppercase tracking-tight">
              TRANSFORMER FLEET HEALTH & TELEMETRY
            </h2>
            <span className="px-1.5 py-0.5 bg-yellow-500/10 border border-yellow-500/30 text-yellow-500 text-[10px] rounded font-bold">
              LIVE MONITORING
            </span>
          </div>
          <p className="text-[11px] text-slate-500 font-sans mt-0.5">
            Statistical aggregation based on real-time Google Sheets logs
          </p>
        </div>

        <button
          type="button"
          onClick={onNewInspection}
          className="px-4 py-2 bg-yellow-500 hover:bg-yellow-400 text-black font-bold text-xs rounded uppercase tracking-wider transition flex items-center justify-center gap-1.5 shadow-sm"
        >
          <Zap className="w-4 h-4 fill-black" />
          <span>RECORD INSPECTION</span>
        </button>
      </div>

      {/* 4 Summary Metric Blocks (High Density) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        
        {/* Total */}
        <div className="bg-[#16191E] border border-slate-800 p-4 rounded space-y-1">
          <div className="flex items-center justify-between text-slate-500 text-[10px] uppercase font-bold tracking-wider">
            <span>TOTAL INSPECTED</span>
            <Zap className="w-3.5 h-3.5 text-yellow-500" />
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold text-white">{total}</div>
          <p className="text-[10px] text-slate-500 font-sans">จำนวนหม้อแปลงที่บันทึกแล้ว</p>
        </div>

        {/* Normal */}
        <div className="bg-[#16191E] border border-emerald-500/30 p-4 rounded space-y-1 bg-emerald-950/5">
          <div className="flex items-center justify-between text-emerald-400 text-[10px] uppercase font-bold tracking-wider">
            <span>NORMAL STATUS</span>
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold text-emerald-400">{normalCount}</div>
          <p className="text-[10px] text-emerald-400/80 font-sans">{normalPct}% สภาพสมบูรณ์ปกติ</p>
        </div>

        {/* Warning */}
        <div className="bg-[#16191E] border border-amber-500/30 p-4 rounded space-y-1 bg-amber-950/5">
          <div className="flex items-center justify-between text-amber-400 text-[10px] uppercase font-bold tracking-wider">
            <span>WARNING STATUS</span>
            <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold text-amber-400">{warningCount}</div>
          <p className="text-[10px] text-amber-400/80 font-sans">{warningPct}% มีข้อบกพร่องเฝ้าระวัง</p>
        </div>

        {/* Critical */}
        <div className="bg-[#16191E] border border-rose-500/30 p-4 rounded space-y-1 bg-rose-950/5">
          <div className="flex items-center justify-between text-rose-400 text-[10px] uppercase font-bold tracking-wider">
            <span>CRITICAL / REPAIR</span>
            <XCircle className="w-3.5 h-3.5 text-rose-400" />
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold text-rose-400">{criticalCount}</div>
          <p className="text-[10px] text-rose-400/80 font-sans">{criticalPct}% ต้องซ่อมแซมด่วน</p>
        </div>

      </div>

      {/* Fleet Condition Breakdown Gauge */}
      <div className="bg-[#14171C] border border-slate-800 p-5 rounded space-y-3.5">
        <div className="flex items-center justify-between text-xs">
          <span className="font-bold text-white uppercase tracking-wider">FLEET INTEGRITY RATIO</span>
          <span className="text-slate-500">AGGREGATE: {total} UNITS</span>
        </div>

        <div className="h-3.5 w-full bg-[#1C2128] rounded overflow-hidden flex border border-slate-800">
          {normalPct > 0 && (
            <div
              style={{ width: `${normalPct}%` }}
              className="bg-emerald-500 h-full transition-all"
              title={`NORMAL: ${normalCount} (${normalPct}%)`}
            ></div>
          )}
          {warningPct > 0 && (
            <div
              style={{ width: `${warningPct}%` }}
              className="bg-amber-500 h-full transition-all"
              title={`WARNING: ${warningCount} (${warningPct}%)`}
            ></div>
          )}
          {criticalPct > 0 && (
            <div
              style={{ width: `${criticalPct}%` }}
              className="bg-rose-500 h-full transition-all"
              title={`CRITICAL: ${criticalCount} (${criticalPct}%)`}
            ></div>
          )}
        </div>

        <div className="flex flex-wrap gap-4 text-xs pt-1">
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded bg-emerald-500"></span>
            <span className="text-slate-300">NORMAL ({normalCount} UNITS - {normalPct}%)</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded bg-amber-500"></span>
            <span className="text-slate-300">WARNING ({warningCount} UNITS - {warningPct}%)</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded bg-rose-500"></span>
            <span className="text-slate-300">CRITICAL ({criticalCount} UNITS - {criticalPct}%)</span>
          </div>
        </div>
      </div>

      {/* Cloud Repositories Info */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        
        <div className="bg-[#14171C] border border-slate-800 p-4 rounded space-y-2.5">
          <div className="flex items-center gap-2 text-blue-400">
            <FileSpreadsheet className="w-4 h-4" />
            <h4 className="font-bold text-xs uppercase text-white">Google Sheets Datastore</h4>
          </div>
          <p className="text-[11px] text-slate-400 font-sans">
            สเปรดชีตจัดเก็บข้อมูลพิกัด เวลา และบันทึกการตรวจสอบ
          </p>
          <div className="p-2 bg-[#1C2128] rounded border border-slate-700/80 text-[11px] text-blue-300 truncate">
            ID: {DEFAULT_SHEET_ID}
          </div>
          <a
            href={`https://docs.google.com/spreadsheets/d/${DEFAULT_SHEET_ID}`}
            target="_blank"
            rel="noreferrer"
            className="block text-center py-2 px-3 bg-blue-600/20 hover:bg-blue-600/30 text-blue-300 border border-blue-500/30 rounded text-xs font-bold transition"
          >
            OPEN IN GOOGLE SHEETS ↗
          </a>
        </div>

        <div className="bg-[#14171C] border border-slate-800 p-4 rounded space-y-2.5">
          <div className="flex items-center gap-2 text-purple-400">
            <HardDrive className="w-4 h-4" />
            <h4 className="font-bold text-xs uppercase text-white">Google Drive Photo Repository</h4>
          </div>
          <p className="text-[11px] text-slate-400 font-sans">
            โฟลเดอร์สำหรับจัดเก็บไฟล์ภาพถ่ายหลักฐานหน้างาน
          </p>
          <div className="p-2 bg-[#1C2128] rounded border border-slate-700/80 text-[11px] text-purple-300 truncate">
            FOLDER ID: {DEFAULT_DRIVE_FOLDER_ID}
          </div>
          <a
            href={`https://drive.google.com/drive/folders/${DEFAULT_DRIVE_FOLDER_ID}`}
            target="_blank"
            rel="noreferrer"
            className="block text-center py-2 px-3 bg-purple-600/20 hover:bg-purple-600/30 text-purple-300 border border-purple-500/30 rounded text-xs font-bold transition"
          >
            OPEN IN GOOGLE DRIVE ↗
          </a>
        </div>

      </div>

    </div>
  );
};
