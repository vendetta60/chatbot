import { AuthProvider, useAuth } from './contexts/AuthContext';
import { Auth } from './components/Auth';
import { ChatInterface } from './components/ChatInterface';
import React, { useEffect, useState } from 'react';
import { Sun, Moon } from 'lucide-react';

function AppContent() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-gray-900 dark:border-gray-100"></div>
      </div>
    );
  }

  return user ? <ChatInterface /> : <Auth />;
}

function App() {
  const [dark, setDark] = useState<boolean>(() => {
    return localStorage.getItem('theme') === 'dark';
  });

  useEffect(() => {
    const root = document.documentElement;
    if (dark) {
      root.classList.add('dark');
      localStorage.setItem('theme', 'dark');
    } else {
      root.classList.remove('dark');
      localStorage.setItem('theme', 'light');
    }
  }, [dark]);

  useEffect(() => {
    const opacity = (import.meta.env.VITE_BG_OPACITY as string | undefined) || '0.16';
    document.documentElement.style.setProperty('--bgOpacity', opacity);
    const size = (import.meta.env.VITE_BG_SIZE as string | undefined) || '70vmin';
    document.documentElement.style.setProperty('--bgSize', size);
  }, []);

  return (
    <AuthProvider>
      <button onClick={() => setDark(v => !v)} aria-label="Toggle theme" className="fixed top-3 right-3 z-50 p-2 rounded-full bg-gray-900 text-white dark:bg-gray-100 dark:text-gray-900 shadow">
        {dark ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
      </button>
      <AppContent />
    </AuthProvider>
  );
}

export default App;
