import { foldTr } from '@/src/utils/text';
import { computeCycleDayInsight } from '@/src/utils/cycleCalculator';

export interface GuideReply {
  text: string;
  options: string[];
}

export interface GuideContext {
  mode?: string;
  phaseName?: string;
  cycleDay?: number;
  cycleLength?: number;
  periodLength?: number;
  pregnancyWeek?: number;
  male?: boolean;
  history?: Array<{ sender: 'assistant' | 'user'; text: string }>;
}

interface IntentTopic {
  id: string;
  keywords: Array<{ term: string; weight: number }>;
  build: (ctx: GuideContext, normalizedQuestion: string) => GuideReply;
}

const MEDICAL_FOOTER =
  'Not: Bu bilgiler genel sağlık farkındalığı içindir; tıbbi tanı veya reçete yerine geçmez.';

function makePersonalPrefix(ctx: GuideContext): string {
  if (ctx.male) return '';
  if (ctx.mode === 'pregnancy' && ctx.pregnancyWeek) {
    return `${ctx.pregnancyWeek}. gebelik haftan göz önünde bulundurularak paylaşıyorum: `;
  }
  if (ctx.cycleDay && ctx.cycleDay > 0) {
    const insight = computeCycleDayInsight({
      cycleDay: ctx.cycleDay,
      cycleLength: ctx.cycleLength,
      periodLength: ctx.periodLength,
    });
    return `Bugün döngünün ${insight.cycleDay}. günü (${insight.phaseShortTitle} evre): `;
  }
  return '';
}

