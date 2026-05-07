import re
import string
import numpy as np

# Salin persis dari notebook — dipakai untuk Indonesian word detection
INDONESIAN_WORDS = {
    'abang','abu','aceh','adik','adinda','adit','aditya','admin',
    'aduh','agus','agustus','ahmad','air','ajeng','ajib','akbar',
    'akhir','akhirat','akrab','akses','aktor','aktris','akun','akuntan',
    'alay','ali','allah','alpukat','alya','aman','ambon','amelia',
    'anak','andi','andin','andre','android','angelia','angga','anggun',
    'anggur','angin','ani','anis','anita','anjay','anjing','annisa',
    'antivirus','apel','api','apoteker','april','aprilia','aqua','arema',
    'arif','arifah','arini','arsitek','artis','arya','asik','asing',
    'asri','astaga','astuti','atas','atlet','auditor','aulia','awal',
    'awaliah','awan','ayah','ayam','ayu','aziz','azizah','azzahra',
    'babi','baca','badak','badminton','bagaimana','bagas','bagus','bahaya',
    'bahu','baik','baju','bakar','bakso','bali','bambang','bandung',
    'bang','banget','bangka','bangsa','banjarmasin','banjarnegara','banteng','banyumas',
    'banyuwangi','bapak','baper','bareng','baru','basket','batam','batang',
    'bawah','bawang','bayam','bayar','bayu','bebek','bekasi','bekerja',
    'belajar','belakang','beli','belitung','bella','belum','benar','benci',
    'bengkulu','benny','berang','berani','berantakan','berapa','berat','berbeda',
    'berdiri','berenang','berhasil','berhenti','berjalan','berkah','berlari','bersih',
    'beruang','besar','besok','bestie','bhinneka','biasa','biawak','bibi',
    'bicara','bidan','biksu','bilang','bintang','biromuda','biru','birudonker',
    'birutua','bisa','biskuit','bisnis','blibli','blitar','blora','blueberry',
    'boba','bodoh','bogor','bokap','bola','boleh','bondowoso','boyolali',
    'brahman','brebes','brian','bro','buaya','bucin','buddha','budi',
    'buka','bukalapak','bukan','buku','bulan','bulutangkis','bunga','bupati',
    'burung','bus','cabai','cahya','cancel','candra','cantik','cantika',
    'capek','capung','cari','celana','cepat','cerah','cerdas','cerita',
    'chandra','chef','ciamis','cianjur','cicak','cikarang','cilacap','cinta',
    'cirebon','citra','cloud','coding','coklat','comment','config','confirm',
    'copy','create','cuci','cucu','cumi','cut','cybersecurity','dada',
    'daffa','daftar','daging','dalam','danau','dara','database','datang',
    'daud','dedy','default','deh','dekat','delapan','delapanbelas','delapanpuluh',
    'delete','demak','dengerin','deni','denpasar','deny','depan','depok',
    'desember','desi','designer','developer','dewi','dhea','diah','didit',
    'dilla','dimas','dina','dinda','dingin','direktur','dirgahayu','discord',
    'doa','dokter','domba','dong','donny','download','dua','duabelas',
    'duapuluh','duduk','duit','dulu','dunia','durian','dwi','edit',
    'eka','eko','ela','elang','elo','elsa','email','emak',
    'emas','empat','empatbelas','empatpuluh','enam','enambelas','enampuluh','endah',
    'enggak','erna','ernia','eva','facebook','faisal','fajar','fajrina',
    'fandi','fanta','fara','farida','fatimah','fazira','febriani','februari',
    'feby','feri','ferry','fidya','fika','film','firda','fitri',
    'flamingo','flexing','flores','follow','foto','fotografer','freefire','fuad',
    'futsal','gabut','gagal','gajah','galau','galih','gambar','gaming',
    'ganteng','garam','garuda','garut','gebetan','gelap','gemuk','gereja',
    'ghania','ghita','gilang','gimana','gini','girang','gita','gitu',
    'gmail','gojek','gold','golf','google','goreng','gorila','gorontalo',
    'grab','gratis','gresik','grobogan','gubernur','gue','guest','gula',
    'gulai','gunung','gurita','guru','habibie','hacking','hadi','hadis',
    'hafid','hafidz','hafiz','haha','haji','hak','hakim','halal',
    'halmahera','halus','hamid','hamster','hamza','hana','hanafi','handphone',
    'hangat','hanif','hanifah','hapus','haram','harapan','hari','harimau',
    'harta','harus','haryo','hasan','hasna','hatta','helm','hendra',
    'hernita','heru','hesti','hidung','hidup','hijau','hildha','hina',
    'hindu','hitam','hiu','hotel','hubungi','hujan','humaira','husein',
    'husna','hutan','ibadah','ibu','idul','ika','ikan','ikhlas',
    'ikhsan','ilham','imam','iman','impian','imut','indah','indonesia',
    'indra','indramayu','insinyur','instagram','intan','internet','iphone','ira',
    'irfan','irwan','islam','isma','ismail','istimewa','istri','ivan',
    'izin','jahe','jakarta','jaksa','jalan','jambi','jambu','jangan',
    'jantung','januari','jauh','jawa','jawab','jayapura','jelek','jember',
    'jepara','jerapah','jeruk','jihan','jingga','jogja','joko','jokowi',
    'jombang','jual','juara','judo','juga','juli','julia','jumat',
    'junaidi','juni','jurnalis','jus','kacang','kadal','kadang','kak',
    'kakak','kakaktua','kakek','kaki','kalah','kalbar','kalimantan','kalsel',
    'kaltara','kalteng','kaltim','kambing','kamis','kanan','kangen','kangkung',
    'kanguru','kantor','kaos','kapal','kapan','karanganyar','karate','karawang',
    'karina','kartika','karyawan','kasar','kasih','katasandi','katolik','kawan',
    'kayak','kebumen','kebun','kecap','kecil','kedelapan','kediri','kedua',
    'keempat','keenam','keju','kelabu','kelima','kelinci','keluar','keluarga',
    'kemarin','kemeja','kemerdekaan','kenapa','kendal','kendari','kentang','kepiting',
    'kepo','kepoan','keponakan','kera','keras','kerbau','keren','kereta',
    'kerja','ketiga','ketoprak','ketujuh','khairunnisa','khalid','khalil','khansa',
    'kiai','kijang','kirana','kiri','kirim','klasik','klaten','koala',
    'kode','kok','koki','komputer','konsultan','kopi','kosong','kotor',
    'krem','kristen','kuat','kucing','kuda','kudus','kue','kukuh',
    'kuliah','kulit','kunci','kuning','kuningan','kuno','kunyit','kupang',
    'kupu','kura','kurang','kurma','kurnia','kurus','labu','lagi',
    'lagu','lahir','laila','lalu','lama','lambat','lamongan','lampung',
    'landak','langit','langsing','laptop','lari','latifah','laut','lavender',
    'lazada','lebah','lebar','lebaran','lebay','lebih','leci','legends',
    'leher','lemah','lembut','lempar','lena','lengkap','lengkeng','lengkuas',
    'lestari','lho','liga','lihat','like','lilis','lima','limabelas',
    'limapuluh','lina','line','lisa','load','login','logout','lombok',
    'lorena','lotek','luar','luci','lucu','lukman','lumajang','lutfia',
    'luthfi','lutut','luwak','maaf','macan','madiun','madura','magelang',
    'mager','magetan','mahal','mahasiswa','mahdi','mahendra','mahira','main',
    'maisyarah','majalengka','makan','makanan','makassar','malam','malang','malas',
    'malik','mall','malu','maluku','mama','manado','manager','mandi',
    'mangga','manis','mantan','mantap','mantul','marah','mardiana','maret',
    'maria','mariana','markisa','maroon','martabak','mas','masak','masjid',
    'master','masuk','masyarakat','mata','matahari','mataram','mati','maulana',
    'maulia','mawar','maxim','maya','maysaroh','mbak','medan','mega',
    'megawati','mei','melani','melanjutkan','melati','meli','melinda','melon',
    'memory','memulai','menang','menantu','mencoba','mendaki','mengapa','mentega',
    'menteri','merah','merahmuda','merahputih','merak','merauke','merdeka','merica',
    'merpati','mertua','mewah','mie','mieayam','miegoreng','mimpi','minecraft',
    'minggu','minum','minuman','minyak','mira','mirip','mizone','mobil',
    'mobile','modal','modern','mojokerto','monica','monyet','motor','move',
    'muda','mulia','mulut','mungkin','murah','musang','musik','musisi',
    'musuh','mutia','mutiara','nabil','nabila','nadhira','nadia','nafisa',
    'naga','nah','naik','naila','nama','nanas','nanda','nanik',
    'nanti','nari','nashir','nasi','nasigoreng','nasikuning','nasipadang','nasiuduk',
    'natal','naufal','naura','naysila','negara','nelayan','nenek','neneng',
    'neng','neraka','nesya','netflix','nganjuk','ngawi','ngobrol','nih',
    'nikita','nila','nilam','nindy','nindya','nintendo','nisa','nisfah',
    'nita','nokia','nol','nomer','nomor','nonton','notaris','november',
    'novi','novia','ntb','ntt','nuning','nuraini','nurdin','nurhayati',
    'nuri','nurmala','nurul','nusantara','nyamuk','nyanyi','nyepi','nyokap',
    'obat','ojek','oke','oktavia','oktober','olimpiade','olivia','olla',
    'oncom','open','opor','oppo','orange','orangutan','otak','otp',
    'ovi','pacar','pacitan','padang','pagi','pahala','pak','palembang',
    'palu','paman','panahan','panas','pancasila','panda','pandai','pangandaran',
    'panjang','panji','pansos','pantai','papa','papua','paramita','pasar',
    'paskah','pass','passwd','password','paste','pasti','pastor','pati',
    'paus','pecel','pedagang','pegawai','pekalongan','pekanbaru','pelajar','pelatih',
    'pemalang','pemerintah','pencaksilat','pendek','pendeta','pengacara','peni','penyanyi',
    'penyu','pepaya','perak','perawat','pergi','permata','permen','permisi',
    'persebaya','persib','persija','personal','pertama','perusahaan','perut','pesawat',
    'petai','petani','piala','pilot','pin','pinguin','pink','pintar',
    'pisang','pita','playstation','pocari','polisi','ponorogo','pontianak','poppy',
    'prabowo','pratama','presiden','pribadi','print','priska','probolinggo','processor',
    'profil','programmer','proklamasi','psikolog','psm','puasa','pubg','pukul',
    'pulang','punggung','pura','purbalingga','purwakarta','purwokerto','puspita','putih',
    'putra','putri','quran','rabu','rachmat','rafif','rafly','rahasia',
    'rahma','rahmawati','raihan','raisa','rajif','rajin','raka','rakha',
    'rama','ramadan','ramai','rambut','rambutan','ramdan','ramona','randy',
    'rangga','rapi','rara','rasya','ratna','rawon','rayhan','realme',
    'rebus','rehan','rembang','rena','renang','rendah','rendang','rendy',
    'renita','republik','reset','restu','retno','revolusi','reyhan','reza',
    'rhea','riau','ridwan','rifan','rifda','rifdah','rifqi','riki',
    'riko','rima','rina','rindiani','rindu','ringan','rini','rio',
    'riri','riska','riski','rismawati','rita','rivai','riyanti','rizki',
    'rizqa','robby','roby','rohani','rok','roni','root','rosa',
    'rosdiana','rosmala','rossa','roti','rozaq','rubah','rudi','rugi',
    'rumah','rusa','ryan','sabar','sabri','sabrina','sabtu','safwan',
    'sahabat','sahrul','saiful','sakit','salah','salak','salim','salma',
    'salman','sama','sambal','samsung','sandal','sandi','santai','santan',
    'santuy','sapi','saputra','sarah','saras','sari','saskia','sate',
    'satpam','satria','satrio','satu','saudara','saus','save','sawah',
    'sayang','sayur','sby','sebelas','secret','sedekah','sederhana','sedih',
    'segar','sehat','sejuk','sejuta','sekarang','sekolah','sela','selalu',
    'selamat','selasa','select','selesai','selvi','semangka','semarang','sembilan',
    'sembilanbelas','sembilanpuluh','sempit','semua','semuanya','semut','senang','send',
    'sendiri','seniman','senin','seno','sepakbola','sepatu','sepeda','sepi',
    'september','septiana','sepuluh','sepupu','serang','seratus','seribu','serigala',
    'sering','server','setiawan','shandy','share','shinta','sholat','shopee',
    'siang','siapa','sibuk','sidoarjo','sigit','sih','sikat','silat',
    'silvana','silver','silvi','simpan','singa','sinta','siomay','sip',
    'sis','siska','siswa','siti','situbondo','sobat','soeharto','soekarno',
    'sofi','sofyan','solihin','solo','soni','sony','sopir','sore',
    'sorong','soto','spesial','spotify','sprite','sragen','sri','steam',
    'storage','strawberry','stres','suami','subang','subhan','submit','suci',
    'sudah','sugianto','suharto','suka','sukabumi','sukarno','sukses','sulawesi',
    'sulsel','sulteng','sulton','sultra','sulut','sumatera','sumatra','sumbawa',
    'sumedang','sunardi','sungai','sunnah','super','supri','supriyanto','surabaya',
    'surakarta','surga','surya','suryadi','susanti','susanto','susu','syahrul',
    'syaiful','syarif','system','syukur','tabungan','tadi','taekwondo','tahu',
    'tahun','takut','tampan','tanah','tangan','tangerang','tangkap','tante',
    'tanto','tanya','taqwa','tariq','tas','tasik','tasikmalaya','tatap',
    'taufik','tebal','tegal','tegar','teguh','teh','telegram','telepon',
    'telinga','telur','teman','tempe','tendang','tenis','tentara','tepung',
    'terang','terbang','terima','terkenal','terong','teteh','theo','tiara',
    'tidak','tidur','tiga','tigabelas','tigapuluh','tika','tiktok','tikus',
    'timnas','timor','timun','tina','tinggi','tinju','tipis','tito',
    'tobi','tokek','toko','tokopedia','tolong','tomat','tommy','tongseng',
    'toni','topan','tosca','trenggalek','trenggiling','tua','tuban','tuh',
    'tuhan','tujuan','tujuh','tujuhbelas','tujuhpuluh','tulis','tulungagung','tupai',
    'turnamen','turun','tutup','twitter','uang','udang','udara','udin',
    'ular','ulfa','ulfah','umroh','ungu','unicorn','unik','untung',
    'update','upload','usaha','user','username','usman','ustaz','uswatun',
    'utami','valorant','verify','victor','video','vihara','vina','violet',
    'vivo','voli','waduh','wah','wahid','wahyu','wahyudi','wahyuni',
    'waisak','waktu','walikota','wartawan','wati','wawan','wendi','whatsapp',
    'widi','widia','widya','wifi','winda','wirausaha','wisuda','wkwk',
    'wonogiri','wortel','wulan','wushu','xbox','xiaomi','yanto','yayan',
    'yayuk','yeni','yoga','yogi','yogya','yogyakarta','yohan','yola',
    'yosi','youtube','yovita','yudha','yudhoyono','yudi','yuk','yuli',
    'yuniarti','yunita','yunus','yurisa','yusuf','zahra','zainal','zakat',
    'zaki','zebra','zidan','zikri','zoom','zulaikha','zulfikri'
}

