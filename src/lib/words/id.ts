import { daysBetween, monthName as monthNameIn, shortDay as shortDayIn, weekday } from '../dates.ts';
import { digits as digitsIn, rupiah as rupiahIn } from '../money.ts';
import type { Words } from './en.ts';

const digits = (amount: number) => digitsIn(amount, 'id');
const shortDay = (day: string) => shortDayIn(day, 'id');

// Written for people in a kos or a shared rented house, not translated word for word.
export const id: Words = {
	digits, shortDay,
	rupiah: (amount) => rupiahIn(amount, 'id'),
	monthName: (month) => monthNameIn(month, 'id'),
	due(due, today) {
		const n = daysBetween(today, due);
		if (n < -1) return `${shortDay(due)}, telat ${-n} hari`;
		if (n === -1) return 'Kemarin, telat';
		if (n === 0) return 'Hari ini';
		if (n === 1) return 'Besok';
		return n < 7 ? weekday(due, 'id') : shortDay(due);
	},

	You: 'Kamu', you: 'kamu',
	me: (name) => `${name} (kamu)`,
	kinds: { home: 'Kebutuhan kos', food: 'Makan', bills: 'Tagihan', transport: 'Transportasi', fun: 'Hiburan', other: 'Lainnya' },
	sheets: { todo: 'Tugas', money: 'Uang', split: 'Patungan' },
	saving: 'Menyimpan', loading: 'Memuat', close: 'Tutup', kindOfCost: 'Jenis biaya',

	maker: { by: 'Rangkap adalah proyek portofolio, dirancang dan dibuat oleh', linkedin: 'Hubungi aku di LinkedIn', code: 'Lihat kodenya di GitHub', note: 'Kos, orang, dan harga di dalamnya cuma rekaan. Rangkap hanya mencatat dan tidak pernah memindahkan uang.' },

	front: {
		title: 'Rangkap: tugas, uang, dan patungan kos dalam satu nota',
		description: 'Buat yang tinggal bareng. Tulis tugasnya sekali. Begitu beres, biayanya dan siapa utang ke siapa ikut tercatat.',
		nav: 'Utama', madeBy: 'Dibuat oleh', once: 'Tulis sekali',
		lead: 'Rangkap itu daftar bareng buat anak kos dan yang ngontrak ramai-ramai. Centang tugasnya, lalu biayanya dan siapa utang ke siapa ikut tercatat.',
		preparing: 'Menyiapkan kosmu', again: 'Mulai kos demo baru', open: 'Buka kos demo', back: 'Kembali ke kosmu',
		ended: 'Kos demo itu sudah dihapus. Buka yang baru.', noAccount: 'Tanpa akun. Kamu dapat salinan sendiri selama sehari.',
		try: 'Coba satu baris', example: 'Rice cooker', something: 'Sesuatu', price: 'Harga (Rp)', sharedBy: 'Patungan', people: (n) => `${n} orang`,
		needAmount: 'Tulis angka bulat, misalnya 286.000.', look: 'Lihat dua lembar lainnya.', now: 'Sekarang centang kotaknya.',
		youPaid: 'Kamu bayar', yourPart: 'Bagianmu', comesBack: 'Kembali ke kamu', addsUp: 'Totalnya',
		aside: (amount) => amount === null ? 'Belum ada uang yang disisihkan.' : `Sekitar ${digits(amount)} dari uangmu disisihkan sampai barangnya dibeli.`,
		plan: 'Belum ada yang utang. Rencana belum jadi utang.',
		facts: [
			['Utang juga masuk tugas', 'Kalau kamu yang bayar dulu, “Bayar utang ke kamu” muncul di daftar teman kosmu, lengkap dengan jumlahnya. Begitu dicentang, lunas.'],
			['Uang pribadimu tetap pribadi', 'Gaji, kiriman, tabungan, dan jajanmu cuma ada di lembar pinkmu. Teman kos hanya melihat yang dipakai bareng.'],
			['Sisa serupiah digilir', '286.000 tidak habis dibagi tiga. Jumlah semua bagian tetap pas dengan totalnya, dan yang kena tambahan serupiah bergantian.']
		]
	},

	top: {
		house: 'Kos', people: 'Penghuni', viewAs: 'Sebagai', leave: 'Keluar dari demo',
		demo: (hours) => `Demo, orangnya rekaan. Dihapus dalam ${hours} jam.`
	},

	pad: {
		linesOpen: () => 'baris belum beres', write: 'Tulis baris',
		freeUntil: (day) => `aman dipakai sampai ${shortDay(day)}`, have: 'Uangmu', owe: 'Utangmu ke teman kos', openPart: 'Bagianmu di baris yang belum beres', coming: 'Akan kembali ke kamu, belum dihitung',
		addOwn: 'Catat uang pribadi', payday: 'Uang masuk tiap tanggal', paydayChanged: 'Tanggal uang masuk sudah diganti.',
		toPay: 'harus kamu bayar', toGet: 'akan kembali ke kamu', even: 'Impas', oweNothing: 'kamu tidak punya utang',
		settles: 'Supaya semua lunas', pays: (from, to) => `${from} bayar ke ${to}`,
		payments: (n) => (n === 1 ? 'Cukup satu kali bayar.' : `${n} kali bayar, paling sedikit yang bisa.`), nobodyOwes: 'Tidak ada yang punya utang.',

		openLines: 'Baris yang belum beres', nothingLeft: 'Semua sudah beres. Tulis baris kalau ada yang perlu dikerjakan.',
		payTo: (name) => `Bayar utang ke ${name}`, paysYou: (name) => `${name} bayar utang ke kamu`,
		whenPaid: 'Centang kalau sudah kamu bayar', whenGot: 'Centang kalau uangnya sudah kamu terima',
		tickPaid: (name) => `Centang: kamu sudah bayar ke ${name}`, tickGot: (name) => `Centang: ${name} sudah bayar ke kamu`,
		nowEven: (name) => `Kamu dan ${name} sudah impas.`, gotBack: (name) => `Tercatat: ${name} sudah bayar ke kamu.`,
		out: 'Keluar dari uangmu', in: 'Masuk ke uangmu', settlesYours: 'Melunasi bagianmu', settlesPart: (name) => `Melunasi bagian ${name}`,

		tick: (title) => `Centang: ${title}`, tickCost: (title) => `Centang dan tulis biayanya: ${title}`, ticked: (title) => `${title} sudah dicentang.`,
		someDay: 'Kapan saja', anyone: 'siapa saja', weekly: 'tiap minggu', monthly: 'tiap bulan',
		notShared: 'Kamu tidak ikut patungan', afterPayday: 'Perkiraan, setelah uang masuk', setAside: 'Perkiraan, sudah disisihkan',
		aboutFor: (names, mode) => `Perkiraan, untuk ${names ?? 'semua'}${mode === 'even' ? '' : mode === 'parts' ? ', per bagian' : ', jumlahnya ditentukan'}`,

		doneIn: (month) => `Beres bulan ${month}`, month: 'Bulan', nothingDone: (month) => `Tidak ada yang beres di bulan ${month}.`,
		undo: (title) => `Batalkan: ${title}`, undone: 'Pembayarannya dibatalkan.', openAgain: (title) => `${title} dibuka lagi.`,
		changedBy: (name) => `diubah ${name}`, paidBackLine: (from, to) => `${from} bayar utang ke ${to}`,
		between: 'Antara mereka berdua', yourPart: 'Bagianmu', notYours: 'Bukan bagianmu', youPaid: (amount) => `kamu yang bayar ${digits(amount)}`, paid: (name) => `${name} yang bayar`,
		paidBack: 'Utang dibayar', allFor: (name) => `Semua untuk ${name}`,
		cameIn: 'masuk', youSpent: 'keluar', onlyYours: 'cuma di lembarmu',
		remove: 'Hapus', removeOne: (title) => `Hapus ${title}`, removed: (title) => `${title} sudah dihapus dari lembarmu.`,

		where: (month) => `Uangmu ke mana saja di ${month}`, nothingSpent: 'Belum ada pengeluaran di bulan ini.',
		spent: (amount) => `Bagianmu dari biaya bareng dan jajanmu sendiri, totalnya ${digits(amount)}. Bayar utang tidak dihitung sebagai belanja.`,
		sheets: 'Lembar'
	},

	line: {
		cost: 'Habis berapa?', line: (no) => `Baris ${no}`, new: 'Baris baru',
		what: 'Apa yang perlu dikerjakan?', who: 'Siapa yang mengerjakan?', anyone: 'Siapa saja', due: 'Paling lambat', repeats: 'Berulang', once: 'Sekali saja', weekly: 'Tiap minggu', monthly: 'Tiap bulan',
		itCost: 'Biayanya (Rp)', about: 'Perkiraan biaya (Rp)', wasFree: 'Kosongkan kalau gratis.', isFree: 'Kosongkan kalau gratis.', paidBy: 'Siapa yang bayar?', doneOn: 'Beres tanggal',
		shares: 'Siapa yang patungan?', how: 'Cara membagi', modes: { even: 'Rata', parts: 'Per bagian', exact: 'Tentukan jumlahnya' },
		partsFor: (name) => `Jumlah bagian ${name}`, amountFor: (name) => `Jumlah untuk ${name}`,
		pickOne: 'Pilih minimal satu orang.', whole: 'Tulis biayanya dengan angka bulat, misalnya 286.000 atau 286rb.',
		left: (amount) => (amount > 0 ? `Masih kurang ${digits(amount)}.` : `Kelebihan ${digits(-amount)}.`), addsUp: (amount) => `Totalnya pas ${digits(amount)}.`,
		tickOff: 'Centang', save: 'Simpan perubahan', add: 'Masukkan ke daftar',
		delete: 'Hapus', sure: (no) => `Ya, hapus baris ${no}`, keep: 'Tidak jadi',
		deleted: (title) => `${title} sudah dihapus.`, saved: (title) => `${title} sudah disimpan.`, added: (title) => `${title} sudah masuk daftar.`,
		through: (title, mine) => `${title} sudah dicentang dan tembus ke lembar Uang dan Patungan. Bagianmu ${digits(mine)}.`
	},

	pocket: {
		title: 'Uang pribadimu', hint: 'Cuma kamu yang bisa lihat. Tidak pernah masuk ke lembar putih atau kuning.', done: 'Tercatat di lembar pinkmu. Yang lain tidak bisa lihat.',
		way: 'Masuk atau keluar', out: 'Uang keluar', in: 'Uang masuk', from: 'Dari mana?', for: 'Buat apa?', amount: 'Jumlah (Rp)', day: 'Tanggal', write: 'Catat'
	},

	people: {
		title: (house) => `Penghuni ${house}`, who: (house) => `Siapa saja di ${house}`,
		even: 'Impas', gets: (amount) => `Akan terima ${digits(amount)}`, owes: (amount) => `Utang ${digits(amount)}`,
		leaves: (name) => `${name} pindah`, new: 'Ada penghuni baru?', name: 'Namanya', add: 'Tambahkan',
		hint: 'Orang bisa pindah kalau sudah impas. Baris lamanya tetap ada, jadi hitungan yang lain tidak berubah.', gone: (names) => `Sudah pindah: ${names}`
	},

	lost: {
		title: 'Halaman tidak ditemukan', heading: 'Halaman ini tidak ada di nota', text: 'Mungkin alamatnya salah ketik, atau halamannya memang tidak pernah ada.', back: 'Buka kosmu',
		broken: 'Ada yang salah', server: 'Ada yang salah di sisi kami. Tulisanmu tidak ada yang tersimpan setengah.', page: 'Halaman ini berhenti bekerja. Baris yang sudah tersimpan aman. Muat ulang halamannya untuk lanjut.',
		notSaved: 'Ada yang salah di sisi kami. Belum ada yang tersimpan. Coba lagi sebentar lagi.', offline: 'Belum terkirim. Cek koneksimu, lalu coba lagi.'
	},

	no: {
		amount: 'Tulis angka bulat, misalnya 286.000 atau 286rb.', visits: 'Kamu sudah membuka banyak kos demo dalam satu jam ini. Coba lagi nanti.',
		lineGone: 'Baris itu sudah tidak ada di daftar.', lineChanged: 'Ada yang mengubah baris ini waktu kamu membukanya. Tutup dulu, lalu lihat lagi.', full: 'Nota ini sudah penuh. Demo hanya sampai 1.000 baris.',
		title: 'Tulis apa yang perlu dikerjakan.', longTitle: 'Maksimal 80 huruf.', kind: 'Pilih jenis biaya dari daftar.', date: 'Tanggal itu tidak ada.', future: 'Tanggal itu belum lewat.',
		repeats: 'Pilih seberapa sering berulang.', firstDate: 'Baris yang berulang butuh tanggal pertama.', doer: 'Pilih orang yang tinggal di sini.', mode: 'Pilih cara membaginya.', cost: 'Tulis biayanya dengan angka bulat, misalnya 286.000.',
		sharers: 'Pilih orang yang tinggal di sini.', nobody: 'Pilih minimal satu orang yang patungan.', parts: 'Bagian harus angka bulat dari 1 sampai 99.', exact: 'Isi jumlah untuk semua yang patungan, atau hapus centangnya.', paidBy: 'Pilih siapa yang bayar.',
		sum: 'Jumlahnya tidak pas dengan totalnya.', payback: 'Pembayaran utang hanya bisa dibatalkan.', alreadyTicked: 'Baris ini sudah dicentang.', costFirst: 'Tulis dulu habis berapa.',
		undoTwo: 'Hanya dua orang yang terlibat yang bisa membatalkan pembayaran ini.', tickTwo: 'Hanya dua orang yang terlibat yang bisa mencentang ini.', owedChanged: 'Jumlah utangnya berubah sejak kamu membuka halaman ini. Cek jumlah yang baru.',
		pocketTitle: 'Tulis buat apa, maksimal 80 huruf.', pocketAmount: 'Tulis angka bulat, misalnya 45.000.', way: 'Pilih uang masuk atau uang keluar.', pocketDay: 'Pilih hari ini atau sebelumnya.', pocketFull: 'Demo hanya sampai 500 catatan pribadi.', pocketGone: 'Catatan itu sudah dihapus.',
		payday: 'Pilih tanggal 1 sampai 31.', name: 'Tulis nama, maksimal 30 huruf.', sameName: (name) => `Sudah ada ${name} di sini.`, room: (n) => `Maksimal ${n} penghuni.`, tooMany: 'Sudah terlalu banyak orang keluar masuk di demo ini.',
		stranger: 'Orang itu tidak tinggal di sini.', yourself: 'Kamu tidak bisa mengeluarkan diri sendiri.',
		owes: (name, amount) => `${name} masih utang ${digits(amount)}. Lunasi dulu.`, gets: (name, amount) => `${name} masih harus terima ${digits(amount)}. Lunasi dulu.`,
		shares: (name, n) => `${name} masih ikut patungan di ${n} baris yang belum beres. Keluarkan dulu dari situ.`
	}
};
