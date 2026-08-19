import React, { useState, useEffect, useCallback } from 'react';
import { User } from 'firebase/auth';
import { 
  initAuth, 
  googleSignIn, 
  logout, 
  getAccessToken,
  setCachedAccessToken 
} from './lib/firebase';
import { fetchInspectionRecords, DEFAULT_SHEET_ID } from './lib/googleSheets';
import { DEFAULT_DRIVE_FOLDER_ID } from './lib/googleDrive';
import { SavedInspectionRecord } from './types';
import { Header } from './components/Header';
import { InspectionForm } from './components/InspectionForm';
import { InspectionHistory } from './components/InspectionHistory';
import { DashboardStats } from './components/DashboardStats';
import { ConfigModal } from './components/ConfigModal';
import { 
  Zap, 
  Lock, 
  AlertCircle, 
  CheckCircle2, 
  LogIn, 
  FileSpreadsheet, 
  HardDrive,
  ShieldCheck,
  Activity
} from 'lucide-react';

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [activeTab, setActiveTab] = useState<'form' | 'history' | 'dashboard' | 'config'>('form');
  const [records, setRecords] = useState<SavedInspectionRecord[]>([]);
  const [loginModalOpen, setLoginModalOpen] = useState(false);

  // Initialize Firebase Auth listener
  useEffect(() => {
    const unsubscribe = initAuth(
      (currentUser, token) => {
        setUser(currentUser);
        setAccessToken(token);
      },
      () => {
        setAccessToken(null);
      }
    );

    return () => {
      if (typeof unsubscribe === 'function') {
        unsubscribe();
      }
    };
  }, []);

  // Handle Google Login Flow
  const handleGoogleLogin = async () => {
    setIsLoggingIn(true);
    try {
      const res = await googleSignIn();
      if (res) {
        setUser(res.user);
        setAccessToken(res.accessToken);
        setLoginModalOpen(false);
        loadRecords(res.accessToken);
      }
    } catch (err: any) {
      console.error('Login failed:', err);
      alert(`การเข้าสู่ระบบ Google ล้มเหลว: ${err.message || 'กรุณาลองใหม่อีกครั้ง'}`);
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    setUser(null);
    setAccessToken(null);
    setRecords([]);
  };

  // Load records from Google Sheets
  const loadRecords = useCallback(async (token?: string) => {
    const currentToken = token || accessToken;
    if (!currentToken) return;

    try {
      const data = await fetchInspectionRecords(currentToken, DEFAULT_SHEET_ID);
      setRecords(data);
    } catch (err) {
      console.warn('Cannot fetch initial records:', err);
    }
  }, [accessToken]);

  // Fetch records whenever accessToken is available or tab changes to dashboard/history
  useEffect(() => {
    if (accessToken) {
      loadRecords(accessToken);
    }
  }, [accessToken, activeTab, loadRecords]);

  return (
    <div className="min-h-screen bg-[#0F1115] text-slate-300 flex flex-col font-sans selection:bg-yellow-500/30 selection:text-yellow-200 border-slate-800">
      
      {/* App Header */}
      <Header
        user={user}
        hasToken={!!accessToken}
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        onLogin={handleGoogleLogin}
        onLogout={handleLogout}
        isLoggingIn={isLoggingIn}
      />

      {/* Main Content Area */}
      <main className="flex-1 pb-10">
        
        {/* Banner if not logged in */}
        {!accessToken && (
          <div className="max-w-7xl mx-auto px-3 sm:px-5 lg:px-6 pt-3">
            <div className="bg-[#14171C] border border-yellow-500/40 rounded p-3.5 flex flex-col sm:flex-row items-center justify-between gap-3 text-slate-300 text-xs font-mono">
              <div className="flex items-center gap-2.5">
                <Zap className="w-4 h-4 text-yellow-500 shrink-0 fill-yellow-500" />
                <span className="font-sans">
                  ระบบเชื่อมต่อคลังข้อมูล <strong>Google Sheets</strong> (ID: {DEFAULT_SHEET_ID.slice(0, 8)}...) และ <strong>Google Drive</strong> (ID: {DEFAULT_DRIVE_FOLDER_ID.slice(0, 8)}...) กรุณาลงชื่อเข้าใช้เพื่อเริ่มต้นบันทึก
                </span>
              </div>
              <button
                type="button"
                onClick={handleGoogleLogin}
                disabled={isLoggingIn}
                className="px-3.5 py-1.5 bg-yellow-500 hover:bg-yellow-400 text-black font-bold rounded text-xs uppercase tracking-wider shrink-0 transition disabled:opacity-50"
              >
                {isLoggingIn ? 'CONNECTING...' : 'SIGN IN GOOGLE'}
              </button>
            </div>
          </div>
        )}

        {/* Tab Views */}
        {activeTab === 'form' && (
          <InspectionForm
            user={user}
            accessToken={accessToken}
            onRequireAuth={() => setLoginModalOpen(true)}
            onRecordSaved={() => {
              if (accessToken) loadRecords(accessToken);
            }}
          />
        )}

        {activeTab === 'history' && (
          <InspectionHistory
            accessToken={accessToken}
            onRequireAuth={() => setLoginModalOpen(true)}
          />
        )}

        {activeTab === 'dashboard' && (
          <DashboardStats
            records={records}
            onNewInspection={() => setActiveTab('form')}
          />
        )}

        {activeTab === 'config' && (
          <ConfigModal
            user={user}
            hasToken={!!accessToken}
            onLogin={handleGoogleLogin}
            onLogout={handleLogout}
          />
        )}

      </main>

      {/* High Density Industrial Footer */}
      <footer className="h-10 bg-[#0D0F12] border-t border-slate-800 px-4 sm:px-6 flex items-center justify-between shrink-0 font-mono text-[9px] sm:text-[10px] text-slate-500 uppercase tracking-wider">
        <div className="flex gap-3 sm:gap-4 items-center">
          <span>ENCRYPTION: AES-256</span>
          <div className="w-1 h-1 bg-slate-700 rounded-full"></div>
          <span>AUTH: {user?.email ? user.email : 'GUEST_OPERATOR'}</span>
          <div className="hidden md:block w-1 h-1 bg-slate-700 rounded-full"></div>
          <span className="hidden md:inline">TRANSFORMER_FIELD_MONITOR_v4.2</span>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-slate-400">SYSTEM STABLE</span>
          <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse border border-emerald-400"></div>
        </div>
      </footer>

      {/* Login Prompt Modal if attempted submit without token */}
      {loginModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4 font-mono">
          <div className="bg-[#14171C] border border-slate-700 rounded max-w-md w-full p-5 text-center space-y-4 shadow-2xl animate-in zoom-in-95 duration-150">
            <div className="w-12 h-12 rounded bg-yellow-500/20 border border-yellow-500/40 text-yellow-500 flex items-center justify-center mx-auto">
              <Lock className="w-6 h-6" />
            </div>
            
            <div>
              <h3 className="text-base font-bold text-white uppercase tracking-tight">AUTHENTICATION REQUIRED</h3>
              <p className="text-xs text-slate-400 font-sans mt-1">
                กรุณาลงชื่อเข้าใช้ด้วยบัญชี Google เพื่อให้แอปพลิเคชันสามารถบันทึกแถวข้อมูลลงใน Google Sheets และอัปโหลดไฟล์รูปภาพลงโฟลเดอร์ Google Drive
              </p>
            </div>

            <div className="p-3 bg-[#1C2128] rounded border border-slate-700 text-[11px] text-slate-400 text-left space-y-1">
              <div>• TARGET SHEET: {DEFAULT_SHEET_ID.slice(0, 18)}...</div>
              <div>• TARGET DRIVE: {DEFAULT_DRIVE_FOLDER_ID.slice(0, 18)}...</div>
            </div>

            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => setLoginModalOpen(false)}
                className="flex-1 py-2 rounded bg-[#1C2128] hover:bg-slate-700 text-slate-300 text-xs font-bold uppercase transition"
              >
                CANCEL
              </button>
              <button
                type="button"
                onClick={handleGoogleLogin}
                disabled={isLoggingIn}
                className="flex-1 py-2 rounded bg-yellow-500 hover:bg-yellow-400 text-black text-xs font-bold uppercase tracking-wider transition flex items-center justify-center gap-1.5 shadow disabled:opacity-50"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>{isLoggingIn ? 'CONNECTING...' : 'SIGN IN NOW'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
