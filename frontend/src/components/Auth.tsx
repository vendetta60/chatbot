import React, { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { LogIn } from 'lucide-react';

export const Auth: React.FC = () => {
	const [username, setUsername] = useState('');
	const [password, setPassword] = useState('');
	const [error, setError] = useState('');
	const [loading, setLoading] = useState(false);
	const { signIn } = useAuth();

	const handleSubmit = async (e: React.FormEvent) => {
		e.preventDefault();
		setError('');
		setLoading(true);
		try {
			const { error } = await signIn(username, password);
			if (error) setError(error.message);
		} catch (err) {
			setError('Xəta baş verdi. Yenidən cəhd edin.');
		} finally {
			setLoading(false);
		}
	};

	const bgImage = import.meta.env.VITE_BG_IMAGE as string | undefined;

	return (
  <div className="relative min-h-screen flex items-center justify-center overflow-hidden">

    {/* Background Image with Blur */}
    {bgImage && (
      <div
        className="absolute inset-0 blur-sm"
        style={{
          backgroundImage: `url(${bgImage})`,
          backgroundSize: 'var(--bgSize, 75vmin)',
          backgroundPosition: 'center',
          backgroundRepeat: 'no-repeat'
        }}
      ></div>
    )}

    {/* Overlay removed to keep the exact background color */}

    {/* Sign-in Box (content) */}
      <div className="relative z-10 w-full max-w-md px-4" onKeyDown={(e) => { if (e.key === 'Enter') { (e.currentTarget.querySelector('button[type="submit"]') as HTMLButtonElement)?.click(); } }}>
      <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-xl p-8 opacity-70" id="sign-in">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-gray-100 dark:bg-gray-800 rounded-full mb-4">
            <LogIn className="w-8 h-8 text-gray-700 dark:text-gray-200" />
          </div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100 mb-2">Daxil ol</h1>
          <p className="text-gray-600 dark:text-gray-300">
            Admin tərəfindən verilmiş istifadəçi adı və şifrə ilə daxil olun
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label htmlFor="username" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">İstifadəçi adı</label>
            <input
              id="username"
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full px-4 py-3 border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 rounded-lg focus:ring-2 focus:ring-gray-400 focus:border-transparent outline-none transition"
              placeholder="İstifadəçi adınızı daxil edin"
              required
            />
          </div>

          <div>
            <label htmlFor="password" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Şifrə</label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-4 py-3 border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 rounded-lg focus:ring-2 focus:ring-gray-400 focus:border-transparent outline-none transition"
              placeholder="Şifrənizi daxil edin"
              required
              minLength={4}
            />
          </div>

          {error && (
            <div className="bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 px-4 py-3 rounded-lg text-sm">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-gray-900 hover:bg-gray-800 text-white font-semibold py-3 px-4 rounded-lg transition duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? 'Gözləyin...' : 'Daxil ol'}
          </button>
        </form>
      </div>
    </div>
  </div>
);

	  
};
