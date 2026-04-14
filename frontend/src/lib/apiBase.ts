// In development: use relative path (Vite proxy will handle it)
// In production: use environment variable or absolute URL
export const API_BASE = (import.meta.env.VITE_API_BASE || '/api').replace(/\/+$/, '');

