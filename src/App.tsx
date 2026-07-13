import { useState, useEffect } from 'react';
import { Match, MatchStatus, Registration, User, SportType } from './types';
import { MOCK_USERS } from './data/seedData';
import { calculateDistance } from './utils';
import { WeChatShell } from './components/WeChatShell';
import { MatchLobby } from './components/MatchLobby';
import { MatchDetails } from './components/MatchDetails';
import { MatchPublish } from './components/MatchPublish';
import { MyProfile } from './components/MyProfile';
import { LoginScreen } from './components/LoginScreen';
import { Compass, PlusCircle, User as UserIcon, Loader2 } from 'lucide-react';
import { 
  subscribeToUsers,
  subscribeToMatches, 
  subscribeToRegistrations, 
  addMatchInFirestore, 
  updateMatchInFirestore, 
  addRegistrationInFirestore, 
  updateRegistrationInFirestore, 
  cancelMatchRegistrationsInFirestore, 
  seedDatabaseIfEmpty, 
  resetDatabaseToSeeds 
} from './services/firebaseService';

// Simulated coordinates for Beijing areas
const GPS_COORDINATES = {
  sanlitun: { label: '三里屯工体', lat: 39.9312, lng: 116.4435 },
  olympic: { label: '奥林匹克公园', lat: 40.0156, lng: 116.3854 },
  zhongguancun: { label: '中关村五道口', lat: 39.9832, lng: 116.3156 },
};

