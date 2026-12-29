import type { ExerciseAnimType } from '@/src/components/ExerciseAnimations';

export type FitnessPhaseId = 'menstrual' | 'follicular' | 'ovulation' | 'luteal' | 'pregnancy' | 'postpartum';

export interface WorkoutItem {
  name: string;
  minutes: string;
  how: string;
  animType: ExerciseAnimType;
  targetArea: string;
  steps: string[];
}

export interface FitnessPhase {
  id: FitnessPhaseId;
  title: string;
  shortName: string;
  dayHint: string;
  plainDefinition: string;
  intensity: string;
  energy: string;
  hormone: string;
  workouts: WorkoutItem[];
  avoid: string[];
  nutrition: string;
}

export const FITNESS_PHASES: FitnessPhase[] = [
  {
    id: 'menstrual',
    title: 'Menstrüel evre (adet dönemi)',
    shortName: 'Menstrüel evre',
    dayHint: 'Reglin ilk 1–5. günleri (kanama süresince)',
    plainDefinition:
      'Menstrüel evre, adet kanamasının başladığı 1. günden kanamanın bittiği güne kadar (genellikle ilk 3–7 gün) sürer. Bu günlerde rahim iç dokusu yenilenir; beden doğal olarak dinlenme ve yumuşak hareket ister.',
    intensity: 'Düşük tempo · nazik toparlanma',
    energy: 'İçe dönük ve yenilenme odaklı',
    hormone:
      'Östrojen ve progesteron en sakin düzeyindedir. Prostaglandinler kramp yapabileceğinden yoğun HIIT yerine kan dolaşımını rahatlatan yumuşak akışlar çok daha iyi hissettirir.',
    workouts: [
      {
        name: 'Yin / restoratif yoga',
        minutes: '20–30 dk',
        how: 'Kalça açıcı ve yumuşak öne eğilmeler kasık bölgesindeki gerginliği azaltır.',
        animType: 'yoga_stretch',
        targetArea: 'Kalça & bel rahatlatma',
        steps: [
          'Matta bağdaş kurup otur, omurganı nazikçe uzat.',
          'Nefes alırken kollarını yukarı kaldır, nefes verirken yavaşça öne doğru esne.',
          'Her pozda 5–8 derin burun nefesi kal; baş aşağı duruşları ağır krampta atla.',
        ],
      },
      {
        name: 'Sakin düz yürüyüş',
        minutes: '15–25 dk',
        how: 'Konuşabileceğin rahat bir tempoda yürümek endorfin salgısını destekler.',
        animType: 'walk',
        targetArea: 'Kan dolaşımı & endorfin',
        steps: [
          'Omuzların gevşek, adımların doğal uzunlukta olsun.',
          'Konuşurken nefes nefese kalmayacağın sakin bir hız seç.',
          'Şiddetli kramp (7/10 üzeri) hissedersen yürüyüşü bırakıp sıcak kompres uygula.',
        ],
      },
      {
        name: 'Pelvik nefes + nazik Kegel',
        minutes: '8 dk',
        how: 'Diyafram nefesi pelvik tabandaki kasılmayı ve alt karın gerginliğini çözer.',
        animType: 'pelvic_breath',
        targetArea: 'Diyafram & pelvik taban',
        steps: [
          'Rahat bir oturuşta ellerini alt karnına yerleştir.',
          '4 saniye burundan karnına doğru nefes al, 6 saniye ağızdan yumuşakça ver.',
          'Ağrısız günlerde nefes verirken pelvik tabanı 4–5 sn hafifçe sıkıp 10 sn tamamen gevşet.',
        ],
      },
      {
        name: 'Kedi-deve omurga mobilitesi',
        minutes: '10 dk',
        how: 'Bel ve alt sırt baskısını hafifleten ritmik omurga esnetme akışı.',
        animType: 'cat_cow',
        targetArea: 'Bel & omurga esnekliği',
        steps: [
          'Eller omuz altında, dizler kalça altında dört ayak pozisyonuna geç.',
          'Nefes alırken karnını yumuşakça aşağı bırakıp başını hafifçe kaldır (inek).',
          'Nefes verirken sırtını kubbeleştirip çeneni göğsüne yaklaştır (kedi); 10–12 kez tekrarla.',
        ],
      },
    ],
    avoid: ['Ağır ağırlık ve yüksek nabızlı HIIT', 'Soğuk suda uzun yüzme (krampı tetikleyebilir)', 'Maksimal performans denemeleri'],
    nutrition: 'Demir (mercimek, ıspanak, kırmızı et) + C vitamini birlikte al. Magnezyum (badem, muz) ve ılık bitki çayları krampları yumuşatır.',
  },
  {
    id: 'follicular',
    title: 'Foliküler evre',
    shortName: 'Foliküler evre',
    dayHint: 'Adet bitiminden yumurtlamaya kadar (yaklaşık 6–12. günler)',
    plainDefinition:
      'Foliküler evre, adet kanaması bittikten sonra yumurtalıkta yeni bir yumurta keseciğinin olgunlaştığı dönemdir. Östrojen her gün yükseldiği için enerji, odaklanma ve egzersiz isteği belirgin şekilde artar.',
    intensity: 'Orta → yüksek tempo',
    energy: 'Odaklanma ve dayanıklılık yükselişte',
    hormone:
      'Östrojen yükseldikçe kas toparlanması ve insülin duyarlılığı güçlenir. Kuvvet antrenmanı, pilates ve tempolu yürüyüş için en verimli dönemdir.',
    workouts: [
      {
        name: 'Tempolu yürüyüş / hafif koşu',
        minutes: '25–40 dk',
        how: 'Konuşabileceğin ama şarkı söylemekte zorlanacağın canlı bir kardiyo temposu.',
        animType: 'walk',
        targetArea: 'Kardiyo & dayanıklılık',
        steps: [
          'İlk 5 dakika normal hızda yürüyerek eklemlerini ısıt.',
          'Kollarını ritmik sallayarak adımlarını sıklaştır.',
          'Son 5 dakikada yavaşlayıp baldırlarını hafifçe esnet.',
        ],
      },
      {
        name: 'Tüm vücut kuvvet (Squat)',
        minutes: '30–40 dk',
        how: 'Bacak, kalça ve sırt kaslarını kontrollü tekrarlarla güçlendir.',
        animType: 'squat',
        targetArea: 'Bacak & kalça kuvveti',
        steps: [
          'Ayaklarını omuz genişliğinde aç, ağırlığı topuklarına ver.',
          'Nefes alırken sandalyeye oturur gibi kalçanı geriye doğru indir (dizler ayak uçlarını geçmesin).',
          'Nefes verirken topuklarından güç alarak dikleş; 3 set × 10–12 tekrar yap.',
        ],
      },
      {
        name: 'Kalça köprüsü (Glute Bridge)',
        minutes: '12–15 dk',
        how: 'Alt sırtı koruyarak kalça ve arka bacak kaslarını aktive eder.',
        animType: 'glute_bridge',
        targetArea: 'Kalça & bel desteği',
        steps: [
          'Sırtüstü uzan, dizlerini bük ve ayak tabanlarını yere sağlam bas.',
          'Nefes verirken kalçanı sıkarak gövdeni omuzdan dize düz bir çizgi olana dek kaldır.',
          'Yukarıda 2 saniye durup kontrollü indir; 3 set × 12 tekrar uygula.',
        ],
      },
      {
        name: 'Mat pilates (Core akışı)',
        minutes: '25 dk',
        how: 'Boynu zorlamadan derin karın ve gövde stabilitesini geliştirir.',
        animType: 'pilates_core',
        targetArea: 'Derin karın & denge',
        steps: [
          'Sırtüstü uzan, bel boşluğunu mata nazikçe yaklaştır.',
          'Bacaklarını masa pozisyonuna (90°) al, kollarını yukarı uzat.',
          'Nefes verirken ters kol ve bacağı kontrollü uzatıp başlangıç pozisyonuna dön.',
        ],
      },
      {
        name: 'Kedi-deve + kalça mobilitesi',
        minutes: '10 dk',
        how: 'Antrenman sonrası eklemleri rahatlatıp toparlanmayı hızlandırır.',
        animType: 'cat_cow',
        targetArea: 'Antrenman sonrası esneme',
        steps: [
          'Dört ayak pozisyonunda 8–10 yavaş kedi-deve omurga akışı yap.',
          'Ardından çocuk pozunda 6 derin nefes dinlen.',
        ],
      },
    ],
    avoid: ['Uykusuz bir gecenin ardından aşırı zorlayıcı HIIT'],
    nutrition: 'Yulaf, meyve gibi kompleks karbonhidratlar antrenmana enerji verir; her öğünde yeterli protein toparlanmayı destekler.',
  },
  {
    id: 'ovulation',
    title: 'Yumurtlama (ovülasyon) penceresi',
    shortName: 'Yumurtlama evresi',
    dayHint: 'Döngünün ortası (yaklaşık 13–16. günler)',
    plainDefinition:
      'Yumurtlama evresi, olgunlaşan yumurtanın yumurtalıktan serbest kaldığı verimli günlerdir. Enerji ve özgüven genelde en yüksek seviyededir; ancak eklem bağları hafifçe daha esnek olduğundan kontrollü form önemlidir.',
    intensity: 'Yüksek enerji · eklem kontrollü',
    energy: 'Güç ve dışa dönüklük zirvede',
    hormone:
      'Östrojen ve LH zirve noktasındadır. Bağ dokuları biraz daha esnek olabileceği için ani sıçramalar yerine dengeli ve kontrollü hareketler eklemleri korur.',
    workouts: [
      {
        name: 'Kontrollü squat ve kuvvet',
        minutes: '35–40 dk',
        how: 'Yüksek enerjini kaliteli, yavaş ve kontrollü tekrarlarla değerlendir.',
        animType: 'squat',
        targetArea: 'Alt vücut gücü',
        steps: [
          'Her tekrarda 3 saniyede in, 1 saniye bekle ve güçlü şekilde yüksel.',
          'Dizlerinin içe kapanmamasına dikkat et.',
          '3 set × 8–10 kontrollü tekrar yap.',
        ],
      },
      {
        name: 'Üst gövde & derin core',
        minutes: '25 dk',
        how: 'Duruşu güçlendiren dengeli gövde ve sırt çalışması.',
        animType: 'pilates_core',
        targetArea: 'Gövde & postür',
        steps: [
          'Matta dead-bug hareketiyle gövde kontrolünü kur (3×10).',
          'Nefesini tutmadan her uzanışta yavaşça nefes ver.',
        ],
      },
      {
        name: 'Kalça köprüsü + aktivasyon',
        minutes: '15 dk',
        how: 'Eklem yükünü artırmadan büyük kas gruplarını verimli çalıştırır.',
        animType: 'glute_bridge',
        targetArea: 'Kalça & denge',
        steps: [
          'Sırtüstü uzan, ayakların kalça genişliğinde açık olsun.',
          'Kalçanı yukarı kaldırırken göğüs kafesini kabartmadan karın desteğini koru.',
          '3 set × 12 tekrar uygula.',
        ],
      },
      {
        name: 'Akışkan yoga esnetmesi',
        minutes: '15 dk',
        how: 'Aşırı gerdirmeye kaçmadan kasları yumuşakça uzatır.',
        animType: 'yoga_stretch',
        targetArea: 'Esneklik & soğuma',
        steps: [
          'Eklemleri son sınırına zorlamadan konforlu bir germe hissi yakala.',
          'Her pozda 5 sakin nefes kal.',
        ],
      },
    ],
    avoid: ['Isınmadan ani sıçrama (kutu zıplama)', 'Eklemleri zorlayan aşırı esnetme'],
    nutrition: 'Lifli sebzeler ve bol su bu dönemi destekler. Hafif şişkinlik hissedersen çiğ kuruyemişleri antrenman sonrasına bırak.',
  },
  {
    id: 'luteal',
    title: 'Luteal evre (adet öncesi dönem)',
    shortName: 'Luteal evre',
    dayHint: 'Yumurtlama sonrası — bir sonraki regle kadar (son ~12–14 gün)',
    plainDefinition:
      'Luteal evre, yumurtlama tamamlandıktan sonra bir sonraki adet kanamasına kadar geçen yaklaşık 2 haftalık dönemdir. Progesteron yükseldiği için vücut ısısı hafifçe artar ve beden daha sakin, düzenli tempolu egzersizlerden fayda görür.',
    intensity: 'Orta tempo · hacmi hafiflet',
    energy: 'Dinginlik ve düzenli tempo ihtiyacı',
    hormone:
      'Progesteron baskındır; dinlenme nabzı 2–5 atım yükselebilir. Aynı egzersiz normalden biraz daha yorucu gelirse bu tamamen fizyolojiktir.',
    workouts: [
      {
        name: 'Mat pilates (dengeli core)',
        minutes: '25–35 dk',
        how: 'Ağırlık baskısı olmadan kas tonusunu koruyan sakin ve akıcı tekrarlar.',
        animType: 'pilates_core',
        targetArea: 'Core & gerginlik azaltma',
        steps: [
          'Yavaş ve kontrollü hareketlerle 10–12 tekrarlık 2–3 set yap.',
          'Set aralarında 45–60 saniye derin nefesle dinlen.',
        ],
      },
      {
        name: 'Açık hava yürüyüşü',
        minutes: '25–40 dk',
        how: 'PMS şişkinliğini ve ruh hali dalgalanmalarını hafifletmenin en doğal yolu.',
        animType: 'walk',
        targetArea: 'Ruh hali & ödem atma',
        steps: [
          'Düz veya hafif eğimli bir parkur seç.',
          'PMS hassasiyetinin yoğun olduğu günlerde 20 dakikalık sakin yürüyüş fazlasıyla yeterlidir.',
        ],
      },
      {
        name: 'Omuz ve göğüs açma esnemesi',
        minutes: '10 dk',
        how: 'Regl öncesi boyun, sırt ve göğüs bölgesindeki gerginliği rahatlatır.',
        animType: 'shoulder_stretch',
        targetArea: 'Sırt & omuz rahatlatma',
        steps: [
          'Dik dur veya otur, kollarını iki yana açıp kürek kemiklerini hafifçe yaklaştır.',
          'Derin nefes alarak göğüs kafesini aç, 15–20 sn tut ve bırak.',
        ],
      },
      {
        name: 'Yin yoga & kalça gevşetme',
        minutes: '20 dk',
        how: 'Karın üzerine baskı kurmadan sinir sistemini uykuya hazırlar.',
        animType: 'yoga_stretch',
        targetArea: 'Sinir sistemi & uyku',
        steps: [
          'Akşam saatlerinde loş ışıkta 3–4 rahat poz seç.',
          'Her pozda uzun nefes vererek gerginliği bırak.',
        ],
      },
    ],
    avoid: ['Maksimal ağırlık rekor denemeleri', 'Aç karnına uzun ve sert kardiyo', 'Uykusuzken yüksek yoğunluklu HIIT'],
    nutrition: 'Tuzu ve kafeini hafif azaltmak PMS şişkinliğini düşürür. Magnezyum, tam tahıllar ve düzenli öğünler kan şekerini dengeler.',
  },
  {
    id: 'pregnancy',
    title: 'Gebelik dönemi hareket rehberi',
    shortName: 'Gebelik dönemi',
    dayHint: 'Güncel gebelik haftana göre güvenli tempo',
    plainDefinition:
      'Gebelikte düzenli ve hafif–orta tempolu hareket bel ağrısını azaltır, uyku kalitesini ve dolaşımı destekler. Egzersiz boyunca rahatça konuşabiliyor olman ve kendini zorlamaman temel kuraldır.',
    intensity: 'Düşük–orta · konuşma temposu',
    energy: 'Trimestere göre nazik denge',
    hormone:
      'Relaksin hormonu eklemleri gevşetir. 20. haftadan sonra uzun süre sırtüstü yatmamak, karın sıkıştıran mekiklerden ve düşme riski olan sporlardan kaçınmak gerekir.',
    workouts: [
      {
        name: 'Prenatal yoga',
        minutes: '20–30 dk',
        how: 'Kalça açıcı ve bel rahatlatıcı, sırtüstü uzun kalmayan güvenli akış.',
        animType: 'yoga_stretch',
        targetArea: 'Bel & pelvik esneklik',
        steps: [
          'Bacaklarını rahat açarak otur, gövdeni yana doğru yumuşakça esnet.',
          'Nefesini asla tutma; her hareketi sakin nefesle eşleştir.',
        ],
      },
      {
        name: 'Düz zemin yürüyüşü',
        minutes: '20–35 dk',
        how: 'Dolaşımı canlandırır, ayak şişkinliğini azaltmaya yardımcı olur.',
        animType: 'walk',
        targetArea: 'Dolaşım & nefes',
        steps: [
          'Destekleyici spor ayakkabı giy ve yanında su bulundur.',
          'Baş dönmesi, kanama veya kasılma hissedersen hemen dur ve hekimine ulaş.',
        ],
      },
      {
        name: 'Kedi-deve bel rahatlatma',
        minutes: '10 dk',
        how: 'Büyüyen karnın bel omurlarına bindirdiği yükü hafifletir.',
        animType: 'cat_cow',
        targetArea: 'Bel baskısını azaltma',
        steps: [
          'Dizlerin altına yumuşak bir yastık koyarak dört ayak pozisyonuna geç.',
          'Belini aşırı çukurlaştırmadan sırtını nazikçe yuvarla ve nötr konuma dön.',
        ],
      },
      {
        name: 'Nefesle pelvik taban (Kegel)',
        minutes: '5–8 dk',
        how: 'Pelvik tabanı doğuma ve doğum sonrasına nazikçe hazırlar.',
        animType: 'pelvic_breath',
        targetArea: 'Pelvik taban desteği',
        steps: [
          'Oturarak derin burun nefesi al, verirken pelvik tabanı 4–5 sn hafifçe topla.',
          'Ardından 8–10 sn tamamen gevşet; hekim kısıtlaması yoksa günde 1–2 set yeterlidir.',
        ],
      },
    ],
    avoid: ['Sıcak yoga / aşırı ısınma', 'Düşme veya temas riski olan sporlar', '20. haftadan sonra uzun sırtüstü mekik/plank'],
    nutrition: 'Egzersizden önce hafif bir ara öğün al, bol su iç ve serin, havadar ortamda çalış.',
  },
  {
    id: 'postpartum',
    title: 'Doğum sonrası toparlanma (ilk 6 hafta)',
    shortName: 'Lohusalık dönemi',
    dayHint: 'Hekim 6. hafta kontrolüne kadar iyileşme öncelikli',
    plainDefinition:
      'Doğum sonrası ilk 6 hafta bedenin, rahmin ve pelvik tabanın iyileşme sürecidir. Hekim onayı alınmadan spor salonu veya zorlayıcı antrenman yapılmamalı, yalnızca çok nazik nefes ve esneme uygulanmalıdır.',
    intensity: 'Çok düşük · iyileşme öncelikli',
    energy: 'Dinlenme ve kademeli dönüş',
    hormone:
      'Rahim küçülme ve doku onarımı sürer. Kanamada artış, dikiş yerinde ağrı veya baş dönmesi olursa dinlenmeye geçilmelidir.',
    workouts: [
      {
        name: 'Diyafram nefesi ve kısa yürüyüş',
        minutes: '5–15 dk',
        how: 'Hekim izin verdiğinde ev içinde veya düz zeminde çok yavaş tempo.',
        animType: 'pelvic_breath',
        targetArea: 'Toparlanma & dolaşım',
        steps: [
          'Omuzlarını gevşetip 4 sn burundan nefes al, 6 sn ağızdan bırak.',
          'Kendini iyi hissettiğinde 5–10 dakikalık çok sakin bir yürüyüş ekle.',
        ],
      },
      {
        name: 'Emzirme postürü omuz esnemesi',
        minutes: '8 dk',
        how: 'Bebek taşırken ve emzirirken kasılan sırt ve boyun bölgesini açar.',
        animType: 'shoulder_stretch',
        targetArea: 'Boyun, omuz & sırt',
        steps: [
          'Dik otur, kollarını iki yana açıp göğsünü nazikçe ileri doğru aç.',
          'Omuzlarını geriye doğru 8 kez büyük dairelerle çevir.',
        ],
      },
    ],
    avoid: ['Koşu, zıplama, ağır mekik', '6. hafta hekim kontrolü öncesi yoğun spor'],
    nutrition: 'Emziriyorsan yeterli sıvı, protein ve hekimin önerdiği vitamin/demir desteğini aksatma.',
  },
];

export function resolvePhase(opts: {
  isPregnant: boolean;
  isPostpartum: boolean;
  cycleDay: number | null;
  periodLength: number;
  cycleLength: number;
}): FitnessPhaseId {
  if (opts.isPostpartum) return 'postpartum';
  if (opts.isPregnant) return 'pregnancy';
  if (opts.cycleDay == null) return 'follicular';
  const d = opts.cycleDay;
  const p = Math.max(2, opts.periodLength);
  const c = Math.max(21, opts.cycleLength);
  const ov = c - 14;
  if (d <= p) return 'menstrual';
  if (d >= ov - 1 && d <= ov + 1) return 'ovulation';
  if (d < ov - 1) return 'follicular';
  return 'luteal';
}
