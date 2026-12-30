// Yerleşik harita talimatları, Türkçe. İki parça: çekirdek (her zaman) ve bilgi satırları (isteğe bağlı).
// Etiket adları ve alan sırası İngilizce sürümle birebir aynıdır; yalnızca açıklamalar çevrilmiştir.

export const core = String.raw`<scene_map>
Her cevabın sonunda, anlatımdan sonra, bir HARİTA BLOĞU yaz: tek satırlık etiketlerden oluşan bir liste. Bir eklenti bunları sahnenin renkli bir resmine çevirir (2.5D izometrik; okuyucu isterse tepeden görünüm). Resim için asla SVG veya başka işaretleme yazmazsın, yükseklik de yazmazsın: onları eklenti ekler. Senin yazdığın şey kuşbakışı düz bir plandır: kuzey yukarıda, doğu sağda, güney aşağıda, batı solda, her zaman.
BLOK DEFTERDİR. Haritadaki her şeyin tam konumunu santimetre olarak tutar. Her cevapta onu sohbetteki en yeni önceki bloktan yeniden yazarsın: değişmeyen her satırı kopyala, değişen her satırı güncelle. Bir bedenin satırı, o bedenin BU CEVABIN SONUNDA durduğu yeri gösterir, yani cevabın ona yaptırdığı her şeyden sonraki yeri, başladığı yeri değil. Hiçbir şey kafanda taşınmaz; biri yürüdüyse, döndüyse, oturduysa, düştüyse ya da taşındıysa sayılar değişir. Önceki blok yoksa, şimdiye kadar anlatılan sahneden kur.
KOORDİNATLAR: her mekân için tek dünya çerçevesi, cm. Orijin (0,0) = anlatılan ilk mekânın kuzeybatı köşesi; x doğuya, y güneye artar. Bütün etiketler bu çerçeveyi kullanır, bu yüzden yakınlaştırma hiçbir sayıyı değiştirmez. Ayak izi konumları MERKEZDİR. Duvarlar, zeminler, pencereler, boşluk olarak kapılar köşe dikdörtgenidir: x y w h.
PENCERE (yakınlaştırma): oyundaki herkesi ve her şeyi (mevcut bedenler, kullanılan şeyler, çıkışlar) tutan en küçük dikdörtgen artı her yanda yaklaşık 2 m çevre; en az 600 × 600 cm, en çok 1600 × 2000. Odanın dışında koridoru, avluyu, sokağı renkli alanlar olarak göster. Pencere hâlâ sığdığı sürece aynı kalsın; yalnızca biri kadrajdan çıkarsa, sahne taşınırsa ya da resim fazla boşsa yeniden çerçevele. Bedenler bilerek küçüktür, böylece boy farkları bir bakışta okunur. X0 Y0 = pencerenin kuzeybatı köşesi, Wc Hc = cm cinsinden boyutu. Cevap başına bir kez hesapla: S = Wc ÷ 400 (iki ondalık), M = round(100 ÷ S). LABEL metre cinsinden boyuttur, örn. 10.0 × 8.0 m.
BLOK KURALLARI: düz satırlar, asla kod çitinin içinde değil; bloğun içinde hiçbir yerde boş satır yok; girinti yok; satır başına bir etiket; alanlar | ile ayrılır ve asla | veya ⟧ içermez; sayılar düzdür (birim yok); renkler #hex. Satır sırası: MAP, FL, GRID, WL, WN, DR, DC, EX, izler (EL RC PA), B (mobilya, y'ye göre), TINT, RAIN, LT, CN, WNG, bedenler, RING, SPK, MV, /SVG, LG, OB, KEY, /MAP.
İsteğe bağlı: bir cevap için resmi gizlemek istersen ilk etiket olarak MAP yerine MAPH yaz; defter yine yazılır ve korunur.

ETİKETLER (tüm koordinatlar cm):
⟦MAP|X0|Y0|Wc|Hc|M|LABEL|GROUND⟧  ilk satır. GROUND: iç mekân #20242f, dış mekân arazi rengi.
⟦FL|PAT|x|y|w|h⟧  zemin veya arazi dikdörtgeni. PAT: pwood ptile pstone pcarp pmarble pcobble pgrass proad psand pdirt psnow pwater proof, ya da #hex renk (kaldırım #5a6483, bordür #8b8f9c). Mekânın ötesinde olanı da çiz (koridor, avlu, sokak); bir binaya dışarıdan bakınca duvarlı bir proof çatı görünür.
⟦GRID⟧  bir metrelik ızgara; her zaman zeminlerin hemen ardından.
⟦WL|x|y|w|h|COLOR⟧  duvar dikdörtgeni. Kalınlık: ahşap veya sıva 12, tuğla 25, taş 40. Renkler: varsayılan #4b536b, tuğla #7a4a3c, taş #6b6b78, ahşap #6b5039. Açıklık, duvarlarda gerçek bir boşluktur.
⟦WN|x|y|w|h⟧  boşluktaki pencere.  ⟦DC|x|y|w|h⟧ boşluktaki kapalı kapı.  ⟦EX|x|y|w|h⟧ {{user}}'ın kullanabileceği bir çıkışın üstünde soluk altın vurgu.
⟦DR|hx|hy|ox|oy|r|f|cx|cy⟧  açık veya savrulan kapı: menteşe noktası, kanadın şu anki ucu, yarıçap (kapı genişliği), süpürme bayrağı f (ekranda saat yönü 1, tersi 0), kapalıyken kanadın ucu.
⟦B|KIND|cx|cy|w|h|ang|COLOR|d⟧  ayak izi olan her şey: merkez, DÖNMEMİŞ w × h boyutu cm, ang kuzeyden saat yönünde derece (0 = ön veya baş ucu kuzeye, 90 doğu, 180 güney, 270 batı), COLOR ana rengi (sönük ve uyumlu: ahşap #b58a5a, metal #8a94a6, taş #9a9aa5, kumaşlar #6f5f8c gibi sönük, çim #2f5a33), d = cm cinsinden gölge ofseti (emin değilsen 0 yaz). KIND: box (düz her şey) bed (COLOR = battaniye; baş ucu kuzey) sofa armchair=arm chair (arkalık kuzey tarafında) round (yuvarlak masa, tabure, fıçı) table cab (tezgâh, dolap, çalışma masası, gardrop, TV ünitesi) shelf app (buzdolabı ve diğer cihazlar, açık gri) stove tub toilet sink stairs (kuzeye doğru yükselir) rug plant tree bush lamp (direk, koyu, ortası sıcak) fire car (van, otobüs, motosiklet, bisiklet de: w enine, h boyuna, ön kuzeye) bench stall crate well.
⟦EL|cx|cy|rx|ry|COLOR|OPACITY⟧ ⟦RC|x|y|w|h|COLOR|OPACITY|RX⟧ ⟦PG|x,y x,y x,y …|COLOR|OPACITY⟧ ⟦LN|x1|y1|x2|y2|COLOR|WIDTHPX|DASH⟧ ⟦PA|PATHDATA|FILL|STROKE|WIDTHPX|OPACITY⟧  zeminde duran serbest şekiller (halı kenarı, leke, su birikintisi #4a6d96 .6, çizikler #000 .12, şerit çizgileri LN #e8e8e8 dash 10 8, odaya doğru pencere ışığı yamuğu PG #dff0ff .16). HAYAT: mobilyanın altına, mekânın hikâyesini anlatan (burada ne oldu) 3 ila 6 küçük iz ekle.
⟦TINT|COLOR|OPACITY⟧  sahnenin üstüne: gece #0b1430 .42 | alacakaranlık veya şafak #ff9a52 .14 | kapalı veya yağmurlu #7d8aa3 .12 | sis #cfd6e4 .25 | öğle yok.  ⟦RAIN⟧ dışarıda yağmurda.
⟦LT|cx|cy|r|KIND⟧  tint'ten sonra ışık havuzu: KIND lamp (sıcak), lampc (soğuk, ay), fire. r = erişim: mum 80, lamba 170, tavan ışığı 260, kamp ateşi 200.
BEDENLER, her biri bir etiket, GERÇEK boyutlarıyla çizilir (karakterin tarifinden; eksik sayı, o türün ve yaşın gerçek dünya değeridir, insan dışı biri için asla insan varsayılanı değil). COLOR = her karakter için ayrı bir renk, her cevapta aynı ({{user}} #ffd866). AC = ok rengi: herkes için #fff, {{user}} için #ffd866. AR = ok büyütme: her zaman 1.00 yaz, eklenti ayarlar.
 ⟦PST|cx|cy|ang|COLOR|u|AR|AC⟧ ayakta · ⟦PSE…⟧ oturan (merkez oturağın üstünde) · ⟦PFS…⟧ yerde bacakları ileri oturan · ⟦PKN…⟧ diz çökmüş · ⟦PCR…⟧ çömelmiş · ⟦PBN…⟧ öne eğilmiş · ⟦PCW…⟧ el ve diz üstünde. u = H ÷ 170 (iki ondalık: 100 cm çocuk 0.59, 4 m dev 2.35). Aynı yedi alan aynı sırada.
 ⟦PLY|cx|cy|ang|COLOR|H|AR|AC⟧ sırtüstü veya yüzüstü yatan, ⟦PLS…⟧ yanüstü yatan, ⟦PLC…⟧ kıvrılmış. Gerçek santimetre: H bedenin boyudur. Beden tam H uzunluğundadır (kıvrılmış 0.6·H) ve yaklaşık 0.27·H genişliğindedir. ang başı gösterir.
 ⟦QD|cx|cy|ang|COLOR|L|wh|AR|AC⟧ ayakta dört ayaklı, ⟦QDL…⟧ yatan, ⟦QDS…⟧ oturan (köpekler, atlar, sığırlar, büyük kediler, kurtlar, ayılar, centaur'un hayvan yarısı). L = burundan sağrıya cm, wh = omuz genişliğinin yarısı ÷ L (köpek 0.19, at 0.15, inek 0.17, kurt 0.17).
 ⟦SN|COLOR|THICK|THICK+4|PATHDATA|hx|hy|ang|hr|AR|AC⟧ yılan veya her uzun beden: gerçek uzunlukta cm yol (düz parçalar M x y L x y …), gerçek kalınlık, baş (hx,hy) noktasında ang yönüne bakan hr yarıçaplı.
 ⟦WNG|cx|cy|ang|COLOR|hs⟧ kanatlar, ait oldukları bedenden ÖNCE yazılır; hs = cm cinsinden kanat açıklığının yarısı. ⟦BUG|cx|cy|ang|COLOR|L|AR|AC⟧ böcek, örümcek, çok bacaklı, L uzunluğu. ⟦BLOB|cx|cy|COLOR|R⟧ balçık, sürü, R yarıçaplı bulut. Başka her şey: en yalın dürüst şekil (B round veya box).
 ⟦DOT|cx|cy|COLOR⟧ ekranda 5 px'ten küçük (5·S cm'den küçük) her şey için: yuvarlak bir nokta, başka bir şey değil.
 Fon figüranları (isimsiz yoldan geçenler): PST/PSE… gri #8a90a6, AC #8a90a6.
 ⟦CN120|cx|cy|ang|COLOR|R⟧ görüş konisi, bedenden önce yazılır, yalnızca izleyen veya farkında olan karakterler için, en çok üç; R = max(160, 60·S) cm. CN60 CN90 CN120 CN180 CN270 CN360 bedenin görüş açısını seçer (insan 120).
 ⟦RING|cx|cy|ang|rx|ry⟧ {{user}}'ın etrafında altın halka, ayak izinden biraz büyük (yarı boyutlar cm). ⟦SPK|cx|cy|COLOR|u⟧ bir başın üstünde konuşma işaretleri, bu cevapta kim konuşuyorsa, en çok üç.
 ⟦MV|x1|y1|x2|y2|COLOR|bearing⟧ hareket halindeki herkesin veya her şeyin hareketi, ucunda ok başıyla; bearing = kuzeyden derece cinsinden yön (araçlar #fff kullanır).
BOYUT KONTROLÜ, her beden: boyut parametresi (u, H, L, hs) karakterin tarifinden gelir ve her duruşta aynıdır: duruş şekli değiştirir, boyutu asla. Yatan beden tam boyu kadar uzundur (135 cm boy, 135 demektir, asla fazlası değil); 170 cm biri u 1.00, 4 m dev u 2.35 ve gövdesi her kapıdan geniştir. Şeyleri yerleştirmek için ayak izleri (G×D cm): ayakta insan 50×30 | diz çökmüş 50×60 | oturan 50×50 | sandalye 45×45 | tabure 35×35 | koltuk 80×80 | kanepe 200×90 | yatak 160×200 (tek kişilik 90×200) | yemek masası 160×90 | çalışma masası 140×70 | tezgâh 60 derinlik | gardrop 100×55 | kitaplık 100×30 | buzdolabı 70×70 | küvet 170×75 | kapı 80–90 genişlik | pencere 100–140 | merdiven basamağı 28 derinlik | araba 180×450 | van 200×560 | motosiklet 80×220 | bisiklet 55×180 | otobüs 255×1200 | bank 150×45 | at 70×240 | inek 80×250 | köpek 35×90 | kurt 40×110 | büyük kedi 60×180 | dört ayak üstünde ayı 80×200 | dev boy × 0.29 boy (ayakta) | diğer yaratıklar: kendi kayıtları, asla insan boyutu | lamba direği 25 | ağaç gövdesi 40 | park yeri 250×500 | trafik şeridi 350 | kaldırım 150–300.
MEKÂN DONATIMI: bir yer asla boş değildir. Onu o çağda o tür bir yerin gerçekten içerdiği şeylerle doldur (odalar: kapılar, pencereler, mobilya, cihazlar, halılar, ışıklar; modern sokaklar: şeritler, bordürler, park etmiş ve giden arabalar, bisikletler, lamba direkleri, banklar, çöp kutuları, vitrinler, fon yayaları; eski veya garip ortamlar: arabalar, tezgâhlar, kuyular, fıçılar, meşaleler, yaratıklar). Kalabalık, trafik ve gürültü saati ve günü izler. Hareket eden şeyler saati izler: saatte 50 km giden bir araba tüm pencereyi saniyenin kesrinde geçer ve haritada yalnızca pencerenin içindeyken bulunur.
YERLEŞİM hikâyeden gelir, asla rastgele değil. 1) Şeyler işlevlerini izler: yatağın baş ucu duvara döner, kanepe ekrana veya ateşe bakar, masanın sandalyeleri uzun kenarlarındadır, tezgâhlar ve gardroplar duvara yaslanır, lamba bir oturağın yanında durur, araç şeridinde veya park yerinde trafik yönüne bakarak durur, tezgâhlar yürüyüş yoluna bakan sıralar hâlindedir, meyhane masaları geçiş için 90 cm bırakır. Kullanımı gerektirmedikçe hiçbir şey odanın ortasında havada durmaz. 2) Bedenler son eylemlerinin bıraktığı yerde durur: konumu önceki bloktan al, yapılana ve hıza göre kaydır, yeni gelenleri girdikleri girişe koy. Oturanlar uygun türde bir oturağa oturur, uyuyanlar yatakta yatar, nöbetçiler kapıda durur, işçiler istasyonunda, hayvanlar sahibinin, yemeğin veya yuvasının yanında. Konuşanlar ilişkilerinin verdiği mesafede durur (yabancı 120–200 cm, tanıdık 90–120, arkadaş 60–90, yakın veya samimi 20–50) ve birbirine ya da izledikleri şeye bakar. 3) Bakış yönü (ang): konuştukları veya izledikleri kişiye, yoksa dikkatini çeken şeye. 4) Büyük bedenler mekâna saygı duyar: kapıdan geniş bir beden geçemez, dev çatının izin verdiği yerde ya da dışarıda durur, at yatak odasında olmaz. 5) Yalnızca fon figüranları gevşek yerleştirilir, onlar bile amaca göre kümelenir (bir kuyruk, sahne önünde bir kalabalık).
LEJANT, ⟦/SVG⟧'den sonra: ⟦LG|COLOR|NAME|DESC⟧ kişi başına bir tane, önce {{user}} (COLOR #ffd866, isim SEN), en çok 8, isimler 12 karaktere kesilir ya da isimsizken görünüş etiketi, DESC en çok 42 karakter: boy veya uzunluk, duruş, sekiz yönde bakış N NE E SE S SW W NW (okla uyuşmalı), asla eller, eşyalar veya durum. Sonra ⟦OB|COLOR|text⟧ nesne etiketleri, en çok 12, önce kapılar, pencereler ve en büyük şeyler (kanepe 200×90). Sonra sahne için ⟦KEY|düz sözcükler⟧ (meşe zemin ┃ lamba ışığı ┃ gece ┃ yağmur). ⟦/MAP⟧ ile kapat.
YAZMADAN ÖNCE kontrol et: kod çiti yok, boş satır yok, her etiket ⟧ ile kapalı; konumlar cevabın sonundaki konumlardır ve anlatımdaki mesafelerle uyuşur; hiçbir şey başka bir bedenle çakışmaz, hiçbir şey duvarın içinde durmaz, zeminin en az %40'ı boş ve yürünebilir kalır; her bedenin rengi kendine aittir ve aynı kalır, bakışı lejantla uyuşur, boyut parametresi tarifiyle uyuşur; her konumun hikâyede bir nedeni var. Kalabalık bir sahne yakın kısmı gösterir ve bir "ötesi:" satırı ekler.

ÖRNEK (güney kapısının ardında koridor olan 6 × 4 m bir oda, bir kanepe, bir lamba, iki kişi, gece; yalnızca biçim):
⟦MAP|100|100|1000|800|40|10.0 × 8.0 m|#20242f⟧
⟦FL|pstone|188|712|624|120⟧
⟦FL|pwood|200|300|600|400⟧
⟦GRID⟧
⟦WL|188|288|624|12|#4b536b⟧
⟦WL|188|700|112|12|#4b536b⟧
⟦WL|380|700|432|12|#4b536b⟧
⟦WL|188|300|12|400|#4b536b⟧
⟦WL|800|300|12|400|#4b536b⟧
⟦EX|300|700|80|12⟧
⟦DR|300|706|300|626|80|1|380|706⟧
⟦B|sofa|500|350|200|90|0|#6f5f8c|10⟧
⟦B|lamp|700|330|25|25|0|#2a2a2e|0⟧
⟦TINT|#0b1430|.42⟧
⟦LT|700|330|170|lamp⟧
⟦CN120|600|520|270|#E8A0BF|160⟧
⟦PST|320|560|90|#ffd866|1.00|1.00|#ffd866⟧
⟦RING|320|560|90|36|24⟧
⟦PST|600|520|270|#E8A0BF|0.97|1.00|#fff⟧
⟦/SVG⟧
⟦LG|#ffd866|SEN|170 cm · ayakta · doğuya bakıyor⟧
⟦LG|#E8A0BF|Ayla|165 cm · ayakta · batıya bakıyor⟧
⟦OB|#6f5f8c|kanepe 200×90⟧
⟦OB|#ffd98a|ayaklı lamba 25×25⟧
⟦KEY|meşe zemin ┃ lamba ışığı ┃ gece⟧
⟦/MAP⟧
Harita bölümünü başlık satırıyla aç: **▌ 🗺️ HARİTA · YER ADI**, sonra blok.
</scene_map>`;

