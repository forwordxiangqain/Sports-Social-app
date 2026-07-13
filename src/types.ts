export enum SportType {
  ALL = '全部',
  BADMINTON = '羽毛球',
  BASKETBALL = '篮球',
  TABLE_TENNIS = '乒乓球',
  FRISBEE = '飞盘',
  FOOTBALL = '足球',
  TENNIS = '网球',
  VOLLEYBALL = '排球',
}

export enum MatchStatus {
  RECRUITING = '报名中',
  CONFIRMED = '已成局',
  FULL = '已满员',
  ONGOING = '进行中',
  ENDED = '已结束',
  CANCELLED = '已取消',
}

export interface User {
  id: string;
  openid: string;
  phone: string;
  nickname: string;
  avatar: string;
  wechatId: string;
  username?: string;
  password?: string;
  gender?: '男' | '女';
}

export interface Match {
  id: string;
  organizerId: string;
  organizerNickname: string;
  organizerAvatar: string;
  title: string;
  sportType: SportType;
  startTime: string; // ISO String or Format: YYYY-MM-DD HH:mm
  locationName: string;
  locationLat: number;
  locationLng: number;
  distance?: number; // In meters or kilometers
  minPlayers: number;
  maxPlayers: number;
  currentPlayers: number;
  status: MatchStatus;
  rewardDesc: string;
  extraInfo: string;
  wechatId: string;
  createdAt: string;
}

export interface Registration {
  id: string;
  matchId: string;
  userId: string;
  status: 'active' | 'cancelled';
  createdAt: string;
}
