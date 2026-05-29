# Setup & Running Guide 📖

## Fitur yang Sudah Diimplementasikan ✅

### 1. **User Tidak Perlu Login Lagi** 
- User disimpan di database `collaborators` table
- Nama user tersimpan di `localStorage` browser
- Saat kembali, user akan otomatis dimuat tanpa perlu input nama lagi
- Tombol "🔄 Switch User" untuk mengganti user

### 2. **Live Cursor Tracking**
- Ketika user 1 menggerakkan cursor, user 2 dapat melihatnya real-time
- Cursor ditampilkan dengan warna unik setiap user
- Nama user ditampilkan di atas cursor
- Status "Editing now" menunjukkan siapa yang aktif

### 3. **Version History**
- Klik tombol "📋 History" untuk membuka history modal
- Lihat semua versi dokumen dari yang terbaru
- Klik "Restore this version" untuk mengembalikan versi lama
- History tersimpan di database dengan info siapa yang edit

---

## Prerequisites 🔧

- PHP 8.2 atau lebih tinggi
- Node.js 18 atau lebih tinggi  
- MySQL atau SQLite
- Composer
- npm

---

## Installation Steps 📝

### 1. Install Dependencies

```bash
# Install PHP dependencies
composer install

# Install Node dependencies
npm install
```

### 2. Environment Setup

```bash
# Copy environment file
cp .env.example .env

# Generate app key
php artisan key:generate
```

### 3. Database Configuration

Edit `.env` file dan sesuaikan:
```env
DB_CONNECTION=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=editordocument
DB_USERNAME=root
DB_PASSWORD=
```

### 4. Run Migrations

```bash
php artisan migrate
```

Ini akan membuat tables:
- `documents` - Dokumen utama
- `document_revisions` - History setiap perubahan
- `collaborators` - User yang pernah edit

### 5. Build Frontend Assets

```bash
# Production build
npm run build

# Development build (with file watching)
npm run dev
```

### 6. Start Services

**Terminal 1 - Hocuspocus Server (Real-time Sync)**
```bash
npm run collab
# Output: Hocuspocus running on ws://127.0.0.1:1234
```

**Terminal 2 - Laravel Development Server**
```bash
php artisan serve
# Output: Server running on http://127.0.0.1:8000
```

**Terminal 3 - Build watcher (optional untuk development)**
```bash
npm run dev
```

### 7. Access the Editor

Buka browser dan kunjungi:
```
http://localhost:8000
```

---

## Testing Collaboration 🧪

### Test Multi-User Editing

1. **Buka Tab 1**: http://localhost:8000
   - Masukkan nama: "User A"
   - Ketik beberapa karakter

2. **Buka Tab 2**: http://localhost:8000 (bisa juga browser berbeda)
   - Masukkan nama: "User B"
   - Lihat perubahan dari User A real-time

3. **Buka Tab 3**: Lihat kedua user A dan B editing bersamaan

### Test Cursor Tracking

1. Pindahkan kursor di Tab 1
2. Lihat di Tab 2 cursor dari User A bergerak
3. Lihat nama user di atas cursor
4. Di panel "Active Collaborators" lihat semua user yang online

### Test Version History

1. Buat beberapa perubahan di dokumen
2. Klik tombol "📋 History"
3. Lihat semua versi dengan:
   - Waktu dibuat
   - Siapa yang edit
   - Preview konten
4. Klik "Restore this version" untuk kembali ke versi sebelumnya

### Test User Persistence

1. Kunjungi http://localhost:8000
2. Masukkan nama "John Doe"
3. Tutup tab/browser
4. Buka kembali http://localhost:8000
5. Nama "John Doe" akan muncul otomatis (tanpa perlu input lagi)
6. Klik "🔄 Switch User" untuk mengganti user

---

## Database Schema 📊

### collaborators table
```sql
- id (primary key)
- name (unique) - Nama user
- color - Warna unik untuk cursor
- documents_edited - Counter edit
- last_active - Timestamp aktivitas terakhir
- created_at
- updated_at
```

### document_revisions table
```sql
- id (primary key)
- document_id (foreign key)
- editor_name - Siapa yang edit
- content - Full HTML content
- change_summary - Tipe edit (Brief/Moderate/Major)
- character_count - Panjang dokumen
- created_at
- updated_at
```

---

## API Endpoints 🔌

### Collaborator Endpoints

