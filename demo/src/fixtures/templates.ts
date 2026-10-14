import { A } from "@mobily/ts-belt";
import {
	CITIES,
	PRODUCTS,
	pickFrom,
	syntheticAccount,
	syntheticCard,
	syntheticEmail,
	syntheticNik,
	syntheticNpwp,
	syntheticOrder,
	syntheticPhone,
	type TRandom,
} from "./identities";

export type TTemplate = (random: TRandom) => string;

export const CUSTOMER_MESSAGES: ReadonlyArray<TTemplate> = [
	(r) => `Halo, pesanan ${syntheticOrder(r)} belum sampai ke ${pickFrom(CITIES, r)}. Bisa dicek posisinya?`,
	(r) =>
		`Saya sudah transfer untuk pesanan ${syntheticOrder(r)} tapi statusnya masih menunggu pembayaran. Nomor HP saya ${syntheticPhone(r)}.`,
	(r) =>
		`Tolong ubah alamat pengiriman pesanan ${syntheticOrder(r)} ke ${pickFrom(CITIES, r)}, kurir belum berangkat.`,
	(r) => `Kenapa saldo saya terpotong dua kali? Akun saya terdaftar dengan email ${syntheticEmail(r)}.`,
	(r) => `Saya mau klaim garansi untuk ${pickFrom(PRODUCTS, r)}, nomor pesanan ${syntheticOrder(r)}.`,
	(r) =>
		`Barang ${pickFrom(PRODUCTS, r)} yang saya terima rusak. Mohon dibantu penukarannya, telepon ${syntheticPhone(r)}.`,
	(r) =>
		`Verifikasi data untuk klaim asuransi pengiriman, NIK ${syntheticNik(r)}, pesanan ${syntheticOrder(r)}.`,
	(r) => `Kartu kredit ${syntheticCard(r)} saya ditolak saat checkout ${pickFrom(PRODUCTS, r)}, kenapa ya?`,
];

export const FAQ_MESSAGES: ReadonlyArray<string> = [
	"Berapa lama proses refund setelah pesanan dibatalkan?",
	"Jam berapa layanan pelanggan bisa dihubungi?",
	"Bagaimana cara melacak paket saya?",
	"Apakah bisa bayar di tempat untuk pesanan di atas dua juta?",
	"Berapa minimal belanja untuk gratis ongkos kirim?",
];

export const EMAIL_DRAFTS: ReadonlyArray<TTemplate> = [
	(r) =>
		`Pelanggan menanyakan keterlambatan pesanan ${syntheticOrder(r)} ke ${pickFrom(CITIES, r)}. Buat balasan email.`,
	(r) =>
		`Pelanggan meminta refund untuk ${pickFrom(PRODUCTS, r)} yang tidak sesuai foto. Buat balasan yang empatik.`,
	(r) => `Pelanggan bertanya status klaim garansi ${pickFrom(PRODUCTS, r)}, nomor HP ${syntheticPhone(r)}.`,
];

export const RISK_TASKS: ReadonlyArray<TTemplate> = [
	(r) =>
		`Periksa kecocokan data pengajuan kredit: NIK ${syntheticNik(r)}, domisili ${pickFrom(CITIES, r)}. Ringkas risiko dalam tiga poin.`,
	(r) => `Bandingkan NIK ${syntheticNik(r)} dengan nomor KK pemohon dan catat ketidaksesuaian data.`,
	(r) =>
		`Analisis mutasi rekening Bank Demo ${syntheticAccount(r)} untuk pola transaksi mencurigakan minggu ini.`,
	(r) =>
		`Nilai kelengkapan berkas pengajuan dengan NPWP ${syntheticNpwp(r)} dan nomor kontak ${syntheticPhone(r)}.`,
];