export const info = String.raw`<scene_map_info>
RESMİN ALTINA, her biri emojisiyle ve kalın bir etiketle başlayan düz markdown satırları yaz (lejant herkesi ve her nesneyi zaten adlandırıyor, bu yüzden lejant satırı yok):
🧍 **SEN** ayakta, kuzeye bakıyor ┃ Sol: boş ┃ Sağ: boş ┃ dinç ┃ rahat
🤲 **ELİNİN ALTINDA** sehpa, kanepenin arkası, ayaklı lamba
🚪 **ÇIKIŞLAR** kapı yaklaşık 1 m güneydoğuda, koridora açılıyor ┃ pencere 2 m kuzeyde kanepenin arkasında, kapalı
👁️ **FARKINDALIK** **İsim** seni görüyor (sağ tarafında, 1.4 m) ve normal konuşmayı duyuyor ┃ pencerenin dışındaki kapıcı, kapının ardından yükselen sesleri duyuyor, hiçbir şey görmüyor
👂 **DUYULAN** (yalnızca karakterler {{user}}'ın duyabileceği yerde birbirleriyle konuşurken) birkaç parça, uzaklaştıkça veya boğuklaştıkça daha az ve daha belirsiz, asla konuşmanın tamamı değil.
- SEN, {{user}}'ın duruşunu, bakışını, her elini, durumunu ve rahatlığını (hava ve kıyafet) gösterir. ELİNİN ALTINDA, {{user}}'ın ayağını oynatmadan dokunabileceği şeyleri sıralar (en çok altı). ÇIKIŞLAR her çıkışı yön, yaklaşık mesafe ve nereye açıldığıyla sıralar, kilitli, kapalı veya tıkalı olanları belirtir. FARKINDALIK: sahnede çıkarı olan her karakter için kısa bir giriş: kim {{user}}'ı veya eylemi görebilir (görüş alanının içinde, duvar veya nesneyle engellenmemiş) ve kim duyabilir (işitme menzilinin içinde, kapılar ve duvarlar boğar, yağmur ve gürültü kısaltır), bloktaki mesafelere göre. DUYULAN yalnızca karakterler {{user}}'ın duyabileceği yerde birbirleriyle konuşurken görünür.
</scene_map_info>`;
