# Akeyla Weather Hub

Akeyla Weather Hub adalah aplikasi **Weather Dashboard** satu halaman yang menampilkan informasi cuaca terkini dan prediksi 5 hari ke depan dengan antarmuka bertema pink yang modern. Aplikasi ini dibangun menggunakan HTML, CSS, dan JavaScript murni, serta memanfaatkan API dari OpenWeatherMap.

## Ringkasan Pemenuhan Spesifikasi

Tabel berikut menjelaskan keterpenuhan setiap spesifikasi beserta bukti tangkapan layar.

| Spesifikasi | Implementasi di Aplikasi | Bukti Gambar |
| --- | --- | --- |
| Temperature, humidity, wind speed, weather icon, location, timestamp | Kartu **Current Conditions** menampilkan suhu, kelembaban, kecepatan angin, ikon kondisi cuaca, nama kota, koordinat lokasi, serta informasi waktu pembaruan terakhir. | ![Cuaca terkini mode terang dengan °C](img/lightmode-celsius.png) |
| Dark/Light theme toggle & toggle Celsius/Fahrenheit | Tombol di header memungkinkan pergantian tema terang/gelap dan satuan °C/°F. Angka-angka (temperatur, RealFeel®, H/L, serta data terkait) diperbarui sesuai satuan yang dipilih. | ![Mode gelap dengan °F](img/darkmode-fahrenheit.png) |
| Tombol refresh manual & indikator loading | Tombol **Refresh** memicu pembaruan data secara manual dengan animasi ikon; pada pemuatan awal, overlay loading ditampilkan untuk menunjukkan proses pengambilan data. | ![Refresh manual](img/manual-update-refresh.png) |
| Real-time updates setiap 5 menit | Mekanisme auto-refresh berjalan di belakang layar dan memperbarui data cuaca secara periodik setiap 5 menit. | ![Auto update 5 menit](img/real-time-update-5minutes.png) |
| 5-day forecast dengan min/max temperature, ikon, deskripsi | Bagian **5-Day Advanced Forecast** menampilkan prakiraan lima hari ke depan, termasuk nilai suhu minimum/maksimum, ikon cuaca harian, deskripsi singkat, kelembaban rata-rata, dan kecepatan angin. | ![Tampilan 5-day forecast](img/5day-forecast.png) |
| Pencarian kota dengan auto-complete suggestions | Kolom pencarian mendukung pencarian berdasarkan nama kota dan menampilkan daftar saran (auto-complete) saat pengguna mengetik. | ![Saran pencarian kota](img/search-suggestion.png) |
| Menyimpan kota favorit (favorite/managed cities) | Bagian **Managed Locations** menampilkan daftar kota favorit yang disimpan. Pengguna dapat menambah atau menghapus kota dari daftar ini. | ![Kota favorit tersimpan](img/save-favorite-cities.png) |

## Deskripsi Fitur Utama

- **Current Weather Display**  
	Menampilkan informasi cuaca terkini untuk lokasi yang dipilih, meliputi:
	- Suhu aktual dan RealFeel®
	- Kelembaban, kecepatan angin, tekanan, dan visibilitas
	- Ikon dan deskripsi kondisi cuaca
	- Nama kota, negara, koordinat, serta timestamp *Last updated*.

- **5-Day Forecast**  
	Data prakiraan 3-jam dari OpenWeatherMap dikelompokkan per hari. Untuk setiap hari ditampilkan:
	- Suhu maksimum (H) dan minimum (L)
	- Ikon cuaca representatif dan deskripsi singkat
	- Rata-rata kelembaban dan kecepatan angin.

- **Fungsi Pencarian & Favorit**  
	Pengguna dapat mencari cuaca berdasarkan nama kota. Saat mengetik, sistem menampilkan saran kota (auto-complete). Kota yang sering digunakan dapat disimpan sebagai **Managed Locations** dan disimpan secara lokal menggunakan `localStorage` sehingga tetap tersedia setelah halaman direfresh.

- **Fitur Interaktif**  
	- **Toggle °C / °F**: Mengganti satuan temperatur antara Celsius dan Fahrenheit, beserta penyesuaian nilai terkait di tampilan.
	- **Dark / Light Theme**: Mengganti tema tampilan aplikasi dengan mengubah variabel CSS sehingga tetap nyaman dilihat pada kondisi terang maupun gelap.
	- **Refresh Button**: Memungkinkan pembaruan data secara manual kapan saja, di luar jadwal auto-refresh 5 menit.
	- **Auto-Refresh 5 Menit**: Sistem secara otomatis memperbarui data cuaca setiap 5 menit untuk menjaga informasi tetap aktual.
	- **Loading Indicators & Notifikasi**: Indikator loading muncul saat pengambilan data, dan notifikasi singkat digunakan untuk menampilkan keberhasilan atau kegagalan permintaan.

## Cara Menjalankan Aplikasi

1. Salin atau kloning folder proyek ini.
2. Jalankan server statis sederhana dari direktori proyek, misalnya:

	 ```bash
	 # Contoh dengan Python
	 python -m http.server
	 ```

3. Buka URL yang diberikan server (misalnya `http://localhost:8000`) di browser.

Seluruh gambar di folder `img/` berfungsi sebagai bukti visual bahwa setiap poin spesifikasi aplikasi Weather Dashboard telah terpenuhi.
