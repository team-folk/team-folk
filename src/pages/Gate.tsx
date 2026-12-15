import { useState } from 'react';
import { Lock, ShieldCheck, Zap, ArrowRight, AlertCircle } from 'lucide-react';
import { useStore } from '@/store/StoreContext';

export default function Gate() {
  const { loginMember, loginAdmin } = useStore();
  const [mode, setMode] = useState<'member' | 'admin'>('member');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');

  const submitMember = () => {
    if (!loginMember(username, password)) {
      setError('Invalid username or access code. Ask an admin to add you.');
    }
  };

  const submitAdmin = () => {
    if (!loginAdmin(pin)) setError('Incorrect admin PIN.');
  };

  return (
    <div className="min-h-screen bg-ink-950 flex items-center justify-center p-4 relative overflow-hidden">
      <div className="pointer-events-none absolute inset-0" aria-hidden>
        <div className="absolute -top-40 -left-40 w-[500px] h-[500px] rounded-full bg-neon-green/5 blur-3xl" />
        <div className="absolute bottom-0 -right-40 w-[500px] h-[500px] rounded-full bg-neon-cyan/5 blur-3xl" />
      </div>

      <div className="panel w-full max-w-sm p-7 relative">
        <div className="flex items-center gap-2.5 mb-1">
          <span className="w-10 h-10 rounded-xl bg-neon-green/15 border border-neon-green/40 flex items-center justify-center text-neon-green">
            <Zap size={20} />
          </span>
          <div>
            <h1 className="font-display font-bold text-xl text-white leading-none">
              Team <span className="text-neon-green">Folk</span>
            </h1>
            <p className="text-[10px] text-slate-500 uppercase tracking-widest font-bold mt-1">Private Member Portal</p>
          </div>
        </div>

        {mode === 'member' ? (
          <>
            <div className="flex items-center gap-2 text-xs text-slate-400 mt-5 mb-4">
              <Lock size={12} className="text-neon-cyan" />
              Members only — enter your assigned credentials.
            </div>
            <div className="space-y-3">
              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Member Username</label>
                <input
                  autoFocus
                  value={username}
                  onChange={(e) => { setUsername(e.target.value); setError(''); }}
                  onKeyDown={(e) => e.key === 'Enter' && submitMember()}
                  className="input-dark w-full"
                  placeholder="e.g. NovaKing"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Access Code</label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => { setPassword(e.target.value); setError(''); }}
                  onKeyDown={(e) => e.key === 'Enter' && submitMember()}
                  className="input-dark w-full"
                  placeholder="Your access code"
                />
              </div>
              {error && (
                <div className="flex items-center gap-1.5 text-xs text-neon-red bg-neon-red/10 border border-neon-red/30 rounded-lg px-3 py-2">
                  <AlertCircle size={13} /> {error}
                </div>
              )}
              <button onClick={submitMember} className="btn-neon w-full justify-center !py-2.5">
                Enter Portal <ArrowRight size={15} />
              </button>
            </div>
          </>
        ) : (
          <>
            <div className="flex items-center gap-2 text-xs text-slate-400 mt-5 mb-4">
              <ShieldCheck size={12} className="text-neon-amber" />
              Admin access — enter your PIN.
            </div>
            <div className="space-y-3">
              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Admin PIN</label>
                <input
                  autoFocus
                  type="password"
                  inputMode="numeric"
                  value={pin}
                  onChange={(e) => { setPin(e.target.value.replace(/\D/g, '').slice(0, 8)); setError(''); }}
                  onKeyDown={(e) => e.key === 'Enter' && submitAdmin()}
                  className="input-dark w-full tracking-[0.5em] font-bold text-center"
                  placeholder="••••"
                />
              </div>
              {error && (
                <div className="flex items-center gap-1.5 text-xs text-neon-red bg-neon-red/10 border border-neon-red/30 rounded-lg px-3 py-2">
                  <AlertCircle size={13} /> {error}
                </div>
              )}
              <button onClick={submitAdmin} className="btn-amber w-full justify-center !py-2.5">
                <ShieldCheck size={15} /> Admin Login
              </button>
            </div>
          </>
        )}

        <div className="mt-5 pt-4 border-t border-ink-700 flex items-center justify-between">
          <span className="text-xs text-slate-500">
            {mode === 'member' ? 'Are the owner?' : 'Not an admin?'}
          </span>
          <button
            onClick={() => { setMode(mode === 'member' ? 'admin' : 'member'); setError(''); }}
            className="text-xs font-bold text-neon-cyan hover:underline"
          >
            {mode === 'member' ? 'Admin Login' : 'Member Login'}
          </button>
        </div>
      </div>
    </div>
  );
}
