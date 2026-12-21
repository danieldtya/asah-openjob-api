# OpenJob RESTful API versi 2

RESTful API untuk aplikasi rekrutmen internal perusahaan: data pengguna, perusahaan, kategori, lowongan kerja, lamaran, dan bookmark. Proyek ini adalah submission kelas **Belajar Fundamental Back-End dengan JavaScript** (Dicoding, Program Asah 2026).

Versi 2 menambahkan **upload CV/resume berformat PDF**, **caching dengan Redis**, dan **notifikasi email asinkron lewat RabbitMQ**. Proyek ini lulus seluruh pengujian Postman resmi versi 2 dari Dicoding, baik yang wajib maupun opsional (174 request, 418 assertion).

> ERD di bawah adalah ERD versi 1. Versi 2 menambahkan satu tabel, `documents`, yang dijelaskan di bagian [Desain database](#desain-database).

![ERD OpenJob](./ERD-OpenJob-versi-1.png)

---

## Daftar isi

1. [Tech stack](#tech-stack)
2. [Cara menjalankan](#cara-menjalankan)
3. [Fitur versi 2](#fitur-versi-2)
4. [Struktur proyek dan fungsi tiap bagian](#struktur-proyek-dan-fungsi-tiap-bagian)
5. [Alur sebuah request](#alur-sebuah-request)
6. [Daftar endpoint](#daftar-endpoint)
7. [Desain database](#desain-database)
8. [Apa yang saya pelajari](#apa-yang-saya-pelajari)
9. [Keputusan desain](#keputusan-desain)
10. [Ide pengembangan berikutnya](#ide-pengembangan-berikutnya)

---

## Tech stack

| Library | Kegunaan |
|---|---|
| [Express 5](https://expressjs.com/) | Framework HTTP server dan routing |
| [pg (node-postgres)](https://node-postgres.com/) | Driver untuk terhubung ke PostgreSQL |
| [node-pg-migrate](https://salsita.github.io/node-pg-migrate/) | Mengelola struktur tabel lewat migration |
| [Joi](https://joi.dev/) | Validasi data (body dan query) |
| [jsonwebtoken](https://github.com/auth0/node-jsonwebtoken) | Membuat dan memverifikasi JWT |
| [bcrypt](https://github.com/kelektiv/node.bcrypt.js) | Hashing password |
| [nanoid](https://github.com/ai/nanoid) | Membuat id unik, misalnya `user-xxxx` |
| [dotenv](https://github.com/motdotla/dotenv) | Membaca variabel dari file `.env` |
| [multer](https://github.com/expressjs/multer) | Menerima upload berkas (`multipart/form-data`) |
| [redis (node-redis)](https://github.com/redis/node-redis) | Client Redis untuk caching |
| [amqplib](https://github.com/amqp-node/amqplib) | Client RabbitMQ (protokol AMQP) untuk producer dan consumer |
| [Nodemailer](https://nodemailer.com/) | Mengirim email lewat SMTP dari consumer |
| nodemon (dev) | Restart server otomatis saat kode berubah |

Proyek ini memakai **ES Module** (`"type": "module"` di `package.json`), jadi sintaksnya `import`/`export`, bukan `require`.

---

## Cara menjalankan

**Prasyarat:** Node.js, PostgreSQL, Redis, dan RabbitMQ sudah terinstal dan berjalan, serta punya akun SMTP untuk mengirim email (misalnya [Mailtrap](https://mailtrap.io/), gratis untuk pengujian).

1. Buat user dan database di PostgreSQL:
   ```sql
   CREATE USER openjob WITH PASSWORD 'password_anda';
   CREATE DATABASE openjob OWNER openjob;
   ```
2. Salin `.env.example` menjadi `.env`, lalu isi nilainya:
   ```
   HOST=localhost
   PORT=3000

   PGUSER=openjob
   PGPASSWORD=password_anda
   PGDATABASE=openjob
   PGHOST=localhost
   PGPORT=5432

   ACCESS_TOKEN_KEY=string_acak_panjang
   REFRESH_TOKEN_KEY=string_acak_panjang_lainnya
   ACCESS_TOKEN_AGE=10800

   REDIS_HOST=localhost
   REDIS_PORT=6379

   RABBITMQ_HOST=localhost
   RABBITMQ_PORT=5672
   RABBITMQ_USER=guest
   RABBITMQ_PASSWORD=guest

   MAIL_HOST=sandbox.smtp.mailtrap.io
   MAIL_PORT=2525
   MAIL_USER=username_mailtrap
   MAIL_PASSWORD=password_mailtrap
   ```
   String acak untuk token bisa dibuat dengan:
   ```bash
   node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
   ```
3. Instal dependency dan buat tabel:
   ```bash
   npm install
   npm run migrate up
   ```
4. Jalankan **dua proses** di dua terminal terpisah:
   ```bash
   # terminal 1: RESTful API
   npm run start:dev

   # terminal 2: consumer pengirim email
   npm run start:consumer
   ```
5. Server berjalan di `http://localhost:3000`. Berkas yang diunggah disimpan di folder `uploads/documents/` (dibuat otomatis dan tidak ikut ter-push ke Git).

**Menjalankan pengujian Postman:** import collection dan environment dari Dicoding, pilih environment **OpenJob API**, lalu jalankan lewat *Run collection*. Hal yang perlu diperhatikan:

- Pengujian harus dimulai dari **database dan cache yang kosong**.
- Request **Upload Document with Valid PDF** menunjuk ke berkas di komputer pembuat soal. Buka request tersebut, lalu di tab *Body* pilih berkas PDF milikmu sendiri (maksimal 5 MB) pada field `document`.
- Jalankan consumer sebelum pengujian agar email notifikasi benar-benar terkirim.

Untuk mereset database dan cache:

```bash
npm run migrate down -- 8
npm run migrate up
redis-cli flushall
```

Pengujian juga bisa dijalankan dari terminal dengan Newman:

```bash
npx newman run "<file collection>.json" -e "<file environment>.json"
```

### Script npm

| Script | Fungsi |
|---|---|
| `npm run start` | Menjalankan server (produksi) |
| `npm run start:dev` | Menjalankan server dengan nodemon (development) |
| `npm run start:consumer` | Menjalankan consumer RabbitMQ yang mengirim email notifikasi |
| `npm run migrate up` | Menjalankan semua migration yang belum dijalankan |
| `npm run migrate down -- N` | Membatalkan N migration terakhir |
| `npm run migrate create nama-migration` | Membuat file migration baru (otomatis bertimestamp) |

---

## Fitur versi 2

### 1. Upload dokumen PDF (multer)

- Endpoint `POST /documents` menerima `multipart/form-data` dengan field `document`.
- Validasi berlapis:
  1. **Ukuran** maksimal 5 MB lewat `limits.fileSize` multer. Berkas yang lebih besar ditolak dengan **413 Payload Too Large**.
  2. **MIME type dan ekstensi** dicek di `fileFilter` sebelum berkas ditulis ke disk: harus `application/pdf` dan berakhiran `.pdf`.
  3. **Isi berkas** dicek setelah tersimpan: berkas PDF asli selalu diawali byte `%PDF-` (*magic bytes*). Header MIME dari client bisa dipalsukan, jadi pemeriksaan ini mencegah berkas lain yang hanya diberi nama `.pdf`. Berkas yang gagal langsung dihapus dari disk.
- Nama berkas di disk dibuat oleh server (`<timestamp>-<nanoid>.pdf`), sedangkan nama aslinya disimpan di tabel `documents`.
- `GET /documents/:id` mengirim berkas dengan `Content-Type: application/pdf` dan `Content-Disposition: inline`, sehingga PDF langsung tampil di browser.
- Hanya pengunggah yang boleh menghapus dokumennya (403 untuk user lain). Menghapus dokumen juga menghapus berkasnya dari disk.

### 2. Caching dengan Redis

Pola yang dipakai adalah **cache-aside**: cek cache dulu; jika tidak ada, ambil dari database lalu simpan ke cache selama **1 jam**. Setiap response dari endpoint yang di-cache membawa header `X-Data-Source` bernilai `cache` atau `database`.

| Endpoint yang di-cache | Key Redis | Cache dihapus saat |
|---|---|---|
| `GET /companies/:id` | `companies:<id>` | perusahaan dibuat, diubah, atau dihapus |
| `GET /users/:id` | `users:<id>` | data user berubah (belum ada endpoint ubah user) |
| `GET /applications/:id` | `applications:<id>` | lamaran diubah atau dihapus |
| `GET /applications/user/:userId` | `applications:user:<userId>` | lamaran dibuat, diubah, atau dihapus |
| `GET /applications/job/:jobId` | `applications:job:<jobId>` | lamaran dibuat, diubah, atau dihapus |
| `GET /bookmarks` | `bookmarks:user:<userId>` | bookmark ditambah atau dihapus |

Nama key dikumpulkan di `cacheKeys` (`src/cache/CacheService.js`) agar tempat menyimpan dan tempat menghapus cache tidak mungkin salah ketik.

Jika Redis mati, API **tetap berjalan** dan langsung membaca dari database (`disableOfflineQueue` membuat perintah Redis langsung gagal alih-alih menunggu). Cache bersifat mempercepat, bukan syarat agar API berfungsi.

### 3. Notifikasi lamaran dengan RabbitMQ dan Nodemailer

```
Kandidat ──POST /applications──▶ API ──simpan──▶ PostgreSQL
                                  │
                                  └─publish { application_id }──▶ queue "applications:created"
                                                                          │
                                   consumer.js ◀──────────consume─────────┘
                                       │
                                       ├─ query: lamaran + pelamar + lowongan + perusahaan + pemilik
                                       └─ kirim email ke PEMILIK lowongan (Nodemailer)
```

- **Producer** (`src/mq/ProducerService.js`) mengirim pesan yang hanya berisi `application_id`, setelah lamaran berhasil disimpan. Pengiriman tidak ditunggu (*fire-and-forget*), sehingga response ke kandidat tetap cepat. Lamaran yang gagal (duplikat, lowongan tidak ada, tanpa token) tidak pernah mengirim pesan.
- **Consumer** (`src/consumer.js`) adalah program terpisah. Ia mengambil semua data email langsung dari database: tabel `users` di-JOIN dua kali, sekali sebagai pelamar dan sekali sebagai pemilik perusahaan (`companies.owner_id`). Email berisi nama pelamar, email pelamar, dan tanggal lamaran, lalu dikirim **ke pemilik lowongan, bukan ke pelamar**.
- Consumer menerima hingga 10 pesan sekaligus (`prefetch(10)`), sehingga data setiap lamaran **langsung diambil dari database begitu pesan masuk**, sebelum lamaran sempat dihapus.
- Pengiriman email **diantrekan satu per satu dengan jeda** (bawaan 1,5 detik, bisa diatur lewat `MAIL_MIN_INTERVAL_MS`) karena layanan SMTP gratis seperti Mailtrap membatasi jumlah email per detik. Jika server SMTP menolak sementara (misalnya `550 Too many emails per second`), email dicoba ulang hingga 4 kali dengan jeda 2, 4, 8, lalu 16 detik.
- Pesan di-`ack` setelah email terkirim. Jika tetap gagal (misalnya kredensial SMTP salah), pesan di-`nack` tanpa dikirim ulang agar tidak terjadi perulangan tanpa akhir. Queue dibuat `durable` dan pesan `persistent` agar tidak hilang jika RabbitMQ restart.
- Kredensial RabbitMQ (`RABBITMQ_*`) dan SMTP (`MAIL_*`) dibaca dari environment variables.

---

## Struktur proyek dan fungsi tiap bagian

```
openjob-api/
├── migrations/              # struktur tabel, satu file per perubahan
├── src/
│   ├── server.js            # entry point API: baca .env, nyalakan server
│   ├── consumer.js          # entry point consumer RabbitMQ (program terpisah)
│   ├── app.js               # merakit service, controller, route, middleware
│   ├── cache/               # CacheService (Redis) dan daftar key cache
│   ├── config/rabbitmq.js   # nama queue dan URL koneksi RabbitMQ
│   ├── mq/                  # ProducerService (mengirim pesan ke RabbitMQ)
│   ├── consumer/            # query data notifikasi dan pengirim email
│   ├── db/pool.js           # koneksi ke PostgreSQL
│   ├── exceptions/          # kelas error custom
│   ├── middlewares/         # auth, validate, upload (multer), errorHandler
│   ├── validator/           # schema Joi per resource
│   ├── routes/              # daftar endpoint per resource
│   ├── controllers/         # menerima request, mengirim response
│   ├── services/            # query ke database
│   ├── tokenize/            # membuat dan memverifikasi JWT
│   └── utils/response.js    # helper format response success/failed
├── uploads/documents/       # berkas PDF hasil upload (tidak di-commit)
├── ERD-OpenJob-versi-1.png
├── .env.example
└── package.json
```

Proyek ini memakai pola **layered architecture**: setiap lapisan punya satu tanggung jawab dan hanya berbicara dengan lapisan di sebelahnya.

| Lapisan | Tanggung jawab | Contoh |
|---|---|---|
| **routes** | Memetakan method + path ke handler, dan memasang middleware yang dibutuhkan | `router.post('/', auth, validate(jobPayloadSchema), controller.postJob)` |
| **middlewares** | Pemeriksaan yang berlaku untuk banyak endpoint | cek token, validasi body, menangani error |
| **controllers** | Mengambil data dari `req`, memanggil service, membentuk response | `JobsController.postJob` |
| **services** | Logika bisnis dan query SQL | `JobsService.addJob` |
| **db** | Satu koneksi pool yang dipakai bersama | `pool.query(...)` |

Keuntungannya: controller tidak tahu apa-apa soal SQL, dan service tidak tahu apa-apa soal HTTP. Kalau suatu saat database diganti, yang diubah cukup lapisan service.

### Penjelasan file penting

- **`src/app.js`** adalah tempat semua bagian dirakit (*dependency injection* manual). Service dibuat lebih dulu, lalu dimasukkan ke controller lewat constructor. Contohnya, `JobsService` menerima `CompaniesService` dan `CategoriesService` karena saat membuat lowongan, perusahaan dan kategorinya harus dicek dulu.
- **`src/db/pool.js`** membuat `pg.Pool` tanpa parameter. node-postgres otomatis membaca `PGUSER`, `PGPASSWORD`, `PGDATABASE`, `PGHOST`, dan `PGPORT` dari environment, jadi kredensial tidak pernah ditulis di kode. File ini juga mengubah kolom `BIGINT` (gaji) dari string menjadi number.
- **`src/middlewares/auth.js`** membaca header `Authorization: Bearer <token>`, memverifikasi token dengan `ACCESS_TOKEN_KEY`, lalu menyimpan id user di `req.user`. Kalau gagal, ia melempar `AuthenticationError` (401).
- **`src/middlewares/validate.js`** adalah middleware generik: `validate(schema)` untuk body, `validate(schema, 'query')` untuk query string. Kalau data tidak sesuai schema, ia melempar `InvariantError` (400).
- **`src/middlewares/errorHandler.js`** adalah satu-satunya tempat error diubah menjadi response. Error custom dikirim dengan status code masing-masing, error constraint PostgreSQL (`23505` duplikat, `23503` foreign key) diterjemahkan menjadi 400/404, dan sisanya menjadi 500.
- **`src/exceptions/index.js`** berisi hierarki error: `ClientError` sebagai induk, dengan turunan `InvariantError` (400), `AuthenticationError` (401), `AuthorizationError` (403), dan `NotFoundError` (404).
- **`src/tokenize/TokenManager.js`** membuat access token (berlaku 3 jam) dan refresh token, serta memverifikasi keduanya dengan secret key yang berbeda.

---

## Alur sebuah request

Contoh: `POST /jobs` dengan header `Authorization: Bearer <token>`.

```
Client
  │
  ▼
express.json()          → body JSON di-parse menjadi objek req.body
  │
  ▼
routes/jobs.js          → path cocok dengan POST /jobs
  │
  ▼
middleware auth         → token valid? simpan req.user.id  (gagal: 401)
  │
  ▼
middleware validate     → body sesuai jobPayloadSchema?    (gagal: 400)
  │
  ▼
JobsController.postJob  → ambil req.body, panggil service
  │
  ▼
JobsService.addJob      → cek company & category ada?      (gagal: 404)
                          INSERT ke tabel jobs
  │
  ▼
response 201            → { status: "success", message, data: { id } }
```

Kalau di langkah mana pun terjadi `throw`, Express langsung melompat ke **errorHandler**, yang mengirim `{ status: "failed", message }` dengan status code yang sesuai. Express 5 otomatis meneruskan error dari fungsi `async`, jadi controller tidak perlu `try/catch`.

### Format response

```json
// sukses
{ "status": "success", "message": "...", "data": { ... } }

// gagal (4xx)
{ "status": "failed", "message": "..." }

// error server (500)
{ "status": "error", "message": "Maaf, terjadi kegagalan pada server kami." }
```

---

## Daftar endpoint

🔓 = publik, 🔒 = wajib `Authorization: Bearer <access_token>`

### Users dan autentikasi

| Method | Path | Akses | Fungsi |
|---|---|---|---|
| POST | `/users` | 🔓 | Registrasi |
| GET | `/users/:id` | 🔓 | Detail user |
| POST | `/authentications` | 🔓 | Login, mendapat access + refresh token |
| PUT | `/authentications` | 🔓 | Memperbarui access token dengan refresh token |
| DELETE | `/authentications` | 🔒 | Logout (hapus refresh token) |

### Profile

| Method | Path | Akses | Fungsi |
|---|---|---|---|
| GET | `/profile` | 🔒 | Profil user yang sedang login |
| GET | `/profile/applications` | 🔒 | Lamaran milik user yang login |
| GET | `/profile/bookmarks` | 🔒 | Bookmark milik user yang login |

### Companies dan categories

| Method | Path | Akses | Fungsi |
|---|---|---|---|
| GET | `/companies` | 🔓 | Daftar perusahaan |
| GET | `/companies/:id` | 🔓 | Detail perusahaan |
| POST | `/companies` | 🔒 | Tambah perusahaan |
| PUT | `/companies/:id` | 🔒 | Ubah perusahaan |
| DELETE | `/companies/:id` | 🔒 | Hapus perusahaan |
| GET | `/categories` | 🔓 | Daftar kategori |
| GET | `/categories/:id` | 🔓 | Detail kategori |
| POST | `/categories` | 🔒 | Tambah kategori |
| PUT | `/categories/:id` | 🔒 | Ubah kategori |
| DELETE | `/categories/:id` | 🔒 | Hapus kategori |

### Jobs dan bookmarks

| Method | Path | Akses | Fungsi |
|---|---|---|---|
| GET | `/jobs` | 🔓 | Daftar lowongan, mendukung `?title=` dan `?company-name=` |
| GET | `/jobs/company/:companyId` | 🔓 | Lowongan per perusahaan |
| GET | `/jobs/category/:categoryId` | 🔓 | Lowongan per kategori |
| GET | `/jobs/:id` | 🔓 | Detail lowongan |
| POST | `/jobs` | 🔒 | Tambah lowongan |
| PUT | `/jobs/:id` | 🔒 | Ubah lowongan |
| DELETE | `/jobs/:id` | 🔒 | Hapus lowongan |
| POST | `/jobs/:jobId/bookmark` | 🔒 | Simpan lowongan ke bookmark |
| GET | `/jobs/:jobId/bookmark/:id` | 🔒 | Detail bookmark |
| DELETE | `/jobs/:jobId/bookmark` | 🔒 | Hapus bookmark |
| GET | `/bookmarks` | 🔒 | Semua bookmark user yang login |

### Documents

| Method | Path | Akses | Fungsi |
|---|---|---|---|
| POST | `/documents` | 🔒 | Unggah CV/resume PDF (field `document`, maks. 5 MB) |
| GET | `/documents` | 🔓 | Daftar dokumen |
| GET | `/documents/:id` | 🔓 | Menampilkan berkas PDF |
| DELETE | `/documents/:id` | 🔒 | Hapus dokumen (hanya pengunggah) |

### Applications (semua 🔒)

| Method | Path | Fungsi |
|---|---|---|
| POST | `/applications` | Melamar lowongan |
| GET | `/applications` | Semua lamaran |
| GET | `/applications/:id` | Detail lamaran |
| GET | `/applications/user/:userId` | Lamaran per user |
| GET | `/applications/job/:jobId` | Lamaran per lowongan |
| PUT | `/applications/:id` | Ubah status lamaran |
| DELETE | `/applications/:id` | Hapus lamaran |

### Contoh payload `POST /jobs`

```json
{
  "company_id": "company-xxxx",
  "category_id": "category-xxxx",
  "title": "Senior Backend Developer",
  "description": "We are looking for experienced backend developer",
  "job_type": "full-time",
  "experience_level": "senior",
  "location_type": "remote",
  "location_city": "Jakarta",
  "salary_min": 15000000,
  "salary_max": 25000000,
  "is_salary_visible": true,
  "status": "open"
}
```

Wajib: `company_id`, `category_id`, `title`. Nilai yang diterima:

- `job_type`: `full-time`, `part-time`, `contract`, `internship`, `freelance`
- `experience_level`: `entry`, `junior`, `mid`, `senior`, `lead`
- `location_type`: `remote`, `onsite`, `hybrid`
- `status`: `open`, `close`

---

## Desain database

Ada 8 tabel, masing-masing dibuat oleh satu file migration:

| Tabel | Isi | Relasi |
|---|---|---|
| `users` | akun pengguna (password di-hash) | punya banyak companies, applications, bookmarks |
| `authentications` | refresh token yang masih aktif | berdiri sendiri |
| `companies` | data perusahaan | milik satu user (`owner_id`), punya banyak jobs |
| `categories` | kategori pekerjaan | punya banyak jobs |
| `jobs` | lowongan kerja | milik satu company dan satu category |
| `applications` | lamaran | menghubungkan users dan jobs |
| `bookmarks` | lowongan yang disimpan | menghubungkan users dan jobs |
| `documents` *(v2)* | metadata berkas PDF: nama di disk, nama asli, MIME type, ukuran | milik satu user (`user_id`) |

`applications` dan `bookmarks` adalah **tabel penghubung** untuk relasi many-to-many: satu user bisa melamar banyak lowongan, dan satu lowongan bisa dilamar banyak user.

**Constraint penting:**

- `users.email` bersifat **UNIQUE**: satu email hanya untuk satu akun.
- `applications(user_id, job_id)` dan `bookmarks(user_id, job_id)` bersifat **UNIQUE**: user tidak bisa melamar atau mem-bookmark lowongan yang sama dua kali.
- Semua foreign key memakai `ON DELETE CASCADE`: kalau perusahaan dihapus, lowongan beserta lamaran dan bookmark-nya ikut terhapus, sehingga tidak ada data yatim (*orphan*).
- Ada index di `jobs.company_id` dan `jobs.category_id` karena keduanya sering dipakai untuk filter.

---

## Apa yang saya pelajari

### 1. Middleware

Middleware adalah fungsi `(req, res, next)` yang berjalan sebelum handler. Ia bisa menghentikan request (dengan `throw` atau mengirim response) atau meneruskannya (`next()`). Dengan middleware, logika yang berulang (cek token, validasi) cukup ditulis sekali lalu dipasang di banyak route.

- **Urutan pemasangan berpengaruh.** `auth` dipasang sebelum `validate`, jadi request tanpa token langsung ditolak 401 tanpa membuang waktu memvalidasi body.
- **Error-handling middleware** punya 4 parameter `(err, req, res, next)` dan harus dipasang paling akhir.
- **Middleware level router**: `router.use(auth)` di `routes/applications.js` melindungi semua endpoint di router itu sekaligus.
- Perbedaan **built-in** (`express.json()`, `express.static`) dan **third-party** (`helmet`, `morgan`, `cookie-parser`).

### 2. Validasi data

- Jangan pernah percaya input dari client. Joi memastikan tipe, format, dan field wajib sebelum data menyentuh database.
- Validasi yang sama dipakai untuk body (`POST /jobs`) dan query (`GET /jobs?title=`).
- `Joi.ref()` bisa membandingkan antar field, misalnya `salary_max` tidak boleh lebih kecil dari `salary_min`.
- Validasi bukan satu-satunya pertahanan. Di service, semua query memakai **parameterized query** (`$1, $2`) sehingga input tidak pernah disambung langsung ke string SQL. Inilah perlindungan utama terhadap SQL injection.

### 3. Database dan migration

- **Migration** adalah riwayat perubahan struktur database dalam bentuk kode. Setiap anggota tim (dan reviewer) cukup menjalankan `npm run migrate up` untuk mendapatkan struktur yang sama persis.
- Nama file migration diawali **timestamp** supaya urutannya pasti. Karena itu file harus dibuat lewat `npm run migrate create`, bukan dibuat manual.
- Setiap migration punya `up` (menerapkan) dan `down` (membatalkan), sehingga perubahan bisa di-rollback.
- **Connection pool** memakai ulang koneksi ke database, sehingga tidak perlu membuka koneksi baru di setiap request.
- **JOIN** dipakai untuk menampilkan `company_name` dan `category_name` di daftar lowongan tanpa menyimpan data ganda.
- Pencarian memakai `ILIKE '%kata%'` agar tidak peka huruf besar-kecil.

### 4. Normalisasi

- **1NF**: setiap kolom berisi satu nilai (atomik).
- **2NF dan 3NF**: data yang bergantung pada entitas lain dipisah ke tabelnya sendiri. Nama perusahaan tidak disimpan di tabel `jobs`, tetapi diambil lewat `company_id`. Kalau nama perusahaan berubah, cukup diubah di satu tempat.
- Relasi **many-to-many** diselesaikan dengan tabel penghubung (`applications`, `bookmarks`).
- **ERD** membantu melihat seluruh relasi sebelum menulis migration.

### 5. Autentikasi dan otorisasi

- **Autentikasi** menjawab "kamu siapa?" (login). **Otorisasi** menjawab "kamu boleh melakukan ini?" (misalnya user tidak boleh melamar atas nama user lain, sehingga API mengembalikan 403).
- **Password tidak pernah disimpan apa adanya.** bcrypt menyimpan hash-nya, lalu `bcrypt.compare` mencocokkan saat login. Pesan error login dibuat sama untuk "email tidak ada" dan "password salah" agar penyerang tidak bisa menebak email mana yang terdaftar.
- **JWT** terdiri dari header, payload, dan signature. Payload (berisi `id` user) hanya di-encode, bukan dienkripsi, jadi jangan menaruh data rahasia di dalamnya. Signature memastikan token tidak bisa dipalsukan tanpa secret key.
- **Access token vs refresh token:**
  - Access token berumur pendek (3 jam) dan dikirim di setiap request.
  - Refresh token berumur panjang, disimpan di database, dan hanya dipakai untuk meminta access token baru.
  - Karena refresh token tercatat di database, logout bisa benar-benar "mencabut" sesi dengan menghapusnya. Itulah sebabnya refresh setelah logout ditolak.
  - Secret key keduanya berbeda, sehingga access token tidak bisa dipakai sebagai refresh token.
- API ini **stateless**: tidak memakai session atau cookie. Server tidak menyimpan status login di memori; semua informasi ada di token.

### 6. Error handling terpusat

- Daripada setiap controller membuat response error sendiri, semua error dilempar (`throw`) dan ditangkap di satu tempat (`errorHandler`).
- Kelas error custom membawa status code-nya sendiri, jadi kode service cukup menulis `throw new NotFoundError('...')`.
- Error dari PostgreSQL (misalnya pelanggaran unique constraint) juga diterjemahkan menjadi response yang ramah, bukan 500.
- Detail error server hanya dicetak di log, tidak dikirim ke client.

### 7. Routing

- **Urutan route berpengaruh.** `/jobs/company/:companyId` harus didaftarkan sebelum `/jobs/:id`. Kalau terbalik, kata `company` akan dianggap sebagai `:id`.
- Status code yang tepat: 200 (OK), 201 (dibuat), 400 (input salah), 401 (belum login atau token tidak valid), 403 (tidak berhak), 404 (tidak ditemukan), 500 (kesalahan server).
- Endpoint filter seperti `/jobs/company/xxx` mengembalikan **200 dengan array kosong** jika tidak ada hasil, bukan 404, karena "tidak ada hasil" bukanlah error.

### 8. Konfigurasi dan keamanan

- Semua konfigurasi (kredensial database, secret key, host, port) ada di `.env`, dan `.env` dimasukkan ke `.gitignore` agar tidak ikut ter-push. `.env.example` disediakan sebagai template tanpa nilai rahasia.

### 9. Pengujian API

- Collection Postman dari Dicoding adalah **API testing** berjenis black-box: ia hanya mengirim request dan memeriksa response, tanpa melihat kode.
- Di dalamnya ada **negative testing** (input salah, tanpa token) dan **data-driven testing** (satu request diulang dengan beberapa payload lewat `setNextRequest`).
- Tes saling bergantung (token dan id disimpan ke environment), sehingga harus dijalankan berurutan lewat Collection Runner dan dimulai dari database kosong.
- **Newman** menjalankan collection yang sama dari terminal, sehingga bisa dipakai di pipeline CI.
- Collection seperti ini berfungsi sebagai **kontrak API**: spesifikasi yang bisa dijalankan dan dicek otomatis.

---

## Keputusan desain

Beberapa hal tidak diatur oleh spesifikasi Dicoding, jadi saya memutuskannya sendiri:

- **Pelamar diambil dari access token**, bukan dari body. `user_id` di body boleh dikirim, tapi jika berbeda dengan user yang login, API mengembalikan 403.
- **Lowongan berstatus `close` tidak bisa dilamar** (400).
- **Perusahaan menyimpan `owner_id`**, yaitu user yang membuatnya.
- **Id dibuat dengan nanoid dan prefix** (`user-`, `job-`, dst.), sehingga dari id saja sudah terlihat jenis datanya.
- **Response detail dan list ikut menyertakan data relasi** (misalnya `company_name` di lowongan, `job_title` di lamaran) agar client tidak perlu request tambahan.
- **Endpoint daftar mengembalikan versi ringkas**, sedangkan endpoint detail mengembalikan data lengkap. Contohnya, `GET /jobs` tidak menyertakan `description` dan timestamp, sedangkan `GET /jobs/:id` menyertakannya.
- **Setiap refresh token unik** berkat klaim `jti` (`jwtid`). Di versi 1, dua login dalam detik yang sama menghasilkan token identik sehingga login kedua gagal karena bentrok dengan primary key tabel `authentications`.
- **Redis dan RabbitMQ tidak menjadi titik gagal API.** Jika Redis mati, API membaca langsung dari database. Jika RabbitMQ mati, lamaran tetap tersimpan dan kegagalan pengiriman pesan dicatat di log.

---

## Ide pengembangan berikutnya

- Otorisasi berbasis role dan kepemilikan: hanya pemilik perusahaan yang boleh mengubah atau menghapus perusahaan dan lowongannya, dan hanya admin yang boleh mengubah status lamaran.
- Pagination untuk `GET /jobs` dan `GET /companies`.
- Unit test dan integration test dengan Jest atau `node:test`.
- Middleware keamanan dan logging: `helmet`, `cors`, `morgan`, dan rate limiting untuk endpoint login.
- Dokumentasi interaktif dengan OpenAPI/Swagger.
- Deploy ke cloud: Amazon RDS (database), Amazon S3 (berkas PDF), Amazon ElastiCache (Redis), dan Amazon MQ (RabbitMQ).
- Outbox pattern agar notifikasi lamaran tetap terkirim walaupun RabbitMQ sempat mati saat lamaran dibuat.
- Dead letter queue untuk menampung pesan yang gagal diproses consumer.
