# Deployment Checklist

## Pre-deployment Tasks

### Backend Configuration
- [ ] Nginx `server_name` və `root` uyğunlaşdırılıb (`deploy/nginx-chatbot.conf.example`); lazım olsa `sites-enabled/default` söndürülüb
- [ ] Systemd: `PYTHONPATH=/opt/chatbot/site-packages` (`pip install --target` ilə) və ya qlobal pip üçün həmin sətir şərhdə (`deploy/chatbot-backend.service`)
- [ ] `/opt/chatbot/backend/.env` yaradılıb (`deploy/backend.env.example` əsasında)
- [ ] Systemd servisi port 7000 və `WorkingDirectory` düzgündür (`deploy/chatbot-backend.service`)
- [ ] `CORS_ORIGINS` real brauzer URL-ləri ilə doldurulub (oflayn şəbəkə IP və ya domen)
- [ ] `JWT_SECRET` prod üçün təsadüfi uzun dəyər
- [ ] Standart hesablar: `admin` / `Admin123!`, `user` / `User123!` — ilk girişdən sonra dəyişdirin

### Frontend Configuration
- [ ] Eyni hostdan `/api` ilə işləyirsə `VITE_API_BASE` boş buraxıla bilər; əks halda tam API ünvanı build-dən əvvəl verin
- [ ] `npm run build` internet olan maşında; serverə yalnız `frontend/dist` köçürülür (oflayn serverdə Node lazım deyil)

### Security
- [ ] `JWT_SECRET` yenilənib
- [ ] CORS yalnız etibarlı origin siyahısı
- [ ] SQLite `app.db` üçün `www-data` (və ya servis user) yazma icazəsi

## Server Setup (oflayn / venv olmadan)

### Initial Server Configuration
- [ ] `nginx`, `python3`, `python3-pip` quraşdırılıb (oflayn: `.deb` / mirror)
- [ ] Firewall (lazım olsa) SSH və HTTP/HTTPS
- [ ] `/opt/chatbot` strukturu və sahiblik

### Dependencies (internet olan maşında əvvəlcə)
- [ ] `pip download -r backend/requirements.txt -d wheels` nəticəsi serverə köçürülüb
- [ ] Backend: `pip install --target /opt/chatbot/site-packages ...` və ya `--break-system-packages` (bax: `DEPLOYMENT.md`)
- [ ] Systemd-də lazım olsa `PYTHONPATH=/opt/chatbot/site-packages`

### Code Deployment
- [ ] Layihə faylları `/opt/chatbot`-da (bax: `DEPLOYMENT.md` — serverə aparılacaq fayllar cədvəli)
- [ ] `backend/myenv/` və `frontend/node_modules/` serverə köçürülməyib
- [ ] Virtual environment **yox** — sistem `python3` + `pip install --target /opt/chatbot/site-packages` və systemd `PYTHONPATH`
- [ ] Frontend build `dist` yerləşdirilib

### Database Setup
- [ ] `app.db` mövcuddur və ya ilk işə düşəndə yaradılacaq
- [ ] Fayl icazələri düzgündür

### Service Configuration
- [ ] `chatbot-backend.service` kopyalanıb və `ExecStart` / `PYTHONPATH` yoxlanılıb
- [ ] `systemctl enable --now chatbot-backend`
- [ ] Nginx saytı aktivdir, `nginx -t` uğurlu

### SSL (isteğe bağlı, oflayn mühitdə adətən daxili CA)
- [ ] Sertifikat faylları konfiqurasiya edilib və ya yalnız HTTP daxili şəbəkə

## Post-deployment Verification

- [ ] `systemctl status chatbot-backend`
- [ ] Səhifə açılır, giriş: `admin` / `Admin123!`
- [ ] `/api/docs` Nginx üzərindən və ya birbaşa 127.0.0.1:7000 ilə yoxlanıb
- [ ] Ollama (əgər istifadə olunursa) `OLLAMA_BASE_URL` üzrə əlçatandır

## Maintenance

- [ ] Kod yeniləmə: fayllar + lazım olsa `pip` + `systemctl restart chatbot-backend`
- [ ] `app.db` backup strategiyası

## Diagnostic Commands

```bash
sudo systemctl status chatbot-backend
sudo journalctl -u chatbot-backend -f
sudo nginx -t && sudo systemctl reload nginx
curl -s -o /dev/null -w "%{http_code}" http://127.0.0.1:7000/api/docs
```
