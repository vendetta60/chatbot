import React, { useEffect, useState } from 'react';
import { API_BASE } from '../lib/apiBase';

function getToken(): string | null { return localStorage.getItem('token'); }

// Helper to ensure path starts with /api
const getApiPath = (path: string) => path.startsWith('/api') ? path : `/api${path}`;

async function apiGet<T>(path: string): Promise<T> {
	const res = await fetch(getApiPath(path), { headers: { 'Authorization': `Bearer ${getToken() || ''}` } });
	if (!res.ok) throw new Error(await res.text());
	return res.json();
}

async function apiPost<T>(path: string, body: any): Promise<T> {
	const res = await fetch(getApiPath(path), {
		method: 'POST',
		headers: { 'Authorization': `Bearer ${getToken() || ''}`, 'Content-Type': 'application/json' },
		body: JSON.stringify(body)
	});
	if (!res.ok) throw new Error(await res.text());
	return res.json();
}

async function apiPut<T>(path: string, body: any): Promise<T> {
	const res = await fetch(getApiPath(path), {
		method: 'PUT',
		headers: { 'Authorization': `Bearer ${getToken() || ''}`, 'Content-Type': 'application/json' },
		body: JSON.stringify(body)
	});
	if (!res.ok) throw new Error(await res.text());
	return res.json();
}

