import React, { useState, useEffect, useRef } from 'react';
import { Send, Loader2 } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { Sidebar } from './Sidebar';
import { ChatMessage } from './ChatMessage';
import { AdminPanel } from './AdminPanel';
import { API_BASE } from '../lib/apiBase';

interface ChatConversation {
	id: number;
	title: string;
	created_at: string;
	updated_at: string;
}

interface ChatMessageType {
	id: number;
	conversation_id: number;
	role: 'user' | 'assistant';
	content: string;
	created_at: string;
}

function getToken(): string | null {
	return localStorage.getItem('token');
}

async function apiFetch<TResponse>(path: string, init: RequestInit = {}): Promise<TResponse> {
	const headers = new Headers(init.headers);
	const token = getToken();

	if (!token) {
		const errorMsg = 'No authentication token found. Please login again.';
		console.error('[apiFetch]', errorMsg);
		throw new Error(errorMsg);
	}

	headers.set('Authorization', `Bearer ${token}`);
	console.log('[apiFetch] Token found, Authorization header added');

	if (init.body && !headers.has('Content-Type')) {
		headers.set('Content-Type', 'application/json');
	}

	// Always use '/api' prefix - Vite proxy will route to backend
	const apiPath = path.startsWith('/api') ? path : `/api${path}`;
	console.log('[apiFetch] Requesting:', apiPath, 'Method:', init.method || 'GET', 'Headers:', Object.fromEntries(headers.entries()));
		const res = await fetch(apiPath, { ...init, headers });
	if (!res.ok) {
		const errorText = await res.text();
		console.error('[apiFetch] Error:', res.status, errorText);
		if (res.status === 401) {
			// Token expired or invalid - clear it
			localStorage.removeItem('token');
			console.warn('[apiFetch] Token invalid, cleared from storage');
			// Trigger a custom event to notify AuthContext
			window.dispatchEvent(new CustomEvent('auth:logout'));
		}
		throw new Error(errorText);
	}

	return res.json() as Promise<TResponse>;
}

// Avoid slash redirect to 127.0.0.1:7000 (browser strips Authorization on that hop).
const fetchConversations = () => apiFetch<ChatConversation[]>('/conversations/');
const fetchMessages = (conversationId: number) =>
	apiFetch<ChatMessageType[]>(`/conversations/${conversationId}/messages`);
const createConversation = () => apiFetch<ChatConversation>('/conversations/', { method: 'POST' });
const deleteConversation = (id: number) =>
	apiFetch<{ ok: boolean }>(`/conversations/${id}`, { method: 'DELETE' });
const sendChatMessage = (conversationId: number | null, content: string) =>
	apiFetch<ChatMessageType>('/chat/send', {
		method: 'POST',
		body: JSON.stringify({ conversation_id: conversationId, content }),
	});

