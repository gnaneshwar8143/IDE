import React, { useState } from 'react';
import {
  Zap, Mail, Lock, User, Eye, EyeOff, ArrowRight,
  Sparkles, Layers, Globe, Smartphone,
} from 'lucide-react';
import { useAuthStore } from '../../store/authStore';
import { authApi } from '../../api';

export function AuthPage() {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const { setAuth } = useAuthStore();

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);
    try {
      let res;
      if (mode === 'register') {
        res = await authApi.register(name, email, password);
      } else {
        res = await authApi.login(email, password);
      }
      const { user, token } = res.data.data!;
      setAuth(user, token);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Something went wrong. Try again.');
    } finally {
      setIsLoading(false);
    }
  };

  // Demo login (bypass backend)
  const demoLogin = () => {
    setAuth({
      _id: 'demo',
      name: 'Demo User',
      email: 'demo@webcraft.studio',
      createdAt: new Date().toISOString(),
    }, 'demo-token');
  };

  return (
    <div className="min-h-screen bg-slate-50 flex overflow-auto">
      {/* Left SaaS showcase panel */}
      <div className="hidden lg:flex flex-col justify-between w-[48%] bg-gradient-to-br from-indigo-950 via-slate-900 to-violet-950 p-12 text-white relative overflow-hidden">
        <div
          className="absolute inset-0 opacity-20"
          style={{
            backgroundImage: 'radial-gradient(rgba(165, 180, 252, 0.35) 1px, transparent 1px)',
            backgroundSize: '24px 24px',
          }}
        />
        <div className="absolute -top-24 -right-24 w-96 h-96 bg-indigo-500/20 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -left-24 w-96 h-96 bg-violet-500/20 rounded-full blur-3xl pointer-events-none" />

        {/* Brand */}
        <div className="relative z-10 flex items-center gap-3">
          <div className="w-10 h-10 bg-gradient-to-br from-indigo-500 to-violet-600 rounded-xl flex items-center justify-center shadow-lg shadow-indigo-500/30">
            <Zap size={20} className="text-white" />
          </div>
          <div>
            <span className="text-lg font-bold tracking-tight block leading-none">WebCraft Studio</span>
            <span className="text-[11px] text-indigo-300 font-medium">Visual Web Builder</span>
          </div>
        </div>

        {/* Hero Copy & Mini UI Showcase */}
        <div className="relative z-10 my-auto py-8">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-[12px] font-medium text-indigo-200 mb-6 backdrop-blur-sm">
            <Sparkles size={12} className="text-indigo-300" />
            Design, Animate & Publish Live
          </div>
          <h1 className="text-4xl xl:text-5xl font-extrabold tracking-tight leading-[1.12] mb-4">
            Ship stunning sites<br />at the speed of thought.
          </h1>
          <p className="text-slate-300 text-[15px] leading-relaxed max-w-md mb-8">
            A modern visual canvas with responsive breakpoints, interactive 3D elements, AI section generation, and 1-click publishing.
          </p>

          {/* Compact Feature Pills */}
          <div className="grid grid-cols-3 gap-3 max-w-md">
            {[
              { icon: <Layers size={15} className="text-indigo-300" />, title: 'Visual Canvas', sub: 'Drag & drop grid' },
              { icon: <Smartphone size={15} className="text-violet-300" />, title: 'Responsive', sub: 'Per-device styles' },
              { icon: <Globe size={15} className="text-emerald-300" />, title: '1-Click Live', sub: 'Instant URL + TSX' },
            ].map(item => (
              <div key={item.title} className="rounded-xl bg-white/5 border border-white/10 p-3.5 backdrop-blur-sm">
                <div className="mb-2">{item.icon}</div>
                <p className="text-[12px] font-semibold text-white">{item.title}</p>
                <p className="text-[11px] text-slate-400">{item.sub}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Footer Stats */}
        <div className="relative z-10 flex gap-10 border-t border-white/10 pt-6">
          {[{ n: '17+', l: 'Pro Elements & 3D' }, { n: '5+', l: 'Curated Templates' }, { n: 'HTML / TSX', l: 'Clean Code Export' }].map(stat => (
            <div key={stat.n}>
              <p className="text-xl font-bold text-white tracking-tight">{stat.n}</p>
              <p className="text-xs text-slate-400">{stat.l}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Right clean white auth card */}
      <div className="flex-1 flex items-center justify-center p-6 sm:p-10 bg-white">
        <div className="w-full max-w-[400px]">
          {/* Mobile Brand */}
          <div className="flex items-center gap-2.5 mb-8 lg:hidden">
            <div className="w-9 h-9 bg-gradient-to-br from-indigo-600 to-violet-600 rounded-xl flex items-center justify-center">
              <Zap size={17} className="text-white" />
            </div>
            <span className="text-lg font-bold text-slate-900 tracking-tight">WebCraft Studio</span>
          </div>

          <div className="mb-7">
            <h2 className="text-2xl font-bold text-slate-900 tracking-tight mb-1.5">
              {mode === 'login' ? 'Welcome back' : 'Create your account'}
            </h2>
            <p className="text-slate-500 text-[13.5px]">
              {mode === 'login' ? "Don't have an account? " : 'Already have an account? '}
              <button
                type="button"
                onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setError(''); }}
                className="text-indigo-600 hover:text-indigo-700 font-semibold transition-colors"
              >
                {mode === 'login' ? 'Sign up free' : 'Sign in'}
              </button>
            </p>
          </div>

          {error && (
            <div className="mb-5 px-4 py-3 bg-red-50 border border-red-200 rounded-xl text-[13px] text-red-600 font-medium">
              {error}
            </div>
          )}

          <form onSubmit={submit} className="flex flex-col gap-4">
            {mode === 'register' && (
              <div>
                <label className="block text-[12px] font-semibold text-slate-700 mb-1.5">Full name</label>
                <div className="relative">
                  <User size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text" value={name} onChange={e => setName(e.target.value)}
                    placeholder="Alex Chen" required
                    className="input-base pl-10 py-2.5 text-[13.5px]"
                  />
                </div>
              </div>
            )}
            <div>
              <label className="block text-[12px] font-semibold text-slate-700 mb-1.5">Email address</label>
              <div className="relative">
                <Mail size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="email" value={email} onChange={e => setEmail(e.target.value)}
                  placeholder="you@company.com" required
                  className="input-base pl-10 py-2.5 text-[13.5px]"
                />
              </div>
            </div>
            <div>
              <label className="block text-[12px] font-semibold text-slate-700 mb-1.5">Password</label>
              <div className="relative">
                <Lock size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type={showPw ? 'text' : 'password'} value={password} onChange={e => setPassword(e.target.value)}
                  placeholder="Minimum 6 characters" required minLength={6}
                  className="input-base pl-10 pr-10 py-2.5 text-[13.5px]"
                />
                <button
                  type="button"
                  onClick={() => setShowPw(!showPw)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1"
                >
                  {showPw ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
            </div>
            <button type="submit" disabled={isLoading} className="btn-primary py-2.5 justify-center text-[13.5px] font-semibold mt-1 rounded-xl">
              {isLoading ? (
                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <>{mode === 'login' ? 'Sign In' : 'Create Account'} <ArrowRight size={15} /></>
              )}
            </button>
          </form>

          <div className="flex items-center gap-3 my-5">
            <div className="flex-1 h-px bg-slate-200" />
            <span className="text-[11.5px] font-medium text-slate-400 uppercase tracking-wider">or</span>
            <div className="flex-1 h-px bg-slate-200" />
          </div>

          <button type="button" onClick={demoLogin} className="btn-secondary w-full justify-center py-2.5 text-[13px] rounded-xl font-semibold">
            <Zap size={14} className="text-indigo-600" /> Continue with Demo Account
          </button>

          <p className="text-[11.5px] text-slate-400 text-center mt-6 leading-relaxed">
            Instant local workspace or full MongoDB cloud sync when signed in.
          </p>
        </div>
      </div>
    </div>
  );
}
