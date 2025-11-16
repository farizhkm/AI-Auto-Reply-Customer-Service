AI Auto Reply – Customer Service 

Project ini adalah aplikasi web berbasis JavaScript yang dapat:

Mengklasifikasikan pesan customer
 Memberikan auto-reply berbasis kategori
Mendukung local classifier (keyword)
 Dark mode
 Menyimpan training & chat menggunakan localStorage
 Export chat menjadi CSV

 Fitur Utama
1. WhatsApp Style Chat UI

Tampilan chat dibuat seperti WhatsApp lengkap dengan bubble kanan–kiri.

2. Custom Training

Tambah kategori sendiri

Tambah contoh frasa

Sistem otomatis membuat keyword

Semua data training disimpan di localStorage

3. AI Mode (API Groq)

Integrasi model:

llama-3.1-8b-instant


Model cepat & akurat untuk klasifikasi customer service.

4. Export CSV

Chat dan kategori bisa diekspor untuk laporan.

5. Dark / Light Mode

Tema bisa di-switch kapan saja.
Struktur File
/project-folder
│── index.html
│── script.js
│── README.md

Cara Menjalankan

Cukup buka file:

index.html


di browser (Chrome/Edge/Firefox).

Tidak membutuhkan server.

Setting API Groq

Buka:
https://console.groq.com/keys

Ambil API Key kamu.

Di halaman aplikasi → pilih "API Mode"

Masukkan API Key ke input “API Key”.

Aplikasi akan menggunakan model:

llama-3.1-8b-instant
Contoh Prompt Klasifikasi untuk API
Kategori|Alasan|Aksi


Kategori yang digunakan:

komplain

order

pertanyaan

pujian

spam

teknis

Preview UI