export const AdminPanel: React.FC<{ onClose: () => void }> = ({ onClose }) => {
	const [users, setUsers] = useState<{ id: number; username: string; role: string; }[]>([]);
	const [roleEdits, setRoleEdits] = useState<Record<number, string>>({});
	const [newUsername, setNewUsername] = useState('');
	const [newPassword, setNewPassword] = useState('');
	const [models, setModels] = useState<string[]>([]);
	const [selectedModel, setSelectedModel] = useState('');
	const [loading, setLoading] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const [success, setSuccess] = useState<string | null>(null);
	const [resetInputs, setResetInputs] = useState<Record<number, string>>({});
	const [showResetFor, setShowResetFor] = useState<number | null>(null);

	useEffect(() => {
		(async () => {
			try {
				const [usersData, settings, modelList] = await Promise.all([
					apiGet('/admin/users'),
					apiGet('/admin/settings'),
					apiGet('/admin/models')
				]);
			setUsers(usersData);
			setSelectedModel(settings.selected_model);
			setModels(modelList);
			if (modelList.length === 0) {
				setError('Ollama modelləri alınmadı. Zəhmət olmasa Ollama serverin işlək olduğuna əmin olun: ' + (import.meta.env.VITE_OLLAMA_BASE || 'http://localhost:11434'));
			}
		} catch (e: any) {
			setError(typeof e?.message === 'string' ? e.message : 'Xəta baş verdi');
		}
		})();
	}, []);

	const handleCreateUser = async (e: React.FormEvent) => {
		e.preventDefault();
		setError(null); setSuccess(null); setLoading(true);
		try {
			const user = await apiPost('/admin/users', { username: newUsername, password: newPassword });
			setUsers(prev => [user, ...prev]);
			setNewUsername(''); setNewPassword('');
			setSuccess('İstifadəçi yaradıldı');
		} catch (e: any) {
			setError(typeof e?.message === 'string' ? e.message : 'Xəta baş verdi');
		} finally {
			setLoading(false);
		}
	};

	const handleSaveModel = async () => {
		setError(null); setSuccess(null); setLoading(true);
		try {
			await apiPut('/admin/settings', { selected_model: selectedModel });
			setSuccess('Model saxlanıldı');
		} catch (e: any) {
			setError(typeof e?.message === 'string' ? e.message : 'Xəta baş verdi');
		} finally {
			setLoading(false);
		}
	};

	const handleSaveRole = async (userId: number) => {
		const role = roleEdits[userId];
		if (!role || role === users.find(u => u.id === userId)?.role) return;
		setLoading(true); setError(null); setSuccess(null);
		try {
			const updated = await apiPut(`/admin/users/${userId}/role?role=${encodeURIComponent(role)}`, {});
			setUsers(prev => prev.map(u => (u.id === userId ? updated : u)));
			setSuccess('Rol yeniləndi');
		} catch (e: any) {
			setError(typeof e?.message === 'string' ? e.message : 'Xəta baş verdi');
		} finally {
			setLoading(false);
		}
	};

	const handleResetPassword = async (userId: number) => {
		const pwd = resetInputs[userId];
		if (!pwd || pwd.length < 4) { setError('Şifrə ən az 4 simvol olmalıdır'); return; }
		setLoading(true); setError(null); setSuccess(null);
		try {
			await apiPost(`/admin/users/${userId}/password`, { new_password: pwd });
			setSuccess('Şifrə yeniləndi');
			setResetInputs(prev => ({ ...prev, [userId]: '' }));
			setShowResetFor(null);
		} catch (e: any) {
			setError(typeof e?.message === 'string' ? e.message : 'Xəta baş verdi');
		} finally {
			setLoading(false);
		}
	};

	return (
		<div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
			<div className="w-full max-w-6xl bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 rounded-2xl shadow-2xl overflow-hidden">
				<div className="flex items-center justify-between p-5 border-b dark:border-gray-800">
					<h2 className="text-2xl font-semibold">Admin Paneli</h2>
					<button onClick={onClose} className="text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white">Bağla</button>
				</div>
				<div className="p-6 grid xl:grid-cols-2 gap-8">
					<div>
						<h3 className="font-semibold mb-3">Model seçimi</h3>
						<div className="flex gap-3">
							<select value={selectedModel} onChange={(e) => setSelectedModel(e.target.value)} className="flex-1 border dark:border-gray-700 bg-white dark:bg-gray-800 rounded-lg px-3 py-2">
								{models.map(m => <option key={m} value={m}>{m}</option>)}
							</select>
							<button onClick={handleSaveModel} disabled={loading} className="px-4 py-2 bg-gray-900 text-white rounded-lg">Saxla</button>
						</div>
					</div>

					<div>
						<h3 className="font-semibold mb-3">Yeni istifadəçi</h3>
						<form onSubmit={handleCreateUser} className="space-y-3">
							<input value={newUsername} onChange={(e) => setNewUsername(e.target.value)} placeholder="İstifadəçi adı" className="w-full border dark:border-gray-700 bg-white dark:bg-gray-800 rounded-lg px-3 py-2" required />
							<input value={newPassword} onChange={(e) => setNewPassword(e.target.value)} placeholder="Şifrə" type="password" className="w-full border dark:border-gray-700 bg-white dark:bg-gray-800 rounded-lg px-3 py-2" required />
							<button type="submit" disabled={loading} className="px-4 py-2 bg-gray-900 text-white rounded-lg">Yarat</button>
						</form>
					</div>
				</div>

				<div className="px-6 pb-6">
					<h3 className="font-semibold mb-3">İstifadəçilər</h3>
					<div className="overflow-x-auto border dark:border-gray-800 rounded-lg">
						<table className="min-w-full text-sm">
							<thead className="bg-gray-50 dark:bg-gray-800">
								<tr>
									<th className="text-left px-4 py-2">ID</th>
									<th className="text-left px-4 py-2">İstifadəçi adı</th>
									<th className="text-left px-4 py-2">Rol</th>
									<th className="text-left px-4 py-2">Əməliyyat</th>
								</tr>
							</thead>
							<tbody>
								{users.map(u => (
									<tr key={u.id} className="border-t dark:border-gray-800">
										<td className="px-4 py-2">{u.id}</td>
										<td className="px-4 py-2">{u.username}</td>
										<td className="px-4 py-2">
											<select value={roleEdits[u.id] ?? u.role} onChange={e => setRoleEdits(prev => ({ ...prev, [u.id]: e.target.value }))} className="border dark:border-gray-700 bg-white dark:bg-gray-800 rounded px-2 py-1">
												<option value="user">user</option>
												<option value="admin">admin</option>
											</select>
										</td>
										<td className="px-4 py-2 space-x-2">
											<button onClick={() => handleSaveRole(u.id)} disabled={loading} className="px-3 py-1 bg-gray-900 text-white rounded">Yadda saxla</button>
											{showResetFor === u.id ? (
												<span className="inline-flex items-center gap-2">
													<input type="password" value={resetInputs[u.id] ?? ''} onChange={e => setResetInputs(p => ({ ...p, [u.id]: e.target.value }))} placeholder="Yeni şifrə" className="border dark:border-gray-700 bg-white dark:bg-gray-800 rounded px-2 py-1" />
													<button onClick={() => handleResetPassword(u.id)} className="px-3 py-1 bg-gray-100 dark:bg-gray-800 rounded">Saxla</button>
													<button onClick={() => setShowResetFor(null)} className="px-3 py-1">Ləğv et</button>
												</span>
											) : (
												<button onClick={() => setShowResetFor(u.id)} disabled={loading} className="px-3 py-1 bg-gray-100 dark:bg-gray-800 rounded">Şifrə sıfırla</button>
											)}
										</td>
									</tr>
								))}
							</tbody>
						</table>
					</div>
				</div>

				{(error || success) && (
					<div className={`p-4 ${error ? 'bg-red-50 text-red-700' : 'bg-green-50 text-green-700'} border-t dark:border-gray-800`}>
						{error || success}
					</div>
				)}
			</div>
		</div>
	);
};
