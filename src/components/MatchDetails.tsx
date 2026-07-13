import React, { useState } from 'react';
import { Match, MatchStatus, Registration, User } from '../types';
import { formatMatchDate } from '../utils';
import { MOCK_USERS } from '../data/seedData';
import { 
  ArrowLeft, 
  MapPin, 
  Calendar, 
  Users, 
  Award, 
  MessageSquare, 
  Info, 
  CheckCircle2, 
  Copy, 
  Check, 
  Compass, 
  Sparkles,
  Phone,
  AlertCircle
} from 'lucide-react';

interface MatchDetailsProps {
  match: Match;
  currentUser: User;
  registrations: Registration[];
  users: User[];
  onBack: () => void;
  onRegister: (matchId: string) => void;
  onCancelRegister: (matchId: string) => void;
  isRegistered: boolean;
  onNavigateToMyMatches: () => void;
  simulatedTimeOffset: number;
}

export const MatchDetails: React.FC<MatchDetailsProps> = ({
  match,
  currentUser,
  registrations,
  users,
  onBack,
  onRegister,
  onCancelRegister,
  isRegistered,
  onNavigateToMyMatches,
  simulatedTimeOffset,
}) => {
  const [copied, setCopied] = useState(false);
  const [showContactDrawer, setShowContactDrawer] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Copy helper
  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Simulated current time
  const getSimulatedNow = () => {
    const now = new Date();
    now.setHours(now.getHours() + simulatedTimeOffset);
    return now;
  };

  const now = getSimulatedNow();
  const matchTime = new Date(match.startTime.replace(' ', 'T'));
  
  // States
  const isOrganizer = match.organizerId === currentUser.id;
  const isFull = match.currentPlayers >= match.maxPlayers;
  const isStarted = now.getTime() >= matchTime.getTime();
  const isEnded = now.getTime() > (matchTime.getTime() + 3 * 60 * 60 * 1000);

  // Progress calculations
  const progressPercent = Math.min((match.currentPlayers / match.maxPlayers) * 100, 100);
  const minProgressPercent = (match.minPlayers / match.maxPlayers) * 100;
  const hasMetMin = match.currentPlayers >= match.minPlayers;

  // Active teammates list
  const activeRegs = registrations.filter(
    (r) => r.matchId === match.id && r.status === 'active'
  );
  
  const activeParticipants = activeRegs.map((reg) => {
    if (reg.userId === currentUser.id) {
      return currentUser;
    }
    const found = users.find((u) => u.id === reg.userId) || MOCK_USERS.find((u) => u.id === reg.userId);
    return found || {
      id: reg.userId,
      openid: 'unknown',
      nickname: '微信用户',
      avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=120&h=120&q=80',
      phone: '13800000000',
      wechatId: 'wx_user',
      gender: '男' as const
    };
  });

  const handleRegisterClick = () => {
    setIsSubmitting(true);
    // Simulate minor network lag
    setTimeout(() => {
      onRegister(match.id);
      setIsSubmitting(false);
    }, 450);
  };

  return (
    <div className="flex-1 flex flex-col min-h-0 bg-natural-bg relative">
      {/* Header Bar */}
      <div className="h-12 bg-white border-b border-natural-sand/35 px-4 flex items-center justify-between shrink-0 select-none">
        <button 
          onClick={onBack}
          className="p-1 -ml-1 hover:bg-natural-bg rounded-full text-natural-dark transition-all flex items-center gap-1 text-xs font-semibold"
        >
          <ArrowLeft className="w-4 h-4 text-natural-dark" />
          <span>返回大厅</span>
        </button>
        <span className="text-xs font-bold text-natural-dark font-serif">赛事详情</span>
        <div className="w-14" /> {/* Spacer to keep title centered */}
      </div>

      {/* Main Content Area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 pb-24 scrollbar-thin">
        {/* Basic Title Section */}
        <div className="bg-white rounded-2xl p-4 border border-natural-sand/30 shadow-xs space-y-3">
          <div className="flex justify-between items-start gap-2">
            <span className="px-2.5 py-0.5 bg-natural-olive/15 text-natural-olive border border-natural-olive/20 rounded-md text-[10px] font-bold">
              {match.sportType}
            </span>
            
            {/* Display Match Status */}
            {isEnded ? (
              <span className="text-[10px] px-2 py-0.5 bg-natural-sand/40 text-natural-muted rounded-full border border-natural-sand/60">
                已结束
              </span>
            ) : isStarted ? (
              <span className="text-[10px] px-2 py-0.5 bg-natural-terracotta/15 text-natural-terracotta rounded-full border border-natural-terracotta/25 font-semibold animate-pulse">
                进行中
              </span>
            ) : isFull ? (
              <span className="text-[10px] px-2 py-0.5 bg-natural-sand/40 text-natural-muted rounded-full border border-natural-sand/60 font-semibold">
                已满员
              </span>
            ) : hasMetMin ? (
              <span className="text-[10px] px-2 py-0.5 bg-natural-olive/15 text-natural-olive rounded-full border border-natural-olive/25 font-semibold">
                已成局，可上车
              </span>
            ) : (
              <span className="text-[10px] px-2 py-0.5 bg-natural-terracotta/10 text-natural-terracotta rounded-full border border-natural-terracotta/20 font-semibold">
                拼局中 (差 {match.minPlayers - match.currentPlayers} 人)
              </span>
            )}
          </div>

          <h1 className="text-base font-bold text-natural-dark leading-snug">
            {match.title}
          </h1>

          {/* Quick Stats: Time, Location, Distance */}
          <div className="space-y-2 text-xs text-natural-muted pt-1.5 border-t border-natural-sand/20">
            <div className="flex items-start gap-2">
              <Calendar className="w-4 h-4 text-natural-muted mt-0.5 shrink-0" />
              <div>
                <p className="font-bold text-natural-dark">{formatMatchDate(match.startTime)}</p>
                <p className="text-[10px] text-natural-muted mt-0.5">请提前10分钟到场准备</p>
              </div>
            </div>

            <div className="flex items-start justify-between gap-2">
              <div className="flex items-start gap-2 min-w-0">
                <MapPin className="w-4 h-4 text-natural-muted mt-0.5 shrink-0" />
                <div>
                  <p className="font-bold text-natural-dark">{match.locationName}</p>
                  <p className="text-[10px] text-natural-muted mt-0.5">北京市体育场馆，详见地图位置</p>
                </div>
              </div>
              {match.distance !== undefined && (
                <div className="bg-natural-sand/40 text-natural-dark text-[10px] font-extrabold px-1.5 py-0.5 rounded shrink-0">
                  距离约 {match.distance.toFixed(1)}km
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Dynamic Progress Bar Box */}
        <div className="bg-white rounded-2xl p-4 border border-natural-sand/30 shadow-xs space-y-3">
          <div className="flex justify-between items-center text-xs">
            <h3 className="font-bold text-natural-dark flex items-center gap-1.5">
              <Users className="w-4 h-4 text-natural-olive" />
              报名招募进度
            </h3>
            <span className="text-natural-muted font-medium">
              已报名 <span className="font-bold text-natural-olive text-sm">{match.currentPlayers}</span> / {match.maxPlayers}人
            </span>
          </div>

          {/* Visual Progress Bar */}
          <div className="relative pt-2">
            <div className="w-full h-3 bg-natural-sand/30 rounded-full overflow-hidden relative">
              {/* Min Players Mark Indicator */}
              <div 
                className="absolute top-0 bottom-0 w-1 bg-natural-terracotta z-10" 
                style={{ left: `${minProgressPercent}%` }}
              />
              <div 
                className={`h-full rounded-full transition-all duration-500 ${
                  isFull ? 'bg-natural-muted' : hasMetMin ? 'bg-natural-olive' : 'bg-natural-terracotta'
                }`}
                style={{ width: `${progressPercent}%` }}
              />
            </div>
            
            {/* Marks Labels */}
            <div className="flex justify-between items-center text-[10px] text-natural-muted mt-1.5">
              <span>0人</span>
              <span className="text-natural-terracotta font-bold" style={{ marginRight: `${100 - minProgressPercent}%` }}>
                成局线 {match.minPlayers}人
              </span>
              <span>上限 {match.maxPlayers}人</span>
            </div>
          </div>

          {/* Progress Status Message */}
          <div className={`p-2.5 rounded-xl text-xs flex items-start gap-2 border ${
            isFull 
              ? 'bg-natural-bg text-natural-muted border-natural-sand/20' 
              : hasMetMin 
              ? 'bg-natural-olive/10 text-natural-olive border-natural-olive/20' 
              : 'bg-natural-terracotta/10 text-natural-terracotta border-natural-terracotta/20'
          }`}>
            <Info className="w-4 h-4 mt-0.5 shrink-0" />
            <p className="leading-relaxed">
              {isFull 
                ? '该赛事报名已满，您可以关注平台其他相似活动。' 
                : hasMetMin 
                ? '此球局已满足最低人数，确定能开局！组织者会按时到场，请放心上车报名。' 
                : `此局目前仍缺 ${match.minPlayers - match.currentPlayers} 人成局。若临近活动开始仍未成局，组织者将电话/微信告知并自动退散。`}
            </p>
          </div>

          {/* Joined Teammates Section */}
          {activeParticipants.length > 0 && (
            <div className="border-t border-natural-sand/20 pt-3">
              <p className="text-[10px] font-extrabold text-natural-dark mb-2 flex items-center gap-1">
                <Users className="w-3.5 h-3.5 text-natural-olive" />
                已加入的队员 ({activeParticipants.length}人)
              </p>
              <div className="flex flex-wrap gap-1.5">
                {activeParticipants.map((participant) => (
                  <div 
                    key={participant.id} 
                    className="flex items-center gap-1.5 bg-natural-bg border border-natural-sand/25 pl-1 pr-2 py-0.5 rounded-full text-[10px] font-semibold text-natural-dark"
                  >
                    <img 
                      src={participant.avatar} 
                      alt={participant.nickname}
                      className="w-5 h-5 rounded-full object-cover border border-natural-sand"
                      referrerPolicy="no-referrer"
                    />
                    <span className="truncate max-w-[85px]">{participant.nickname}</span>
                    {participant.gender && (
                      <span className={`text-[8px] font-bold px-1 rounded-xs shrink-0 ${
                        participant.gender === '男' 
                          ? 'bg-blue-50 text-blue-600 border border-blue-100/50' 
                          : 'bg-rose-50 text-rose-600 border border-rose-100/50'
                      }`}>
                        {participant.gender}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Map Mock Location Visualizer */}
        <div className="bg-white rounded-2xl border border-natural-sand/30 overflow-hidden shadow-xs">
          <div className="p-3 bg-natural-bg border-b border-natural-sand/35 flex justify-between items-center">
            <span className="text-xs font-bold text-natural-dark flex items-center gap-1">
              <Compass className="w-3.5 h-3.5 text-natural-olive" />
              场地位置导航
            </span>
            <span className="text-[10px] text-natural-muted">腾讯地图 API 模拟</span>
          </div>
          
          {/* Visual SVG Map */}
          <div className="h-40 bg-[#F8F8F4] relative overflow-hidden flex items-center justify-center select-none">
            {/* Simple simulated grid lines for visual styling */}
            <div className="absolute inset-0 grid grid-cols-6 grid-rows-4 opacity-10 pointer-events-none">
              {Array.from({ length: 24 }).map((_, i) => (
                <div key={i} className="border border-natural-dark" />
              ))}
            </div>
            
            {/* Draw green parks, blue rivers for map fidelity */}
            <div className="absolute top-2 left-6 w-32 h-16 bg-natural-olive/10 rounded-full filter blur-md opacity-70" />
            <div className="absolute bottom-4 right-10 w-24 h-20 bg-natural-sand/30 rounded-full filter blur-md opacity-60" />
            <div className="absolute -bottom-8 left-12 w-48 h-10 bg-natural-sand/20 rounded-full filter blur-sm rotate-12 opacity-80" />

            {/* Roads */}
            <div className="absolute top-1/2 left-0 right-0 h-4 bg-white -translate-y-1/2" />
            <div className="absolute top-0 bottom-0 left-1/3 w-4 bg-white" />

            {/* Custom styled map pin and glow */}
            <div className="absolute top-[45%] left-[32%] -translate-x-1/2 -translate-y-1/2 z-10 flex flex-col items-center">
              <div className="absolute w-8 h-8 bg-natural-terracotta/30 rounded-full animate-ping" />
              <MapPin className="w-8 h-8 text-natural-terracotta fill-natural-sand stroke-[2.5]" />
              <div className="bg-natural-dark text-natural-bg text-[9px] font-bold px-2 py-0.5 rounded-md shadow-md mt-1 border border-natural-olive whitespace-nowrap">
                {match.locationName.split('-')[0]}
              </div>
            </div>
            
            {/* Compass rose decorative */}
            <div className="absolute bottom-2 right-2 w-10 h-10 bg-white rounded-full border border-natural-sand flex items-center justify-center">
              <div className="w-6 h-6 border-2 border-natural-muted rounded-full relative flex items-center justify-center text-[7px] font-bold text-natural-muted">
                N
                <div className="absolute top-0 w-0.5 h-2 bg-natural-terracotta" />
              </div>
            </div>
          </div>
        </div>

        {/* Rewards and Regulations (PRD Specific Warning) */}
        <div className="bg-white rounded-2xl p-4 border border-natural-sand/30 shadow-xs space-y-3">
          <h3 className="font-bold text-sm text-natural-dark flex items-center gap-1.5 border-b border-natural-sand/20 pb-2">
            <Award className="w-4 h-4 text-natural-terracotta" />
            赛事奖励与说明
          </h3>

          <div className="space-y-3 text-xs leading-relaxed text-natural-muted">
            {match.rewardDesc ? (
              <div className="bg-natural-terracotta/10 p-3 rounded-xl border border-natural-terracotta/20 space-y-1">
                <p className="font-bold text-natural-terracotta flex items-center gap-1 text-[11px]">
                  <Sparkles className="w-3.5 h-3.5 text-natural-terracotta" />
                  拼局获胜实物奖励：
                </p>
                <p className="text-natural-dark text-xs">{match.rewardDesc}</p>
              </div>
            ) : (
              <p className="text-natural-muted/65 italic">组织者未设置实物奖励，本场属于纯友谊切磋局。</p>
            )}

            {match.extraInfo && (
              <div className="space-y-1">
                <p className="font-bold text-natural-dark text-[11px]">组织者补充说明：</p>
                <p className="text-natural-muted">{match.extraInfo}</p>
              </div>
            )}

            {/* Mandatory PRD disclaimer visual */}
            <div className="p-3 bg-natural-terracotta/10 text-natural-dark rounded-xl border border-natural-terracotta/25 text-[10px] space-y-1">
              <p className="font-bold flex items-center gap-1 text-natural-terracotta">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                特别说明：
              </p>
              <p className="leading-normal">
                所有拼球赛事的奖励均为实物奖励，由组织者在<b>线下比赛现场发放</b>。本平台仅提供撮合服务，<b>不提供任何实物邮寄服务</b>。
              </p>
            </div>
          </div>
        </div>

        {/* Organizer Section */}
        <div className="bg-white rounded-2xl p-4 border border-natural-sand/30 shadow-xs flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <img 
              src={match.organizerAvatar} 
              alt={match.organizerNickname} 
              className="w-11 h-11 rounded-full object-cover border-2 border-natural-sand shrink-0"
              referrerPolicy="no-referrer"
            />
            <div className="min-w-0">
              <p className="text-xs text-natural-muted">发起组织者</p>
              <p className="text-sm font-extrabold text-natural-dark truncate">{match.organizerNickname}</p>
            </div>
          </div>
          
          {/* Quick copy buttons */}
          <button
            onClick={() => setShowContactDrawer(true)}
            className="px-3 py-1.5 bg-natural-bg hover:bg-natural-sand/35 text-natural-dark border border-natural-sand rounded-xl text-xs font-semibold flex items-center gap-1 transition-all shrink-0"
          >
            <MessageSquare className="w-3.5 h-3.5" />
            联系组织者
          </button>
        </div>
      </div>

      {/* Floating Bottom Action Bar */}
      <div className="absolute bottom-0 left-0 right-0 bg-white border-t border-natural-sand/35 px-4 py-3 pb-6 flex items-center gap-3 z-30 shadow-[0_-8px_24px_rgba(0,0,0,0.03)] rounded-t-[32px]">
        {/* Left icon: Contact */}
        <button
          onClick={() => setShowContactDrawer(true)}
          className="w-12 h-12 bg-natural-bg hover:bg-natural-sand/40 border border-natural-sand rounded-2xl flex flex-col items-center justify-center text-natural-muted transition-all shrink-0"
          title="咨询微信号"
        >
          <MessageSquare className="w-5 h-5 text-natural-muted" />
          <span className="text-[8px] mt-0.5">咨询</span>
        </button>

        {/* Right big action button */}
        {isOrganizer ? (
          /* Organizer View Button */
          <button
            disabled
            className="flex-1 h-12 bg-natural-bg border border-natural-sand text-natural-muted rounded-2xl text-xs font-bold select-none cursor-not-allowed"
          >
            您是本场赛事发布者
          </button>
        ) : isRegistered ? (
          /* Registered state */
          <div className="flex-1 flex gap-2">
            <button
              onClick={onNavigateToMyMatches}
              className="flex-1 h-12 bg-natural-olive/15 border border-natural-olive/30 text-natural-olive rounded-2xl text-xs font-extrabold flex items-center justify-center gap-1.5"
            >
              <CheckCircle2 className="w-4 h-4 text-natural-olive" />
              已报名 (点击管理行程)
            </button>
          </div>
        ) : isEnded ? (
          <button
            disabled
            className="flex-1 h-12 bg-natural-bg border border-natural-sand/20 text-natural-muted rounded-2xl text-xs font-bold"
          >
            赛事已结束/已归档
          </button>
        ) : isStarted ? (
          <button
            disabled
            className="flex-1 h-12 bg-natural-terracotta/10 border border-natural-sand/20 text-natural-terracotta/50 rounded-2xl text-xs font-bold"
          >
            赛事进行中 (停止报名)
          </button>
        ) : isFull ? (
          <button
            disabled
            className="flex-1 h-12 bg-natural-sand border border-natural-sand/40 text-natural-muted rounded-2xl text-xs font-extrabold select-none"
          >
            拼局名额已满
          </button>
        ) : (
          /* Ready to Sign Up */
          <button
            onClick={handleRegisterClick}
            disabled={isSubmitting}
            className={`flex-1 h-12 rounded-2xl text-xs font-extrabold text-natural-bg shadow-lg transition-all ${
              isSubmitting 
                ? 'bg-natural-olive/70 cursor-wait' 
                : 'bg-natural-olive hover:bg-natural-olive/90 active:scale-98'
            }`}
          >
            {isSubmitting ? '正在安全提交报名...' : '立即报名上车'}
          </button>
        )}
      </div>

      {/* Contact Organizer Bottom Drawer Overlay */}
      {showContactDrawer && (
        <>
          {/* Backdrop */}
          <div 
            className="absolute inset-0 bg-natural-dark/65 z-40 transition-opacity"
            onClick={() => setShowContactDrawer(false)}
          />
          {/* Drawer content */}
          <div className="absolute bottom-0 left-0 right-0 bg-white rounded-t-3xl border-t border-natural-sand/45 p-5 z-50 space-y-4 animate-in slide-in-from-bottom duration-300">
            <div className="w-12 h-1.5 bg-natural-sand rounded-full mx-auto" />
            
            <div className="text-center">
              <h3 className="text-sm font-extrabold text-natural-dark">联系赛事组织者</h3>
              <p className="text-[11px] text-natural-muted mt-0.5">请复制组织者微信号添加好友进行交流</p>
            </div>

            <div className="space-y-2.5">
              {/* Copy WeChat ID */}
              <div className="bg-natural-bg border border-natural-sand/35 p-3.5 rounded-2xl flex items-center justify-between">
                <div>
                  <span className="text-[10px] text-natural-muted block">组织者微信号</span>
                  <span className="text-xs font-bold text-natural-dark">{match.wechatId || '暂无微信'}</span>
                </div>
                <button
                  onClick={() => handleCopy(match.wechatId)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 transition-all ${
                    copied 
                      ? 'bg-natural-olive text-natural-bg' 
                      : 'bg-natural-terracotta text-natural-bg hover:bg-natural-terracotta/90'
                  }`}
                >
                  {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  {copied ? '已复制' : '复制微信'}
                </button>
              </div>

              {/* Security Warning */}
              <div className="p-3 bg-natural-terracotta/10 rounded-xl text-[10px] text-natural-dark border border-natural-terracotta/15">
                友情提示：拼局请线下核实细节，遵守公共场合活动规则，保障财产及人身安全。
              </div>
            </div>

            <button
              onClick={() => setShowContactDrawer(false)}
              className="w-full py-3 bg-natural-bg hover:bg-natural-sand/35 text-natural-dark border border-natural-sand text-xs font-bold rounded-2xl transition-all"
            >
              关闭
            </button>
          </div>
        </>
      )}
    </div>
  );
};
