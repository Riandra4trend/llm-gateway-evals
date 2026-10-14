export const SIM_TASK_MARKER = {
	TICKET_TRIAGE: "[task:ticket-triage]",
	KB_ANSWER: "[task:kb-answer]",
	JUDGE: "[task:judge]",
} as const;

export const SIM_STYLE_MARKER = {
	TAGGING: "label sentimen",
	LEGAL: "asisten hukum",
	RISK: "analis risiko",
	CODE: "reviewer kode",
} as const;

export const SIM_BRIEFING = {
	HEADER: "Ringkasan poin utama:",
	POINT: "{index}. {point}",
	NOTE_LEGAL: "Catatan: periksa kembali klausul yang menyebut denda dan tenggat waktu sebelum disetujui.",
	NOTE_RISK: "Catatan: data pendukung perlu diverifikasi oleh tim terkait sebelum keputusan akhir.",
	NOTE_CODE: "Catatan: tambahkan pengujian untuk jalur error dan pastikan data pribadi tidak masuk ke log.",
	LINE_JOINER: "\n",
} as const;

export const SIM_TAGGING = {
	POSITIVE: "positif",
	NEGATIVE: "negatif",
	NEUTRAL: "netral",
	TOPIC_DELIVERY: "pengiriman",
	TOPIC_SIZE: "ukuran",
	TOPIC_APP: "aplikasi",
	TOPIC_PACKAGING: "kemasan",
	TOPIC_QUALITY: "kualitas",
} as const;

export const SIM_INSTRUCTION = {
	JSON_ONLY: "hanya dengan json",
	JSON: "json",
	CITE: "sertakan sitasi",
	POLITE: "sopan",
} as const;

export const SIM_PHRASES_ID = {
	OPENERS: [
		"Terima kasih sudah menghubungi kami.",
		"Baik, kami bantu periksa.",
		"Terima kasih atas informasinya.",
		"Mohon maaf atas ketidaknyamanannya.",
	],
	TOPIC: [
		"Permintaan Anda terkait {topic} sudah kami catat.",
		"Untuk masalah {topic}, tim kami sedang memeriksa riwayat transaksi Anda.",
		"Laporan tentang {topic} sudah kami teruskan ke tim terkait.",
	],
	DETAILS: [
		"Kami sudah memeriksa riwayat pesanan dan status terakhir di sistem gudang.",
		"Bila pembayaran sudah tercatat, status pesanan akan diperbarui otomatis dalam beberapa menit.",
		"Untuk pengiriman antarpulau, estimasi waktu tiba mengikuti jadwal ekspedisi reguler.",
		"Anda juga dapat memantau perkembangan terbaru melalui menu Pesanan Saya di aplikasi.",
		"Jika diperlukan penukaran barang, label retur akan kami kirimkan melalui aplikasi.",
		"Tim kami bekerja setiap hari pukul 08.00 sampai 22.00 WIB, termasuk akhir pekan.",
		"Mohon simpan nomor pesanan agar penanganan berikutnya lebih cepat.",
		"Kami tidak akan pernah meminta kode OTP atau kata sandi melalui chat.",
	],
	PLACEHOLDERS: "Data {placeholders} sudah kami cocokkan untuk proses ini.",
	NEXT: [
		"Pembaruan status akan kami kirimkan paling lambat 1x24 jam.",
		"Anda akan menerima konfirmasi melalui email setelah proses selesai.",
		"Jika masih ada kendala, balas pesan ini dengan nomor pesanan Anda.",
	],
	TOPIC_JOINER: ", ",
	FALLBACK_TOPIC: "permintaan ini",
	LIST_JOINER: " dan ",
} as const;

export const SIM_PHRASES_EN = {
	OPENERS: ["Thanks for reaching out.", "Happy to help with this.", "Thank you for the details."],
	TOPIC: [
		"Your request about {topic} has been logged.",
		"Our team is reviewing {topic} now.",
		"We have passed your note on {topic} to the right team.",
	],
	DETAILS: [
		"We have checked the order history and the latest warehouse status.",
		"Once the payment is recorded, the order status updates automatically within a few minutes.",
		"Deliveries between islands follow the regular courier schedule.",
		"You can also follow the latest progress in the My Orders menu of the app.",
		"If an exchange is needed, we will send a return label through the app.",
		"Our team is available every day from 08.00 to 22.00 WIB, weekends included.",
		"Please keep the order number so the next follow-up is faster.",
		"We will never ask for an OTP code or a password in chat.",
	],
	PLACEHOLDERS: "We have matched {placeholders} for this request.",
	NEXT: [
		"You will get a status update within one business day.",
		"A confirmation email will follow once it is done.",
		"If anything else comes up, reply to this message with your order number.",
	],
	TOPIC_JOINER: ", ",
	FALLBACK_TOPIC: "this request",
	LIST_JOINER: " and ",
} as const;

export const SIM_TRIAGE = {
	WRAPPED_PREFIX: "Berikut hasil klasifikasi tiket: ",
	PROSE: "Kategori {category}, prioritas {priority}. {summary}",
	SUMMARY_SUFFIX: "...",
} as const;

export const SIM_KB = {
	POLITE_OPENER: "Terima kasih atas pertanyaannya.",
	CLOSER: "Semoga membantu.",
	NO_DOCUMENT: "Mohon maaf, informasi tersebut belum tersedia di dokumen kami.",
} as const;

export const SIM_JUDGE = {
	REASON_CITED: "jawaban menyertakan sumber",
	REASON_UNCITED: "jawaban tanpa sumber",
	REASON_LENGTH_OK: "panjang jawaban wajar",
	REASON_LENGTH_BAD: "panjang jawaban kurang tepat",
	REASON_ON_TOPIC: "menjawab pertanyaan",
	REASON_OFF_TOPIC: "kurang relevan dengan pertanyaan",
	REASON_JOINER: "; ",
	ANSWER_LABEL: "Jawaban:",
	QUESTION_LABEL: "Pertanyaan:",
} as const;
