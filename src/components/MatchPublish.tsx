import React, { useState } from 'react';
import { SportType, Match, MatchStatus, User } from '../types';
import { Sparkles, MapPin, Calendar, Users, Award, AlertCircle, Info, ChevronRight, HelpCircle } from 'lucide-react';

interface MatchPublishProps {
  currentUser: User;
  onPublish: (matchData: Omit<Match, 'id' | 'organizerId' | 'organizerNickname' | 'organizerAvatar' | 'currentPlayers' | 'status' | 'createdAt'>) => 'success' | 'quota_limit' | 'validation_failed' | 'sensitive_content';
  showToast: (msg: string, type?: 'success' | 'error' | 'info') => void;
  onNavigateToTab: (tab: 'lobby' | 'publish' | 'profile') => void;
}

const PRESET_LOCATIONS = [
  { name: '北京市朝阳区三里屯工人体育馆-羽毛球中心', lat: 39.9312, lng: 116.4435 },
  { name: '奥林匹克森林公园体育园-乒乓球馆', lat: 40.0156, lng: 116.3854 },
  { name: '北京市海淀区中关村五道口篮球公园', lat: 39.9832, lng: 116.3156 },
  { name: '朝阳公园东门大草坪飞盘基地', lat: 39.9356, lng: 116.4823 },
  { name: '北京市丰台体育中心-五人制足球场', lat: 39.8654, lng: 116.2843 },
  { name: '望京SOHO星空网球馆-2号室内场', lat: 39.9953, lng: 116.4812 },
];

