import React, { useState } from 'react';
import { Match, MatchStatus, Registration, User, SportType } from '../types';
import { formatMatchDate } from '../utils';
import { MOCK_USERS } from '../data/seedData';
import { 
  Users, 
  Trash2, 
  Edit3, 
  Calendar, 
  MapPin, 
  User as UserIcon, 
  ChevronRight, 
  PlusCircle, 
  X,
  Compass,
  AlertCircle,
  HelpCircle,
  Clock,
  Copy,
  Check,
  Phone,
  MessageSquare
} from 'lucide-react';

interface MyProfileProps {
  currentUser: User;
  matches: Match[];
  registrations: Registration[];
  users: User[];
  onLogout: () => void;
  onCancelRegister: (matchId: string) => void;
  onCancelMatch: (matchId: string) => void;
  onEditMatch: (matchId: string, updatedFields: Partial<Match>) => Promise<{ success: boolean; errorMsg?: string }>;
  onNavigateToTab: (tab: 'lobby' | 'publish' | 'profile') => void;
  onSelectMatch: (matchId: string) => void;
  showToast: (msg: string, type?: 'success' | 'error' | 'info') => void;
  simulatedTimeOffset: number;
}

export const MyProfile: React.FC<MyProfileProps> = ({
  currentUser,
  matches,
  registrations,
  users,
  onLogout,
  onCancelRegister,
  onCancelMatch,
  onEditMatch,
  onNavigateToTab,
  onSelectMatch,
  showToast,
  simulatedTimeOffset,
}) => {
  const [activeTab, setActiveTab] = useState<'registered' | 'published'>('registered');
  
  // Roster viewing state
  const [viewRosterMatch, setViewRosterMatch] = useState<Match | null>(null);
  const [copiedWechatId, setCopiedWechatId] = useState<string | null>(null);

  // Editing state
  const [editingMatch, setEditingMatch] = useState<Match | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editMinPlayers, setEditMinPlayers] = useState(4);
  const [editMaxPlayers, setEditMaxPlayers] = useState(8);
  const [editRewardDesc, setEditRewardDesc] = useState('');
  const [editExtraInfo, setEditExtraInfo] = useState('');

  // Simulated now
  const getSimulatedNow = () => {
    const now = new Date();
    now.setHours(now.getHours() + simulatedTimeOffset);
    return now;
  };

  const now = getSimulatedNow();

  // Filter registrations for current user that are 'active'
  const myRegisteredMatches = registrations
    .filter(r => r.userId === currentUser.id && r.status === 'active')
    .map(r => matches.find(m => m.id === r.matchId))
    .filter((m): m is Match => !!m);

  // Filter published matches for current user
  const myPublishedMatches = matches.filter(m => m.organizerId === currentUser.id);

  const openEditModal = (match: Match) => {
    setEditingMatch(match);
    setEditTitle(match.title);
    setEditMinPlayers(match.minPlayers);
    setEditMaxPlayers(match.maxPlayers);
    setEditRewardDesc(match.rewardDesc);
    setEditExtraInfo(match.extraInfo);
  };

  const closeEditModal = () => {
    setEditingMatch(null);
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingMatch) return;

    // Check PRD Rule: "若调低最大人数导致当前超员，拦截提示「当前报名人数已超过新设置的上限，请先处理多余报名后再修改」"
    if (editMaxPlayers < editingMatch.currentPlayers) {
      showToast(`当前报名人数已超过新设置的上限，请先处理多余报名后再修改`, 'error');
      return;
    }

    if (editMinPlayers > editMaxPlayers) {
      showToast('成局人数线不能超过最高人数上限', 'error');
      return;
    }

    const res = await onEditMatch(editingMatch.id, {
      title: editTitle,
      minPlayers: editMinPlayers,
      maxPlayers: editMaxPlayers,
      rewardDesc: editRewardDesc,
      extraInfo: editExtraInfo,
    });

    if (res.success) {
      showToast('赛事修改成功！', 'success');
      closeEditModal();
    } else {
      showToast(res.errorMsg || '修改失败，请重试', 'error');
    }
  };

  const handleCancelMatchClick = (matchId: string) => {
    if (window.confirm('确定要取消并退散这场赛事拼单吗？此操作不可逆。')) {
      onCancelMatch(matchId);
      showToast('赛事已被取消且退散', 'success');
    }
  };

  const handleCancelRegisterClick = (matchId: string) => {
    if (window.confirm('确定要取消报名吗？释放出的名额将被其他拼单用户抢占。')) {
      onCancelRegister(matchId);
      showToast('已成功取消该赛事报名', 'success');
    }
  };

  return (
    <div className="flex-1 flex flex-col min-h-0 bg-natural-bg relative">
      {/* User Information Header Card */}
      <div className="bg-white px-4 py-5 border-b border-natural-sand/35 flex items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-3">
          <img 
            src={currentUser.avatar} 
            alt={currentUser.nickname} 
            className="w-14 h-14 rounded-full object-cover border-2 border-natural-olive shadow-sm"
            referrerPolicy="no-referrer"
          />
          <div>
            <h2 className="text-sm font-extrabold text-natural-dark flex items-center gap-1 font-serif">
              {currentUser.nickname}
              <span className="text-[9px] px-1.5 py-0.5 bg-natural-olive/15 text-natural-olive rounded font-bold border border-natural-olive/20">
                球友
              </span>
            </h2>
            <p className="text-[10px] text-natural-muted mt-1 font-semibold">联系微信: {currentUser.wechatId}</p>
            <p className="text-[10px] text-natural-muted font-semibold">手机号码: {currentUser.phone}</p>
          </div>
        </div>

      </div>

      {/* Tab Switcher - 我报名的 / 我发布的 */}
      <div className="bg-white border-b border-natural-sand/35 flex shrink-0 select-none text-center">
        <button
          onClick={() => setActiveTab('registered')}
          className={`flex-1 py-3 text-xs font-extrabold relative transition-all ${
            activeTab === 'registered' ? 'text-natural-olive' : 'text-natural-muted hover:text-natural-dark'
          }`}
        >
          我报名的 ({myRegisteredMatches.length})
          {activeTab === 'registered' && (
            <div className="absolute bottom-0 left-1/4 right-1/4 h-1 bg-natural-olive rounded-full" />
          )}
        </button>
        <button
          onClick={() => setActiveTab('published')}
          className={`flex-1 py-3 text-xs font-extrabold relative transition-all ${
            activeTab === 'published' ? 'text-natural-olive' : 'text-natural-muted hover:text-natural-dark'
          }`}
        >
          我发布的 ({myPublishedMatches.length})
          {activeTab === 'published' && (
            <div className="absolute bottom-0 left-1/4 right-1/4 h-1 bg-natural-olive rounded-full" />
          )}
        </button>
      </div>

      {/* List content area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3 scrollbar-thin">
        {activeTab === 'registered' ? (
          /* I registered List */
          myRegisteredMatches.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 px-6 text-center">
              <div className="w-14 h-14 bg-natural-sand/30 text-natural-muted rounded-full flex items-center justify-center mb-3">
                <Calendar className="w-7 h-7" />
              </div>
              <p className="text-xs text-natural-dark font-bold">暂无报名的比赛，去大厅看看吧</p>
              <button
                onClick={() => onNavigateToTab('lobby')}
                className="mt-4 px-4 py-2 bg-natural-olive hover:bg-natural-olive/95 text-natural-bg font-extrabold text-xs rounded-xl shadow-md transition-all"
              >
                探索大厅赛事
              </button>
            </div>
          ) : (
            myRegisteredMatches.map((match) => {
              const matchTime = new Date(match.startTime.replace(' ', 'T'));
              const isEnded = now.getTime() > (matchTime.getTime() + 3 * 60 * 60 * 1000);
              
              return (
                <div 
                  key={match.id}
                  className={`bg-white rounded-2xl p-4 border border-natural-sand/30 shadow-xs hover:shadow-sm transition-all flex flex-col gap-3 relative overflow-hidden ${
                    isEnded ? 'opacity-60' : ''
                  }`}
                >
                  {match.status === MatchStatus.CANCELLED && (
                    <div className="absolute top-2 right-2 bg-natural-terracotta/15 border border-natural-terracotta/25 text-natural-terracotta text-[9px] font-bold px-1.5 py-0.5 rounded-md">
                      组织者已取消
                    </div>
                  )}

                  <div className="flex justify-between items-start gap-2">
                    <span className="px-2 py-0.5 bg-natural-sand/40 border border-natural-sand text-natural-dark rounded text-[9px] font-bold">
                      {match.sportType}
                    </span>
                    <span className="text-[10px] text-natural-muted font-medium">
                      {isEnded ? '已结束' : '即将举行'}
                    </span>
                  </div>

                  <h3 
                    onClick={() => onSelectMatch(match.id)}
                    className="text-xs font-bold text-natural-dark line-clamp-1 hover:text-natural-olive cursor-pointer font-serif"
                  >
                    {match.title}
                  </h3>

                  <div className="space-y-1.5 text-[11px] text-natural-muted">
                    <div className="flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-natural-muted" />
                      <span>{formatMatchDate(match.startTime)}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-natural-muted" />
                      <span className="truncate">{match.locationName}</span>
                    </div>
                    <div className="flex items-center gap-1.5 text-natural-muted">
                      <UserIcon className="w-3.5 h-3.5 text-natural-muted" />
                      <span>组织者: {match.organizerNickname}</span>
                    </div>
                  </div>

                  {/* Actions line */}
                  <div className="flex justify-between items-center border-t border-natural-sand/20 pt-2.5 mt-1">
                    <button
                      onClick={() => onSelectMatch(match.id)}
                      className="text-[10px] text-natural-olive font-extrabold flex items-center gap-0.5"
                    >
                      查看完整详情
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>

                    {!isEnded && match.status !== MatchStatus.CANCELLED && (
                      <button
                        onClick={() => handleCancelRegisterClick(match.id)}
                        className="px-3 py-1 bg-natural-terracotta/10 hover:bg-natural-terracotta/15 text-natural-terracotta border border-natural-terracotta/20 rounded-lg text-[10px] font-bold flex items-center gap-1 transition-all"
                      >
                        <Trash2 className="w-3 h-3" />
                        取消报名
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )
        ) : (
          /* I published List */
          myPublishedMatches.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 px-6 text-center">
              <div className="w-14 h-14 bg-natural-sand/30 text-natural-muted rounded-full flex items-center justify-center mb-3">
                <PlusCircle className="w-7 h-7" />
              </div>
              <p className="text-xs text-natural-muted font-bold">你还没有发布过比赛，快去组织一场吧</p>
              <button
                onClick={() => onNavigateToTab('publish')}
                className="mt-4 px-4 py-2 bg-natural-olive hover:bg-natural-olive/95 text-natural-bg font-extrabold text-xs rounded-xl shadow-md transition-all"
              >
                立即发布球局
              </button>
            </div>
          ) : (
            myPublishedMatches.map((match) => {
              const matchTime = new Date(match.startTime.replace(' ', 'T'));
              const isEnded = now.getTime() > (matchTime.getTime() + 3 * 60 * 60 * 1000);
              const isCancelled = match.status === MatchStatus.CANCELLED;
              
              return (
                <div 
                  key={match.id}
                  className={`bg-white rounded-2xl p-4 border border-natural-sand/30 shadow-xs hover:shadow-sm transition-all flex flex-col gap-3 relative ${
                    isEnded || isCancelled ? 'opacity-65' : ''
                  }`}
                >
                  <div className="flex justify-between items-start gap-2">
                    <span className="px-2 py-0.5 bg-natural-sand/40 border border-natural-sand text-natural-dark rounded text-[9px] font-bold">
                      {match.sportType}
                    </span>
                    
                    {/* Progress indicator or cancellation status */}
                    {isCancelled ? (
                      <span className="text-[10px] px-2 py-0.5 bg-natural-terracotta/10 text-natural-terracotta border border-natural-terracotta/20 font-bold rounded-full">
                        已取消发布
                      </span>
                    ) : isEnded ? (
                      <span className="text-[10px] px-2 py-0.5 bg-natural-sand/40 text-natural-muted font-bold rounded-full border border-natural-sand">
                        已归档结束
                      </span>
                    ) : (
                      <span className="text-[10px] font-extrabold text-natural-olive bg-natural-olive/10 px-2 py-0.5 border border-natural-olive/20 rounded-full flex items-center gap-1">
                        <Users className="w-3 h-3 text-natural-olive" />
                        已招募 {match.currentPlayers} / {match.maxPlayers}人
                      </span>
                    )}
                  </div>

                  <h3 
                    onClick={() => onSelectMatch(match.id)}
                    className="text-xs font-bold text-natural-dark line-clamp-1 hover:text-natural-olive cursor-pointer font-serif"
                  >
                    {match.title}
                  </h3>

                  <div className="space-y-1.5 text-[11px] text-natural-muted">
                    <div className="flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-natural-muted" />
                      <span>{formatMatchDate(match.startTime)}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-natural-muted" />
                      <span className="truncate">{match.locationName}</span>
                    </div>
                  </div>

                  {/* Actions row */}
                  <div className="flex justify-between items-center border-t border-natural-sand/20 pt-2.5 mt-1">
                    <button
                      onClick={() => setViewRosterMatch(match)}
                      className="text-[10px] text-natural-olive font-extrabold flex items-center gap-0.5"
                    >
                      查看报名名单
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>

                    {!isEnded && !isCancelled && (
                      <div className="flex gap-1.5">
                        <button
                          onClick={() => openEditModal(match)}
                          className="px-2.5 py-1 bg-natural-olive/10 hover:bg-natural-olive/15 text-natural-olive border border-natural-olive/25 rounded-lg text-[10px] font-bold flex items-center gap-1 transition-all"
                        >
                          <Edit3 className="w-3 h-3" />
                          编辑
                        </button>
                        <button
                          onClick={() => handleCancelMatchClick(match.id)}
                          className="px-2.5 py-1 bg-natural-terracotta/10 hover:bg-natural-terracotta/15 text-natural-terracotta border border-natural-terracotta/25 rounded-lg text-[10px] font-bold flex items-center gap-1 transition-all"
                        >
                          <X className="w-3 h-3" />
                          取消发布
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })
          )
        )}

        {/* Account settings card with Logout */}
        <div className="bg-white rounded-2xl p-4 border border-natural-sand/30 shadow-xs flex flex-col gap-3 mt-1.5">
          <div className="flex justify-between items-center">
            <span className="text-xs font-bold text-natural-dark font-serif">账号设置</span>
            <span className="text-[10px] text-natural-muted font-medium">开发者:wxq      版本 v1.1.0</span>
          </div>
          <div className="border-t border-natural-sand/15 my-1" />
          <div className="flex gap-2">
            <button
              onClick={onLogout}
              className="w-full py-2.5 bg-rose-50 hover:bg-rose-100/80 active:bg-rose-100 text-rose-600 border border-rose-200/50 rounded-xl text-xs font-extrabold flex items-center justify-center gap-2 transition-all shadow-xs"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                <polyline points="16 17 21 12 16 7" />
                <line x1="21" y1="12" x2="9" y2="12" />
              </svg>
              退出当前账号
            </button>
          </div>
        </div>
      </div>

      {/* Edit Match Overlay Modal drawer */}
      {editingMatch && (
        <>
          {/* Backdrop */}
          <div 
            className="absolute inset-0 bg-natural-dark/65 z-40 transition-opacity"
            onClick={closeEditModal}
          />
          {/* Edit form drawer */}
          <div className="absolute bottom-0 left-0 right-0 bg-white rounded-t-3xl border-t border-natural-sand/35 p-5 z-50 space-y-4 max-h-[90%] overflow-y-auto animate-in slide-in-from-bottom duration-300 scrollbar-thin">
            <div className="flex justify-between items-center border-b border-natural-sand/20 pb-3">
              <span className="text-xs font-bold text-natural-dark flex items-center gap-1">
                <Edit3 className="w-4 h-4 text-natural-olive" />
                编辑赛事属性
              </span>
              <button onClick={closeEditModal} className="p-1 hover:bg-natural-bg rounded-full">
                <X className="w-4 h-4 text-natural-muted" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="space-y-3.5 text-xs text-natural-muted">
              {/* Title */}
              <div className="space-y-1">
                <label className="font-semibold text-natural-dark block">赛事标题</label>
                <input
                  type="text"
                  required
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  className="w-full bg-natural-bg border border-natural-sand/55 rounded-xl px-3 py-2 text-xs text-natural-dark focus:outline-none focus:border-natural-olive"
                />
              </div>

              {/* Min Players Slider */}
              <div className="space-y-1.5">
                <div className="flex justify-between">
                  <span className="font-semibold text-natural-dark">最低成局人数</span>
                  <span className="font-bold text-natural-terracotta">{editMinPlayers}人</span>
                </div>
                <input
                  type="range"
                  min="2"
                  max="20"
                  value={editMinPlayers}
                  onChange={(e) => setEditMinPlayers(parseInt(e.target.value))}
                  className="w-full accent-natural-olive h-1 bg-natural-sand/30 rounded-lg cursor-pointer"
                />
              </div>

              {/* Max Players Slider */}
              <div className="space-y-1.5">
                <div className="flex justify-between">
                  <span className="font-semibold text-natural-dark">最高人数上限</span>
                  <span className="font-bold text-natural-olive">{editMaxPlayers}人</span>
                </div>
                <input
                  type="range"
                  min="2"
                  max="40"
                  value={editMaxPlayers}
                  onChange={(e) => setEditMaxPlayers(parseInt(e.target.value))}
                  className="w-full accent-natural-olive h-1 bg-natural-sand/30 rounded-lg cursor-pointer"
                />
                <div className="text-[10px] text-natural-muted">
                  当前已有 <span className="font-bold text-natural-dark">{editingMatch.currentPlayers}</span> 人报名。设置上限不能低于此人数。
                </div>
              </div>

              {/* Reward description */}
              <div className="space-y-1">
                <label className="font-semibold text-natural-dark block">赛事奖励</label>
                <textarea
                  value={editRewardDesc}
                  onChange={(e) => setEditRewardDesc(e.target.value)}
                  className="w-full bg-natural-bg border border-natural-sand/55 rounded-xl px-3 py-2 text-xs text-natural-dark h-16 resize-none focus:outline-none focus:border-natural-olive"
                />
              </div>

              {/* Extra instructions */}
              <div className="space-y-1">
                <label className="font-semibold text-natural-dark block">补充说明</label>
                <textarea
                  value={editExtraInfo}
                  onChange={(e) => setEditExtraInfo(e.target.value)}
                  className="w-full bg-natural-bg border border-natural-sand/55 rounded-xl px-3 py-2 text-xs text-natural-dark h-16 resize-none focus:outline-none focus:border-natural-olive"
                />
              </div>

              {/* Submit / Cancel buttons */}
              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={closeEditModal}
                  className="flex-1 py-2.5 bg-natural-bg hover:bg-natural-sand/35 text-natural-dark border border-natural-sand font-bold rounded-xl text-xs transition-all"
                >
                  放弃修改
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 bg-natural-olive hover:bg-natural-olive/95 text-natural-bg font-extrabold rounded-xl text-xs transition-all"
                >
                  保存修改并发布
                </button>
              </div>
            </form>
          </div>
        </>
      )}

      {/* View Roster Overlay Drawer */}
      {viewRosterMatch && (() => {
        const activeRegs = registrations.filter(
          (r) => r.matchId === viewRosterMatch.id && r.status === 'active'
        );
        
        const getUserDetails = (userId: string): User => {
          if (userId === currentUser.id) {
            return currentUser;
          }
          const found = users.find(u => u.id === userId) || MOCK_USERS.find(u => u.id === userId);
          if (found) return found;
          return {
            id: userId,
            openid: 'unknown',
            nickname: '未知用户',
            phone: '13800000000',
            avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=120&h=120&q=80',
            wechatId: 'unknown_user',
            gender: '男'
          };
        };

        return (
          <>
            {/* Backdrop */}
            <div 
              className="absolute inset-0 bg-natural-dark/65 z-40 transition-opacity"
              onClick={() => setViewRosterMatch(null)}
            />
            {/* Roster drawer */}
            <div className="absolute bottom-0 left-0 right-0 bg-white rounded-t-3xl border-t border-natural-sand/35 p-5 z-50 space-y-4 max-h-[85%] overflow-y-auto animate-in slide-in-from-bottom duration-300 scrollbar-thin flex flex-col">
              <div className="flex justify-between items-center border-b border-natural-sand/20 pb-3 shrink-0">
                <div className="flex flex-col">
                  <span className="text-xs font-bold text-natural-dark flex items-center gap-1">
                    <Users className="w-4 h-4 text-natural-olive" />
                    报名队员名单 ({activeRegs.length}人)
                  </span>
                  <span className="text-[10px] text-natural-muted mt-0.5 max-w-[280px] truncate">
                    {viewRosterMatch.title}
                  </span>
                </div>
                <button 
                  onClick={() => setViewRosterMatch(null)} 
                  className="p-1 hover:bg-natural-bg rounded-full"
                >
                  <X className="w-4 h-4 text-natural-muted" />
                </button>
              </div>

              {activeRegs.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-12 text-center shrink-0">
                  <Users className="w-10 h-10 text-natural-sand mb-2 stroke-[1.5]" />
                  <p className="text-xs font-bold text-natural-muted">暂无任何队员报名此活动</p>
                  <p className="text-[10px] text-natural-muted/70 mt-1">请继续耐心等待或将活动分享给好友上车</p>
                </div>
              ) : (
                <div className="space-y-3 overflow-y-auto pr-0.5 flex-1 min-h-0">
                  {activeRegs.map((reg, index) => {
                    const participant = getUserDetails(reg.userId);
                    const isSelf = participant.id === currentUser.id;
                    return (
                      <div 
                        key={reg.id} 
                        className="bg-natural-bg border border-natural-sand/35 rounded-2xl p-3 flex items-center justify-between gap-3 hover:border-natural-olive/35 transition-all"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          {/* Index circle */}
                          <span className="text-[10px] font-black text-natural-muted bg-natural-sand/30 w-5 h-5 rounded-full flex items-center justify-center shrink-0">
                            {index + 1}
                          </span>
                          
                          {/* Avatar */}
                          <img 
                            src={participant.avatar} 
                            alt={participant.nickname}
                            className="w-10 h-10 rounded-full border border-natural-sand object-cover shrink-0"
                            referrerPolicy="no-referrer"
                          />

                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="text-xs font-extrabold text-natural-dark truncate max-w-[120px]">
                                {participant.nickname}
                              </span>
                              {participant.gender && (
                                <span className={`text-[9px] font-black px-1.5 py-0.5 rounded-sm shrink-0 leading-none ${
                                  participant.gender === '男' 
                                    ? 'bg-blue-50 text-blue-700 border border-blue-200/50' 
                                    : 'bg-rose-50 text-rose-700 border border-rose-200/50'
                                }`}>
                                  {participant.gender}
                                </span>
                              )}
                              {isSelf && (
                                <span className="text-[8px] font-bold bg-natural-olive/15 text-natural-olive px-1 rounded-sm shrink-0">
                                  你
                                </span>
                              )}
                            </div>
                            <div className="flex flex-col gap-0.5 mt-1 text-[10px] text-natural-muted">
                              {participant.phone && (
                                <div className="flex items-center gap-1">
                                  <Phone className="w-3 h-3 text-natural-muted shrink-0" />
                                  <span>手机: {participant.phone}</span>
                                </div>
                              )}
                              {participant.wechatId && (
                                <div className="flex items-center gap-1">
                                  <MessageSquare className="w-3 h-3 text-natural-muted shrink-0" />
                                  <span>微信: {participant.wechatId}</span>
                                </div>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* Quick Copy WeChat Button */}
                        {participant.wechatId && (
                          <button
                            onClick={() => {
                              navigator.clipboard.writeText(participant.wechatId);
                              setCopiedWechatId(participant.wechatId);
                              showToast(`已复制 ${participant.nickname} 的微信号`, 'success');
                              setTimeout(() => setCopiedWechatId(null), 1500);
                            }}
                            className={`px-2.5 py-1.5 rounded-lg text-[10px] font-extrabold flex items-center gap-1 transition-all shrink-0 ${
                              copiedWechatId === participant.wechatId
                                ? 'bg-natural-olive text-natural-bg'
                                : 'bg-white border border-natural-sand hover:bg-natural-bg text-natural-dark shadow-2xs'
                            }`}
                          >
                            {copiedWechatId === participant.wechatId ? (
                              <>
                                <Check className="w-3 h-3" />
                                已复制
                              </>
                            ) : (
                              <>
                                <Copy className="w-3 h-3" />
                                复制微信
                              </>
                            )}
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              <button
                onClick={() => setViewRosterMatch(null)}
                className="w-full py-3 bg-natural-bg hover:bg-natural-sand/35 text-natural-dark border border-natural-sand text-xs font-bold rounded-2xl transition-all shrink-0 mt-2"
              >
                返回
              </button>
            </div>
          </>
        );
      })()}
    </div>
  );
};
