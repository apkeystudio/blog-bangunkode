export type BlogPost = {
  id?: string;
  slug: string;
  title: string;
  titleSeo?: string;
  descSeo?: string;
  tags?: string[];
  categorySlug?: string;
  excerpt: string;
  category: string;
  author: string;
  date: string;
  readTime: string;
  cover: string;
  accent: string;
  /** Isi artikel: HTML dari editor, atau teks lama (paragraf dipisah baris kosong). */
  content: string;
  /** Jumlah kali artikel dilihat. */
  viewCount?: number;
};

export const posts: BlogPost[] = [
  {
    slug: 'merawat-ritme-di-tengah-kesibukan',
    title: 'Merawat ritme di tengah kesibukan',
    excerpt: 'Tentang menemukan jeda kecil, menyusun ulang prioritas, dan tetap hadir untuk hal-hal yang berarti.',
    category: 'Gaya Hidup',
    author: 'Nadia Putri',
    date: '12 Juni 2025',
    readTime: '5 menit baca',
    cover: 'photo-1470252649378-9c29740c9fa8',
    accent: 'sage',
    content: 'Ada masa ketika hari terasa seperti daftar panjang yang tidak pernah selesai. Kita berpindah dari satu tugas ke tugas berikutnya, sambil berharap suatu saat nanti akan punya waktu untuk benar-benar berhenti.\\n\\nPadahal jeda tidak selalu harus menunggu liburan panjang. Kadang ia hadir dalam bentuk sarapan tanpa terburu-buru, berjalan kaki sebentar setelah makan siang, atau menutup laptop lima menit lebih awal.\\n\\nRitme yang sehat bukan tentang melakukan semuanya dengan sempurna. Ia tentang mengenali kapan perlu bergerak, kapan perlu diam, dan memberi ruang bagi diri sendiri untuk berganti tempo.',
  },
  {
    slug: 'catatan-kecil-dari-perjalanan-ke-timur',
    title: 'Catatan kecil dari perjalanan ke timur',
    excerpt: 'Pagi yang pelan, jalanan sunyi, dan percakapan singkat yang terus teringat setelah pulang.',
    category: 'Perjalanan',
    author: 'Raka Pradana',
    date: '4 Juni 2025',
    readTime: '7 menit baca',
    cover: 'photo-1464822759023-fed622ff2c3b',
    accent: 'sand',
    content: 'Perjalanan kali ini dimulai tanpa rencana yang terlalu rinci. Hanya tiket, satu ransel, dan keinginan untuk melihat tempat yang belum pernah kami kunjungi.\\n\\nDi timur, pagi datang dengan cara yang berbeda. Udara terasa lebih ringan, warung kopi baru saja membuka pintu, dan orang-orang menyapa seolah sudah lama kenal.\\n\\nKami pulang membawa foto yang tidak semuanya fokus, beberapa oleh-oleh kecil, dan pengingat bahwa kadang jalan memutar justru memberi cerita yang paling ingin kita simpan.',
  },
  {
    slug: 'membuat-ruang-untuk-ide-baru',
    title: 'Membuat ruang untuk ide baru',
    excerpt: 'Meja yang lebih lapang, catatan yang berantakan, dan cara sederhana mengundang kreativitas kembali.',
    category: 'Kreativitas',
    author: 'Nadia Putri',
    date: '28 Mei 2025',
    readTime: '4 menit baca',
    cover: 'photo-1455390582262-044cdead277a',
    accent: 'rose',
    content: 'Kreativitas sering dibayangkan sebagai kilatan inspirasi yang datang tiba-tiba. Kenyataannya, ide lebih sering muncul ketika kita menyediakan sedikit ruang untuknya.\\n\\nRuang itu bisa berupa meja yang dirapikan, buku catatan yang dibawa ke mana-mana, atau kebiasaan menulis satu pertanyaan sebelum mulai bekerja.\\n\\nTidak semua ide harus langsung menjadi proyek besar. Sebagian cukup dicatat dan dibiarkan tumbuh. Yang penting, kita memberi kesempatan untuk mulai.',
  },
  {
    slug: 'kopi-pagi-dan-percakapan-sederhana',
    title: 'Kopi pagi dan percakapan sederhana',
    excerpt: 'Mengapa obrolan singkat tanpa agenda kadang menjadi bagian terbaik dari sebuah hari.',
    category: 'Cerita',
    author: 'Dimas Arya',
    date: '16 Mei 2025',
    readTime: '3 menit baca',
    cover: 'photo-1445116572660-236099ec97a0',
    accent: 'clay',
    content: 'Pagi itu kami hanya berniat membeli kopi sebelum kantor. Tapi antrean yang panjang membuat kami punya waktu untuk bertukar kabar.\\n\\nTidak ada topik besar. Kami membicarakan hujan semalam, tanaman yang akhirnya berbunga, dan tempat makan yang ingin dicoba akhir pekan nanti.\\n\\nMungkin itulah yang membuatnya terasa hangat: tidak semua percakapan perlu tujuan. Ada kalanya hadir dan mendengarkan sudah cukup.',
  },
  {
    slug: 'menjaga-fokus-di-tengah-notifikasi',
    title: 'Menjaga fokus di tengah notifikasi',
    excerpt: 'Cara sederhana mengembalikan perhatian: satu layar, satu tugas, dan jeda yang disengaja.',
    category: 'Gaya Hidup',
    author: 'Nadia Putri',
    date: '8 Mei 2025',
    readTime: '4 menit baca',
    cover: 'photo-1499750310107-5fef28a66643',
    accent: 'sage',
    content: 'Setiap kali membuka ponsel untuk satu keperluan kecil, kita sering pulang membawa lima hal lain yang tidak dicari. Notifikasi bekerja seperti pintu yang selalu terbuka.\\n\\nSalah satu kebiasaan yang membantu adalah menetapkan satu layar untuk satu tugas. Saat menulis, hanya dokumen yang terbuka. Saat membaca, ponsel diletakkan di ruangan lain.\\n\\nFokus bukan bakat yang dimiliki sebagian orang sejak lahir. Ia lebih mirip otot yang perlu dilatih sedikit demi sedikit, dengan jeda yang cukup di antaranya.',
  },
  {
    slug: 'pasar-pagi-dan-aroma-rempah',
    title: 'Pasar pagi dan aroma rempah',
    excerpt: 'Menyusuri pasar tradisional sebelum matahari tinggi, tempat semua indra bekerja lebih dulu.',
    category: 'Perjalanan',
    author: 'Raka Pradana',
    date: '30 April 2025',
    readTime: '6 menit baca',
    cover: 'photo-1500530855697-b586d89ba3ee',
    accent: 'sand',
    content: 'Pasar pagi selalu punya ritme sendiri. Sebelum jalanan ramai, pedagang sudah menata dagangan dan lampu-lampu kecil masih menyala di sudut los.\\n\\nAroma rempah bercampur dengan uap dari kedai kopi. Di sana, harga tidak pernah benar-benar tetap dan percakapan menjadi bagian dari transaksi.\\n\\nKami pulang dengan tas penuh oleh-oleh dan satu pelajaran kecil: tempat paling hidup sering kali bukan yang paling banyak dipotret.',
  },
  {
    slug: 'ruang-kerja-yang-menenangkan',
    title: 'Ruang kerja yang menenangkan',
    excerpt: 'Bukan soal meja mahal, tapi soal cahaya, tanaman, dan hal-hal yang tidak mengganggu pikiran.',
    category: 'Kreativitas',
    author: 'Dimas Arya',
    date: '22 April 2025',
    readTime: '5 menit baca',
    cover: 'photo-1517245386807-bb43f82c33c4',
    accent: 'rose',
    content: 'Ruang kerja yang baik tidak harus besar. Yang paling berpengaruh justru hal-hal sederhana: cahaya yang cukup, kursi yang nyaman, dan meja yang tidak penuh barang.\\n\\nSaya mulai memindahkan benda-benda yang tidak dipakai setiap hari. Sisanya ditata berdasarkan seberapa sering dipakai, bukan seberapa bagus terlihat.\\n\\nSejak itu, duduk untuk bekerja terasa lebih ringan. Ruang yang tenang membantu pikiran berhenti mencari alasan untuk menunda.',
  },
  {
    slug: 'surat-untuk-diri-lima-tahun-lagi',
    title: 'Surat untuk diri lima tahun lagi',
    excerpt: 'Tentang harapan yang tidak perlu sempurna, dan keberanian untuk menuliskannya hari ini.',
    category: 'Cerita',
    author: 'Nadia Putri',
    date: '14 April 2025',
    readTime: '5 menit baca',
    cover: 'photo-1481627834876-b7833e8f5570',
    accent: 'clay',
    content: 'Ada tradisi kecil yang saya mulai beberapa tahun lalu: menulis surat untuk diri sendiri dan menyimpannya untuk dibuka di kemudian hari.\\n\\nIsinya tidak selalu tentang target besar. Kadang hanya catatan tentang hal yang sedang dirisaukan, atau hal kecil yang membuat hari terasa baik.\\n\\nMembaca surat lama mengingatkan bahwa banyak hal yang dulu terasa berat ternyata sudah terlewati. Mungkin itu cukup untuk menulis surat berikutnya.',
  },
  {
    slug: 'berjalan-tanpa-tujuan-di-kota-sendiri',
    title: 'Berjalan tanpa tujuan di kota sendiri',
    excerpt: 'Rute yang tidak direncanakan sering membawa kita ke tempat yang selama ini terlewat.',
    category: 'Perjalanan',
    author: 'Dimas Arya',
    date: '6 April 2025',
    readTime: '4 menit baca',
    cover: 'photo-1441974231531-c6227db76b6e',
    accent: 'sand',
    content: 'Suatu sore saya memutuskan berjalan tanpa peta. Tidak ada tujuan, hanya arah yang terasa menarik dan keinginan untuk tidak terburu-buru.\\n\\nKota yang biasa saya lewati dengan kendaraan ternyata menyimpan banyak detail: pintu lama, taman kecil, dan warung yang hanya buka menjelang malam.\\n\\nBerjalan tanpa tujuan bukan tentang tersesat. Ia tentang memberi ruang bagi rasa ingin tahu, yang sering hilang saat kita terlalu sibuk sampai.',
  },
  {
    slug: 'menulis-catatan-kecil-setiap-malam',
    title: 'Menulis catatan kecil setiap malam',
    excerpt: 'Tiga baris sebelum tidur yang membantu melihat hari dengan lebih jernih.',
    category: 'Kreativitas',
    author: 'Raka Pradana',
    date: '28 Maret 2025',
    readTime: '3 menit baca',
    cover: 'photo-1517842645767-c639042777db',
    accent: 'rose',
    content: 'Menulis catatan harian terdengar seperti tugas besar. Karena itu saya membatasinya menjadi tiga baris: satu hal yang terjadi, satu hal yang disyukuri, dan satu hal untuk besok.\\n\\nBatasan itu membuat kebiasaan lebih mudah dipertahankan. Tidak ada tuntutan untuk menulis dengan indah, yang penting jujur dan singkat.\\n\\nSetelah beberapa bulan, catatan-catatan kecil itu menjadi arsip yang menenangkan. Mereka menunjukkan bahwa hari-hari biasa pun punya isi.',
  },
];

export const categories = ['Semua', ...new Set(posts.map((post) => post.category))];
