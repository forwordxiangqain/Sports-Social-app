import React, { useState } from 'react';
import { Match, SportType, MatchStatus } from '../types';
import { formatMatchDate, getMatchDayCategory } from '../utils';
import { 
  Search, 
  MapPin, 
  Calendar, 
  ChevronDown, 
  Users, 
  Sparkles, 
  Filter,
  Volume2,
  MapPinOff
} from 'lucide-react';

interface MatchLobbyProps {
  matches: Match[];
  onSelectMatch: (matchId: string) => void;
  gpsLabel: string;
  simulatedTimeOffset: number;
}

export const MatchLobby: React.FC<MatchLobbyProps> = ({
  matches,
  onSelectMatch,
  gpsLabel,
  simulatedTimeOffset,
}) => {
  // Sports filter
  const [selectedSport, setSelectedSport] = useState<SportType>(SportType.ALL);
  
  // Date filter shortcut: 'today' | 'tomorrow' | 'weekend' | '7days' | 'all'
  // Default to 'all' to show rich list by default, but let users select easily, matching PRD options
  const [dateFilter, setDateFilter] = useState<string>('all');
  
  // Distance filter dropdown: '3km' | '5km' | '10km' | 'all'
  const [distanceFilter, setDistanceFilter] = useState<string>('all');
  
  // Only show short-staffed
  const [onlyShortStaffed, setOnlyShortStaffed] = useState<boolean>(false);
  
  // Search query
  const [searchQuery, setSearchQuery] = useState<string>('');

  const [isDistanceOpen, setIsDistanceOpen] = useState(false);
  const [isDateOpen, setIsDateOpen] = useState(false);

  // Sports list for horizontal scroll
  const sportsList = Object.values(SportType);

  // Date category label Chinese mapper
  const dateLabels: Record<string, string> = {
    all: '全部时间',
    today: '今天',
    tomorrow: '明天',
    weekend: '本周末',
    '7days': '近 7 天'
  };

  // Distance category label Chinese mapper
  const distanceLabels: Record<string, string> = {
    all: '全城',
    '3km': '附近 3km',
    '5km': '附近 5km',
    '10km': '附近 10km'
  };

  // Current simulated time
  const getSimulatedNow = () => {
    const now = new Date();
    now.setHours(now.getHours() + simulatedTimeOffset);
    return now;
  };

  // Filter & Sort matches
  const filteredMatches = matches
    .filter((match) => {
      // 1. Sport filter
      if (selectedSport !== SportType.ALL && match.sportType !== selectedSport) {
        return false;
      }

      // 2. Search query filter
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase();
        const titleMatch = match.title.toLowerCase().includes(query);
        const locMatch = match.locationName.toLowerCase().includes(query);
        if (!titleMatch && !locMatch) return false;
      }

      // 3. Match Status based on Simulated Time
      // Check if match already started/ended based on simulated time
      const matchTime = new Date(match.startTime.replace(' ', 'T'));
      const now = getSimulatedNow();
      
      // Let's filter out cancelled matches or let them appear at the bottom.
      // Usually cancelled matches are not shown in lobby, or shown differently. Let's hide cancelled matches in lobby.
      if (match.status === MatchStatus.CANCELLED) {
        return false;
      }

      // Filter matches that already ended (e.g., started more than 3 hours ago)
      const isEnded = now.getTime() > (matchTime.getTime() + 3 * 60 * 60 * 1000);
      if (isEnded) return false;

      // 4. Date filter
      if (dateFilter !== 'all') {
        const cat = getMatchDayCategory(match.startTime);
        if (dateFilter === 'today' && cat !== 'today') return false;
        if (dateFilter === 'tomorrow' && cat !== 'tomorrow') return false;
        if (dateFilter === 'weekend' && cat !== 'weekend') return false;
        if (dateFilter === '7days' && cat !== 'today' && cat !== 'tomorrow' && cat !== 'weekend' && cat !== '7days') return false;
      }

      // 5. Distance filter
      if (distanceFilter !== 'all' && match.distance !== undefined) {
        const limit = distanceFilter === '3km' ? 3 : distanceFilter === '5km' ? 5 : 10;
        if (match.distance > limit) return false;
      }

      // 6. Status filter: "Only show short-staffed" (当前人数 < 最小成局人数)
      if (onlyShortStaffed) {
        const isShortStaffed = match.currentPlayers < match.minPlayers;
        if (!isShortStaffed) return false;
      }

      return true;
    })
    .sort((a, b) => {
      // Sort ascending by match start time (nearest first)
      const timeA = new Date(a.startTime.replace(' ', 'T')).getTime();
      const timeB = new Date(b.startTime.replace(' ', 'T')).getTime();
      return timeA - timeB;
    });

  // Render status tag visually according to PRD
  const renderStatusTag = (match: Match) => {
    // Determine dynamic state first
    const matchTime = new Date(match.startTime.replace(' ', 'T'));
    const now = getSimulatedNow();
    
    // Check if ongoing (time is current)
    if (now.getTime() >= matchTime.getTime() && now.getTime() < matchTime.getTime() + 3 * 60 * 60 * 1000) {
      return (
        <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-natural-terracotta/15 text-natural-terracotta border border-natural-terracotta/25 flex items-center gap-1">
          <span className="w-1.5 h-1.5 rounded-full bg-natural-terracotta animate-pulse" />
          进行中
        </span>
      );
    }

    if (match.currentPlayers === match.maxPlayers) {
      return (
        <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-natural-sand/30 text-natural-muted border border-natural-sand/50">
          已满员
        </span>
      );
    }

    if (match.currentPlayers >= match.minPlayers) {
      return (
        <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-natural-olive/15 text-natural-olive border border-natural-olive/25 flex items-center gap-1">
          <span className="w-1.5 h-1.5 rounded-full bg-natural-olive" />
          已成局，可上车
        </span>
      );
    }

    const missing = match.minPlayers - match.currentPlayers;
    return (
      <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-natural-terracotta/10 text-natural-terracotta border border-natural-terracotta/20 flex items-center gap-1">
        <span className="w-1.5 h-1.5 rounded-full bg-natural-terracotta animate-ping" />
        还差 {missing} 人成局
      </span>
    );
  };

  // Get sport color theme for cards
  const getSportColor = (sport: SportType) => {
    switch (sport) {
      case SportType.BADMINTON: return { bg: 'bg-natural-olive/15 text-natural-olive border-natural-olive/20', dot: 'bg-natural-olive' };
      case SportType.BASKETBALL: return { bg: 'bg-natural-terracotta/15 text-natural-terracotta border-natural-terracotta/20', dot: 'bg-natural-terracotta' };
      case SportType.TABLE_TENNIS: return { bg: 'bg-[#B56D4D]/10 text-[#B56D4D] border-[#B56D4D]/25', dot: 'bg-[#B56D4D]' };
      case SportType.FRISBEE: return { bg: 'bg-[#5A5A40]/10 text-[#5A5A40] border-[#5A5A40]/25', dot: 'bg-[#5A5A40]' };
      case SportType.FOOTBALL: return { bg: 'bg-natural-olive/10 text-natural-olive border-natural-olive/20', dot: 'bg-natural-olive' };
      case SportType.TENNIS: return { bg: 'bg-natural-terracotta/10 text-natural-terracotta border-natural-terracotta/20', dot: 'bg-natural-terracotta' };
      default: return { bg: 'bg-natural-sand/20 text-natural-dark border-natural-sand/40', dot: 'bg-natural-muted' };
    }
  };

  return (
    <div className="flex-1 flex flex-col min-h-0 bg-natural-bg">
      {/* Search Bar Container */}
      <div className="px-4 py-2.5 bg-white border-b border-natural-sand/35 flex flex-col gap-2 shrink-0">
        <div className="flex items-center gap-2 bg-natural-bg px-3 py-1.5 rounded-xl border border-natural-sand focus-within:border-natural-olive focus-within:bg-white focus-within:ring-2 focus-within:ring-natural-olive/10 transition-all">
          <Search className="w-4 h-4 text-natural-muted shrink-0" />
          <input
            type="text"
            placeholder="搜索赛事名称、场馆地点..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full text-xs bg-transparent focus:outline-none text-natural-dark"
          />
          {searchQuery && (
            <button 
              onClick={() => setSearchQuery('')}
              className="text-[10px] bg-natural-sand hover:bg-natural-muted text-natural-dark rounded-full p-0.5 w-4 h-4 flex items-center justify-center font-bold"
            >
              ×
            </button>
          )}
        </div>

        {/* Informational Banner */}
        <div className="flex items-center gap-2 px-2 py-1.5 bg-natural-olive/10 rounded-lg text-[10px] text-natural-dark border border-natural-olive/20">
          <Volume2 className="w-3.5 h-3.5 text-natural-olive shrink-0" />
          <span className="truncate">所有赛事奖品均为实物，由组织者在比赛现场发放。</span>
        </div>
      </div>

      {/* Horizontal Scroll Sports Tags - Tab 1 */}
      <div className="bg-white border-b border-natural-sand/35 shrink-0 select-none">
        <div className="flex overflow-x-auto py-2.5 px-4 gap-2 scrollbar-none">
          {sportsList.map((sport) => {
            const isSelected = selectedSport === sport;
            return (
              <button
                key={sport}
                onClick={() => setSelectedSport(sport)}
                className={`px-4 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all duration-200 ${
                  isSelected
                    ? 'bg-natural-olive text-natural-bg shadow-sm font-bold scale-102'
                    : 'bg-natural-bg hover:bg-natural-sand/55 text-natural-muted'
                }`}
              >
                {sport}
              </button>
            );
          })}
        </div>
      </div>

      {/* Dynamic Filter Row (Distance, Date, and Under-staffed Switch) */}
      <div className="bg-white border-b border-natural-sand/35 px-4 py-2 flex items-center justify-between gap-2 shrink-0 text-xs relative z-20">
        <div className="flex items-center gap-3">
          {/* Distance Dropdown Selector */}
          <div className="relative">
            <button
              onClick={() => {
                setIsDistanceOpen(!isDistanceOpen);
                setIsDateOpen(false);
              }}
              className="flex items-center gap-1 py-1.5 px-2 bg-natural-bg hover:bg-natural-sand/30 border border-natural-sand rounded-lg font-medium text-natural-dark transition-all"
            >
              <span>{distanceLabels[distanceFilter]}</span>
              <ChevronDown className="w-3.5 h-3.5 text-natural-muted" />
            </button>

            {isDistanceOpen && (
              <>
                <div className="fixed inset-0 z-30" onClick={() => setIsDistanceOpen(false)} />
                <div className="absolute left-0 mt-1 w-32 bg-white border border-natural-sand shadow-xl rounded-xl py-1 z-40 animate-in fade-in slide-in-from-top-1">
                  {Object.entries(distanceLabels).map(([key, value]) => (
                    <button
                      key={key}
                      onClick={() => {
                        setDistanceFilter(key);
                        setIsDistanceOpen(false);
                      }}
                      className={`w-full text-left px-3.5 py-2 text-xs hover:bg-natural-bg flex justify-between items-center ${
                        distanceFilter === key ? 'text-natural-olive font-extrabold bg-natural-olive/10' : 'text-natural-dark'
                      }`}
                    >
                      <span>{value}</span>
                      {distanceFilter === key && <span className="w-1.5 h-1.5 bg-natural-olive rounded-full" />}
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>

          {/* Date Dropdown Selector */}
          <div className="relative">
            <button
              onClick={() => {
                setIsDateOpen(!isDateOpen);
                setIsDistanceOpen(false);
              }}
              className="flex items-center gap-1 py-1.5 px-2 bg-natural-bg hover:bg-natural-sand/30 border border-natural-sand rounded-lg font-medium text-natural-dark transition-all"
            >
              <span>{dateLabels[dateFilter]}</span>
              <ChevronDown className="w-3.5 h-3.5 text-natural-muted" />
            </button>

            {isDateOpen && (
              <>
                <div className="fixed inset-0 z-30" onClick={() => setIsDateOpen(false)} />
                <div className="absolute left-0 mt-1 w-32 bg-white border border-natural-sand shadow-xl rounded-xl py-1 z-40 animate-in fade-in slide-in-from-top-1">
                  {Object.entries(dateLabels).map(([key, value]) => (
                    <button
                      key={key}
                      onClick={() => {
                        setDateFilter(key);
                        setIsDateOpen(false);
                      }}
                      className={`w-full text-left px-3.5 py-2 text-xs hover:bg-natural-bg flex justify-between items-center ${
                        dateFilter === key ? 'text-natural-olive font-extrabold bg-natural-olive/10' : 'text-natural-dark'
                      }`}
                    >
                      <span>{value}</span>
                      {dateFilter === key && <span className="w-1.5 h-1.5 bg-natural-olive rounded-full" />}
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>

        {/* Only show under-staffed toggle (仅看缺人) */}
        <label className="flex items-center gap-1.5 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={onlyShortStaffed}
            onChange={(e) => setOnlyShortStaffed(e.target.checked)}
            className="w-4.5 h-4.5 text-natural-olive border-natural-sand rounded focus:ring-natural-olive focus:ring-2 accent-natural-olive"
          />
          <span className="text-xs font-semibold text-natural-muted">仅看缺人比赛</span>
        </label>
      </div>

      {/* Matches List Container */}
      <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3 scrollbar-thin">
        {/* Distance calibration note */}
        {distanceFilter !== 'all' && (
          <div className="text-[11px] text-natural-muted bg-natural-sand/35 rounded-lg p-2 flex items-center gap-1.5 border border-natural-sand/20">
            <MapPin className="w-3.5 h-3.5 text-natural-terracotta" />
            <span>已开启GPS距离测算：正在筛选当前定位<b>【{gpsLabel}】</b>半径 {distanceFilter === '3km' ? '3' : distanceFilter === '5km' ? '5' : '10'}km 内的比赛。</span>
          </div>
        )}

        {filteredMatches.length === 0 ? (
          /* Empty state */
          <div className="flex flex-col items-center justify-center py-20 px-6 text-center">
            <div className="w-16 h-16 bg-natural-sand/40 text-natural-muted rounded-full flex items-center justify-center mb-4">
              <Filter className="w-8 h-8" />
            </div>
            <h4 className="text-sm font-bold text-natural-dark font-serif">暂无符合条件的比赛</h4>
            <p className="text-xs text-natural-muted mt-1 max-w-[240px]">
              换个检索词、运动分类或日期试试吧。
            </p>
            {(selectedSport !== SportType.ALL || dateFilter !== 'all' || distanceFilter !== 'all' || onlyShortStaffed || searchQuery) && (
              <button
                onClick={() => {
                  setSelectedSport(SportType.ALL);
                  setDateFilter('all');
                  setDistanceFilter('all');
                  setOnlyShortStaffed(false);
                  setSearchQuery('');
                }}
                className="mt-4 px-4 py-2 bg-natural-olive hover:bg-natural-olive/90 text-natural-bg font-bold text-xs rounded-xl shadow-md transition-all"
              >
                清空筛选条件
              </button>
            )}
          </div>
        ) : (
          /* Card list */
          filteredMatches.map((match) => {
            const isFull = match.currentPlayers === match.maxPlayers;
            const colors = getSportColor(match.sportType);
            
            return (
              <div
                key={match.id}
                onClick={() => onSelectMatch(match.id)}
                className={`bg-white rounded-2xl p-4 border border-natural-sand/30 hover:border-natural-sand/75 shadow-xs hover:shadow-md transition-all duration-200 flex flex-col justify-between gap-3 cursor-pointer ${
                  isFull ? 'opacity-70' : ''
                }`}
              >
                {/* Header line */}
                <div className="flex justify-between items-start gap-2">
                  <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold border ${colors.bg}`}>
                    {match.sportType}
                  </span>
                  {renderStatusTag(match)}
                </div>

                {/* Match Title */}
                <h3 className="text-sm font-bold text-natural-dark line-clamp-2 leading-snug">
                  {match.title}
                </h3>

                {/* Details list */}
                <div className="space-y-1.5 text-xs text-natural-dark/80 border-t border-natural-sand/20 pt-2.5">
                  {/* Time */}
                  <div className="flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-natural-muted shrink-0" />
                    <span>{formatMatchDate(match.startTime)}</span>
                  </div>

                  {/* Location & Distance */}
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <MapPin className="w-3.5 h-3.5 text-natural-muted shrink-0" />
                      <span className="truncate">{match.locationName}</span>
                    </div>
                    {match.distance !== undefined && (
                      <span className="text-[10px] font-bold bg-natural-sand/40 px-1.5 py-0.5 rounded-md text-natural-dark shrink-0">
                        {match.distance.toFixed(1)}km
                      </span>
                    )}
                  </div>

                  {/* Player capacity progress bar */}
                  <div className="pt-1">
                    <div className="flex justify-between items-center text-[10px] text-natural-muted mb-1">
                      <div className="flex items-center gap-1">
                        <Users className="w-3 h-3 text-natural-muted" />
                        <span>已招募 {match.currentPlayers} / {match.maxPlayers}人</span>
                      </div>
                      <span>成局线: {match.minPlayers}人</span>
                    </div>
                    {/* Visual Bar */}
                    <div className="w-full h-1.5 bg-natural-sand/30 rounded-full overflow-hidden relative">
                      {/* Min players mark */}
                      <div 
                        className="absolute top-0 bottom-0 w-0.5 bg-natural-terracotta z-10" 
                        style={{ left: `${(match.minPlayers / match.maxPlayers) * 100}%` }}
                        title="成局人数线"
                      />
                      <div 
                        className={`h-full rounded-full transition-all duration-500 ${
                          match.currentPlayers === match.maxPlayers
                            ? 'bg-natural-muted'
                            : match.currentPlayers >= match.minPlayers
                            ? 'bg-natural-olive'
                            : 'bg-natural-terracotta'
                        }`}
                        style={{ width: `${(match.currentPlayers / match.maxPlayers) * 100}%` }}
                      />
                    </div>
                  </div>
                </div>

                {/* Small footer: rewards & organizer */}
                <div className="flex justify-between items-center pt-2 border-t border-natural-sand/20">
                  <div className="flex items-center gap-1.5">
                    <img 
                      src={match.organizerAvatar} 
                      alt={match.organizerNickname} 
                      className="w-5 h-5 rounded-full object-cover border border-natural-sand/60" 
                      referrerPolicy="no-referrer"
                    />
                    <span className="text-[10px] text-natural-muted truncate max-w-[80px]">
                      {match.organizerNickname}
                    </span>
                  </div>

                  {match.rewardDesc && (
                    <div className="flex items-center gap-1 text-[10px] text-natural-terracotta font-medium max-w-[180px] bg-natural-terracotta/10 px-2 py-0.5 rounded-md border border-natural-terracotta/20">
                      <Sparkles className="w-3 h-3 text-natural-terracotta shrink-0" />
                      <span className="truncate">{match.rewardDesc}</span>
                    </div>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
