import { SportType, MatchStatus, User, Match } from '../types';

export const MOCK_USERS: User[] = [
  {
    id: 'user_1',
    openid: 'wx_openid_xiaoming',
    phone: '13812345678',
    nickname: '羽球狂人小明',
    avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=120&h=120&q=80',
    wechatId: 'xiaoming_badminton',
    username: 'xiaoming',
    password: '123',
    gender: '男',
  },
  {
    id: 'user_2',
    openid: 'wx_openid_laozhang',
    phone: '13987654321',
    nickname: '老张篮球训练营',
    avatar: 'https://images.unsplash.com/photo-1570295999919-56ceb5ecca61?auto=format&fit=crop&w=120&h=120&q=80',
    wechatId: 'laozhang_ball',
    username: 'laozhang',
    password: '123',
    gender: '男',
  },
  {
    id: 'user_3',
    openid: 'wx_openid_xiaohong',
    phone: '13566778899',
    nickname: '乒乓甜心小红',
    avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=120&h=120&q=80',
    wechatId: 'xiaohong_pingpong',
    username: 'xiaohong',
    password: '123',
    gender: '女',
  },
  {
    id: 'user_4',
    openid: 'wx_openid_ahg',
    phone: '13611223344',
    nickname: '飞盘猎人阿亮',
    avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=120&h=120&q=80',
    wechatId: 'aliang_frisbee',
    username: 'aliang',
    password: '123',
    gender: '男',
  }
];

// Helper to get formatted dates relative to today
const getRelativeDateString = (daysOffset: number, hours: number, minutes: number = 0): string => {
  const date = new Date();
  date.setDate(date.getDate() + daysOffset);
  date.setHours(hours, minutes, 0, 0);
  
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  const hh = String(date.getHours()).padStart(2, '0');
  const min = String(date.getMinutes()).padStart(2, '0');
  
  return `${yyyy}-${mm}-${dd} ${hh}:${min}`;
};

export const INITIAL_MATCHES: Match[] = [];
