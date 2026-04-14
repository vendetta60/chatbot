# Chatbot Sistem - Çalıştırma Talimatları

## Backend Başlat

```powershell
cd backend
.\myenv\Scripts\Activate.ps1
uvicorn app.main:app --host 127.0.0.1 --port 7000 --reload
```

## Frontend Başlat

```powershell
cd frontend
npm run dev
```

## Erişim

- **Frontend:** http://localhost:5173
- **API:** http://127.0.0.1:7000
- **API Docs:** http://127.0.0.1:7000/docs

## Giriş

- **Kullanıcı adı:** admin
- **Şifre:** admin