const CONTRACT_BODY = A.join(
	[
		"Pasal 1 menetapkan objek sewa berupa gudang seluas 1.200 meter persegi beserta area bongkar muat dan akses jalan lingkungan.",
		"Pasal 2 mengatur penggunaan gudang hanya untuk penyimpanan barang dagangan non-berbahaya sesuai izin usaha penyewa.",
		"Pasal 3 mengatur jangka waktu sewa selama dua belas bulan dengan opsi perpanjangan yang wajib diajukan enam puluh hari sebelum berakhir.",
		"Pasal 4 menetapkan harga sewa bulanan yang dapat ditinjau ulang setiap tahun mengikuti indeks harga konsumen.",
		"Pasal 5 menetapkan pembayaran setiap tanggal sepuluh melalui transfer ke rekening yang ditunjuk pemberi sewa.",
		"Pasal 6 mengatur uang jaminan sebesar dua bulan sewa yang dikembalikan paling lambat tiga puluh hari setelah serah terima kembali.",
		"Pasal 7 mengatur denda keterlambatan dua persen per bulan dan hak penyewa untuk mengakhiri perjanjian dengan pemberitahuan tiga puluh hari.",
		"Pasal 8 mengatur pemeliharaan ringan oleh penyewa dan perbaikan struktur bangunan oleh pemberi sewa.",
		"Pasal 9 mengatur kewajiban asuransi gudang dan tanggung jawab atas kerusakan barang akibat kelalaian.",
		"Pasal 10 mengatur penyelesaian sengketa melalui musyawarah dan, bila gagal, melalui pengadilan negeri setempat.",
	],
	" ",
);

export const STORE_POLICY = A.join(
	[
		"Anda asisten layanan pelanggan toko daring. Jawab singkat, sopan dan dalam Bahasa Indonesia.",
		"Kebijakan toko: refund diproses 3 sampai 5 hari kerja setelah pembatalan disetujui; pesanan yang sudah dikirim tidak dapat dibatalkan;",
		"penukaran barang paling lambat 7 hari setelah diterima dengan label masih terpasang; ongkos kirim gratis untuk belanja di atas Rp150.000 di Pulau Jawa;",
		"bayar di tempat hanya untuk pesanan di bawah Rp2.000.000; layanan pelanggan aktif setiap hari pukul 08.00 sampai 22.00 WIB.",
		"Jangan menjanjikan kompensasi di luar kebijakan. Jika data kurang, minta nomor pesanan, bukan data pribadi.",
	],
	" ",
);

const KNOWLEDGE_ARTICLES: ReadonlyArray<string> = [
	"Artikel 12 Refund: refund ke rekening bank diproses 3 sampai 5 hari kerja, refund ke dompet digital 1 sampai 2 hari kerja, dan refund kartu kredit mengikuti siklus tagihan bank penerbit.",
	"Artikel 18 Pembatalan: pesanan bisa dibatalkan selama status masih Diproses. Setelah status Dikirim, pelanggan diarahkan ke proses retur setelah barang diterima.",
	"Artikel 21 Retur: barang retur dikirim ulang dengan label retur dari aplikasi, ongkos kirim retur ditanggung toko bila barang cacat atau salah kirim.",
	"Artikel 25 Garansi: produk elektronik bergaransi resmi satu tahun, garansi tidak berlaku untuk kerusakan karena air, jatuh atau pemakaian tidak wajar.",
	"Artikel 31 Pengiriman: pesanan sebelum pukul 12.00 WIB di Jakarta dapat dikirim di hari yang sama; luar Pulau Jawa memakai tarif ekspedisi reguler 3 sampai 7 hari.",
	"Artikel 34 Pelacakan: nomor resi muncul di menu Pesanan Saya paling lambat 24 jam setelah barang diserahkan ke kurir.",
	"Artikel 40 Pembayaran: metode yang tersedia adalah transfer bank, kartu kredit, dompet digital dan bayar di tempat untuk pesanan di bawah Rp2.000.000.",
	"Artikel 44 Promo: kode promo tidak dapat digabung dan cashback masuk ke saldo paling lambat tiga hari setelah pesanan selesai.",
	"Artikel 52 Akun: pelanggan dapat mengganti email dan kata sandi di menu Pengaturan; akun terkunci otomatis setelah lima kali salah kata sandi.",
	"Artikel 57 Data pribadi: petugas tidak pernah meminta NIK, nomor kartu atau kode OTP melalui chat; pelanggan diminta melapor bila ada permintaan seperti itu.",
];