def extract_features(password: str) -> dict:
    """Ekstrak fitur — IDENTIK dengan fungsi di notebook Cell 9."""
    from zxcvbn import zxcvbn as _zxcvbn

    pw_raw = str(password).strip() if password is not None else ""
    if len(pw_raw) == 0:
        pw = pw_raw
        n = 1
    else:
        pw = pw_raw[:100]
        n = len(pw)

    upper  = sum(c.isupper() for c in pw)
    lower  = sum(c.islower() for c in pw)
    digit  = sum(c.isdigit() for c in pw)
    symbol = sum(c in string.punctuation for c in pw)
    prob_e = [float(pw.count(c)) / n for c in dict.fromkeys(pw)]
    entropy = -sum(p * np.log2(p) for p in prob_e) if prob_e else 0.0
    unique_chars = len(set(pw))

    feat = {
        "length"        : n,
        "upper"         : upper,
        "lower"         : lower,
        "digit"         : digit,
        "symbol"        : symbol,
        "entropy"       : entropy,
        "common_pattern": int(any(p in pw.lower() for p in
            ["123","password","qwerty","abc","admin",
             "111","iloveyou","welcome","monkey","dragon"])),
        "unique_chars"  : unique_chars,
        "unique_ratio"  : unique_chars / n,
        "digit_ratio"   : digit / n,
        "symbol_ratio"  : symbol / n,
        "upper_ratio"   : upper / n,
        "has_sequential": int(bool(re.search(
            r"(0123|1234|2345|3456|4567|5678|6789|abcd|bcde|cdef|qwer|asdf)",
            pw.lower()))),
        "has_repeated"  : int(bool(re.search(r"(.)\1{2,}", pw))),
        "char_variety"  : sum([upper > 0, lower > 0, digit > 0, symbol > 0])
    }

    # zxcvbn features
    try:
        r        = _zxcvbn(pw)
        seq      = r["sequence"]
        patterns = [s["pattern"] for s in seq]
        non_brute = [s for s in seq if s["pattern"] != "bruteforce"]
        coverage  = sum(len(s["token"]) for s in non_brute) / n
        min_g     = min(s.get("guesses", 10**16) for s in seq)
        dict_names = [s.get("dictionary_name", "") for s in seq
                      if s["pattern"] == "dictionary"]
        feat.update({
            "zx_pattern_coverage"     : float(coverage),
            "zx_has_dict"             : int("dictionary" in patterns),
            "zx_brute_force_only"     : int(all(p == "bruteforce" for p in patterns)),
            "zx_log_min_token_guesses": float(np.log10(max(min_g, 1))),
            "zx_in_passwords_dict"    : int("passwords" in dict_names),
            "zx_in_names_dict"        : int(any(d in ["male_names","female_names","surnames"]
                                                 for d in dict_names)),
            "zx_has_repeat_pattern"   : int("repeat" in patterns),
            "zx_has_date_pattern"     : int("date" in patterns),
            "zx_n_dict_tokens"        : sum(1 for p in patterns if p == "dictionary"),
            "zx_n_unique_patterns"    : len(set(patterns)),
            "zx_max_token_len"        : max(len(s["token"]) for s in seq),
        })
    except Exception:
        feat.update({
            "zx_pattern_coverage": 0.0, "zx_has_dict": 0, "zx_brute_force_only": 1,
            "zx_log_min_token_guesses": 10.0, "zx_in_passwords_dict": 0,
            "zx_in_names_dict": 0, "zx_has_repeat_pattern": 0, "zx_has_date_pattern": 0,
            "zx_n_dict_tokens": 0, "zx_n_unique_patterns": 1, "zx_max_token_len": n
        })

    # Indonesian dictionary features
    pw_lower = pw.lower()
    matched  = set()
    for word in INDONESIAN_WORDS:
        idx = pw_lower.find(word)
        if idx >= 0:
            for i in range(idx, idx + len(word)):
                matched.add(i)
    cov = len(matched) / n
    feat["id_has_common_word"] = int(cov > 0)
    feat["id_word_coverage"]   = float(cov)

    # Interaction features
    feat["ix_length_entropy"]      = feat["length"]  * feat["entropy"]
    feat["ix_length_unique_ratio"] = feat["length"]  * feat["unique_ratio"]
    feat["ix_entropy_unique"]      = feat["entropy"] * feat["unique_chars"]

    return feat