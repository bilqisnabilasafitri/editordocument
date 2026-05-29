# ⚡ Quick Start Guide

## 🚀 Mulai dalam 3 langkah

### Step 1: Start Servers (3 Terminal)

**Terminal 1 - Real-time Sync Server**
```bash
npm run collab
```

**Terminal 2 - Web Server**
```bash
php artisan serve
```

**Terminal 3 - Asset Builder (opsional)**
```bash
npm run dev
```

### Step 2: Buka Browser
```
http://localhost:8000
```

### Step 3: Mulai Collaborate!
- Masukkan nama anda
- Buka di tab lain untuk test collaboration
- Lihat cursor orang lain bergerak real-time

---

## 📋 Testing Checklist

### Multi-User Editing ✅
- [ ] Buka 2 tab browser dengan nama berbeda
- [ ] Ketik di tab 1, lihat perubahan di tab 2 real-time
- [ ] Ketik di tab 2, lihat perubahan di tab 1 real-time

### Cursor Tracking ✅
- [ ] Lihat cursor warna berbeda di setiap tab
- [ ] Pindahkan kursor, lihat di tab lain
- [ ] Lihat nama user di atas cursor
- [ ] Cek panel "Active Collaborators"

### User Persistence ✅
- [ ] Masukkan nama "User A"
- [ ] Tutup tab/browser
- [ ] Buka kembali http://localhost:8000
- [ ] Nama "User A" muncul otomatis

### History ✅
- [ ] Buat beberapa perubahan di dokumen
- [ ] Klik tombol "📋 History"
- [ ] Lihat list revisi dengan waktu & nama editor
- [ ] Klik "Restore this version"
- [ ] Verifikasi dokumen kembali ke versi lama

---

## 🆘 Troubleshooting Cepat

| Problem | Solution |
|---------|----------|
| Cursor tidak muncul | Pastikan `npm run collab` running |
| User tidak tersimpan | Run `php artisan migrate` |
| History kosong | Refresh halaman, buat perubahan baru |
| Connection error | Clear browser cache, refresh page |
| Port already in use | Ganti port di `.env` atau kill process |

---

## 📊 Database Check

Verifikasi data di database:

```sql
-- Lihat collaborators
SELECT * FROM collaborators;

-- Lihat revisions
SELECT * FROM document_revisions ORDER BY created_at DESC;

-- Lihat documents
SELECT * FROM documents;
```

---

## 🎯 Features Summary

| Fitur | Status | Testing |
|-------|--------|---------|
| Multi-User Editing | ✅ Real-time CRDT sync | Buka 2 tab |
| Cursor Tracking | ✅ Real-time position | Gerakkan cursor |
| User Persistence | ✅ Save ke database | Refresh browser |
| Version History | ✅ Click 📋 History | Lihat revisions |
| User Management | ✅ Click 🔄 Switch | Ganti user |

---

## 📱 Browser Compatibility

- ✅ Chrome/Edge 90+
- ✅ Firefox 88+
- ✅ Safari 14+
- ✅ Opera 76+

---

**Ready? Start typing! 🚀**
