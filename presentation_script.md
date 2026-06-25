# Skenario Video Presentasi: Sistem Terdistribusi (Sharding & 2PC)

Dokumen ini berisi panduan visual dan naskah (*script*) untuk membantu Anda merekam video presentasi tugas ini. Anda bisa menggunakan gambar arsitektur (Mermaid) di bawah ini sebagai slide atau ilustrasi di dalam video.

## 📊 Visualisasi Arsitektur (Bisa dijadikan Slide)

Gunakan diagram di bawah ini untuk menjelaskan bagaimana arsitektur sistem Anda bekerja secara keseluruhan. Jika Anda menggunakan editor yang mendukung Markdown (seperti VS Code), diagram ini akan dirender secara otomatis.

```mermaid
graph TD
    Client([Client / Postman]) -->|HTTP Requests| Nginx[Nginx Load Balancer]
    
    subgraph Web_Layer [Web Server Layer (Node.js)]
        Nginx --> Web1[Web Server 1]
        Nginx --> Web2[Web Server 2]
    end

    subgraph Shard_1 [Shard 1 (Odd IDs)]
        DBM1[(Master 1)] -->|GTID Sync| DBS1[(Slave 1)]
    end

    subgraph Shard_2 [Shard 2 (Even IDs)]
        DBM2[(Master 2)] -->|GTID Sync| DBS2[(Slave 2)]
    end

    Web1 --> DBM1
    Web1 --> DBM2
    Web2 --> DBM1
    Web2 --> DBM2

    classDef lb fill:#f9f,stroke:#333,stroke-width:2px;
    classDef web fill:#bbf,stroke:#333,stroke-width:2px;
    classDef master fill:#fbb,stroke:#333,stroke-width:2px;
    classDef slave fill:#dfd,stroke:#333,stroke-width:2px;
    
    class Nginx lb;
    class Web1,Web2 web;
    class DBM1,DBM2 master;
    class DBS1,DBS2 slave;
```

---

## 🎬 Naskah (*Script*) Presentasi Video

**Durasi Estimasi:** 3 - 5 Menit. 
*Tips: Sambil membaca naskah ini, tunjukkan layar komputer Anda yang sedang menampilkan terminal (log docker) atau Postman.*

### Scene 1: Pembukaan & Penjelasan Arsitektur (Menampilkan Diagram)
**Visual:** Tampilkan diagram Mermaid di atas.
**Audio (Script):**
> "Halo semuanya. Pada video kali ini, saya akan mendemonstrasikan tugas simulasi sistem terdistribusi yang melibatkan *Database Sharding* dan proses *Two-Phase Commit* (2PC)."
> 
> "Secara arsitektur, sistem ini terdiri dari tiga layer utama. Pertama, sebuah Load Balancer menggunakan Nginx. Kedua, dua instance Web Server berbasis Node.js. Ketiga, layer database yang terdiri dari 4 container MySQL. Database ini dibagi menjadi 2 Shard (Master 1 untuk ID nasabah ganjil, dan Master 2 untuk ID genap). Masing-masing Master juga direplikasi ke Slave menggunakan metode replikasi GTID."

### Scene 2: Menunjukkan Lingkungan Berjalan (Menampilkan Terminal)
**Visual:** Buka terminal di VS Code dan ketikkan `docker-compose ps` untuk memperlihatkan bahwa semua container statusnya *Up* (Berjalan).
**Audio (Script):**
> "Mari kita lihat implementasinya. Di sini, saya menggunakan Docker Compose untuk menyalakan seluruh infrastruktur secara bersamaan. Seperti yang bisa kita lihat, instance Nginx, Web Server, dan keempat node MySQL kita sudah menyala dan saling terhubung dalam satu *network*."

### Scene 3: Uji Coba Cek Saldo Awal (Menampilkan Postman / Terminal)
**Visual:** Lakukan GET Request ke `http://localhost/balance/1` dan `http://localhost/balance/2`. Sorot (highlight) nilai saldo awal dari JSON response.
**Audio (Script):**
> "Tahap pengujian pertama adalah menguji mekanisme *Sharding*. Nasabah dengan ID 1 (Ganjil) akan otomatis mengambil data dari Shard Master 1. Mari kita cek saldonya... (eksekusi request). Di sini terlihat saldo nasabah 1 (Alice) adalah 1000."
>
> "Lalu, untuk nasabah ID 2 (Genap), data diambil dari Shard Master 2. Kita cek... (eksekusi request). Di sini saldonya adalah 1200. Logika *sharding* berjalan dengan baik."

### Scene 4: Uji Coba Two-Phase Commit (Menampilkan Postman / Terminal)
**Visual:** Lakukan POST Request ke `http://localhost/transfer`.
Isi Body JSON: 
`{"from_id": 1, "to_id": 2, "amount": 500}`. 
Sorot response `Cross-shard transfer successful using 2PC`.
**Audio (Script):**
> "Sekarang masuk ke tahap yang krusial, yaitu *Cross-Shard Transfer*. Karena Nasabah 1 dan Nasabah 2 berada di database (Shard) yang berbeda, transaksi biasa tidak akan cukup. Kita menggunakan *Two-Phase Commit* atau 2PC via fitur XA Transactions di MySQL."
>
> "Saya akan mentransfer uang senilai 500 dari Nasabah 1 ke Nasabah 2. (Eksekusi transfer). Transaksi sukses!"
> 
> "Di balik layar, Web Server Node.js menginisiasi *Phase 1* (`XA PREPARE`) di kedua database. Setelah keduanya siap memotong dan menambahkan uang tanpa error, barulah server mengeksekusi *Phase 2* (`XA COMMIT`)."

### Scene 5: Cek Saldo Akhir & Penutup (Menampilkan Postman / Terminal)
**Visual:** Lakukan GET Request ke saldo ID 1 dan ID 2 lagi. Tunjukkan saldo Alice berkurang jadi 500, dan Bob bertambah jadi 1700.
**Audio (Script):**
> "Untuk membuktikannya, mari kita cek kembali saldo mereka. (Cek saldo ID 1). Saldo Alice sekarang menjadi 500 karena terpotong 500. (Cek saldo ID 2). Dan saldo Bob bertambah persis menjadi 1700."
>
> "Ini membuktikan bahwa sistem terdistribusi dengan Sharding dan Two-Phase Commit ini berhasil memproses transaksi lintas-server dengan aman dan konsisten. Sekian presentasi dari saya, terima kasih."
