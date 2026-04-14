import React, { createContext, useContext, useEffect, useState } from 'react';
import { API_BASE } from '../lib/apiBase';

type User = {
	id: number;
	username: string;
	role: string;
};

type AuthContextType = {
	user: User | null;
	loading: boolean;
	signIn: (username: string, password: string) => Promise<{ error: Error | null }>;
	signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

function getToken(): string | null {
	return localStorage.getItem('token');
}

function setToken(token: string | null) {
	if (token) localStorage.setItem('token', token);
	else localStorage.removeItem('token');
}

async function fetchWithAuth(input: RequestInfo, init: RequestInit = {}) {
	const token = getToken();
	const headers = new Headers(init.headers);
	if (token) headers.set('Authorization', `Bearer ${token}`);
	headers.set('Content-Type', 'application/json');
	return fetch(input, { ...init, headers });
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
	const [user, setUser] = useState<User | null>(null);
	const [loading, setLoading] = useState(true);

	useEffect(() => {
		(async () => {
			const token = getToken();
			if (!token) {
				setLoading(false);
				return;
			}
			try {
				const res = await fetchWithAuth(`${API_BASE}/auth/me`);
				if (res.ok) {
					const data = await res.json();
					setUser(data);
				}
			} finally {
				setLoading(false);
			}
		})();
	}, []);

	const signIn = async (username: string, password: string) => {
		try {
			const body = new URLSearchParams();
			body.set('username', username);
			body.set('password', password);
			// OAuth2PasswordRequestForm expects form-encoded
			const tokenUrl = `${API_BASE}/auth/token`;
			console.log('[signIn] Using token URL:', tokenUrl);
			const res = await fetch(tokenUrl, {
				method: 'POST',
				headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
				body: body.toString(),
			});
			if (!res.ok) {
				const msg = (await res.json().catch(() => ({} as any)))?.detail || 'Giriş uğursuz oldu';
				throw new Error(msg);
			}
			const data = await res.json();
			setToken(data.access_token);
			const meRes = await fetchWithAuth(`${API_BASE}/auth/me`);
			if (meRes.ok) {
				const me = await meRes.json();
				setUser(me);
			}
			return { error: null };
		} catch (error) {
			return { error: error as Error };
		}
	};

	const signOut = async () => {
		setToken(null);
		setUser(null);
	};

	return (
		<AuthContext.Provider value={{ user, loading, signIn, signOut }}>
			{children}
		</AuthContext.Provider>
	);
};

export const useAuth = () => {
	const context = useContext(AuthContext);
	if (context === undefined) {
		throw new Error('useAuth must be used within an AuthProvider');
	}
	return context;
};
