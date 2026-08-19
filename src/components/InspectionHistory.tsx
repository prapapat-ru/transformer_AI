import React, { useState, useEffect } from 'react';
import {
  History,
  Search,
  Filter,
  RefreshCw,
  ExternalLink,
  MapPin,
  Image as ImageIcon,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  FileSpreadsheet,
  HardDrive,
  Calendar,
  User,
  Zap
} from 'lucide-react';
import { SavedInspectionRecord, InspectionStatus } from '../types';
import { fetchInspectionRecords, DEFAULT_SHEET_ID } from '../lib/googleSheets';
import { DEFAULT_DRIVE_FOLDER_ID } from '../lib/googleDrive';

interface InspectionHistoryProps {
  accessToken: string | null;
  onRequireAuth: () => void;
}

export const InspectionHistory: React.FC<InspectionHistoryProps> = ({
  accessToken,
  onRequireAuth,
}) => {
  const [records, setRecords] = useState<SavedInspectionRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | InspectionStatus>('ALL');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadData = async () => {
    if (!accessToken) return;
    setLoading(true);
    setErrorMsg(null);
    try {
      const data = await fetchInspectionRecords(accessToken, DEFAULT_SHEET_ID);
      setRecords(data);
    } catch (err: any) {
      console.error('Error fetching sheet records:', err);
      setErrorMsg(err.message || 'ไม่สามารถดึงข้อมูลจาก Google Sheets ได้');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [accessToken]);

  const filteredRecords = records.filter((rec) => {
    const matchesSearch =
      rec.transformerId.toLowerCase().includes(searchQuery.toLowerCase()) ||
      rec.resultSummary.toLowerCase().includes(searchQuery.toLowerCase()) ||
      rec.inspectorName.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesStatus =
      statusFilter === 'ALL' || rec.status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  return (
    <div className="max-w-7xl mx-auto p-3 sm:p-5 lg:p-6 space-y-4 font-mono">
      
      {/* Header Panel */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-[#14171C] border border-slate-800 p-4 sm:p-5 rounded shadow-lg">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-base font-bold text-white uppercase tracking-tight">
              INSPECTION TELEMETRY LOGS (ประวัติการตรวจ)
            </h2>
            <span className="px-1.5 py-0.5 bg-yellow-500/10 border border-yellow-500/30 text-yellow-500 text-[10px] rounded font-bold">
              {records.length} RECORDS
            </span>
          </div>
          <p className="text-[11px] text-slate-500 font-sans mt-0.5">
            Directly synchronised with Google Sheets datastore
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={loadData}
            disabled={loading}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded bg-[#1C2128] hover:bg-slate-700 text-slate-300 text-xs border border-slate-700 transition"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-yellow-400' : ''}`} />
            <span>{loading ? 'SYNCING...' : 'RE-SYNC'}</span>
          </button>

          <a
            href={`https://docs.google.com/spreadsheets/d/${DEFAULT_SHEET_ID}`}
            target="_blank"
            rel="noreferrer"
            className="flex items-center gap-1.5 px-3 py-1.5 rounded bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold transition shadow-sm"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            <span>OPEN SHEET</span>
            <ExternalLink className="w-3 h-3 ml-0.5" />
          </a>
        </div>
      </div>

      {/* Query Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 bg-[#16191E] p-3 rounded border border-slate-800">
        <div className="relative sm:col-span-2">
          <Search className="w-4 h-4 text-slate-500 absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder="SEARCH UNIT ID, FINDINGS, OPERATOR..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-[#1C2128] border border-slate-700 rounded pl-9 pr-3 py-1.5 text-xs text-white placeholder-slate-500 focus:border-yellow-500 outline-none uppercase font-mono"
          />
        </div>

        <div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as any)}
            className="w-full bg-[#1C2128] border border-slate-700 rounded px-3 py-1.5 text-xs text-slate-200 focus:border-yellow-500 outline-none uppercase font-mono"
          >
            <option value="ALL">FILTER STATUS: ALL ({records.length})</option>
            <option value="NORMAL">NORMAL ONLY</option>
            <option value="WARNING">WARNING ONLY</option>
            <option value="CRITICAL">CRITICAL ONLY</option>
          </select>
        </div>
      </div>

      {/* Error View */}
      {errorMsg && (
        <div className="p-3 bg-rose-950/40 border border-rose-800 rounded text-rose-300 text-xs">
          ERROR: {errorMsg}
        </div>
      )}

      {/* High Density Table / Cards */}
      {!accessToken ? (
        <div className="bg-[#14171C] border border-slate-800 rounded p-10 text-center space-y-3">
          <p className="text-sm text-slate-300 font-bold uppercase">Authentication Required to View Telemetry</p>
          <button
            onClick={onRequireAuth}
            className="px-4 py-2 bg-yellow-500 hover:bg-yellow-400 text-black font-bold text-xs uppercase rounded"
          >
            Sign In with Google
          </button>
        </div>
      ) : loading ? (
        <div className="bg-[#14171C] border border-slate-800 rounded p-12 text-center text-slate-400 space-y-2">
          <RefreshCw className="w-6 h-6 mx-auto animate-spin text-yellow-500" />
          <p className="text-xs font-mono">PULLING ROWS FROM GOOGLE SHEETS...</p>
        </div>
      ) : filteredRecords.length === 0 ? (
        <div className="bg-[#14171C] border border-slate-800 rounded p-12 text-center text-slate-500 space-y-2">
          <FileSpreadsheet className="w-8 h-8 mx-auto text-slate-700" />
          <p className="text-xs uppercase">NO INSPECTION RECORDS FOUND</p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {filteredRecords.map((record) => {
            const isCritical = record.status === 'CRITICAL';
            const isWarning = record.status === 'WARNING';
            const isNormal = record.status === 'NORMAL';

            return (
              <div
                key={record.id}
                className={`p-3.5 rounded border transition bg-[#14171C] ${
                  isCritical
                    ? 'border-rose-600/50 bg-rose-950/10'
                    : isWarning
                    ? 'border-amber-600/50 bg-amber-950/10'
                    : 'border-slate-800 hover:border-slate-700'
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  
                  {/* Left: Info */}
                  <div className="space-y-1.5 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-bold text-sm text-white font-mono">
                        {record.transformerId}
                      </span>

                      {isNormal && (
                        <span className="px-2 py-0.5 bg-emerald-500/10 border border-emerald-500/40 text-emerald-400 text-[10px] font-bold rounded">
                          NORMAL
                        </span>
                      )}

                      {isWarning && (
                        <span className="px-2 py-0.5 bg-amber-500/10 border border-amber-500/40 text-amber-400 text-[10px] font-bold rounded">
                          WARNING
                        </span>
                      )}

                      {isCritical && (
                        <span className="px-2 py-0.5 bg-rose-500/10 border border-rose-500/40 text-rose-400 text-[10px] font-bold rounded">
                          CRITICAL
                        </span>
                      )}

                      <span className="text-[11px] text-slate-500">
                        {record.inspectionDateTime || record.timestamp}
                      </span>
                    </div>

                    <p className="text-xs text-slate-300 font-sans bg-[#1C2128]/70 p-2 rounded border border-slate-800">
                      {record.resultSummary || 'No notes provided'}
                    </p>

                    <div className="flex items-center gap-4 text-[10px] text-slate-500">
                      <span>OPERATOR: <strong className="text-slate-400">{record.inspectorName || 'Field'}</strong></span>
                      {record.inspectorEmail && (
                        <span className="hidden sm:inline text-slate-600 font-mono">({record.inspectorEmail})</span>
                      )}
                    </div>
                  </div>

                  {/* Right: Cloud Links */}
                  <div className="flex items-center gap-2 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-800">
                    {record.driveFileUrl ? (
                      <a
                        href={record.driveFileUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="px-2.5 py-1.5 bg-[#1C2128] hover:bg-slate-700 text-purple-400 border border-slate-700 rounded text-[11px] font-mono flex items-center gap-1.5 transition"
                        title="View photo on Drive"
                      >
                        <ImageIcon className="w-3.5 h-3.5" />
                        <span>EVIDENCE_IMG</span>
                        <ExternalLink className="w-2.5 h-2.5" />
                      </a>
                    ) : null}

                    {record.latitude && record.longitude ? (
                      <a
                        href={`https://www.google.com/maps?q=${record.latitude},${record.longitude}`}
                        target="_blank"
                        rel="noreferrer"
                        className="px-2.5 py-1.5 bg-[#1C2128] hover:bg-slate-700 text-yellow-400 border border-slate-700 rounded text-[11px] font-mono flex items-center gap-1.5 transition"
                        title="View coordinates on Google Maps"
                      >
                        <MapPin className="w-3.5 h-3.5" />
                        <span>GPS_LOC</span>
                        <ExternalLink className="w-2.5 h-2.5" />
                      </a>
                    ) : null}
                  </div>

                </div>
              </div>
            );
          })}
        </div>
      )}

    </div>
  );
};
