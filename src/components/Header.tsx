import React from 'react';
import { User } from 'firebase/auth';
import { 
  Zap, 
  FileSpreadsheet, 
  HardDrive, 
  LogOut, 
  LogIn, 
  CheckCircle2, 
  AlertCircle,
  Clock,
  LayoutDashboard,
  PlusCircle,
  History,
  Settings,
  Radio
} from 'lucide-react';
import { DEFAULT_DRIVE_FOLDER_ID } from '../lib/googleDrive';
import { DEFAULT_SHEET_ID } from '../lib/googleSheets';

interface HeaderProps {
  user: User | null;
  hasToken: boolean;
  activeTab: 'form' | 'history' | 'dashboard' | 'config';
  setActiveTab: (tab: 'form' | 'history' | 'dashboard' | 'config') => void;
  onLogin: () => void;
  onLogout: () => void;
  isLoggingIn: boolean;
}

export const Header: React.FC<HeaderProps> = ({
  user,
  hasToken,
  activeTab,
  setActiveTab,
  onLogin,
  onLogout,
  isLoggingIn,
}) => {
  return (
    <header className="bg-[#16191E] border-b border-slate-800 shrink-0 shadow-lg z-30 sticky top-0">
      {/* Top Bar */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="flex items-center justify-between h-15">
          
          {/* Logo & Portal Identity */}
          <div className="flex items-center gap-3.5">
            <div className="w-9 h-9 bg-yellow-500 flex items-center justify-center rounded shadow-sm">
              <Zap className="w-5 h-5 text-black fill-black" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-white font-bold text-sm sm:text-base tracking-tight uppercase">
                  TRANSFORMER INSPECTION PORTAL
                </h1>
                <span className="hidden md:inline-block px-1.5 py-0.5 bg-yellow-500/10 border border-yellow-500/30 text-yellow-500 font-mono text-[9px] font-bold rounded">
                  FIELD v4.2
                </span>
              </div>
              <p className="text-[10px] text-slate-500 font-mono tracking-wider uppercase hidden sm:block">
                ระบบรายงานผลการตรวจสอบหม้อแปลงไฟฟ้าหน้างาน • Google Workspace Sync
              </p>
            </div>
          </div>

          {/* Telemetry & User Controls */}
          <div className="flex items-center gap-4 sm:gap-5">
            
            {/* Live Sync Telemetry */}
            <div className="hidden lg:flex items-center gap-4 text-right">
              <div>
                <p className="text-[9px] text-slate-500 font-mono uppercase tracking-wider">Storage Sync</p>
                <p className="text-emerald-400 font-mono text-xs flex items-center gap-1.5 font-bold">
                  <span className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse"></span>
                  READY & SYNCED
                </p>
              </div>
              <div className="h-7 w-px bg-slate-800"></div>
            </div>

            {/* Google Cloud Shortcuts */}
            <div className="hidden md:flex items-center gap-2">
              <a
                href={`https://docs.google.com/spreadsheets/d/${DEFAULT_SHEET_ID}`}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-1.5 px-2.5 py-1 rounded bg-[#1C2128] border border-slate-700/80 hover:border-blue-500/60 text-blue-400 text-[11px] font-mono transition"
                title="Google Sheet ID"
              >
                <FileSpreadsheet className="w-3.5 h-3.5" />
                <span>SHEETS</span>
              </a>
              <a
                href={`https://drive.google.com/drive/folders/${DEFAULT_DRIVE_FOLDER_ID}`}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-1.5 px-2.5 py-1 rounded bg-[#1C2128] border border-slate-700/80 hover:border-purple-500/60 text-purple-400 text-[11px] font-mono transition"
                title="Google Drive Folder ID"
              >
                <HardDrive className="w-3.5 h-3.5" />
                <span>DRIVE</span>
              </a>
            </div>

            {/* User Auth */}
            {user && hasToken ? (
              <div className="flex items-center gap-2.5 pl-2 sm:pl-3 border-l border-slate-800">
                {user.photoURL ? (
                  <img
                    src={user.photoURL}
                    alt={user.displayName || 'User'}
                    className="w-7 h-7 rounded ring-1 ring-yellow-500/50"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <div className="w-7 h-7 rounded bg-yellow-500/20 border border-yellow-500/40 text-yellow-400 flex items-center justify-center font-bold text-xs font-mono">
                    {(user.displayName || user.email || 'U').charAt(0).toUpperCase()}
                  </div>
                )}
                <div className="hidden sm:block text-left leading-tight">
                  <div className="font-bold text-xs text-white truncate max-w-[120px]">
                    {user.displayName || 'Field Operator'}
                  </div>
                  <div className="text-[10px] text-slate-500 font-mono truncate max-w-[120px]">
                    {user.email}
                  </div>
                </div>
                <button
                  onClick={onLogout}
                  id="btn-logout"
                  className="p-1.5 rounded bg-[#1C2128] text-slate-400 hover:text-rose-400 hover:bg-slate-800 transition"
                  title="Sign Out"
                >
                  <LogOut className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <button
                onClick={onLogin}
                id="btn-login-google"
                disabled={isLoggingIn}
                className="bg-yellow-500 text-black px-3.5 py-1.5 font-bold text-xs rounded hover:bg-yellow-400 transition-colors uppercase tracking-wider flex items-center gap-1.5 shadow-sm disabled:opacity-50"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>{isLoggingIn ? 'CONNECTING...' : 'SIGN IN GOOGLE'}</span>
              </button>
            )}

          </div>

        </div>

        {/* Tab Navigation */}
        <div className="flex items-center gap-1 border-t border-slate-800/80 py-1.5 overflow-x-auto scrollbar-none text-xs font-mono">
          <button
            onClick={() => setActiveTab('form')}
            id="tab-new-report"
            className={`flex items-center gap-2 px-3 py-1 rounded font-bold uppercase transition ${
              activeTab === 'form'
                ? 'bg-yellow-500 text-black'
                : 'text-slate-400 hover:text-white hover:bg-[#1C2128]'
            }`}
          >
            <PlusCircle className="w-3.5 h-3.5" />
            <span>[1] RECORD REPORT (แบบฟอร์ม)</span>
          </button>

          <button
            onClick={() => setActiveTab('history')}
            id="tab-history"
            className={`flex items-center gap-2 px-3 py-1 rounded font-bold uppercase transition ${
              activeTab === 'history'
                ? 'bg-yellow-500 text-black'
                : 'text-slate-400 hover:text-white hover:bg-[#1C2128]'
            }`}
          >
            <History className="w-3.5 h-3.5" />
            <span>[2] INSPECTION LOGS (ประวัติ)</span>
          </button>

          <button
            onClick={() => setActiveTab('dashboard')}
            id="tab-dashboard"
            className={`flex items-center gap-2 px-3 py-1 rounded font-bold uppercase transition ${
              activeTab === 'dashboard'
                ? 'bg-yellow-500 text-black'
                : 'text-slate-400 hover:text-white hover:bg-[#1C2128]'
            }`}
          >
            <LayoutDashboard className="w-3.5 h-3.5" />
            <span>[3] TELEMETRY & STATS (แดชบอร์ด)</span>
          </button>

          <button
            onClick={() => setActiveTab('config')}
            id="tab-config"
            className={`flex items-center gap-2 px-3 py-1 rounded font-bold uppercase transition ${
              activeTab === 'config'
                ? 'bg-yellow-500 text-black'
                : 'text-slate-400 hover:text-white hover:bg-[#1C2128]'
            }`}
          >
            <Settings className="w-3.5 h-3.5" />
            <span>[4] SYNC CONFIG (การตั้งค่า)</span>
          </button>
        </div>

      </div>
    </header>
  );
};