const TOPICS: IntentTopic[] = [
  {
    id: 'urgent_red_flags',
    keywords: [
      { term: 'bayil', weight: 6 },
      { term: 'baygin', weight: 6 },
      { term: 'nefes dar', weight: 6 },
      { term: 'gogus agri', weight: 6 },
      { term: 'cok yogun kanama', weight: 6 },
      { term: 'saatte bir ped', weight: 6 },
      { term: 'pihti', weight: 4 },
      { term: 'yuksek ates', weight: 5 },
      { term: 'dayanilmaz agri', weight: 5 },
      { term: 'suyum geldi', weight: 6 },
      { term: 'hareket etmiyor', weight: 6 },
      { term: 'tekme azaldi', weight: 6 },
    ],
    build: () => ({
      text:
        'Anlattığın belirtiler acil tıbbi değerlendirme gerektirebilir. Saat başı ped dolduran kanama, baygınlık hissi, 38 °C üzeri ateş, şiddetli tek taraflı karın ağrısı, göğüs ağrısı veya gebelikte su gelmesi / bebek hareketlerinde belirgin azalma durumlarında vakit kaybetmeden en yakın acil servise veya kadın doğum uzmanına başvurmalısın.\n\nYalnız değilsen yakınına haber ver ve yola çıkmadan önce dinlenerek su yudumla.',
      options: ['Sağlık özeti', 'Kasılma sayacı'],
    }),
  },
  {
    id: 'conception_chance_today',
    keywords: [
      { term: 'gebe kalma sans', weight: 6 },
      { term: 'hamile kalma sans', weight: 6 },
      { term: 'gebe kalma oran', weight: 6 },
      { term: 'hamile kalma oran', weight: 6 },
      { term: 'hamile kalir miyim', weight: 6 },
      { term: 'gebe kalir miyim', weight: 6 },
      { term: 'bugun hamile', weight: 5 },
      { term: 'bugun gebe', weight: 5 },
      { term: 'dogurganlik oran', weight: 5 },
      { term: 'riski var mi', weight: 4 },
    ],
    build: (ctx) => {
      if (ctx.male) {
        return {
          text: `Gebe kalma olasılığı kadının yumurtlama gününe bağlı olarak döngü boyunca %1 ile %33 arasında değişir. En yüksek dönem yumurtlamadan önceki 2 gün ve yumurtlama günüdür (yaklaşık %27–%33).\n\nPartnerin Pusena üzerinden döngü takibini açarsa kendi takviminde günlük olasılık yüzdesini doğrudan görebilir.\n\n${MEDICAL_FOOTER}`,
          options: ['Partner rehberi', 'Korunma rehberi'],
        };
      }
      if (ctx.cycleDay && ctx.cycleDay > 0) {
        const info = computeCycleDayInsight({
          cycleDay: ctx.cycleDay,
          cycleLength: ctx.cycleLength,
          periodLength: ctx.periodLength,
        });
        return {
          text: `${info.chanceExplanation}\n\n${info.biologicalReason}\n\nYarın ne değişir? ${info.tomorrowHint}\n\nUnutma: Takvim tahmini ortalama ${info.cycleLength} günlük döngüye göre hesaplanır; kesin korunma yöntemi yerine geçmez.\n\n${MEDICAL_FOOTER}`,
          options: ['Döngü takvimi', 'Doğurganlık rehberi', 'Korunma rehberi'],
        };
      }
      return {
        text: `Sağlıklı bir döngüde tek günlük gebe kalma olasılığı yumurtlama gününe göre değişir:\n• Yumurtlamadan 5–3 gün önce: %10 – %20\n• Yumurtlamadan 2 gün önce: ~%27\n• Yumurtlamadan 1 gün önce ve yumurtlama günü: %31 – %33 (zirve)\n• Yumurtlama ertesi gün: ~%9\n• Adet ve luteal günlerin çoğu: %1 – %3\n\nKişisel gününe göre kesin oranını görmek için Döngü takviminden son adet tarihini kaydedebilirsin.\n\n${MEDICAL_FOOTER}`,
        options: ['Döngü takvimi', 'Doğurganlık rehberi'],
      };
    },
  },
  {
    id: 'ovulation_fertile',
    keywords: [
      { term: 'yumurtlama', weight: 5 },
      { term: 'ovulasyon', weight: 5 },
      { term: 'dogurgan pencere', weight: 5 },
      { term: 'dogurgan donem', weight: 5 },
      { term: 'yumurtalik', weight: 3 },
      { term: 'lh test', weight: 4 },
      { term: 'bbt', weight: 4 },
      { term: 'bazal sicaklik', weight: 4 },
    ],
    build: (ctx) => {
      const prefix = makePersonalPrefix(ctx);
      return {
        text: `${prefix}Yumurtlama genellikle bir sonraki adet başlangıcından yaklaşık 14 gün önce gerçekleşir. 28 günlük döngüde 14. gün, 32 günlük döngüde ise yaklaşık 18. gün civarına denk gelir.\n\nYumurtlamayı fark etmenin 3 güvenilir işareti:\n1. Servikal akıntı: Şeffaf, kaygan ve çiğ yumurta akı gibi uzayan kıvam.\n2. Bazal vücut sıcaklığı (BBT): Yumurtlamadan hemen sonra sabah sıcaklığında 0,3–0,5 °C kalıcı yükseliş.\n3. Ovülasyon testi (LH): İdrar çubuğunda koyu çizgi görüldükten sonraki 24–36 saat içinde yumurtlama beklenir.\n\n${MEDICAL_FOOTER}`,
        options: ['Döngü takvimi', 'BBT grafiği', 'Doğurganlık rehberi'],
      };
    },
  },
  {
    id: 'period_cramps',
    keywords: [
      { term: 'kramp', weight: 5 },
      { term: 'sanci', weight: 5 },
      { term: 'regl agri', weight: 6 },
      { term: 'adet agri', weight: 6 },
      { term: 'kasik agri', weight: 5 },
      { term: 'bel agri', weight: 3 },
      { term: 'karin agri', weight: 4 },
      { term: 'dismenore', weight: 5 },
    ],
    build: (ctx) => {
      const prefix = makePersonalPrefix(ctx);
      return {
        text: `${prefix}Adet sancısının temel sebebi, rahim iç duvarının yenilenmesi sırasında salgılanan prostaglandin adlı maddelerin rahim kaslarını kasılmasıdır.\n\nEvde rahatlatıcı adımlar:\n• Alt karına veya bele 15–20 dk ılık su torbası koymak damarları gevşetir.\n• Rezene, papatya veya zencefil çayı ve bol su tüketimi krampları hafifletebilir.\n• Kedi-deve esnemesi ve 15 dakikalık hafif yürüyüş endorfin salgısını artırır.\n• Kafeini ve aşırı tuzu o günlerde azaltmak kasılmaları yumuşatır.\n\nAğrı her ay günlük işlerini engelleyecek kadar şiddetliyse veya ağrı kesiciyle geçmiyorsa endometriozis gibi nedenleri dışlamak için kadın doğum muayenesi önerilir.\n\n${MEDICAL_FOOTER}`,
        options: ['Semptom ekle', 'Nefes seansı', 'Döngüye göre hareket'],
      };
    },
  },
  {
    id: 'delayed_period',
    keywords: [
      { term: 'gecik', weight: 5 },
      { term: 'regl olmadi', weight: 6 },
      { term: 'adet olmadi', weight: 6 },
      { term: 'gelmedi', weight: 4 },
      { term: 'duzensiz', weight: 5 },
      { term: 'gebelik testi', weight: 5 },
      { term: 'hamile miyim', weight: 5 },
      { term: 'yerlesme kanamasi', weight: 5 },
    ],
    build: () => ({
      text: `Adet gecikmesinin en sık nedeni yalnızca gebelik değildir; yoğun stres, uyku düzensizliği, seyahat, ani kilo değişimi, ağır egzersiz, tiroit dalgalanmaları veya PCOS da yumurtlamayı öteleyerek adeti geciktirebilir.\n\nNe zaman test yapmalı?\n• İdrarda gebelik testi için en güvenilir zaman, beklenen adet tarihinden en az 1–3 gün sonrası (veya korunmasız ilişkiden 14 gün sonrası) sabah ilk idrardır.\n• Gecikme 7–10 günü geçiyorsa veya yılda birkaç kez düzensizlik oluyorsa kan testi ve kadın doğum değerlendirmesi netlik sağlar.\n\n${MEDICAL_FOOTER}`,
      options: ['Döngü takvimi', 'Semptom ekle', 'Sağlık özeti'],
    }),
  },
  {
    id: 'discharge_guide',
    keywords: [
      { term: 'akinti', weight: 6 },
      { term: 'lekelenme', weight: 5 },
      { term: 'kahverengi', weight: 4 },
      { term: 'sari akinti', weight: 5 },
      { term: 'yesil akinti', weight: 6 },
      { term: 'beyaz akinti', weight: 5 },
      { term: 'kasinti', weight: 5 },
      { term: 'mantar', weight: 5 },
      { term: 'koku', weight: 4 },
    ],
    build: (ctx) => {
      const prefix = makePersonalPrefix(ctx);
      return {
        text: `${prefix}Vajinal akıntı hormonlara göre ay içinde doğal olarak renk ve kıvam değiştirir:\n• Adet sonrası: Az miktarda veya kuru.\n• Yumurtlama yaklaştıkça: Şeffaf, kaygan, yumurta akı gibi.\n• Luteal dönem (adet öncesi): Beyaz/kremamsı, daha yoğun.\n• Adet başı/sonu hafif kahverengi lekelenme: Çoğunlukla oksitlenmiş eski kandır.\n\nNe zaman hekime gitmeli? Balık/kötü koku, peynir kesiği gibi pütürlü yapı, şiddetli kaşıntı, yanma veya yeşil/gri akıntı enfeksiyon işareti olabilir; kendi kendine antibiyotik veya vajinal duş kullanmadan muayene olmak gerekir.\n\n${MEDICAL_FOOTER}`,
        options: ['Akıntı rehberi', 'Semptom ekle'],
      };
    },
  },
  {
    id: 'pms_mood',
    keywords: [
      { term: 'pms', weight: 6 },
      { term: 'pmdd', weight: 6 },
      { term: 'sinirli', weight: 4 },
      { term: 'gergin', weight: 4 },
      { term: 'aglamak', weight: 4 },
      { term: 'duygusal', weight: 4 },
      { term: 'ruh hali', weight: 5 },
      { term: 'siskinlik', weight: 4 },
      { term: 'gogus hassasiyet', weight: 5 },
      { term: 'tatli kriz', weight: 5 },
    ],
    build: (ctx) => {
      const prefix = makePersonalPrefix(ctx);
      return {
        text: `${prefix}Adet öncesi 7–10 günde (luteal evre) progesteronun yükselip sonra hızla düşmesi serotonin dengesini etkileyerek duygusal hassasiyet, şişkinlik, göğüs dolgunluğu ve tatlı isteği oluşturabilir.\n\nİyi gelen pratik alışkanlıklar:\n• 3–4 saatte bir protein + kompleks karbonhidratlı dengeli öğünlerle kan şekerini sabit tutmak.\n• Tuzu ve kafeini birkaç gün azaltmak şişkinliği ve gerginliği belirgin hafifletir.\n• B6 vitamini, magnezyum (badem, kabak çekirdeği, bitter kakao) ve akşam 4-7-8 nefesi rahatlatıcıdır.\n\n${MEDICAL_FOOTER}`,
        options: ['PMS rehberi', 'Nefes seansı', 'Duygu günlüğü'],
      };
    },
  },
  {
    id: 'pcos_endo',
    keywords: [
      { term: 'pcos', weight: 6 },
      { term: 'polikistik', weight: 6 },
      { term: 'kist', weight: 4 },
      { term: 'endometriozis', weight: 6 },
      { term: 'cikolata kisti', weight: 6 },
      { term: 'insulin direnc', weight: 5 },
      { term: 'tuylenme', weight: 4 },
      { term: 'sivilce', weight: 3 },
    ],
    build: () => ({
      text: `PCOS (polikistik over sendromu), yumurtlama düzensizliği, uzun/seyrek döngüler ve bazen insülin direnci veya ciltte akne artışıyla seyreden hormonal bir durumdur. Endometriozis ise rahim iç dokusuna benzer dokunun rahim dışında bulunmasıyla şiddetli adet ağrısına yol açabilir.\n\nHer iki durumda da en güçlü adım; en az 3 döngü boyunca adet sürelerini, ağrı şiddetini ve eşlik eden belirtileri düzenli kaydedip kadın doğum uzmanına PDF özetle gitmektir. Düşük glisemik indeksli beslenme, düzenli yürüyüş ve uyku hormonal dengeyi destekler.\n\n${MEDICAL_FOOTER}`,
      options: ['PCOS rehberi', 'Sağlık özeti', 'Semptom ekle'],
    }),
  },
  {
    id: 'contraception',
    keywords: [
      { term: 'korunma', weight: 5 },
      { term: 'dogum kontrol', weight: 6 },
      { term: 'prezervatif', weight: 5 },
      { term: 'kondom', weight: 5 },
      { term: 'spiral', weight: 5 },
      { term: 'ertesi gun', weight: 6 },
      { term: 'hap', weight: 4 },
      { term: 'geri cekme', weight: 5 },
    ],
    build: (ctx, q) => {
      if (q.includes('ertesi gun')) {
        return {
          text: `Ertesi gün hapı, korunmasız ilişki sonrası yumurtlamayı geciktirerek etki gösteren acil bir yöntemdir; ne kadar erken alınırsa (özellikle ilk 24–72 saat) etkinliği o kadar yüksektir.\n\nBir sonraki adet birkaç gün erken veya geç gelebilir; düzenli doğum kontrol yöntemi yerine kullanılmamalıdır. Eczacı veya hekime danışarak doğru seçeneği alabilirsin.\n\n${MEDICAL_FOOTER}`,
          options: ['Korunma rehberi', 'Döngü takvimi'],
        };
      }
      return {
        text: `Doğum kontrol yöntemleri koruyuculuk ve kullanım tarzına göre farklılaşır:\n• Kondom (prezervatif): Hem gebelikten hem cinsel yolla bulaşan enfeksiyonlardan korur.\n• Doğum kontrol hapları: Düzenli saatinde alındığında yüksek koruyuculuk sağlar, adet ağrısını hafifletebilir.\n• Spiral (bakırlı veya hormonal): Uzun süreli ve unutma riski olmayan yöntemlerdir.\n• Geri çekme ve takvim yöntemi: Hata payı yüksektir, tek başına güvenilir korunma sayılmaz.\n\n${MEDICAL_FOOTER}`,
        options: ['Korunma rehberi', 'Makalelere göz at'],
      };
    },
  },
  {
    id: 'pregnancy_nausea',
    keywords: [
      { term: 'bulanti', weight: 6 },
      { term: 'kusma', weight: 6 },
      { term: 'mide yanma', weight: 5 },
      { term: 'reflu', weight: 5 },
      { term: 'aserm', weight: 4 },
      { term: 'koku hassas', weight: 4 },
    ],
    build: (ctx) => {
      const prefix = makePersonalPrefix(ctx);
      return {
        text: `${prefix}Mide bulantısı özellikle gebeliğin ilk 12–14 haftasında yükselen hCG ve östrojen nedeniyle sık görülür; ayrıca adet öncesi dönemlerde de hafif mide hassasiyeti yaşanabilir.\n\nRahatlatıcı öneriler:\n• Sabah yataktan kalkmadan 1–2 sade galeta veya tuzlu kraker yemek mide asidini yatıştırır.\n• Büyük öğünler yerine 2–3 saatte bir küçük porsiyonlar tüket.\n• Soğuk/ılık su, limon dilimi veya hafif taze zencefil çayı yudumla.\n• 24 saatten uzun süre sıvı tutamıyorsan veya idrarın çok koyulaştıysa hekimine ulaş.\n\n${MEDICAL_FOOTER}`,
        options: ['Besin güvenliği', 'Gebelik takibi'],
      };
    },
  },
  {
    id: 'pregnancy_kicks_contractions',
    keywords: [
      { term: 'tekme', weight: 6 },
      { term: 'bebek hareket', weight: 6 },
      { term: 'kasilma', weight: 6 },
      { term: 'sanci basladi', weight: 6 },
      { term: 'braxton', weight: 5 },
      { term: 'dogum belirt', weight: 5 },
      { term: 'nisan', weight: 4 },
    ],
    build: () => ({
      text: `Bebek hareketleri genellikle 18–24. haftalarda belirginleşir; 28. haftadan itibaren bebeğin düzenli bir hareket ritmi oturur. Yemek sonrası sol yanına uzanarak 2 saat içinde en az 10 hareket hissetmek genel rahatlatıcı ölçüdür.\n\nKasılmalarda 5-1-1 kuralı: Kasılmalar 5 dakikada bir düzenli geliyorsa, her biri yaklaşık 1 dakika sürüyorsa ve bu düzen 1 saattir devam ediyorsa doğum ekibini aramanın zamanı gelmiş olabilir. Hareketlerde belirgin azalma hissedersen hiç beklemeden muayeneye gitmelisin.\n\n${MEDICAL_FOOTER}`,
      options: ['Tekme sayacı', 'Kasılma sayacı', 'Gebelik takibi'],
    }),
  },
  {
    id: 'nutrition_hydration',
    keywords: [
      { term: 'beslen', weight: 5 },
      { term: 'ne yemeliyim', weight: 6 },
      { term: 'yemek', weight: 4 },
      { term: 'diyet', weight: 4 },
      { term: 'kahve', weight: 4 },
      { term: 'kafein', weight: 5 },
      { term: 'bitki cayi', weight: 5 },
      { term: 'su ic', weight: 4 },
      { term: 'su tuket', weight: 5 },
      { term: 'yasak yiyecek', weight: 5 },
    ],
    build: (ctx) => {
      const prefix = makePersonalPrefix(ctx);
      return {
        text: `${prefix}Döngü ve genel kadın sağlığında dengeli beslenme enerjini doğrudan etkiler:\n• Adet günlerinde: Demir (mercimek, yumurta, ıspanak, kırmızı et) + C vitamini emilimi artırır; magnezyum (badem, kabak çekirdeği, muz) kasları gevşetir.\n• Foliküler & yumurtlama döneminde: Taze sebzeler, zeytinyağı, tam tahıllar ve yeterli protein.\n• Luteal dönemde: Kan şekerini dalgalandırmayan düzenli öğünler ve daha az tuz/kafein.\n• Su hedefi: Gün içine yayılmış ortalama 2–2,5 litre.\n\nGebelikte pastörize olmayan süt ürünleri, az pişmiş et/balık ve yüksek cıvalı balıklar sınırlandırılmalıdır.\n\n${MEDICAL_FOOTER}`,
        options: ['Besin güvenliği', 'Semptom ekle', 'İlaç & vitamin'],
      };
    },
  },
  {
    id: 'vitamins_meds',
    keywords: [
      { term: 'vitamin', weight: 5 },
      { term: 'folik', weight: 6 },
      { term: 'demir', weight: 5 },
      { term: 'magnezyum', weight: 5 },
      { term: 'b12', weight: 5 },
      { term: 'd vitamini', weight: 5 },
      { term: 'takviye', weight: 5 },
      { term: 'ilac', weight: 4 },
      { term: 'omega', weight: 4 },
    ],
    build: () => ({
      text: `Takviye planı kan tahlili sonuçlarına göre hekimle belirlenmelidir. Genel çerçeve:\n• Folik asit: Gebelik planlayanlarda ve ilk 12 haftada en temel destektir (genellikle 400 mcg/gün).\n• Demir: Süt ürünleriyle ve çayla aynı anda alınmaz; C vitamini ile (ör. portakal suyu/limonlu su) emilimi artar.\n• D vitamini & B12: Yorgunluk, saç dökülmesi ve kemik sağlığı için ölçüm sonrası dozlanır.\n• Magnezyum: Akşam saatlerinde alınması kas gevşemesine ve uykuya destek olabilir.\n\nSaatlerini unutmamak için İlaç ve vitamin takibi aracına hatırlatma kurabilirsin.\n\n${MEDICAL_FOOTER}`,
      options: ['İlaç & vitamin', 'Sağlık özeti'],
    }),
  },
  {
    id: 'exercise_kegel',
    keywords: [
      { term: 'spor', weight: 5 },
      { term: 'egzersiz', weight: 5 },
      { term: 'yoga', weight: 5 },
      { term: 'pilates', weight: 5 },
      { term: 'yuruyus', weight: 4 },
      { term: 'kegel', weight: 6 },
      { term: 'pelvik', weight: 6 },
      { term: 'adim', weight: 4 },
    ],
    build: (ctx, q) => {
      if (q.includes('kegel') || q.includes('pelvik')) {
        return {
          text: `Pelvik taban kasları, kasık kemiğinden kuyruk sokumuna uzanan ve mesane ile rahmi alttan destekleyen bir hamak gibidir.\n\nDoğru Kegel tekniği:\n1. Nefes verirken kasları nazikçe içeri ve yukarı çek (kalça, karın ve bacakların gevşek kalsın).\n2. 3–5 saniye tut, ardından en az 5 saniye tamamen gevşet.\n3. İdrar yaparken pratik yapma; günde 2 kısa set yeterlidir.\n\nUygulamadaki Kegel egzersizi ekranında kasların canlı animasyonlu anatomisini ve zamanlayıcısını bulabilirsin.\n\n${MEDICAL_FOOTER}`,
          options: ['Kegel egzersizi', 'Döngüye göre hareket'],
        };
      }
      const prefix = makePersonalPrefix(ctx);
      return {
        text: `${prefix}Hareket temposunu döngü evrene göre ayarlamak hem sakatlık riskini azaltır hem de motivasyonu korur:\n• Menstrüel evre: Hafif yürüyüş, kedi-deve esnemesi ve restoratif yoga.\n• Foliküler evre: Kuvvet antrenmanı, pilates ve tempolu yürüyüş.\n• Yumurtlama: Kontrollü kuvvet ve kısa aralıklı egzersizler (eklem ısınması şart).\n• Luteal evre: Mat pilates, doğa yürüyüşü ve düşük tempolu esneme.\n\nDöngüye göre hareket ekranında bugünkü evrene özel animasyonlu hareketleri görebilirsin.\n\n${MEDICAL_FOOTER}`,
        options: ['Döngüye göre hareket', 'Kegel egzersizi', 'Günlük aktivite'],
      };
    },
  },
  {
    id: 'breathing_sleep_stress',
    keywords: [
      { term: 'nefes', weight: 5 },
      { term: 'stres', weight: 5 },
      { term: 'kaygi', weight: 5 },
      { term: 'anksiyete', weight: 5 },
      { term: 'panik', weight: 5 },
      { term: 'uyku', weight: 5 },
      { term: 'uyuyamiyorum', weight: 6 },
      { term: 'yorgun', weight: 4 },
      { term: 'halsiz', weight: 4 },
    ],
    build: () => ({
      text: `Stres ve yetersiz uyku, kortizolü yükselterek hem döngü düzenini hem de ağrı algısını doğrudan etkiler.\n\nŞu an deneyebileceğin 2 dakikalık sakinleşme:\n• 4 saniye burundan yavaşça nefes al, 4 saniye nazikçe tut, 6–8 saniyede ağızdan uzun ver. Uzun nefes verişi parasempatik sinir sistemini (dinlenme modunu) devreye alır.\n• Akşam yatmadan 45 dk önce ekran parlaklığını kısmak ve odayı hafif serin tutmak uykuya geçişi hızlandırır.\n• Haftalar süren halsizlik varsa demir, ferritin, B12 ve tiroit değerlerini kontrol ettirmek iyi olur.\n\n${MEDICAL_FOOTER}`,
      options: ['Nefes seansı', 'Duygu günlüğü'],
    }),
  },
  {
    id: 'headache_bloating_uti',
    keywords: [
      { term: 'bas agri', weight: 6 },
      { term: 'migren', weight: 6 },
      { term: 'idrar', weight: 5 },
      { term: 'yanma', weight: 5 },
      { term: 'sistit', weight: 6 },
      { term: 'odem', weight: 4 },
    ],
    build: (_ctx, q) => {
      if (q.includes('idrar') || q.includes('sistit') || q.includes('yanma')) {
        return {
          text: `İdrar yaparken yanma, sık tuvalete çıkma ve alt karında baskı hissi idrar yolu enfeksiyonunun (sistit) yaygın belirtileridir.\n\nBol su içmek mesaneyi yıkamaya yardımcı olur ancak bakteriyel bir enfeksiyon varsa doğru tedavi için doktor muayenesi ve idrar tahlili gerekir. Ateş veya yan bel ağrısı eklenirse bekletmeden sağlık kuruluşuna başvur.\n\n${MEDICAL_FOOTER}`,
          options: ['Semptom ekle', 'Sağlık özeti'],
        };
      }
      return {
        text: `Adet öncesi veya ilk günlerinde östrojenin ani düşüşü hormonal baş ağrısını (menstrüel migren) tetikleyebilir. Loş ve sessiz bir odada dinlenmek, enseye ılık/alına serin kompres uygulamak, gün içine yayarak su içmek ve öğün atlamamak rahatlama sağlar.\n\nGörme bozukluğu, uyuşma veya alışılmadık şiddette ani baş ağrısı varsa tıbbi destek almalısın.\n\n${MEDICAL_FOOTER}`,
        options: ['Semptom ekle', 'Nefes seansı'],
      };
    },
  },
  {
    id: 'partner_relationship',
    keywords: [
      { term: 'partner', weight: 5 },
      { term: 'esim', weight: 5 },
      { term: 'sevgili', weight: 5 },
      { term: 'iliski', weight: 5 },
      { term: 'destek', weight: 4 },
      { term: 'cinsel', weight: 5 },
      { term: 'libido', weight: 5 },
      { term: 'istek', weight: 4 },
      { term: 'kavga', weight: 4 },
      { term: 'iletisim', weight: 4 },
    ],
    build: (ctx, q) => {
      if (q.includes('cinsel') || q.includes('libido') || q.includes('istek')) {
        return {
          text: `Cinsel istek hormon dalgalanmaları, uyku kalitesi, stres ve duygusal yakınlığa göre ay içinde doğal olarak değişir. Çoğu kişide yumurtlamaya yakın östrojen artışıyla istek yükselirken, adet öncesi veya yoğun yorgunluk günlerinde azalması tamamen normaldir.\n\nBaskı hissetmeden açıkça konuşmak ve yakınlığı yalnızca tek bir kalıba sıkıştırmamak ilişkiyi rahatlatır.\n\n${MEDICAL_FOOTER}`,
          options: ['Partner rehberi', 'Partnerime yaz'],
        };
      }
      if (ctx.male) {
        return {
          text: `Partnerine destek olmanın en etkili yolu, özellikle regl ve PMS günlerinde duygusal değişimleri kişisel algılamadan sakin kalmak ve küçük yükleri paylaşmaktır (sıcak içecek hazırlamak, planları hafifletmek, “bugün neye ihtiyacın var?” diye sormak).\n\nPartner rehberinde döngünün her evresinde neyin iyi geldiğini adım adım okuyabilir, Günün sorusu ve Sevgi notları ile küçük anlar paylaşabilirsin.`,
          options: ['Partner rehberi', 'Partnerime yaz', 'Özel günler'],
        };
      }
      return {
        text: `İhtiyaçlarını kısa ve net cümlelerle paylaşmak partnerinin seni anlamasını çok kolaylaştırır. Partner sekmesinden eşleşme kodunu paylaşarak özel günlerinizi, ortak soruları ve küçük sevgi notlarını tek alanda toplayabilirsin.`,
        options: ['Partner rehberi', 'Partnerime yaz', 'Özel günler'],
      };
    },
  },
  {
    id: 'app_help_doctor_report',
    keywords: [
      { term: 'doktor', weight: 4 },
      { term: 'rapor', weight: 5 },
      { term: 'pdf', weight: 6 },
      { term: 'ozet', weight: 4 },
      { term: 'nasil kullan', weight: 5 },
      { term: 'uygulama', weight: 3 },
      { term: 'tema', weight: 4 },
      { term: 'adim sayar', weight: 5 },
    ],
    build: () => ({
      text: `Pusena’da öne çıkan araçları hızlıca kullanabilirsin:\n• Döngü takvimi: Adet başlangıç/bitişini işaretle, günlük gebe kalma yüzdesini ve evreni gör.\n• PDF doktor raporu: Profil > PDF doktor raporu bölümünden son 90 günlük döngü, semptom ve ilaç özetini tek dokunuşla indirip hekimine gösterebilirsin.\n• Canlı temalar: Üstteki Tema düğmesinden 5 el boyaması tema arasında geçebilir, Profilden Açık/Koyu modu seçebilirsin.`,
      options: ['Sağlık özeti', 'Döngü takvimi', 'İlaç & vitamin'],
    }),
  },
  {
    id: 'greeting',
    keywords: [
      { term: 'merhaba', weight: 5 },
      { term: 'selam', weight: 5 },
      { term: 'gunaydin', weight: 5 },
      { term: 'iyi aksam', weight: 5 },
      { term: 'nasilsin', weight: 5 },
      { term: 'tesekkur', weight: 5 },
      { term: 'sag ol', weight: 5 },
      { term: 'tamam', weight: 3 },
    ],
    build: (ctx, q) => {
      if (q.includes('tesekkur') || q.includes('sag ol')) {
        return {
          text: 'Rica ederim, ne zaman aklına bir soru takılırsa buradayım. Kendine iyi bak.',
          options: ctx.male
            ? ['Partner rehberi', 'Nefes seansı']
            : ['Döngü takvimi', 'Semptom ekle', 'Nefes seansı'],
        };
      }
      const prefix = makePersonalPrefix(ctx);
      return {
        text: `${prefix}Merhaba! Bugün sana hangi konuda destek olabilirim? İstersen bugünkü gebe kalma olasılığını, yaşadığın bir belirtiyi, beslenmeyi, Kegel/hareket önerilerini veya partner iletişimini sorabilirsin.`,
        options: ctx.male
          ? ['Regl döneminde partnerime nasıl destek olabilirim?', 'Nefes seansı', 'Partner rehberi']
          : ['Bugün gebe kalma olasılığım kaç?', 'Regl sancısına ne iyi gelir?', 'Yumurtlama gününü nasıl anlarım?'],
      };
    },
  },
];

