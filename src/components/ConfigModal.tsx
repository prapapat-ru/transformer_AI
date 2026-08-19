import React from 'react';
import { User } from 'firebase/auth';
import { 
  Settings, 
  FileSpreadsheet, 
  HardDrive, 
  ExternalLink, 
  CheckCircle2, 
  ShieldCheck, 
  Key, 
  Layers
} from 'lucide-react';
import { DEFAULT_SHEET_ID, SHEET_COLUMNS } from '../lib/googleSheets';
import { DEFAULT_DRIVE_FOLDER_ID } from '../lib/googleDrive';

interface ConfigModalProps {
  user: User | null;
  hasToken: boolean;
  onLogin: () => void;
  onLogout: () => void;
}

export const ConfigModal: React.FC<ConfigModalProps> = ({
  user,
  hasToken,
  onLogin,
  onLogout,
}) => {
  return (
    <div className="max-w-5xl mx-auto p-3 sm:p-5 lg:p-6 space-y-4 font-mono">
      
      {/* Title */}
      <div className="bg-[#14171C] border border-slate-800 p-4 sm:p-5 rounded shadow-lg">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-yellow-500/10 border border-yellow-500/30 rounded text-yellow-500">
            <Settings className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-white uppercase tracking-tight">
              WORKSPACE SYNC CONFIGURATION & TELEMETRY
            </h2>
            <p className="text-[11px] text-slate-500 font-sans mt-0.5">
              Google Workspace API Scopes, OAuth tokens, and destination storage identifiers
            </p>
          </div>
        </div>
      </div>

      {/* Auth Account Status */}
      <div className="bg-[#14171C] border border-slate-800 p-4 sm:p-5 rounded space-y-3">
        <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-2">
          <Key className="w-4 h-4 text-yellow-500" />
          <span>OAUTH AUTHENTICATION CREDENTIALS</span>
        </h3>

        {user && hasToken ? (
          <div className="p-3.5 rounded bg-[#1C2128] border border-slate-700/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              {user.photoURL ? (
                <img
                  src={user.photoURL}
                  alt={user.displayName || 'User'}
                  className="w-10 h-10 rounded ring-1 ring-emerald-500/50"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <div className="w-10 h-10 rounded bg-emerald-500/20 text-emerald-400 font-bold flex items-center justify-center text-sm font-mono border border-emerald-500/40">
                  {(user.displayName || user.email || 'U').charAt(0).toUpperCase()}
                </div>
              )}
              <div>
                <div className="font-bold text-xs text-white flex items-center gap-2">
                  <span>{user.displayName || 'Google Operator'}</span>
                  <span className="px-1.5 py-0.2 rounded text-[9px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                    CONNECTED
                  </span>
                </div>
                <div className="text-[11px] text-slate-400 font-mono mt-0.5">{user.email}</div>
                <div className="text-[10px] text-slate-500 mt-1">
                  SCOPES: <code className="text-blue-400">spreadsheets</code>, <code className="text-purple-400">drive</code>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onLogin}
                className="px-3 py-1.5 rounded bg-[#14171C] hover:bg-slate-800 text-slate-200 text-xs border border-slate-700 transition"
              >
                RE-AUTH
              </button>
              <button
                type="button"
                onClick={onLogout}
                className="px-3 py-1.5 rounded bg-rose-950/80 hover:bg-rose-900 text-rose-300 border border-rose-800 text-xs transition"
              >
                DISCONNECT
              </button>
            </div>
          </div>
        ) : (
          <div className="p-4 rounded bg-yellow-500/10 border border-yellow-500/30 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div>
              <h4 className="font-bold text-xs text-yellow-400 uppercase">UNAUTHENTICATED OPERATOR</h4>
              <p className="text-[11px] text-slate-400 font-sans mt-0.5">
                Sign in with your Google account to grant permission to append records to Google Sheets and store photos in Google Drive.
              </p>
            </div>
            <button
              type="button"
              onClick={onLogin}
              className="px-4 py-2 bg-yellow-500 hover:bg-yellow-400 text-black font-bold text-xs uppercase tracking-wider rounded transition shrink-0"
            >
              SIGN IN GOOGLE
            </button>
          </div>
        )}
      </div>

      {/* Target Configs */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        
        {/* Google Sheet Details */}
        <div className="bg-[#14171C] border border-slate-800 p-4 sm:p-5 rounded space-y-3">
          <div className="flex items-center gap-2.5 text-blue-400">
            <FileSpreadsheet className="w-5 h-5" />
            <h3 className="text-xs font-bold text-white uppercase tracking-wider">TARGET SPREADSHEET (GOOGLE SHEETS)</h3>
          </div>

          <div className="space-y-2 text-xs">
            <div>
              <span className="text-[10px] text-slate-500 uppercase">SPREADSHEET ID:</span>
              <div className="p-2 bg-[#1C2128] rounded border border-slate-700 font-mono text-blue-300 break-all select-all mt-1">
                {DEFAULT_SHEET_ID}
              </div>
            </div>

            <div>
              <span className="text-[10px] text-slate-500 uppercase">SCHEMA COLUMNS ({SHEET_COLUMNS.length}):</span>
              <div className="p-2 bg-[#1C2128] rounded border border-slate-700 text-slate-300 text-[11px] max-h-32 overflow-y-auto mt-1 space-y-1">
                {SHEET_COLUMNS.map((col, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <span className="text-slate-500 font-mono">[{String.fromCharCode(65 + idx)}]</span>
                    <span className="font-sans">{col}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <a
            href={`https://docs.google.com/spreadsheets/d/${DEFAULT_SHEET_ID}`}
            target="_blank"
            rel="noreferrer"
            className="flex items-center justify-center w-full py-2 px-3 rounded bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs uppercase tracking-wider transition gap-1.5"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            <span>LAUNCH SPREADSHEET ↗</span>
          </a>
        </div>

        {/* Google Drive Details */}
        <div className="bg-[#14171C] border border-slate-800 p-4 sm:p-5 rounded space-y-3">
          <div className="flex items-center gap-2.5 text-purple-400">
            <HardDrive className="w-5 h-5" />
            <h3 className="text-xs font-bold text-white uppercase tracking-wider">TARGET REPOSITORY (GOOGLE DRIVE)</h3>
          </div>

          <div className="space-y-2 text-xs">
            <div>
              <span className="text-[10px] text-slate-500 uppercase">FOLDER ID:</span>
              <div className="p-2 bg-[#1C2128] rounded border border-slate-700 font-mono text-purple-300 break-all select-all mt-1">
                {DEFAULT_DRIVE_FOLDER_ID}
              </div>
            </div>

            <div>
              <span className="text-[10px] text-slate-500 uppercase">FILE NAMING & SECURITY CONVENTIONS:</span>
              <div className="p-2 bg-[#1C2128] rounded border border-slate-700 text-slate-300 text-[11px] mt-1 space-y-1">
                <div>• Pattern: <code className="text-yellow-400">TR_[UNIT_ID]_[TIMESTAMP].jpg</code></div>
                <div>• Watermark: Date-Time, Transformer ID stamped</div>
                <div>• Payload: High-resolution JPEG stream</div>
              </div>
            </div>
          </div>

          <a
            href={`https://drive.google.com/drive/folders/${DEFAULT_DRIVE_FOLDER_ID}`}
            target="_blank"
            rel="noreferrer"
            className="flex items-center justify-center w-full py-2 px-3 rounded bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs uppercase tracking-wider transition gap-1.5"
          >
            <HardDrive className="w-3.5 h-3.5" />
            <span>LAUNCH DRIVE FOLDER ↗</span>
          </a>
        </div>

      </div>

      {/* Security Architecture */}
      <div className="p-3.5 bg-[#16191E] rounded border border-slate-800 flex items-start gap-3 text-xs text-slate-400">
        <ShieldCheck className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
        <div className="font-sans">
          <strong className="text-slate-200 font-mono uppercase">SECURITY & RESILIENCY POLICY:</strong>
          <p className="mt-0.5 text-[11px] text-slate-400">
            Google APIs are invoked via Client-Side Token Authentication. The pipeline is guarded with Exponential Backoff & Retry algorithms for HTTP 429 and HTTP 503 error resilience, ensuring field inspections are safely recorded even in fluctuating mobile network conditions.
          </p>
        </div>
      </div>

    </div>
  );
};