export const STORE_CONTEXT = A.join(KNOWLEDGE_ARTICLES, "\n");

const CONTRACT_PARTS: ReadonlyArray<string> = [
	"Perjanjian Pokok",
	"Lampiran A: Ketentuan Operasional",
	"Lampiran B: Jadwal Pembayaran",
];

const FULL_CONTRACT = A.join(
	A.map(CONTRACT_PARTS, (part) => `${part}\n${CONTRACT_BODY}`),
	"\n\n",
);

export const GREETING_USER = "Halo, saya mau tanya soal pesanan.";
export const GREETING_ASSISTANT = "Halo, terima kasih sudah menghubungi kami. Ada yang bisa kami bantu?";

export const LEGAL_TASKS: ReadonlyArray<TTemplate> = [
	(r) =>
		`Ringkas kontrak sewa gudang di ${pickFrom(CITIES, r)} dengan pihak kedua ber-NPWP ${syntheticNpwp(r)}. Soroti klausul denda.\n\n${FULL_CONTRACT}`,
	(r) =>
		`Buat daftar kewajiban pembayaran dari perjanjian vendor, rekening tujuan Bank Demo ${syntheticAccount(r)}.\n\n${FULL_CONTRACT}`,
	(r) =>
		`Bandingkan dua versi perjanjian kerja sama distribusi untuk wilayah ${pickFrom(CITIES, r)}.\n\n${FULL_CONTRACT}`,
];

export const HR_QUESTIONS: ReadonlyArray<TTemplate> = [
	() => "Berapa sisa cuti tahunan untuk karyawan yang baru enam bulan bekerja?",
	() => "Bagaimana prosedur klaim rawat jalan dengan asuransi kantor?",
	() => "Kapan batas pengajuan lembur bulan ini?",
	() => "Apa saja dokumen yang dibutuhkan untuk cuti melahirkan?",
	(r) => `Tolong ganti rekening gaji saya ke Bank Demo ${syntheticAccount(r)}, NIK ${syntheticNik(r)}.`,
	(r) => `Nomor HP darurat saya sekarang ${syntheticPhone(r)}, mohon diperbarui.`,
];

export const CODE_REVIEWS: ReadonlyArray<TTemplate> = [
	() =>
		"Review fungsi berikut dan cari bug:\nconst total = (items) => items.reduce((sum, item) => sum + item.price * item.qty, 0);",
	() => "Jelaskan kenapa query ini lambat: SELECT * FROM orders WHERE DATE(created_at) = '2026-10-01';",
	(r) => `Konfigurasi notifikasi mengirim ke ${syntheticEmail(r)}. Apakah ada risiko kebocoran data?`,
	() => "Buat unit test untuk validasi kode pos lima digit.",
];

export const REVIEW_SNIPPETS: ReadonlyArray<string> = [
	"Barang sampai cepat dan rapi.",
	"Kualitas bagus tapi pengiriman lama.",
	"Ukuran tidak sesuai, minta tukar.",
	"Aplikasi error saat bayar.",
	"Penjual responsif, recommended.",
	"Kemasan penyok, isi aman.",
];

export const SANDBOX_PROMPTS: ReadonlyArray<TTemplate> = [
	(r) =>
		`Coba buat rencana kampanye promo akhir tahun untuk ${pickFrom(PRODUCTS, r)} di ${pickFrom(CITIES, r)}.`,
	() => "Tulis ulang deskripsi produk ini agar lebih menarik dan ringkas dalam lima kalimat.",
	() => "Analisis kelebihan dan kekurangan sistem poin loyalitas untuk toko daring.",
];
