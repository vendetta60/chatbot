import React from 'react';
import { Plus, MessageSquare, LogOut, Trash2, Settings } from 'lucide-react';

interface ChatConversation {
	id: number;
	title: string;
	created_at: string;
	updated_at: string;
}

interface SidebarProps {
	conversations: ChatConversation[];
	currentConversationId: number | null;
	onNewChat: () => void;
	onSelectConversation: (id: number) => void;
	onDeleteConversation: (id: number) => void;
	onSignOut: () => void;
	userEmail: string;
	isAdmin?: boolean;
	onOpenAdmin?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
	conversations,
	currentConversationId,
	onNewChat,
	onSelectConversation,
	onDeleteConversation,
	onSignOut,
	userEmail,
	isAdmin,
	onOpenAdmin,
}) => {
	return (
		<div className="w-64 bg-white dark:bg-gray-950 border-r border-gray-200 dark:border-gray-800 flex flex-col h-screen">
			<div className="p-4 border-b border-gray-200 dark:border-gray-800">
				<button
					onClick={onNewChat}
					className="w-full flex items-center justify-center gap-2 bg-gray-900 hover:bg-gray-800 text-white px-4 py-3 rounded-lg transition duration-200 font-medium"
				>
					<Plus className="w-5 h-5" />
					Yeni Söhbət
				</button>
			</div>

			<div className="flex-1 overflow-y-auto p-3">
				<div className="space-y-2">
					{conversations.map((conv) => (
						<div
							key={conv.id}
							className={`group relative flex items-center gap-3 px-3 py-3 rounded-lg cursor-pointer transition-colors ${
								currentConversationId === conv.id
									? 'bg-gray-100 dark:bg-gray-800'
									: 'hover:bg-gray-50 dark:hover:bg-gray-900'
							}`}
							onClick={() => onSelectConversation(conv.id)}
						>
							<MessageSquare className="w-4 h-4 text-gray-600 dark:text-gray-300 flex-shrink-0" />
							<span className="flex-1 text-sm text-gray-800 dark:text-gray-200 truncate">{conv.title}</span>
							<button
								onClick={(e) => {
									e.stopPropagation();
									onDeleteConversation(conv.id);
								}}
								className="opacity-0 group-hover:opacity-100 p-1 hover:bg-gray-200 dark:hover:bg-gray-800 rounded transition-opacity"
								title="Sil"
							>
								<Trash2 className="w-4 h-4 text-gray-600 dark:text-gray-300" />
							</button>
						</div>
					))}
				</div>
			</div>

			<div className="p-4 border-t border-gray-200 dark:border-gray-800 space-y-2">
				<div className="flex items-center justify-between px-2">
					<span className="text-sm text-gray-600 dark:text-gray-300 truncate">{userEmail}</span>
					{isAdmin && (
						<button onClick={onOpenAdmin} className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-200 hover:text-gray-900 dark:hover:text-white">
							<Settings className="w-4 h-4" />
							Admin Paneli
						</button>
					)}
				</div>
				<button
					onClick={onSignOut}
					className="w-full flex items-center justify-center gap-2 bg-gray-100 dark:bg-gray-900 hover:bg-gray-200 dark:hover:bg-gray-800 text-gray-800 dark:text-gray-200 px-4 py-2 rounded-lg transition duration-200 text-sm font-medium"
				>
					<LogOut className="w-4 h-4" />
					Çıxış
				</button>
			</div>
		</div>
	);
};
