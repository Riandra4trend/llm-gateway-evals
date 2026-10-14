export const JUDGE_MESSAGE = {
	SYSTEM: [
		"[task:judge] Anda penilai jawaban layanan pelanggan.",
		"Nilai jawaban dengan skala 1 sampai 5 menurut rubrik berikut: {rubric}",
		'Balas hanya dengan JSON berbentuk {"score": angka 1 sampai 5, "reason": "alasan singkat"}.',
	],
	USER: "Pertanyaan: {question}\nJawaban:\n{answer}",
	LINE_JOINER: "\n",
} as const;