```
POST   /collaborators/get-or-create
GET    /collaborators/active
GET    /collaborators
GET    /collaborators/{name}
PUT    /collaborators/{id}/activity
```

### Document Endpoints

```
GET    /
POST   /documents/{id}/update
GET    /documents/{id}/revisions
GET    /documents/{id}/revisions/{revision}
```

---

## Architecture Flow 🔄

```
┌─────────────────────────────────────────────┐
│   Browser 1 (User A)                       │
│  - Edit dokumen                            │
│  - Cursor position update                  │
└──────────────┬──────────────────────────────┘
               │ WebSocket
┌──────────────▼──────────────────────────────┐
│   Hocuspocus Server (ws://localhost:1234)  │
│  - CRDT synchronization                    │
│  - Awareness (cursor tracking)             │
│  - Multi-client coordination               │
└──────────────┬──────────────────────────────┘
               │ HTTP
┌──────────────▼──────────────────────────────┐
│   Laravel Backend (http://localhost:8000)  │
│  - Save revisions                          │
│  - User management                         │
│  - History API                             │
└──────────────┬──────────────────────────────┘
               │ Query
┌──────────────▼──────────────────────────────┐
│   MySQL Database                           │
│  - documents                               │
│  - document_revisions                      │
│  - collaborators                           │
└──────────────────────────────────────────────┘
```

---

## Troubleshooting 🔍

### Error: Connection refused (WebSocket)
```
Solusi:
- Pastikan: npm run collab berjalan di terminal
- Check: Server berjalan di ws://127.0.0.1:1234
- Lihat: Browser console untuk error detail
```

### Error: CSRF token mismatch
```
Solusi:
- Refresh halaman
- Clear browser cache
- Check: <meta name="csrf-token"> di HTML
```

### Error: User tidak tersimpan di database
```
Solusi:
- Pastikan migration sudah dijalankan: php artisan migrate
- Check: Tabel collaborators ada di database
- Lihat: Laravel logs di storage/logs/
```

### Cursor tidak terlihat
```
Solusi:
- Pastikan Hocuspocus server running
- Buka 2+ tab browser untuk test
- Check: WebSocket connection di browser DevTools
- Clear localStorage dan refresh
```

### History tidak load
```
Solusi:
- Pastikan database terhubung
- Check: document_revisions table punya data
- Lihat: Network tab di browser DevTools
- Run: php artisan migrate
```

---

## Development Commands 💻

```bash
# Build assets untuk production
npm run build

# Watch assets (development)
npm run dev

# Start Hocuspocus server
npm run collab

# Start Laravel server
php artisan serve

# Run migrations
php artisan migrate

# Clear cache
php artisan cache:clear

# View logs
tail -f storage/logs/laravel.log
```

---

## Key Files Struktur 📁

```
editordocument/
├── app/
│   ├── Models/
│   │   ├── Document.php
│   │   ├── DocumentRevision.php
│   │   └── Collaborator.php
│   ├── Http/Controllers/
│   │   ├── DocumentController.php
│   │   └── CollaboratorController.php
│   └── Events/
│       └── DocumentUpdated.php
├── database/
│   └── migrations/
│       ├── 2026_05_20_000000_add_tracking_to_document_revisions.php
│       └── 2026_05_20_000001_create_collaborators_table.php
├── resources/
│   ├── js/
│   │   └── app.js (Main editor logic)
│   ├── views/
│   │   └── editor.blade.php (UI)
│   └── css/
│       └── app.css
├── routes/
│   └── web.php (API routes)
├── server.js (Hocuspocus server)
└── vite.config.js (Frontend build)
```

---

## Performance Tips ⚡

- **Banyak Users**: Hocuspocus handle 100+ concurrent users
- **Large Documents**: CRDT efficient untuk dokumen besar
- **Real-time**: WebSocket untuk latency minimal
- **History**: Keep dalam database untuk persistence

---

## Security Notes 🔒

- CSRF token digunakan untuk API calls
- User data tersimpan plain text (consider enkripsi untuk production)
- WebSocket connection bisa di-upgrade dengan SSL/TLS
- Add authentication layer jika perlu multi-tenant

---

## Next Steps 🚀

Setelah setup berhasil:

1. ✅ Test collaboration dengan 2-3 user
2. ✅ Verifikasi cursor tracking berfungsi
3. ✅ Test history dan restore functionality
4. ✅ Check database punya data untuk setiap action
5. ✅ Optimize performance jika banyak users

---

**Enjoy collaborative editing! 🎉**