export const ChatInterface: React.FC = () => {
	const { user, signOut } = useAuth();
	
	// Listen for token removal events (when 401 occurs)
	useEffect(() => {
		const handleStorageChange = (e: StorageEvent) => {
			if (e.key === 'token' && !e.newValue && user) {
				console.warn('[ChatInterface] Token removed, signing out');
				signOut();
			}
		};
		window.addEventListener('storage', handleStorageChange);
		return () => window.removeEventListener('storage', handleStorageChange);
	}, [user, signOut]);
	const [conversations, setConversations] = useState<ChatConversation[]>([]);
	const [currentConversationId, setCurrentConversationId] = useState<number | null>(null);
	const [messages, setMessages] = useState<ChatMessageType[]>([]);
	const [input, setInput] = useState('');
	const [loading, setLoading] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const [showAdmin, setShowAdmin] = useState(false);
	const messagesEndRef = useRef<HTMLDivElement>(null);

	useEffect(() => {
		// Only load conversations if user is authenticated
		if (user) {
			console.log('[ChatInterface] User authenticated, loading conversations');
			loadConversations();
		} else {
			console.warn('[ChatInterface] User not authenticated, skipping conversations load');
			// Clear conversations when user logs out
			setConversations([]);
			setMessages([]);
			setCurrentConversationId(null);
		}
	}, [user]);

	useEffect(() => {
		if (currentConversationId) {
			loadMessages(currentConversationId);
		} else {
			setMessages([]);
		}
	}, [currentConversationId]);

	useEffect(() => {
		messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
	}, [messages]);

	const loadConversations = async () => {
		try {
			const data = await fetchConversations();
			setConversations(data);
		} catch (err: any) {
			console.error('Failed to load conversations', err);
			// If 401 error, user will be redirected to login by App.tsx
			if (err?.message?.includes('401') || err?.message?.includes('Unauthorized')) {
				console.warn('[ChatInterface] Unauthorized, user will be redirected to login');
			}
		}
	};

	const loadMessages = async (conversationId: number) => {
		try {
			const data = await fetchMessages(conversationId);
			setMessages(data);
		} catch (err) {
			console.error('Failed to load messages', err);
		}
	};

	const createNewConversation = async () => {
		try {
			const data = await createConversation();
			setConversations((prev) => [data, ...prev]);
			return data;
		} catch (err) {
			console.error('Failed to create conversation', err);
			return null;
		}
	};

	const handleNewChat = async () => {
		const newConv = await createNewConversation();
		if (newConv) {
			setCurrentConversationId(newConv.id);
			setMessages([]);
			setError(null);
		}
	};

	const handleDeleteConversation = async (id: number) => {
		try {
			await deleteConversation(id);
			setConversations(prev => prev.filter(c => c.id !== id));
			if (currentConversationId === id) {
				setCurrentConversationId(null);
				setMessages([]);
			}
		} catch (err) {
			console.error('Failed to delete conversation', err);
		}
	};

	const handleSendMessage = async (e: React.FormEvent) => {
		e.preventDefault();
		if (!input.trim() || loading) return;

		setError(null);
		let conversationId = currentConversationId;

		if (!conversationId) {
			const newConv = await createNewConversation();
			if (!newConv) return;
			conversationId = newConv.id;
			setCurrentConversationId(conversationId);
		}

		const userMessageContent = input.trim();
		setInput('');
		setLoading(true);

		// optimistic update user message
		const tempUserMessage: ChatMessageType = {
			id: Date.now(),
			conversation_id: conversationId!,
			role: 'user',
			content: userMessageContent,
			created_at: new Date().toISOString(),
		};
		setMessages(prev => [...prev, tempUserMessage]);

		try {
			const assistantMessage = await sendChatMessage(conversationId, userMessageContent);
			setMessages(prev => [...prev, assistantMessage]);
			// refresh conversations to update timestamps
			loadConversations();
		} catch (err) {
			const defaultMsg = 'Xəta baş verdi';
			setError(err instanceof Error ? err.message : defaultMsg);
			console.error('Error sending message:', err);
		} finally {
			setLoading(false);
		}
	};

	return (
		<div className="flex h-screen bg-white dark:bg-gray-950">
			<Sidebar
				conversations={conversations}
				currentConversationId={currentConversationId}
				onNewChat={handleNewChat}
				onSelectConversation={(conversationId) => setCurrentConversationId(conversationId)}
				onDeleteConversation={handleDeleteConversation}
				onSignOut={signOut}
				userEmail={user?.username || ''}
				isAdmin={user?.role === 'admin'}
				onOpenAdmin={() => setShowAdmin(true)}
			/>

			<div className="flex-1 flex flex-col">
				<div className="flex-1 overflow-y-auto">
					{messages.length === 0 ? (
						<div className="flex items-center justify-center h-full">
							<div className="text-center">
								<h2 className="text-2xl font-bold text-gray-800 dark:text-gray-100 mb-2">Müdafiə Nazirliyinin Lokal Süni İntellekt Asistanı</h2>
								<p className="text-gray-600 dark:text-gray-300">Söhbətə başlamaq üçün mesaj göndərin</p>
							</div>
						</div>
					) : (
						<div className="divide-y divide-gray-200 dark:divide-gray-800">
							{messages.map((message) => (
								<ChatMessage
									key={message.id}
									role={message.role}
									content={message.content}
									timestamp={message.created_at}
								/>
							))}
						</div>
					)}
					<div ref={messagesEndRef} />
				</div>

				{error && (
					<div className="px-4 py-3 bg-red-50 dark:bg-red-900/30 border-t border-red-200 dark:border-red-800">
						<p className="text-sm text-red-700 dark:text-red-300">{error}</p>
					</div>
				)}

				<div className="border-t border-gray-200 dark:border-gray-800 p-4 bg-white/80 dark:bg-gray-900/80 backdrop-blur">
					<form onSubmit={handleSendMessage} className="flex gap-3">
						<input
							type="text"
							value={input}
							onChange={(e) => setInput(e.target.value)}
							placeholder="Mesajınızı yazın..."
							className="flex-1 px-4 py-3 border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 rounded-lg focus:ring-2 focus:ring-gray-400 focus:border-transparent outline-none"
							disabled={loading}
						/>
						<button
							type="submit"
							disabled={loading || !input.trim()}
							className="px-6 py-3 bg-gray-900 hover:bg-gray-800 text-white rounded-lg transition duration-200 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
						>
							{loading ? (
								<Loader2 className="w-5 h-5 animate-spin" />
							) : (
								<Send className="w-5 h-5" />
							)}
						</button>
					</form>
				</div>
			</div>
			{showAdmin && user?.role === 'admin' && (
				<AdminPanel onClose={() => setShowAdmin(false)} />
			)}
		</div>
	);
};
