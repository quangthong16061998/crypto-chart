"use client";

import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { Moon, Sun } from 'lucide-react';

export type ThemeMode = 'dark' | 'light';

interface ThemeContextValue {
  theme: ThemeMode;
  isLight: boolean;
  setTheme: (mode: ThemeMode) => void;
  toggleTheme: () => void;
}

const THEME_STORAGE_KEY = 'whalepulse_theme_v1';

const ThemeContext = createContext<ThemeContextValue>({
  theme: 'dark',
  isLight: false,
  setTheme: () => {},
  toggleTheme: () => {},
});

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<ThemeMode>('dark');

  const applyThemeToDom = useCallback((mode: ThemeMode) => {
    if (typeof document === 'undefined') return;
    const root = document.documentElement;
    root.classList.remove('dark', 'light');
    root.classList.add(mode);
    root.setAttribute('data-theme', mode);
    root.style.colorScheme = mode;
  }, []);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
      if (saved === 'light' || saved === 'dark') {
        setThemeState(saved);
        applyThemeToDom(saved);
      } else {
        applyThemeToDom('dark');
      }
    } catch {
      applyThemeToDom('dark');
    }
  }, [applyThemeToDom]);

  const setTheme = useCallback(
    (mode: ThemeMode) => {
      setThemeState(mode);
      applyThemeToDom(mode);
      try {
        window.localStorage.setItem(THEME_STORAGE_KEY, mode);
      } catch {}
    },
    [applyThemeToDom]
  );

  const toggleTheme = useCallback(() => {
    setTheme(theme === 'dark' ? 'light' : 'dark');
  }, [theme, setTheme]);

  return (
    <ThemeContext.Provider
      value={{
        theme,
        isLight: theme === 'light',
        setTheme,
        toggleTheme,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}

/**
 * Nút bật tắt Night / Light Mode thiết kế cao cấp đặt trên Header
 */
export function HeaderThemeToggle({ className = '' }: { className?: string }) {
  const { theme, toggleTheme } = useTheme();
  const isLight = theme === 'light';

  return (
    <button
      type="button"
      onClick={toggleTheme}
      role="switch"
      aria-checked={isLight}
      aria-label={isLight ? 'Chuyển sang giao diện Tối (Night Mode)' : 'Chuyển sang giao diện Sáng (Light Mode)'}
      title={isLight ? 'Đang bật Light Mode • Bấm để chuyển sang Night Mode' : 'Đang bật Night Mode • Bấm để chuyển sang Light Mode'}
      className={`group relative inline-flex items-center gap-1.5 rounded-full p-1 pr-2.5 border transition-all duration-300 cursor-pointer select-none shrink-0 ${
        isLight
          ? 'bg-gradient-to-r from-amber-100 via-sky-50 to-white border-amber-300/90 text-slate-900 shadow-sm hover:border-amber-400'
          : 'bg-gradient-to-r from-slate-900 via-[#0E172A] to-slate-900 border-cyan-500/35 text-slate-100 shadow-[0_0_14px_rgba(0,240,255,0.12)] hover:border-cyan-400/70'
      } ${className}`}
    >
      {/* Track & Animated Thumb */}
      <span
        className={`relative flex items-center w-11 h-6 rounded-full p-0.5 transition-colors duration-300 ${
          isLight ? 'bg-amber-400/25 border border-amber-400/50' : 'bg-slate-950 border border-slate-700/90'
        }`}
      >
        <span
          className={`flex items-center justify-center w-5 h-5 rounded-full shadow-md transform transition-transform duration-300 ${
            isLight
              ? 'translate-x-5 bg-gradient-to-br from-amber-400 to-orange-500 text-white keep-white'
              : 'translate-x-0 bg-gradient-to-br from-cyan-400 to-indigo-500 text-slate-950'
          }`}
        >
          {isLight ? (
            <Sun className="w-3 h-3 stroke-[2.5]" />
          ) : (
            <Moon className="w-3 h-3 stroke-[2.5]" />
          )}
        </span>
      </span>

      {/* Crisp Mode Label */}
      <span className="flex flex-col items-start leading-none text-left">
        <span
          className={`text-[10.5px] font-extrabold tracking-tight ${
            isLight ? 'text-slate-900' : 'text-cyan-200'
          }`}
        >
          {isLight ? 'Light' : 'Night'}
        </span>
        <span
          className={`text-[8.5px] font-mono font-semibold ${
            isLight ? 'text-amber-700' : 'text-slate-400'
          }`}
        >
          {isLight ? 'Sáng rõ' : 'Chế độ tối'}
        </span>
      </span>
    </button>
  );
}

