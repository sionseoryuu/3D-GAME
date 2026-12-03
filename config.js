/**
 * KONFIGURASI PERSONAL KADO ULANG TAHUN
 * Ubah bagian di bawah ini sesuai kebutuhanmu.
 */
const birthdayConfig = {
    // Nama penerima ulang tahun dan nama pengirim
    birthdayPerson: "Aksa",
    senderName: "Sion",

    // Ucapan utama di dalam Kartu Ulang Tahun
    greeting: `Selamat ulang tahun! 🎂

Terima kasih sudah menjadi seseorang yang begitu berarti dan selalu membawa energi positif di setiap harinya.

Semoga di umur yang baru ini, semakin banyak hal baik yang datang, semakin banyak alasan untuk tersenyum, dan semua hal yang sedang kamu perjuangkan perlahan bisa menjadi kenyataan.

Happy Birthday! ❤️`,

    // Pesan khusus pada layar Ending Cinematic
    endingMessage: `Petualangan kecil ini mungkin sederhana,
tapi semoga bisa menjadi salah satu kejutan kecil
yang membuat harimu terasa lebih spesial.`,

    // Daftar Kenangan (Foto bisa menggunakan URL gambar atau path lokal seperti 'assets/memories/foto1.png')
    // Jika dikosongkan (""), game akan otomatis menampilkan ilustrasi polaroid lucu.
    memories: {
        yardPhoto: {
            id: "mem_1",
            title: "Awal Langkah",
            image: "",
            color: "#FFE0B2",
            icon: "🌤️",
            message: "Setiap perjalanan besar selalu dimulai dari langkah kecil di depan pintu."
        },
        livingRoomPhoto: {
            id: "mem_2",
            title: "Momen Santai",
            image: "",
            color: "#BBDEFB",
            icon: "☕",
            message: "Waktu terbaik adalah saat kita bisa tertawa lepas tanpa memikirkan beban hari ini."
        },
        bedroomPhoto: {
            id: "mem_3",
            title: "Mimpi & Harapan",
            image: "",
            color: "#E1BEE7",
            icon: "✨",
            message: "Untuk semua mimpi yang sedang kamu rancang diam-diam, semoga semesta mengaminkannya."
        }
    },

    // Hadiah Utama di dalam Gift Box
    gift: {
        title: "Kejutan Spesial Untukmu 🎁",
        // Bisa diisi path gambar (misal: "assets/items/voucher.png") atau kosongkan untuk ilustrasi kado
        image: "",
        message: "Selamat bertambah usia! Cek pesan pribadiku atau klaim voucher traktiran spesialmu hari ini ❤️",
        // Opsional: isi dengan link video ucapan, playlist Spotify, atau voucher digital (kosongkan "" jika tidak ada)
        link: "",
        linkText: "Buka Kejutan Tambahan 🔗"
    }
};