export default function App() {
  // 1. State setup
  const [currentUser, setCurrentUser] = useState<User | null>(() => {
    const saved = localStorage.getItem('match_current_user');
    if (saved && saved !== 'null') {
      try {
        return JSON.parse(saved);
      } catch (e) {}
    }
    return null; // Enforce registration / login on entry
  });

  const [users, setUsers] = useState<User[]>([]);
  const [matches, setMatches] = useState<Match[]>([]);
  const [registrations, setRegistrations] = useState<Registration[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Current active navigation tab: 'lobby' | 'publish' | 'profile'
  const [activeTab, setActiveTab] = useState<'lobby' | 'publish' | 'profile'>('lobby');
  
  // Selected match for detailed view
  const [selectedMatchId, setSelectedMatchId] = useState<string | null>(null);

  // GPS state
  const [selectedGps, setSelectedGps] = useState<'sanlitun' | 'olympic' | 'zhongguancun'>('sanlitun');

  // Simulated Time Offset in hours
  const [simulatedTimeOffset, setSimulatedTimeOffset] = useState<number>(() => {
    const saved = localStorage.getItem('match_time_offset');
    return saved ? parseInt(saved, 10) : 0;
  });

  // Toast notifier state
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' | 'info' } | null>(null);

  const showToast = (message: string, type: 'success' | 'error' | 'info' = 'success') => {
    setToast({ message, type });
    setTimeout(() => {
      setToast(null);
    }, 3000);
  };

  // Sync state with LocalStorage for local-only settings
  useEffect(() => {
    if (currentUser) {
      localStorage.setItem('match_current_user', JSON.stringify(currentUser));
    } else {
      localStorage.removeItem('match_current_user');
    }
  }, [currentUser]);

  useEffect(() => {
    localStorage.setItem('match_time_offset', String(simulatedTimeOffset));
  }, [simulatedTimeOffset]);

  // Sync and subscribe to Firebase Firestore
  useEffect(() => {
    let unsubscribeMatches: (() => void) | null = null;
    let unsubscribeRegs: (() => void) | null = null;
    let unsubscribeUsers: (() => void) | null = null;

    async function initFirebase() {
      try {
        // Automatically seed matches and registrations on first boot if Firestore is empty
        // Run with a catch block so it doesn't prevent subscription setup if seeding fails or is blocked
        await seedDatabaseIfEmpty().catch(err => {
          console.warn("Seeding database failed or was skipped:", err);
        });
      } catch (e) {
        console.error("Error during seed check:", e);
      }

      try {
        unsubscribeUsers = subscribeToUsers((loadedUsers) => {
          setUsers(loadedUsers);
        });

        unsubscribeMatches = subscribeToMatches((loadedMatches) => {
          setMatches(loadedMatches);
        });

        unsubscribeRegs = subscribeToRegistrations((loadedRegs) => {
          setRegistrations(loadedRegs);
          setIsLoading(false);
        });
      } catch (err) {
        console.error("Failed to subscribe to Firebase:", err);
        setIsLoading(false);
      }
    }

    initFirebase();

    return () => {
      if (unsubscribeMatches) unsubscribeMatches();
      if (unsubscribeRegs) unsubscribeRegs();
      if (unsubscribeUsers) unsubscribeUsers();
    };
  }, []);


  // 2. Dynamic Distance and Player Count Recalculator
  // Run this whenever coordinates or registrations or time shifts
  const processedMatches = matches.map((match) => {
    // A. Recalculate distance based on active simulated GPS
    const gps = GPS_COORDINATES[selectedGps];
    const dist = calculateDistance(gps.lat, gps.lng, match.locationLat, match.locationLng);
    
    // B. Recalculate active registration headcount
    const activeRegsForMatch = registrations.filter(
      (r) => r.matchId === match.id && r.status === 'active'
    );
    const count = activeRegsForMatch.length;

    // C. Derive status based on simulated current time and capacity
    let derivedStatus = match.status;
    if (derivedStatus !== MatchStatus.CANCELLED) {
      const matchTime = new Date(match.startTime.replace(' ', 'T'));
      const now = new Date();
      now.setHours(now.getHours() + simulatedTimeOffset);

      // 3 hours after start -> Ended
      if (now.getTime() > (matchTime.getTime() + 3 * 60 * 60 * 1000)) {
        derivedStatus = MatchStatus.ENDED;
      } else if (now.getTime() >= matchTime.getTime()) {
        derivedStatus = MatchStatus.ONGOING;
      } else if (count >= match.maxPlayers) {
        derivedStatus = MatchStatus.FULL;
      } else if (count >= match.minPlayers) {
        derivedStatus = MatchStatus.CONFIRMED;
      } else {
        derivedStatus = MatchStatus.RECRUITING;
      }
    }

    return {
      ...match,
      distance: dist,
      currentPlayers: count,
      status: derivedStatus,
    };
  });

  // Reset entire application data back to seed state
  const handleResetData = async () => {
    localStorage.removeItem('match_current_user');
    localStorage.removeItem('match_time_offset');
    
    setIsLoading(true);
    try {
      await resetDatabaseToSeeds();
      setCurrentUser(null);
      setSimulatedTimeOffset(0);
      setSelectedMatchId(null);
      setActiveTab('lobby');
      showToast('数据及登录账号已清空，请重新注册或登录！', 'success');
    } catch (err) {
      console.error("Failed to reset database:", err);
      showToast('重置数据失败，请重试', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  // Switch Operator Profile
  const handleSwitchUser = (userId: string) => {
    const selected = users.find((u) => u.id === userId) || MOCK_USERS.find((u) => u.id === userId);
    if (selected) {
      setCurrentUser(selected);
    }
  };

  // Change simulated GPS coordinates
  const handleChangeGps = (location: 'sanlitun' | 'olympic' | 'zhongguancun') => {
    setSelectedGps(location);
  };

  // Shift Simulated time
  const handleShiftTime = (hours: number) => {
    setSimulatedTimeOffset(hours);
  };

  // Core action: Sign up for match (Participant)
  const handleRegisterMatch = async (matchId: string) => {
    if (!currentUser) {
      showToast('请先登录后再进行报名', 'error');
      return;
    }

    // 1. Verify existence and rules
    const targetMatch = processedMatches.find((m) => m.id === matchId);
    if (!targetMatch) {
      showToast('未找到指定比赛项目', 'error');
      return;
    }

    if (targetMatch.organizerId === currentUser.id) {
      showToast('您是本场赛事的组织者，无需重复报名', 'error');
      return;
    }

    // Check if already registered
    const exists = registrations.some(
      (r) => r.matchId === matchId && r.userId === currentUser.id && r.status === 'active'
    );
    if (exists) {
      showToast('您已成功报名过该场赛事，无须重复操作', 'error');
      return;
    }

    // 2. Validate Match Status
    if (targetMatch.status === MatchStatus.CANCELLED) {
      showToast('该场赛事已被组织者取消，无法报名', 'error');
      return;
    }

    if (targetMatch.status === MatchStatus.ENDED) {
      showToast('该场赛事已归档或已结束，无法报名', 'error');
      return;
    }

    if (targetMatch.status === MatchStatus.ONGOING) {
      showToast('赛事已在进行中，已停止报名', 'error');
      return;
    }

    // 3. Validate Registration Capacity
    if (targetMatch.status === MatchStatus.FULL || targetMatch.currentPlayers >= targetMatch.maxPlayers) {
      showToast('手慢了，该场赛事拼局名额已满', 'error');
      return;
    }

    // Add registration
    const newReg: Registration = {
      id: `reg_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
      matchId,
      userId: currentUser.id,
      status: 'active',
      createdAt: new Date().toISOString(),
    };

    try {
      await addRegistrationInFirestore(newReg);
      showToast('报名成功！已为您锁定拼单名额', 'success');
    } catch (err) {
      console.error("Error signing up for match:", err);
      showToast('报名失败，请重试', 'error');
    }
  };

  // Core action: Cancel registration (Participant)
  const handleCancelRegisterMatch = async (matchId: string) => {
    if (!currentUser) return;
    const activeReg = registrations.find(
      (r) => r.matchId === matchId && r.userId === currentUser.id && r.status === 'active'
    );
    if (activeReg) {
      try {
        await updateRegistrationInFirestore(activeReg.id, 'cancelled');
        showToast('已成功取消该赛事报名', 'success');
      } catch (err) {
        console.error("Error cancelling registration:", err);
        showToast('取消报名失败，请重试', 'error');
      }
    }
  };

  // Core action: Publish Match (Organizer)
  const handlePublishMatch = async (
    matchData: Omit<
      Match,
      | 'id'
      | 'organizerId'
      | 'organizerNickname'
      | 'organizerAvatar'
      | 'currentPlayers'
      | 'status'
      | 'createdAt'
    >
  ) => {
    if (!currentUser) {
      showToast('您尚未登录，无法发布赛事', 'error');
      return 'error';
    }
    // 1. WeChat content security check (msgSecCheck mock)
    const sensitiveWords = ['赌博', '假球', '色情', '代打', '开挂', '发票', '洗钱', '政治', '群殴'];
    const textToCheck = `${matchData.title} ${matchData.rewardDesc} ${matchData.extraInfo}`;
    const containsSensitive = sensitiveWords.some((word) => textToCheck.includes(word));
    
    if (containsSensitive) {
      showToast('【安全合规系统拦截】检测到您发布的内容含有敏感违禁词汇！', 'error');
      return 'sensitive_content';
    }

    // 2. Frequency limit check (Max 3 matches per day per user openid)
    const todayStr = new Date().toDateString();
    const userTodayPublished = matches.filter((m) => {
      const matchDay = new Date(m.createdAt).toDateString();
      return m.organizerId === currentUser.id && matchDay === todayStr;
    });

    if (userTodayPublished.length >= 3) {
      showToast('您今日已达到发布场次上限（每日限3场），请明天再试！', 'error');
      return 'quota_limit';
    }

    // 3. Match overlap warning check
    const matchTime = new Date(matchData.startTime.replace(' ', 'T')).getTime();
    const isOverlapping = matches.some((m) => {
      if (m.organizerId !== currentUser.id || m.status === MatchStatus.CANCELLED) return false;
      const existingTime = new Date(m.startTime.replace(' ', 'T')).getTime();
      // Assume duration 2.5 hours
      const diff = Math.abs(existingTime - matchTime);
      return diff < 2.5 * 60 * 60 * 1000;
    });

    if (isOverlapping) {
      showToast('【提示】您在该时间段已有发布的其他赛事拼单，请妥善安排行程。', 'info');
    }

    // 4. Create Match Object
    const newMatch: Match = {
      ...matchData,
      id: `match_${Date.now()}`,
      organizerId: currentUser.id,
      organizerNickname: currentUser.nickname,
      organizerAvatar: currentUser.avatar,
      currentPlayers: 1, 
      status: MatchStatus.RECRUITING,
      createdAt: new Date().toISOString(),
    };

    try {
      await addMatchInFirestore(newMatch);
      showToast('发布成功！拼局已上架大厅。', 'success');
      return 'success';
    } catch (err) {
      console.error("Error publishing match:", err);
      showToast('发布失败，请重试', 'error');
      return 'error';
    }
  };

  // Core action: Edit Published Match (Organizer)
  const handleEditMatch = async (matchId: string, updatedFields: Partial<Match>) => {
    try {
      await updateMatchInFirestore(matchId, updatedFields);
      showToast('赛事修改成功！', 'success');
      return { success: true };
    } catch (err) {
      console.error("Error editing match:", err);
      showToast('修改失败，请重试', 'error');
      return { success: false, errorMsg: '网络错误，请重试' };
    }
  };

  // Core action: Cancel Published Match (Organizer)
  const handleCancelMatch = async (matchId: string) => {
    try {
      // Set match status to CANCELLED in Firestore
      await updateMatchInFirestore(matchId, { status: MatchStatus.CANCELLED });
      // Mark registrations as cancelled in Firestore
      await cancelMatchRegistrationsInFirestore(matchId, registrations);
      showToast('赛事已被取消且退散', 'success');
    } catch (err) {
      console.error("Error cancelling match:", err);
      showToast('操作失败，请重试', 'error');
    }
  };

  // Select a match to view details
  const handleSelectMatch = (matchId: string) => {
    setSelectedMatchId(matchId);
  };

  const activeMatch = processedMatches.find((m) => m.id === selectedMatchId);
  const isRegisteredInActive = currentUser 
    ? registrations.some((r) => r.matchId === selectedMatchId && r.userId === currentUser.id && r.status === 'active')
    : false;

  return (
    <WeChatShell
      currentUser={currentUser}
      allUsers={users.length > 0 ? users : MOCK_USERS}
      onSwitchUser={handleSwitchUser}
      onResetData={handleResetData}
      gpsLabel={GPS_COORDINATES[selectedGps].label}
      onChangeGps={handleChangeGps}
      toast={toast}
      showToast={showToast}
      simulatedTimeOffset={simulatedTimeOffset}
      onShiftTime={handleShiftTime}
    >
      {/* App Header */}
      <div className="h-14 bg-white border-b border-natural-sand/35 flex items-center justify-between px-5 select-none shrink-0 relative z-30 shadow-xs">
        {/* Left side actions (e.g. Back Button) */}
        <div className="flex items-center z-10 min-w-[40px]">
          {/* Back button if looking at details */}
          {selectedMatchId && (
            <button 
              onClick={() => setSelectedMatchId(null)}
              className="w-8 h-8 rounded-full bg-natural-bg hover:bg-natural-sand/30 flex items-center justify-center text-sm font-bold text-natural-dark transition-colors"
            >
              ←
            </button>
          )}
        </div>

        {/* Absolutely Centered Title */}
        <div className="absolute inset-x-0 top-0 bottom-0 flex items-center justify-center pointer-events-none">
          <span className="text-sm font-black tracking-wider text-natural-dark font-serif pointer-events-auto">
            {selectedMatchId ? '拼局详情' : '体育比赛交友平台'}
          </span>
        </div>

        {/* Right side status indicator */}
        <div className="flex items-center gap-2 z-10 min-w-[40px] justify-end">
          <span className="w-2 h-2 rounded-full bg-[#98A384] animate-pulse" />
          <span className="text-[10px] font-bold text-natural-muted">独立运行</span>
        </div>
      </div>

      {/* Main viewport - Switches screens */}
      <div className="flex-1 flex flex-col min-h-0">
        {isLoading ? (
          <div className="flex-1 flex flex-col items-center justify-center bg-natural-bg text-natural-muted">
            <Loader2 className="w-8 h-8 animate-spin text-natural-olive" />
            <span className="text-xs mt-3 font-semibold">云端数据同步中...</span>
          </div>
        ) : !currentUser ? (
          <LoginScreen
            users={users}
            onLoginSuccess={(user) => {
              setCurrentUser(user);
              setActiveTab('lobby');
              setSelectedMatchId(null);
            }}
            showToast={showToast}
          />
        ) : selectedMatchId && activeMatch ? (
          /* Match Details Screen Overlay */
          <MatchDetails
            match={activeMatch}
            currentUser={currentUser}
            registrations={registrations}
            users={users}
            onBack={() => setSelectedMatchId(null)}
            onRegister={handleRegisterMatch}
            onCancelRegister={handleCancelRegisterMatch}
            isRegistered={isRegisteredInActive}
            onNavigateToMyMatches={() => {
              setSelectedMatchId(null);
              setActiveTab('profile');
            }}
            simulatedTimeOffset={simulatedTimeOffset}
          />
        ) : (
          /* Main Navigation Tabs */
          <>
            {activeTab === 'lobby' && (
              <MatchLobby
                matches={processedMatches}
                onSelectMatch={handleSelectMatch}
                gpsLabel={GPS_COORDINATES[selectedGps].label}
                simulatedTimeOffset={simulatedTimeOffset}
              />
            )}

            {activeTab === 'publish' && (
              <MatchPublish
                currentUser={currentUser}
                onPublish={handlePublishMatch}
                showToast={showToast}
                onNavigateToTab={(tab) => {
                  setActiveTab(tab);
                  setSelectedMatchId(null);
                }}
              />
            )}

            {activeTab === 'profile' && (
              <MyProfile
                currentUser={currentUser}
                matches={processedMatches}
                registrations={registrations}
                users={users}
                onLogout={() => {
                  setCurrentUser(null);
                  showToast('您已成功退出当前账号！', 'info');
                }}
                onCancelRegister={handleCancelRegisterMatch}
                onCancelMatch={handleCancelMatch}
                onEditMatch={handleEditMatch}
                onNavigateToTab={(tab) => {
                  setActiveTab(tab);
                  setSelectedMatchId(null);
                }}
                onSelectMatch={handleSelectMatch}
                showToast={showToast}
                simulatedTimeOffset={simulatedTimeOffset}
              />
            )}
          </>
        )}
      </div>

      {/* Mini Program Footer Bottom Tabbar (Only show if logged in and not in details view) */}
      {currentUser && !selectedMatchId && (
        <div className="h-16 bg-white border-t border-natural-sand/35 flex items-center justify-around select-none shrink-0 pb-2.5 pt-1.5 z-30 animate-in fade-in">
          <button
            onClick={() => {
              setActiveTab('lobby');
              setSelectedMatchId(null);
            }}
            className={`flex flex-col items-center justify-center w-20 transition-all ${
              activeTab === 'lobby' ? 'text-natural-olive scale-102 font-bold' : 'text-natural-muted hover:text-natural-dark'
            }`}
          >
            <Compass className={`w-5 h-5 ${activeTab === 'lobby' ? 'stroke-[2.5]' : 'stroke-[2]'}`} />
            <span className="text-[9px] mt-1">赛事大厅</span>
          </button>

          <button
            onClick={() => {
              setActiveTab('publish');
              setSelectedMatchId(null);
            }}
            className={`flex flex-col items-center justify-center w-20 transition-all ${
              activeTab === 'publish' ? 'text-natural-olive scale-102 font-bold' : 'text-natural-muted hover:text-natural-dark'
            }`}
          >
            <PlusCircle className={`w-5 h-5 ${activeTab === 'publish' ? 'stroke-[2.5]' : 'stroke-[2]'}`} />
            <span className="text-[9px] mt-1">发布拼单</span>
          </button>

          <button
            onClick={() => {
              setActiveTab('profile');
              setSelectedMatchId(null);
            }}
            className={`flex flex-col items-center justify-center w-20 transition-all ${
              activeTab === 'profile' ? 'text-natural-olive scale-102 font-bold' : 'text-natural-muted hover:text-natural-dark'
            }`}
          >
            <UserIcon className={`w-5 h-5 ${activeTab === 'profile' ? 'stroke-[2.5]' : 'stroke-[2]'}`} />
            <span className="text-[9px] mt-1">我的</span>
          </button>
        </div>
      )}
    </WeChatShell>
  );
}