function scoreTopic(topic: IntentTopic, q: string): number {
  let score = 0;
  for (const kw of topic.keywords) {
    if (q.includes(kw.term)) {
      score += kw.weight;
    }
  }
  return score;
}

/**
 * Multi-intent weighted Turkish health guide engine with conversation-history follow-up
 * resolution and real cycle-day/pregnancy-week awareness.
 */
export function buildHealthGuideReply(rawQuestion: string, ctx: GuideContext = {}): GuideReply {
  const q = foldTr(rawQuestion).toLowerCase().trim();

  // 1. Score directly against current message
  let bestTopic: IntentTopic | null = null;
  let bestScore = 0;

  for (const topic of TOPICS) {
    const s = scoreTopic(topic, q);
    if (s > bestScore) {
      bestScore = s;
      bestTopic = topic;
    }
  }

  if (bestTopic && bestScore >= 4) {
    return bestTopic.build(ctx, q);
  }

  // 2. Handle short follow-up questions ("neden?", "ne yapmalıyım?", "peki nasıl?")
  // by checking the previous user message for topic context
  const isFollowUp =
    q.length <= 42 &&
    (q.includes('neden') ||
      q.includes('nasil') ||
      q.includes('peki') ||
      q.includes('baska') ||
      q.includes('detay') ||
      q.includes('ne yap') ||
      q.includes('ne zaman') ||
      q.includes('normal mi'));

  if (isFollowUp && ctx.history && ctx.history.length > 0) {
    const recentUser = [...ctx.history]
      .reverse()
      .find((m) => m.sender === 'user' && foldTr(m.text).toLowerCase().trim() !== q);
    if (recentUser) {
      const prevQ = foldTr(recentUser.text).toLowerCase();
      for (const topic of TOPICS) {
        if (topic.id === 'greeting') continue;
        if (scoreTopic(topic, prevQ) >= 4) {
          const base = topic.build(ctx, `${prevQ} ${q}`);
          return {
            text: `Önceki sorunun devamı olarak ekliyorum:\n\n${base.text}`,
            options: base.options,
          };
        }
      }
    }
  }

  if (bestTopic && bestScore > 0) {
    return bestTopic.build(ctx, q);
  }

  // 3. Helpful, concrete guidance when question is ambiguous or outside health scope
  const prefix = makePersonalPrefix(ctx);
  if (ctx.male) {
    return {
      text: `${prefix}Bu konuda net yanıt verebilmem için soruyu biraz daha açabilir misin? Şu başlıklarda doğrudan yardımcı olabilirim:\n• Regl veya PMS döneminde partnerine destek\n• İlişkide iletişim ve özel gün önerileri\n• Stres, uyku ve nefes teknikleri\n• Doğum kontrolü ve doğurganlık hakkında temel bilgiler`,
      options: ['Regl döneminde partnerime nasıl destek olabilirim?', 'Nefes seansı', 'Partner rehberi'],
    };
  }

  return {
    text: `${prefix}Sorunu daha doğru yanıtlayabilmem için hangi konuda destek istediğini birkaç kelimeyle yazabilir misin? Örneğin:\n• "Bugün gebe kalma olasılığım kaç?"\n• "Adet gecikmesi neden olur?"\n• "Regl sancısına ne iyi gelir?"\n• "Akıntı rengi ne anlama gelir?"\n• "Kegel nasıl yapılır?" veya "Hangi vitaminler önemli?"`,
    options: ['Bugün gebe kalma olasılığım kaç?', 'Regl sancısına ne iyi gelir?', 'Yumurtlama gününü nasıl anlarım?'],
  };
}
