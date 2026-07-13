import React, { useState } from 'react';
import { User } from '../types';
import { registerUserInFirestore } from '../services/firebaseService';
import { Sparkles, Loader2, Compass, ShieldCheck, User as UserIcon, Lock, Smile, Phone, MessageCircle } from 'lucide-react';

interface LoginScreenProps {
  users: User[];
  onLoginSuccess: (user: User) => void;
  showToast: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({
  users,
  onLoginSuccess,
  showToast,
}) => {
  const [isRegistering, setIsRegistering] = useState(false);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  
  // Registration specific states
  const [confirmPassword, setConfirmPassword] = useState('');
  const [gender, setGender] = useState<'男' | '女'>('男');
  const [nickname, setNickname] = useState('');
  const [phone, setPhone] = useState('');
  const [wechatId, setWechatId] = useState('');

  const [isLoading, setIsLoading] = useState(false);

  // Clear inputs when toggling modes
  const handleToggleMode = () => {
    setIsRegistering(!isRegistering);
    setUsername('');
    setPassword('');
    setConfirmPassword('');
    setNickname('');
    setPhone('');
    setWechatId('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim() || !password.trim()) {
      showToast('请输入账号和密码', 'error');
      return;
    }

    const cleanUsername = username.trim().toLowerCase();

    setIsLoading(true);

    if (isRegistering) {
      // Validation for registration
      if (password !== confirmPassword) {
        showToast('两次输入的密码不一致', 'error');
        setIsLoading(false);
        return;
      }

      // Check if username already exists
      const userExists = users.some(u => u.username?.toLowerCase() === cleanUsername);
      if (userExists) {
        showToast('该账号已被注册，请尝试其他账号！', 'error');
        setIsLoading(false);
        return;
      }

      // Prepare avatar based on gender selection
      const maleAvatar = 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=120&h=120&q=80';
      const femaleAvatar = 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=120&h=120&q=80';
      const avatarUrl = gender === '男' ? maleAvatar : femaleAvatar;

      // Construct new user details
      const newUserId = `user_${Date.now()}`;
      const newUser: User = {
        id: newUserId,
        openid: `wx_openid_${cleanUsername}_${Math.floor(Math.random() * 10000)}`,
        username: cleanUsername,
        password: password,
        gender: gender,
        nickname: nickname.trim() || `球友_${username}`,
        phone: phone.trim() || `138${Math.floor(10000000 + Math.random() * 90000000)}`,
        wechatId: wechatId.trim() || `${cleanUsername}_sport`,
        avatar: avatarUrl
      };

      try {
        await registerUserInFirestore(newUser);
        showToast('注册成功！已为您自动登录', 'success');
        onLoginSuccess(newUser);
      } catch (err: any) {
        console.error("Failed to register user:", err);
        const errMsg = err?.message || String(err);
        showToast(`注册失败: ${errMsg}`, 'error');
      } finally {
        setIsLoading(false);
      }

    } else {
      // Login flow
      const matchedUser = users.find(
        u => u.username?.toLowerCase() === cleanUsername
      );

      setTimeout(() => {
        if (!matchedUser) {
          showToast('账号不存在，请先注册！', 'error');
          setIsLoading(false);
        } else if (matchedUser.password !== password) {
          showToast('密码不正确，请重新输入！', 'error');
          setIsLoading(false);
        } else {
          showToast(`登录成功，欢迎回来 ${matchedUser.nickname}！`, 'success');
          onLoginSuccess(matchedUser);
          setIsLoading(false);
        }
      }, 600); // Small realistic delay for UI crispness
    }
  };

  return (
    <div className="flex-1 flex flex-col justify-center bg-natural-bg p-6 scrollbar-thin overflow-y-auto">
      {/* Visual Logo / Header */}
      <div className="flex flex-col items-center text-center space-y-3 mb-8">
        <div className="w-16 h-16 bg-natural-olive/15 rounded-3xl flex items-center justify-center border border-natural-olive/20 shadow-xs relative">
          <Compass className="w-9 h-9 text-natural-olive stroke-[1.5]" />
          <div className="absolute -bottom-1 -right-1 w-5 h-5 bg-natural-terracotta rounded-full flex items-center justify-center text-[10px] text-white border border-white">
            <Sparkles className="w-3 h-3 fill-white" />
          </div>
        </div>
        <div>
          <h1 className="text-lg font-black text-natural-dark font-serif tracking-tight">
            体育比赛交友平台
          </h1>
          <p className="text-[11px] text-natural-muted mt-1 font-semibold">
            独立运动拼球约伴 · 线下实物赛事奖励平台
          </p>
        </div>
      </div>

      {/* Auth Card */}
      <div className="bg-white rounded-3xl p-5 border border-natural-sand/35 shadow-sm space-y-5 max-w-sm mx-auto w-full">
        {/* Tab Header Selector */}
        <div className="flex bg-natural-bg p-1 rounded-2xl select-none">
          <button
            type="button"
            onClick={() => { if (isRegistering) handleToggleMode(); }}
            className={`flex-1 py-2 text-xs font-bold rounded-xl transition-all ${
              !isRegistering
                ? 'bg-white text-natural-dark shadow-2xs border border-natural-sand/20'
                : 'text-natural-muted hover:text-natural-dark'
            }`}
          >
            密码登录
          </button>
          <button
            type="button"
            onClick={() => { if (!isRegistering) handleToggleMode(); }}
            className={`flex-1 py-2 text-xs font-bold rounded-xl transition-all ${
              isRegistering
                ? 'bg-white text-natural-dark shadow-2xs border border-natural-sand/20'
                : 'text-natural-muted hover:text-natural-dark'
            }`}
          >
            球友注册
          </button>
        </div>

        {/* Input Form */}
        <form onSubmit={handleSubmit} className="space-y-4 text-xs text-natural-muted">
          {/* Username */}
          <div className="space-y-1.5">
            <label className="font-extrabold text-natural-dark flex items-center gap-1">
              <UserIcon className="w-3.5 h-3.5 text-natural-olive" />
              登录账号
            </label>
            <input
              type="text"
              required
              placeholder="请输入账号 (字母或数字)"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full bg-natural-bg border border-natural-sand/55 rounded-xl px-3.5 py-2.5 text-xs text-natural-dark focus:outline-none focus:border-natural-olive"
            />
          </div>

          {/* Password */}
          <div className="space-y-1.5">
            <label className="font-extrabold text-natural-dark flex items-center gap-1">
              <Lock className="w-3.5 h-3.5 text-natural-olive" />
              登录密码
            </label>
            <input
              type="password"
              required
              placeholder="请输入密码"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full bg-natural-bg border border-natural-sand/55 rounded-xl px-3.5 py-2.5 text-xs text-natural-dark focus:outline-none focus:border-natural-olive"
            />
          </div>

          {/* Registration Fields */}
          {isRegistering && (
            <>
              {/* Confirm Password */}
              <div className="space-y-1.5">
                <label className="font-extrabold text-natural-dark flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5 text-natural-olive" />
                  确认密码
                </label>
                <input
                  type="password"
                  required
                  placeholder="请再次输入密码以确认"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full bg-natural-bg border border-natural-sand/55 rounded-xl px-3.5 py-2.5 text-xs text-natural-dark focus:outline-none focus:border-natural-olive"
                />
              </div>

              {/* Gender Selector */}
              <div className="space-y-1.5">
                <label className="font-extrabold text-natural-dark block">
                  选择性别 <span className="text-natural-terracotta">*</span>
                </label>
                <div className="flex gap-3">
                  <button
                    type="button"
                    onClick={() => setGender('男')}
                    className={`flex-1 py-2.5 border rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
                      gender === '男'
                        ? 'bg-blue-50 text-blue-700 border-blue-300 ring-2 ring-blue-100'
                        : 'bg-natural-bg border-natural-sand/40 hover:bg-natural-sand/20 text-natural-dark'
                    }`}
                  >
                    <span className="text-sm">♂</span> 男
                  </button>
                  <button
                    type="button"
                    onClick={() => setGender('女')}
                    className={`flex-1 py-2.5 border rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
                      gender === '女'
                        ? 'bg-rose-50 text-rose-700 border-rose-300 ring-2 ring-rose-100'
                        : 'bg-natural-bg border-natural-sand/40 hover:bg-natural-sand/20 text-natural-dark'
                    }`}
                  >
                    <span className="text-sm">♀</span> 女
                  </button>
                </div>
              </div>

              {/* Nickname */}
              <div className="space-y-1.5">
                <label className="font-extrabold text-natural-dark flex items-center gap-1">
                  <Smile className="w-3.5 h-3.5 text-natural-olive" />
                  个性昵称 (选填)
                </label>
                <input
                  type="text"
                  placeholder="如: 乒乓甜心小明"
                  value={nickname}
                  onChange={(e) => setNickname(e.target.value)}
                  className="w-full bg-natural-bg border border-natural-sand/55 rounded-xl px-3.5 py-2.5 text-xs text-natural-dark focus:outline-none focus:border-natural-olive"
                />
              </div>

              {/* Phone */}
              <div className="space-y-1.5">
                <label className="font-extrabold text-natural-dark flex items-center gap-1">
                  <Phone className="w-3.5 h-3.5 text-natural-olive" />
                  手机号码 (选填)
                </label>
                <input
                  type="tel"
                  placeholder="如: 13812345678"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full bg-natural-bg border border-natural-sand/55 rounded-xl px-3.5 py-2.5 text-xs text-natural-dark focus:outline-none focus:border-natural-olive"
                />
              </div>

              {/* WeChat ID */}
              <div className="space-y-1.5">
                <label className="font-extrabold text-natural-dark flex items-center gap-1">
                  <MessageCircle className="w-3.5 h-3.5 text-natural-olive" />
                  微信号 (选填)
                </label>
                <input
                  type="text"
                  placeholder="如: xiaoming_sport"
                  value={wechatId}
                  onChange={(e) => setWechatId(e.target.value)}
                  className="w-full bg-natural-bg border border-natural-sand/55 rounded-xl px-3.5 py-2.5 text-xs text-natural-dark focus:outline-none focus:border-natural-olive"
                />
              </div>
            </>
          )}

          {/* Submit Action Button */}
          <button
            type="submit"
            disabled={isLoading}
            className={`w-full h-11 bg-natural-olive text-natural-bg font-extrabold text-xs rounded-xl shadow-md transition-all flex items-center justify-center gap-1.5 mt-3 ${
              isLoading ? 'opacity-70 cursor-wait' : 'hover:bg-natural-olive/90 active:scale-98'
            }`}
          >
            {isLoading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin text-natural-bg" />
                正在校验请求...
              </>
            ) : isRegistering ? (
              '创建新账号并登录'
            ) : (
              '验证账号并登录'
            )}
          </button>
        </form>

        {/* Guest Demo credentials tips removed */}
      </div>

      {/* Bottom Switch Trigger Text */}
      <div className="text-center mt-6 select-none shrink-0">
        <button
          type="button"
          onClick={handleToggleMode}
          className="text-xs text-natural-olive hover:text-natural-olive/80 font-bold transition-all"
        >
          {isRegistering ? '已有账号？去登录密码账号' : '没有账号？立即极速注册新球友'}
        </button>
      </div>
    </div>
  );
};
