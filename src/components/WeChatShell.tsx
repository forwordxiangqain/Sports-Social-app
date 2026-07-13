import React, { useState } from 'react';
import { User } from '../types';
import { 
  RefreshCw, 
  MapPin, 
  Users, 
  Sparkles, 
  Smartphone, 
  Database, 
  Heart, 
  Check, 
  Copy,
  Layers,
  HelpCircle
} from 'lucide-react';

interface WeChatShellProps {
  currentUser: User | null;
  allUsers: User[];
  onSwitchUser: (userId: string) => void;
  onResetData: () => void;
  children: React.ReactNode;
  gpsLabel: string;
  onChangeGps: (location: 'sanlitun' | 'olympic' | 'zhongguancun') => void;
  toast: { message: string; type: 'success' | 'error' | 'info' } | null;
  showToast: (msg: string, type?: 'success' | 'error' | 'info') => void;
  simulatedTimeOffset: number;
  onShiftTime: (hours: number) => void;
}

export const WeChatShell: React.FC<WeChatShellProps> = ({
  currentUser,
  allUsers,
  onSwitchUser,
  onResetData,
  children,
  gpsLabel,
  onChangeGps,
  toast,
  showToast,
  simulatedTimeOffset,
  onShiftTime
}) => {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    showToast('已复制微信号到剪贴板！', 'success');
    setTimeout(() => setCopiedId(null), 2000);
  };

  // Get current simulated time string
  const getSimulatedTimeString = () => {
    const time = new Date();
    time.setHours(time.getHours() + simulatedTimeOffset);
    return time.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' });
  };

  return (
    <div className="min-h-screen bg-[#F6F6F3] text-[#2C2C2A] flex flex-col items-center justify-center p-4 md:p-8 overflow-x-hidden font-sans">
      {/* Toast Notification */}
      {toast && (
        <div className="fixed top-6 left-1/2 -translate-x-1/2 z-50 animate-in fade-in slide-in-from-top-4 flex items-center gap-2 px-5 py-3.5 rounded-2xl shadow-xl text-xs font-bold border transition-all duration-300 bg-[#1D1D1B] text-white border-white/10">
          <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${
            toast.type === 'success' ? 'bg-[#98A384]' : toast.type === 'error' ? 'bg-[#C26B52]' : 'bg-neutral-400'
          }`} />
          {toast.message}
        </div>
      )}

      {/* Main Standalone App container */}
      <div className="relative w-full max-w-[440px] h-[780px] bg-white rounded-[32px] border border-[#E3E3DE] shadow-[0_24px_70px_rgba(30,30,20,0.1)] flex flex-col overflow-hidden shrink-0">
        {/* App Inner Window */}
        <div className="flex-1 flex flex-col min-h-0 bg-natural-bg text-natural-dark relative">
          {children}
        </div>
      </div>
    </div>
  );
};
