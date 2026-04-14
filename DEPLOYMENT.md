### Chatbot — Ubuntu + Nginx (internetsiz mühit, venv olmadan)

Layihə: FastAPI (Uvicorn) + SQLite `app.db` (layihə kökündə, `backend`-dən bir səviyyə yuxarı), statik React build Nginx ilə.

Repodakı hazır konfiqlər:

| Fayl | Təyinat |
|------|---------|
| `deploy/nginx-chatbot.conf.example` | Nginx saytı (Ubuntu `sites-available`) |
| `deploy/chatbot-backend.service` | systemd — `/usr/bin/python3`, venv **yox**, `PYTHONPATH` ilə `--target` paketləri |
| `deploy/backend.env.example` | `/opt/chatbot/backend/.env` üçün nümunə |

---

#### Serverə aparılacaq fayllar və qovluqlar

**Mütləq (produksiya işi üçün):**

| Nə köçürülür | Hara (Ubuntu nümunəsi) | Qeyd |
|--------------|------------------------|------|
| `backend/app/`, `backend/requirements.txt`, `backend/run.py` | `/opt/chatbot/backend/` | `backend/myenv/` (Windows venv) **köçürməyin** — serverdə lazım deyil |
| `frontend/dist/` məzmunu | `/opt/chatbot/frontend/dist/` | Əvvəlcə inkişaf maşınında `npm run build`; serverə **yalnız** `dist` |
| `deploy/` (istəyə görü) | `/opt/chatbot/deploy/` | Nginx/systemd nümunələrini serverdə saxlamaq üçün |

**Oflayn pip üçün (internet olmayan serverdə quraşdırmaq istəyirsinizsə):**

| Nə köçürülür | Hara |
|--------------|------|
| `wheels/` (internet olan maşında `pip download -r backend/requirements.txt -d wheels` ilə hazırlanmış) | `/opt/chatbot/wheels/` |

**Mühit və verilənlər:**

| Nə | Hara | Qeyd |
|----|------|------|
| `deploy/backend.env.example` → məzmunu uyğunlaşdırıb | `/opt/chatbot/backend/.env` | `JWT_SECRET`, `CORS_ORIGINS` və s. |
| `app.db` (mövcuddursa köhnə məlumat üçün) | `/opt/chatbot/app.db` | Yoxdursa backend ilk işə düşəndə yaradılır; yol `backend`-ə nisbətən `../app.db` |

**Köçürməyin (serverə ehtiyac yoxdur):** `frontend/node_modules/`, `backend/myenv/`, `__pycache__/`, `.git/`.

---

**Standart hesablar** (ilk işə düşəndə DB-də yoxdursa yaradılır; əl ilə DB açmağa ehtiyac yoxdur):

| İstifadəçi | Parol | Rol |
|------------|-------|-----|
| `admin` | `Admin123!` | admin |
| `user` | `User123!` | user |

Köhnə quraşdırmada parol hələ `admin` idisə, bir dəfəlik `Admin123!`-ə yenilənir.

---

#### 1) İnternet olan maşında hazırlıq (wheel arxivi)

Backend asılılıqlarını oflayn quraşdırmaq üçün:

```bash
pip download -r backend/requirements.txt -d wheels
```

`wheels`-i USB ilə Ubuntu serverə köçürün (məs. `/opt/chatbot/wheels`).

Frontend üçün: **build**-i də internet olan maşında edin və yalnız `frontend/dist` qovluğunu serverə atın (`npm` serverdə lazım olmaya bilər).

---

#### 2) Ubuntu paketləri (oflayn apt olarsa, mirror / `.deb` paketləri ilə eyni paketləri quraşdırın)

Minimal ehtiyac: `python3`, `python3-pip`, `nginx`. Təklif:

```bash
sudo apt update && sudo apt -y install nginx python3 python3-pip
```

`nodejs` yalnız **build** üçün lazımdır; serverdə statik `dist` istifadə edirsinizsə quraşdırmağa ehtiyac yoxdur.

---

#### 3) Layihə yeri

```bash
sudo mkdir -p /opt/chatbot
sudo chown -R "$USER:$USER" /opt/chatbot
# chatbot kodu + wheels + frontend/dist buraya kopyalanır
```

Struktur nümunəsi:

```
/opt/chatbot/
  app.db                 # (boş fayl və ya backend ilk işə düşəndə yaradılır)
  wheels/                # pip download nəticəsi
  backend/
  frontend/dist/         # npm run build çıxışı
```

---

#### 4) Backend: sistem Python, venv **yox**

**Tövsiyə (sistem paketlərini toxunmadan):** asılılıqları ayrıca qovluğa:

```bash
sudo mkdir -p /opt/chatbot/site-packages
sudo python3 -m pip install --target /opt/chatbot/site-packages \
  --no-index --find-links=/opt/chatbot/wheels -r /opt/chatbot/backend/requirements.txt
```

`deploy/chatbot-backend.service` artıq `Environment=PYTHONPATH=/opt/chatbot/site-packages` ilə gəlir (venv olmadan standart yol).

**Alternativ (Ubuntu 24.04+):** qlobal `site-packages` üçün (onda systemd faylında `Environment=PYTHONPATH=...` sətirini **şərhə alın**):

```bash
cd /opt/chatbot/backend
sudo python3 -m pip install --break-system-packages \
  --no-index --find-links=/opt/chatbot/wheels -r requirements.txt
```

Wheels yolu fərqlidirsə `--find-links` düzəldin.

Sınaq:

```bash
cd /opt/chatbot/backend
python3 -c "from app.main import app; print('OK')"
```

---

#### 5) Mühit dəyişənləri

`/opt/chatbot/backend/.env` (məsələn):

```bash
JWT_SECRET=uzun_təsadüfi_prod_secret
OLLAMA_BASE_URL=http://127.0.0.1:11434
OLLAMA_DEFAULT_MODEL=llama3.1:8b
# Brauzerin açdığı tam URL (vergüllə bir neçə)
CORS_ORIGINS=http://10.0.0.5,http://localhost
```

Frontend `dist` eyni Nginx hostundan `/api` ilə işləyirsə, əlavə `VITE_API_BASE` lazım deyil (default `/api`).

---

#### 6) Systemd (sistem `python3` + uvicorn)

Repodakı nümunə: `deploy/chatbot-backend.service`. Faylı kopyalayıb yolları düzəldin:

```bash
sudo cp /opt/chatbot/deploy/chatbot-backend.service /etc/systemd/system/chatbot-backend.service
sudo systemctl daemon-reload
sudo systemctl enable --now chatbot-backend
sudo systemctl status chatbot-backend --no-pager
```

---

#### 7) Nginx (Ubuntu)

1. Default sayt port 80-i tutmasın deyə (istəyə görü): `sudo rm -f /etc/nginx/sites-enabled/default`
2. Konfiq kopyalayın və `server_name`-i öz domen/IP-nizə uyğun dəyişin:

```bash
sudo cp /opt/chatbot/deploy/nginx-chatbot.conf.example /etc/nginx/sites-available/chatbot
sudo ln -sf /etc/nginx/sites-available/chatbot /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl reload nginx
```

- Statik fayllar: `root /opt/chatbot/frontend/dist`
- API: `location /api` → `127.0.0.1:7001` (upstream `chatbot_api`)
- Uzun LLM cavabları üçün `proxy_read_timeout` artırılıb (faylda 300s)

TLS üçün oflayn mühitdə daxili CA və ya əl ilə sertifikat faylları istifadə edin; `certbot` internet tələb edir. HTTPS nümunəsi `nginx-chatbot.conf.example` faylının sonundakı şərh blokundadır.

---

#### 8) İcazələr

`www-data` yazılı `app.db` üçün (SQLite):

```bash
sudo chown www-data:www-data /opt/chatbot/app.db
# və ya lazım olsa bütün /opt/chatbot üçün uyğun sahiblik
```

---

#### 9) Yeniləmə

- Kod dəyişibsə: faylları kopyalayın, `pip install ...` yalnız `requirements.txt` dəyişəndə.
- Frontend: yenidən `npm run build` (internet olan maşında), `dist`-i serverə kopyalayın.
- `sudo systemctl restart chatbot-backend && sudo systemctl reload nginx`

---

#### Qeydlər

- Ollama cavabları üçün serverdə Ollama işləməlidir və ya `OLLAMA_BASE_URL` əlçatan olmalıdır.
- Təhlükəsizlik: ilk girişdən sonra parolları və `JWT_SECRET`-i dəyişin.
- Ətraflı siyahı üçün `DEPLOYMENT_CHECKLIST.md`-ə baxın.
