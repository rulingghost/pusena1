import { foldTr } from '@/src/utils/text';

export interface GuideReply {
  text: string;
  options: string[];
}

export interface GuideContext {
  mode?: string;
  phaseName?: string;
  cycleDay?: number;
  male?: boolean;
}

const MEDICAL_NOTE =
  'Bu bilgiler genel rehberlik amaçlıdır; tanı veya tedavi yerine geçmez. Şiddetli ya da beklenmedik belirtilerde bir hekime danışmanı öneririm.';

/**
 * Rich, natural Turkish health & wellness guidance engine used when the live LLM
 * is unreachable or unconfigured — avoids dry offline error messages and tailors
 * responses to the user's active cycle phase or pregnancy week.
 */
export function buildHealthGuideReply(rawQuestion: string, ctx: GuideContext = {}): GuideReply {
  const q = foldTr(rawQuestion).toLowerCase();
  const phaseHint =
    ctx.phaseName && !ctx.male
      ? ctx.mode === 'pregnancy'
        ? `Şu an ${ctx.cycleDay ?? ''}. gebelik haftasında olduğunu görerek paylaşıyorum. `
        : `Şu an ${ctx.phaseName} döneminde (döngünün ${ctx.cycleDay ?? ''}. günü) olduğuna göre paylaşıyorum. `
      : '';

  if (q.includes('kramp') || q.includes('sanci') || q.includes('regl agri') || q.includes('adet agri') || q.includes('kasik')) {
    return {
      text: `${phaseHint}Adet dönemindeki kramplar çoğunlukla rahim kaslarını uyaran prostaglandin salgısının artmasından kaynaklanır.\n\nAlt karın bölgesine 15-20 dakikalık ılık bir kompres, papatya veya rezene çayı, hafif esneme hareketleri ve kafeini biraz azaltmak pek çok kişide rahatlama sağlar. Ağrı günlük yaşamını belirgin şekilde zorluyorsa veya aniden şiddetleniyorsa kadın doğum uzmanına görünmek iyi olur.\n\n${MEDICAL_NOTE}`,
      options: ['Semptom ekle', 'Nefes ritmi aç', 'PMS rehberi'],
    };
  }

  if (q.includes('gecik') || q.includes('gelmedi') || q.includes('duzensiz')) {
    return {
      text: `Regl gecikmesinin tek nedeni gebelik değildir; stres, uyku düzeni değişikliği, seyahat, ani kilo değişimi, yoğun egzersiz veya tiroit/hormonal dalgalanmalar da yumurtlamayı kaydırabilir.\n\nGebelik olasılığı varsa adetin beklenen tarihinden birkaç gün sonra idrarda gebelik testi yapılabilir. Gecikme 7-10 günü aşarsa veya birkaç döngü üst üste düzensizlik yaşarsan hekim kontrolü faydalıdır.\n\n${MEDICAL_NOTE}`,
      options: ['Döngü takvimi', 'Semptom ekle', 'Sağlık özeti'],
    };
  }

  if (q.includes('pms') || q.includes('sinir') || q.includes('gergin') || q.includes('duygusal') || q.includes('ruh hali')) {
    return {
      text: `${phaseHint}Yumurtlamadan sonraki luteal dönemde progesteronun yükselip ardından düşmesi ruh hali hassasiyeti, şişkinlik ve uyku değişimlerini tetikleyebilir.\n\nBu günlerde tempoyu biraz yavaşlatmak, düzenli öğünlerle kan şekerini dengede tutmak, akşamları 4-7-8 nefes egzersizi yapmak ve hislerini kısa bir günlüğe yazmak zihnini hafifletebilir.\n\n${MEDICAL_NOTE}`,
      options: ['Duygu günlüğü', 'Nefes ritmi aç', 'Semptom ekle'],
    };
  }

  if (q.includes('yumurtla') || q.includes('ovul') || q.includes('dogurgan') || q.includes('gebe kal')) {
    return {
      text: `${phaseHint}Yumurtlama genellikle bir sonraki adetten yaklaşık 14 gün önce gerçekleşir. Yumurtlamadan önceki 4-5 gün ve yumurtlama günü en doğurgan penceredir.\n\nŞeffaf ve esnek yumurta akı kıvamında servikal akıntı, bazal vücut sıcaklığında yaklaşık 0.3-0.5 °C artış ve bazı kişilerde tek taraflı hafif kasık hissi bu dönemin başlıca ipuçlarıdır.\n\n${MEDICAL_NOTE}`,
      options: ['Doğurganlık rehberi', 'BBT grafiği', 'Döngü takvimi'],
    };
  }

  if (q.includes('akinti') || q.includes('lekelen') || q.includes('renk')) {
    return {
      text: `Vajinal akıntı döngü boyunca hormonlara bağlı olarak doğal şekilde değişir: adet sonrası daha az, yumurtlamaya doğru şeffaf ve esnek, luteal evrede ise daha yoğun ve kremamsı olabilir.\n\nKötü koku, kaşıntı, yanma, yeşil/gri renk değişimi veya beklenmedik yoğun kanama eşlik ediyorsa değerlendirme için bir sağlık uzmanına başvurmak en güvenli adımdır.\n\n${MEDICAL_NOTE}`,
      options: ['Akıntı rehberi', 'Semptom ekle', 'Döngü takvimi'],
    };
  }

  if (q.includes('bulanti') || q.includes('kusma') || q.includes('mide')) {
    return {
      text: `Özellikle gebeliğin ilk aylarında yükselen hormonlar mide bulantısını artırabilir. Sabah yataktan kalkmadan önce birkaç sade kraker yemek, öğünleri küçültüp sıklaştırmak, ılık zencefil suyu yudumlamak ve ağır kokulu ortamlardan uzak durmak işe yarayabilir.\n\nGün boyu sıvı tutamıyorsan veya idrar rengin çok koyulaştıysa mutlaka doktoruna haber ver.\n\n${MEDICAL_NOTE}`,
      options: ['Besin güvenliği', 'Gebelik takibi', 'İlaç & vitamin'],
    };
  }

  if (q.includes('tekme') || q.includes('hareket') || q.includes('bebek')) {
    return {
      text: `Bebek hareketleri genellikle 18-24. haftalar arasında belirginleşir ve ilerleyen haftalarda bebeğin kendine özgü bir uyku-uyanıklık ritmi oluşur.\n\nYemek sonrası sol yana uzanıp bebeğinin hareketlerini sakin bir ortamda sayabilirsin. Bebeğinin alışılmış hareket düzeninde belirgin bir azalma fark edersen vakit kaybetmeden kadın doğum uzmanına veya hastaneye başvurmalısın.\n\n${MEDICAL_NOTE}`,
      options: ['Tekme sayacı', 'Kasılma sayacı', 'Gebelik takibi'],
    };
  }

  if (q.includes('beslen') || q.includes('yemek') || q.includes('cay') || q.includes('diyet') || q.includes('su')) {
    return {
      text: `${phaseHint}Düzenli su tüketimi, mevsim sebzeleri, yeterli protein ve demir kaynakları (mercimek, yeşil yapraklılar, yumurta) döngü boyunca enerjiyi korumaya yardımcı olur.\n\nRegl döneminde ılık bitki çayları ve magnezyumdan zengin kabak çekirdeği/badem sık tercih edilir. Gebelikte bazı bitki çayları ve pastörize olmayan gıdalar sınırlandırılmalı; kişisel beslenme planı için hekimine veya diyetisyenine danışabilirsin.\n\n${MEDICAL_NOTE}`,
      options: ['Semptom ekle', 'Besin güvenliği', 'Makalelere göz at'],
    };
  }

  if (q.includes('vitamin') || q.includes('folik') || q.includes('demir') || q.includes('magnezyum') || q.includes('ilac')) {
    return {
      text: `Takviye ihtiyacı kan tahliline ve yaşam dönemine göre değişir. Gebelik planlanıyorsa veya ilk trimesterdeyse folik asit doktorların sık önerdiği temel desteklerdendir; demir, D vitamini ve B12 ise ölçüme göre planlanmalıdır.\n\nGünlük ilaç ve vitamin saatlerini kaçırmamak için Profil bölümündeki İlaç & vitamin takip aracını kullanabilirsin.\n\n${MEDICAL_NOTE}`,
      options: ['İlaç & vitamin', 'Sağlık özeti', 'Makalelere göz at'],
    };
  }

  if (q.includes('uyku') || q.includes('uyuyam') || q.includes('yorgun') || q.includes('halsiz')) {
    return {
      text: `Hormonal dalgalanmalar, stres ve ekran ışığı uyku derinliğini doğrudan etkileyebilir. Yatmadan 30 dakika önce ışıkları kısmak, birkaç dakika yavaş nefes almak ve yumuşak arka plan sesleri dinlemek uykuya geçişi kolaylaştırır.\n\nSürekli yorgunluk hissi demir eksikliği veya tiroit değerleriyle de ilişkili olabileceğinden uzun sürerse kan testi yaptırmayı düşünebilirsin.\n\n${MEDICAL_NOTE}`,
      options: ['Uyku sesleri', 'Nefes ritmi aç', 'Duygu günlüğü'],
    };
  }

  if (q.includes('spor') || q.includes('egzersiz') || q.includes('yoga') || q.includes('yuru')) {
    return {
      text: `${phaseHint}Hareket ritmini bedeninin o günkü enerjisine uydurmak sürdürülebilirliği artırır. Adet günlerinde hafif yürüyüş ve esneme, foliküler dönemde tempolu egzersizler, luteal evrede ise pilates ve sakin yoga genelde daha konforlu hissedilir.\n\nAğrı veya baş dönmesi hissedersen ara vermekten çekinme.\n\n${MEDICAL_NOTE}`,
      options: ['Döngüye göre hareket', 'Nefes ritmi aç', 'Kegel egzersizi'],
    };
  }

  if (q.includes('nefes') || q.includes('stres') || q.includes('kaygi') || q.includes('panik')) {
    return {
      text: `Zorlayıcı bir anda 4 saniye nefes alıp 4 saniye tutup 6 saniye yavaşça vermek sinir sistemini sakinleştirmeye yardımcı olur. Uygulamadaki animasyonlu Nefes ritmi ekranını açıp 2 dakikalık kısa bir ara verebilirsin.\n\nDuygusal yükün uzun süre devam ediyorsa bir ruh sağlığı uzmanından destek almak her zaman değerlidir.\n\n${MEDICAL_NOTE}`,
      options: ['Nefes ritmi aç', 'Duygu günlüğü', 'Uyku sesleri'],
    };
  }

  if (q.includes('partner') || q.includes('esim') || q.includes('sevgili') || q.includes('iliski') || q.includes('destek')) {
    return {
      text: `Açık ve kısa iletişim ilişkinin en güçlü desteğidir. Partnerinle eşleşme koduyla bağlandığında özel günleri, tatlı notları ve günün sorularını ortak alanda paylaşabilir, birbirinizin ihtiyaçlarını daha kolay fark edebilirsiniz.\n\nPartner rehberinde döngü evrelerine göre nasıl daha anlayışlı destek olunabileceğine dair pratik öneriler bulabilirsin.\n\n${MEDICAL_NOTE}`,
      options: ['Partner rehberi', 'Partnerime yaz', 'Özel günler'],
    };
  }

  if (q.includes('pcos') || q.includes('polikistik') || q.includes('kist')) {
    return {
      text: `Polikistik over sendromu (PCOS); seyrek adetler, yumurtlama düzensizliği ve bazı kişilerde insülin direnci veya cilt değişiklikleriyle görülebilen yaygın bir durumdur.\n\nDüzenli döngü ve semptom takibi, doktor görüşmesinde çok kıymetli bir özet sunar. Uygulamadaki PCOS rehberini inceleyebilir ve PDF sağlık özeti oluşturabilirsin.\n\n${MEDICAL_NOTE}`,
      options: ['PCOS rehberi', 'Sağlık özeti', 'Semptom ekle'],
    };
  }

  if (q.includes('korun') || q.includes('dogum kontrol') || q.includes('prezervatif') || q.includes('hap')) {
    return {
      text: `Doğum kontrol yöntemleri (bariyer yöntemler, hormonal haplar, spiral vb.) kişinin sağlık geçmişine, yaşına ve hedeflerine göre farklı avantajlar sunar.\n\nKesin yöntemi seçmeden önce kadın doğum uzmanıyla görüşmen en doğrusudur; genel karşılaştırmayı Doğum kontrolü rehberinde okuyabilirsin.\n\n${MEDICAL_NOTE}`,
      options: ['Korunma rehberi', 'Makalelere göz at', 'Sağlık özeti'],
    };
  }

  if (q.includes('bas agri') || q.includes('migren') || q.includes('siskin') || q.includes('odem')) {
    return {
      text: `Regl öncesi dönemde düşen östrojen hormonu baş ağrısı ve sıvı tutulmasını (şişkinlik) tetikleyebilir. Tuzu geçici olarak azaltmak, gün içine yayılmış şekilde su içmek, hafif yürüyüş yapmak ve loş ortamda dinlenmek rahatlama sağlayabilir.\n\nAğrı alışılmadık şekilde şiddetliyse veya görme değişikliği eşlik ediyorsa hekime başvur.\n\n${MEDICAL_NOTE}`,
      options: ['Semptom ekle', 'Nefes ritmi aç', 'Uyku sesleri'],
    };
  }

  if (q.includes('doktor') || q.includes('rapor') || q.includes('pdf') || q.includes('ozet')) {
    return {
      text: `Muayene öncesinde son döngü tarihlerini, düzenli yaşadığın belirtileri ve sorularını tek bir PDF belgede toplayabilirsin. Profil ekranındaki Sağlık özeti bölümünden birkaç saniyede oluşturup paylaşabilirsin.\n\n${MEDICAL_NOTE}`,
      options: ['Sağlık özeti', 'Semptom ekle', 'Döngü takvimi'],
    };
  }

  if (q.includes('merhaba') || q.includes('selam') || q.includes('nasilsin')) {
    return {
      text: `${phaseHint}Merhaba, nasıl yardımcı olabilirim? İstersen bugün hissettiğin bir belirtiyi yazabilir ya da döngü, uyku, beslenme ve partner iletişimi hakkında kısa rehberlik alabilirsin.`,
      options: ctx.male
        ? ['Partner rehberi', 'Nefes ritmi aç', 'Makalelere göz at']
        : ['Regl sancısına ne iyi gelir?', 'Nefes ritmi aç', 'Makalelere göz at'],
    };
  }

  return {
    text: `${phaseHint}Sorunu kaydettim. Genel olarak döngü, belirtiler, uyku, beslenme, gebelik haftaları ve partner desteği konularında adım adım rehberlik paylaşabiliyorum.\n\nDaha net bir öneri verebilmem için konuyu birkaç kelimeyle (örneğin "kramp", "gecikme", "uyku", "beslenme" veya "yumurtlama") yazabilirsin.\n\n${MEDICAL_NOTE}`,
    options: ctx.male
      ? ['Partner rehberi', 'Nefes ritmi aç', 'Uyku sesleri']
      : ['Regl sancısına ne iyi gelir?', 'Semptom ekle', 'Makalelere göz at'],
  };
}