export const MatchPublish: React.FC<MatchPublishProps> = ({
  currentUser,
  onPublish,
  showToast,
  onNavigateToTab,
}) => {
  // Form state
  const [title, setTitle] = useState('');
  const [sportType, setSportType] = useState<SportType>(SportType.BADMINTON);
  
  // Date time state: format default to tomorrow at 18:00
  const getTomorrowDateTimeString = () => {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    tomorrow.setHours(18, 0, 0, 0);
    const yyyy = tomorrow.getFullYear();
    const mm = String(tomorrow.getMonth() + 1).padStart(2, '0');
    const dd = String(tomorrow.getDate()).padStart(2, '0');
    const hh = '18';
    const min = '00';
    return `${yyyy}-${mm}-${dd}T${hh}:${min}`;
  };

  const [dateTime, setDateTime] = useState(getTomorrowDateTimeString());
  
  // Custom Location vs Preset Location toggle
  const [usePresetLocation, setUsePresetLocation] = useState(true);
  const [selectedPresetIndex, setSelectedPresetIndex] = useState(0);
  const [customLocationName, setCustomLocationName] = useState('');

  // Player limitations
  const [minPlayers, setMinPlayers] = useState(4);
  const [maxPlayers, setMaxPlayers] = useState(8);

  // Rewards and instructions
  const [rewardDesc, setRewardDesc] = useState('');
  const [extraInfo, setExtraInfo] = useState('');

  // Submit check
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    // 1. Validation checks
    if (!title.trim() || title.length < 4) {
      showToast('赛事名称字数需在 4-30 字符之间', 'error');
      return;
    }

    if (minPlayers < 2) {
      showToast('最低成局人数至少为 2 人', 'error');
      return;
    }

    if (maxPlayers > 50) {
      showToast('本平台暂支持最大人数 50 人以内赛事', 'error');
      return;
    }

    if (minPlayers > maxPlayers) {
      showToast('成局人数线不能大于最大报名人数上限', 'error');
      return;
    }

    // 2. Location selection
    let locName = '';
    let locLat = 39.95;
    let locLng = 116.42;

    if (usePresetLocation) {
      const preset = PRESET_LOCATIONS[selectedPresetIndex];
      locName = preset.name;
      locLat = preset.lat;
      locLng = preset.lng;
    } else {
      if (!customLocationName.trim()) {
        showToast('请输入手工补充的场地名', 'error');
        return;
      }
      locName = customLocationName;
      // Mock coordinates around central Beijing
      locLat = 39.90 + Math.random() * 0.1;
      locLng = 116.35 + Math.random() * 0.1;
    }

    // 3. Format Date Time to "YYYY-MM-DD HH:mm"
    const formattedTime = dateTime.replace('T', ' ');

    // 4. Submit to parent
    const result = onPublish({
      title,
      sportType,
      startTime: formattedTime,
      locationName: locName,
      locationLat: locLat,
      locationLng: locLng,
      minPlayers,
      maxPlayers,
      rewardDesc,
      extraInfo,
      wechatId: currentUser.wechatId,
    });

    if (result === 'success') {
      // Clear form
      setTitle('');
      setRewardDesc('');
      setExtraInfo('');
      setCustomLocationName('');
      
      // Redirect to Lobby
      onNavigateToTab('lobby');
    }
  };

  return (
    <div className="flex-1 flex flex-col min-h-0 bg-natural-bg">
      {/* Header */}
      <div className="h-12 bg-white border-b border-natural-sand/35 px-4 flex items-center justify-between shrink-0 select-none">
        <div className="w-10" />
        <span className="text-xs font-bold text-natural-dark font-serif">发布赛事拼单</span>
        <div className="w-10" />
      </div>

      {/* Main Form container */}
      <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-4 space-y-4 pb-20 scrollbar-thin">
        {/* Banner info */}
        <div className="p-3 bg-natural-olive/10 rounded-xl border border-natural-olive/20 text-[11px] text-natural-olive leading-normal space-y-1">
          <p className="font-bold flex items-center gap-1">
            <Info className="w-3.5 h-3.5 text-natural-olive" />
            快速凑齐人手，轻松组局！
          </p>
          <p>
            请按实填写，发布后会自动计入您的每日发布上限额（同一个微信用户每天上限 3 场），以防止垃圾垃圾信息侵扰。
          </p>
        </div>

        {/* Section 1: Core Details */}
        <div className="bg-white rounded-2xl p-4 border border-natural-sand/30 shadow-xs space-y-3">
          <h3 className="text-xs font-bold text-natural-dark border-b border-natural-sand/20 pb-2">1. 基础拼局信息</h3>

          {/* Title */}
          <div className="space-y-1">
            <label className="text-xs font-semibold text-natural-dark block">赛事标题 <span className="text-natural-terracotta">*</span></label>
            <input
              type="text"
              required
              placeholder="如：【周六下午羽球】三里屯5号场中级男双拼单"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full bg-natural-bg border border-natural-sand/55 rounded-xl px-3 py-2 text-xs text-natural-dark focus:outline-none focus:border-natural-olive focus:bg-white focus:ring-2 focus:ring-natural-olive/15 transition-all"
            />
            <p className="text-[10px] text-natural-muted">4 - 30 个字。接入微信文本安全合规系统（防暴、防赌）。</p>
          </div>

          {/* Sport Selector */}
          <div className="space-y-1">
            <label className="text-xs font-semibold text-natural-dark block">运动项目分类 <span className="text-natural-terracotta">*</span></label>
            <div className="grid grid-cols-4 gap-1.5 pt-1">
              {Object.values(SportType)
                .filter(s => s !== SportType.ALL)
                .map((sport) => {
                  const isActive = sportType === sport;
                  return (
                    <button
                      key={sport}
                      type="button"
                      onClick={() => setSportType(sport)}
                      className={`py-2 rounded-lg text-xs font-semibold border transition-all text-center ${
                        isActive
                          ? 'bg-natural-olive text-natural-bg border-natural-olive font-bold'
                          : 'bg-natural-bg hover:bg-natural-sand/25 text-natural-muted border-natural-sand'
                      }`}
                    >
                      {sport}
                    </button>
                  );
                })}
            </div>
          </div>

          {/* Date Time picker */}
          <div className="space-y-1">
            <label className="text-xs font-semibold text-natural-dark block">比赛开始时间 <span className="text-natural-terracotta">*</span></label>
            <div className="relative">
              <input
                type="datetime-local"
                required
                value={dateTime}
                onChange={(e) => setDateTime(e.target.value)}
                className="w-full bg-natural-bg border border-natural-sand/55 rounded-xl px-3 py-2 text-xs text-natural-dark focus:outline-none focus:border-natural-olive focus:bg-white focus:ring-2 focus:ring-natural-olive/15 transition-all"
              />
            </div>
            <p className="text-[10px] text-natural-muted">时间必须早于当前时间且至少提前 2 小时。</p>
          </div>
        </div>

        {/* Section 2: Location and Map */}
        <div className="bg-white rounded-2xl p-4 border border-natural-sand/30 shadow-xs space-y-3">
          <div className="flex justify-between items-center border-b border-natural-sand/20 pb-2">
            <h3 className="text-xs font-bold text-natural-dark">2. 比赛场地定位</h3>
            
            {/* Toggle Location type */}
            <div className="flex bg-natural-bg border border-natural-sand/35 p-0.5 rounded-lg text-[10px]">
              <button
                type="button"
                onClick={() => setUsePresetLocation(true)}
                className={`px-2 py-1 rounded-md font-semibold transition-all ${
                  usePresetLocation ? 'bg-white text-natural-dark shadow-xs border border-natural-sand/20' : 'text-natural-muted'
                }`}
              >
                内置知名体育馆
              </button>
              <button
                type="button"
                onClick={() => setUsePresetLocation(false)}
                className={`px-2 py-1 rounded-md font-semibold transition-all ${
                  !usePresetLocation ? 'bg-white text-natural-dark shadow-xs border border-natural-sand/20' : 'text-natural-muted'
                }`}
              >
                手动录入地址
              </button>
            </div>
          </div>

          {usePresetLocation ? (
            /* Preset Arena Dropdown list */
            <div className="space-y-2">
              <label className="text-xs font-semibold text-natural-dark block">选择运动中心 <span className="text-natural-terracotta">*</span></label>
              <div className="space-y-1.5 max-h-40 overflow-y-auto border border-natural-sand/25 p-1 rounded-xl bg-natural-bg">
                {PRESET_LOCATIONS.map((loc, idx) => (
                  <button
                    key={loc.name}
                    type="button"
                    onClick={() => setSelectedPresetIndex(idx)}
                    className={`w-full text-left p-2.5 rounded-lg text-xs flex items-center gap-2 border transition-all ${
                      selectedPresetIndex === idx
                        ? 'bg-white border-natural-olive text-natural-olive font-bold shadow-xs'
                        : 'border-transparent text-natural-dark hover:bg-natural-sand/15'
                    }`}
                  >
                    <MapPin className={`w-3.5 h-3.5 shrink-0 ${selectedPresetIndex === idx ? 'text-natural-olive' : 'text-natural-muted'}`} />
                    <span className="truncate">{loc.name}</span>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            /* Custom text input */
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-natural-dark block">手工输入场地详细地址 <span className="text-natural-terracotta">*</span></label>
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="示例：北京市海淀区中关村南大街1号理工体育馆"
                  value={customLocationName}
                  onChange={(e) => setCustomLocationName(e.target.value)}
                  className="flex-1 bg-natural-bg border border-natural-sand/55 rounded-xl px-3 py-2 text-xs text-natural-dark focus:outline-none focus:border-natural-olive focus:bg-white focus:ring-2 focus:ring-natural-olive/15 transition-all"
                />
              </div>
              <p className="text-[10px] text-natural-muted">腾讯位置地图 API 会在后台抓取此关键词生成对应的经纬度数据。</p>
            </div>
          )}
        </div>

        {/* Section 3: Player Count Limits */}
        <div className="bg-white rounded-2xl p-4 border border-natural-sand/30 shadow-xs space-y-4">
          <h3 className="text-xs font-bold text-natural-dark border-b border-natural-sand/20 pb-2">3. 报名及人数限制</h3>

          {/* Min players slider */}
          <div className="space-y-1.5">
            <div className="flex justify-between text-xs">
              <span className="font-semibold text-natural-dark">最低成局人数 (低于该人数解散)</span>
              <span className="font-bold text-natural-terracotta">{minPlayers} 人</span>
            </div>
            <input
              type="range"
              min="2"
              max="20"
              value={minPlayers}
              onChange={(e) => setMinPlayers(parseInt(e.target.value))}
              className="w-full accent-natural-olive h-1 bg-natural-sand/30 rounded-lg cursor-pointer"
            />
            <p className="text-[10px] text-natural-muted leading-relaxed">
              活动时间到期后，报名人数如若低于此设定值，将判定为【成局失败】。
            </p>
          </div>

          {/* Max players slider */}
          <div className="space-y-1.5 pt-1">
            <div className="flex justify-between text-xs">
              <span className="font-semibold text-natural-dark">最高报名上限 (满员即封盘)</span>
              <span className="font-bold text-natural-olive">{maxPlayers} 人</span>
            </div>
            <input
              type="range"
              min="2"
              max="40"
              value={maxPlayers}
              onChange={(e) => setMaxPlayers(parseInt(e.target.value))}
              className="w-full accent-natural-olive h-1 bg-natural-sand/30 rounded-lg cursor-pointer"
            />
            <p className="text-[10px] text-natural-muted leading-relaxed">
              满员后赛事大厅卡片将自动变更为【已满员】，并封锁立即报名入口。
            </p>
          </div>

          {/* Error visual checks */}
          {minPlayers > maxPlayers && (
            <div className="p-2.5 bg-natural-terracotta/10 text-natural-dark text-[10px] rounded-lg border border-natural-terracotta/25 flex items-center gap-1.5">
              <AlertCircle className="w-3.5 h-3.5 text-natural-terracotta shrink-0" />
              <span><b>警告：</b>成局人数线不得大于最大人数上限，请调整。</span>
            </div>
          )}
        </div>

        {/* Section 4: Rewards and Additional Notes */}
        <div className="bg-white rounded-2xl p-4 border border-natural-sand/30 shadow-xs space-y-4">
          <h3 className="text-xs font-bold text-natural-dark border-b border-natural-sand/20 pb-2">4. 拼局奖励与说明 (可选)</h3>

          {/* Reward Field */}
          <div className="space-y-1">
            <div className="flex items-center gap-1">
              <Award className="w-4 h-4 text-natural-terracotta" />
              <label className="text-xs font-semibold text-natural-dark">赛事获胜实物奖励</label>
            </div>
            <textarea
              placeholder="例如：提供红双喜三星级高水平比赛用乒乓球1盒，胜利队伍成员平分（实物奖励由组织者线下发放）。"
              value={rewardDesc}
              onChange={(e) => setRewardDesc(e.target.value)}
              maxLength={200}
              className="w-full bg-natural-bg border border-natural-sand/55 rounded-xl px-3 py-2 text-xs text-natural-dark focus:outline-none focus:border-natural-olive focus:bg-white focus:ring-2 focus:ring-natural-olive/15 transition-all h-20 resize-none"
            />
            <p className="text-[10px] text-natural-muted">200字以内。说明：所有赛事奖励必须由组织者于比赛现场线下发放！</p>
          </div>

          {/* Regular instructions details */}
          <div className="space-y-1">
            <label className="text-xs font-semibold text-natural-dark block">补充规则 / 费用 / 水平要求</label>
            <textarea
              placeholder="例如：要求2年以上羽毛球经历，自带专业球拍，谢绝暴暴力扣杀等容易伤人动作。费用包含空调费、淋浴费、矿泉水费等，实行AA分摊制。"
              value={extraInfo}
              onChange={(e) => setExtraInfo(e.target.value)}
              maxLength={500}
              className="w-full bg-natural-bg border border-natural-sand/55 rounded-xl px-3 py-2 text-xs text-natural-dark focus:outline-none focus:border-natural-olive focus:bg-white focus:ring-2 focus:ring-natural-olive/15 transition-all h-24 resize-none"
            />
            <p className="text-[10px] text-natural-muted">500字以内。可以让大家充分了解并愉快参赛。</p>
          </div>
        </div>

        {/* Submit button */}
        <button
          type="submit"
          className="w-full py-3 bg-natural-olive hover:bg-natural-olive/95 text-natural-bg text-xs font-extrabold rounded-2xl shadow-lg transition-all"
        >
          确认提交发布
        </button>
      </form>
    </div>
  );
};
