import React, { useState } from 'react';
import { X } from 'lucide-react';
import { DEFAULT_DEMO_CREDENTIALS } from '../services/storageService';
import { UserInfo } from '../types/vivoto';

interface LoginModalProps {
  isOpen: boolean;
  currentUser: UserInfo | null;
  onClose: () => void;
  onLogin: (email: string, password: string) => void;
  onLogout: () => void;
}

export const LoginModal: React.FC<LoginModalProps> = ({
  isOpen,
  currentUser,
  onClose,
  onLogin,
  onLogout,
}) => {
  const [email, setEmail] = useState(DEFAULT_DEMO_CREDENTIALS.email);
  const [password, setPassword] = useState(DEFAULT_DEMO_CREDENTIALS.password);
  const [error, setError] = useState('');
  const [showHint, setShowHint] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password.trim()) {
      setError('Please enter both email and password.');
      return;
    }
    setError('');
    onLogin(email, password);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 px-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="login-dialog-title"
    >
      <div className="w-full max-w-[340px] rounded-2xl bg-white p-6 text-[#282828] shadow-2xl">
        <div className="flex items-center justify-between pb-3 border-b border-slate-200">
          <h2 id="login-dialog-title" className="text-base font-semibold text-[#282828]">
            {currentUser ? 'Account' : 'Login'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close login dialog"
            className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {currentUser ? (
          <div className="pt-5 space-y-5">
            <div className="flex items-center gap-3">
              <img
                src={currentUser.avatarUrl}
                alt={currentUser.userName}
                className="h-12 w-12 rounded-full object-cover border border-slate-200"
              />
              <div className="min-w-0">
                <p className="text-sm font-semibold text-slate-900 truncate">
                  {currentUser.userName}
                </p>
                <p className="text-xs text-slate-500 truncate">{currentUser.email}</p>
              </div>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  onLogout();
                  onClose();
                }}
                className="w-full rounded-lg border border-slate-300 py-2.5 text-sm font-medium text-slate-800 transition-colors hover:bg-slate-100"
              >
                Sign Out
              </button>
              <button
                type="button"
                onClick={onClose}
                className="w-full rounded-lg bg-[#202020] py-2.5 text-sm font-medium text-white transition-colors hover:bg-black"
              >
                Done
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="pt-4 space-y-4">
            <div>
              <label htmlFor="vivoto-email" className="sr-only">
                Email
              </label>
              <input
                id="vivoto-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Email"
                className="w-full border-b border-slate-300 bg-transparent py-2 text-sm text-[#282828] placeholder:text-slate-400 focus:border-[#008577] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="vivoto-password" className="sr-only">
                Password
              </label>
              <input
                id="vivoto-password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Password"
                className="w-full border-b border-slate-300 bg-transparent py-2 text-sm text-[#282828] placeholder:text-slate-400 focus:border-[#008577] focus:outline-none"
              />
            </div>

            {error && <p className="text-xs text-red-600">{error}</p>}

            <button
              type="submit"
              className="w-full rounded-lg bg-black py-2.5 text-sm font-semibold text-white transition-colors hover:bg-neutral-800"
            >
              LogIn
            </button>

            <div className="text-center">
              <button
                type="button"
                onClick={() => setShowHint((prev) => !prev)}
                className="text-xs text-slate-500 hover:text-slate-800 underline-offset-2 hover:underline"
              >
                Forget your password?
              </button>
              {showHint && (
                <p className="mt-2 text-[11px] text-slate-500">
                  Demo account: {DEFAULT_DEMO_CREDENTIALS.email} / {DEFAULT_DEMO_CREDENTIALS.password}
                </p>
              )}
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
