import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/src/theme/useTheme';
import { Fonts } from '@/src/theme/typography';
import { EditorialScreen } from '@/src/components/ScreenShell';
import { RevealView } from '@/src/components/MotionKit';

interface DischargeType {
  id: string;
  colorName: string;
  colorHex: string;
  badge: string;
  badgeType: 'normal' | 'caution' | 'urgent';
  description: string;
  cause: string;
  doctorAdvice: string;
}

const DISCHARGE_DATA: DischargeType[] = [
  {
    id: '1',
    colorName: 'Şeffaf ve akışkan (yumurta akı)',
    colorHex: '#DCECF5',
    badge: 'Normal',
    badgeType: 'normal',
    description: 'Yumurtlama döneminde veya uyarılma anında görülen doğal servikal sıvıdır.',
    cause: 'Yüksek östrojen seviyesi; sağlıklı doğurganlık göstergesidir.',
    doctorAdvice: 'Herhangi bir tedavi gerekmez.',
  },
  {
    id: '2',
    colorName: 'Beyaz ve krem kıvamlı',
    colorHex: '#F3F1ED',
    badge: 'Normal',
    badgeType: 'normal',
    description: 'Döngünün başında veya sonunda kokusuz ve kaşıntısız beyaz akıntıdır.',
    cause: 'Vajinanın kendi kendini temizleme mekanizması.',
    doctorAdvice: 'Koku ya da kaşıntı eşlik etmiyorsa sağlıklı kabul edilir.',
  },
  {
    id: '3',
    colorName: 'Beyaz ve pütürlü',
    colorHex: '#FAF8F5',
    badge: 'Kontrol önerilir',
    badgeType: 'caution',
    description: 'Yoğun kaşıntı, yanma veya kızarıklık eşlik ediyorsa mantar enfeksiyonu düşündürür.',
    cause: 'Vajinal flora dengesinin bozulması (Candida).',
    doctorAdvice: 'Hekim değerlendirmesiyle uygun tedavi planlanmalıdır.',
  },
  {
    id: '4',
    colorName: 'Sarı-yeşil ve köpüklü',
    colorHex: '#EDE2A8',
    badge: 'Hekime başvurun',
    badgeType: 'urgent',
    description: 'Belirgin koku veya idrarda yanma ile birlikte görülen akıntı.',
    cause: 'Bakteriyel veya paraziter enfeksiyon olasılığı.',
    doctorAdvice: 'Kadın doğum uzmanına gecikmeden muayene olun.',
  },
  {
    id: '5',
    colorName: 'Pembe veya açık kırmızı',
    colorHex: '#EFC9CD',
    badge: 'Takip edin',
    badgeType: 'caution',
    description: 'Çok az miktarda açık pembe lekelenme.',
    cause: 'Yumurtlama kanaması, yerleşme kanaması veya hassasiyet.',
    doctorAdvice: 'İki günden uzun sürerse veya artarsa hekiminize danışın.',
  },
  {
    id: '6',
    colorName: 'Kahverengi lekelenme',
    colorHex: '#D0C6BC',
    badge: 'Normal olabilir',
    badgeType: 'normal',
    description: 'Regl öncesinde ya da son günlerinde oksitlenmiş koyu renkli kalıntı.',
    cause: 'Önceki kanamanın yavaş dışarı atılması.',
    doctorAdvice: 'Döngü sınırları içindeyse çoğu zaman beklenen bir durumdur.',
  },
];

export default function DischargeGuideScreen() {
  const { colors } = useTheme();

  return (
    <EditorialScreen
      kicker="Beden okuma"
      title="Akıntı rehberi"
      subtitle="Renk ve kıvam değişimlerinin genel anlamları"
    >
      <RevealView delay={25}>
        <View style={[styles.introCard, { backgroundColor: colors.floTealLight, borderColor: colors.floTeal + '40' }]}>
          <Ionicons name="shield-checkmark-outline" size={20} color={colors.floTeal} />
          <Text style={[styles.introText, { color: colors.text }]}>
            Vajinal akıntı doğal bir koruma mekanizmasıdır. Renk, koku ve kıvamdaki ani değişimler değerlendirmeye değer ipuçları verir.
          </Text>
        </View>
      </RevealView>

      <View style={styles.list}>
        {DISCHARGE_DATA.map((item, idx) => {
          const isNormal = item.badgeType === 'normal';
          const isCaution = item.badgeType === 'caution';
          const badgeBg = isNormal
            ? 'rgba(46,133,85,0.12)'
            : isCaution
              ? 'rgba(196,132,61,0.14)'
              : 'rgba(185,74,72,0.13)';
          const badgeColor = isNormal ? '#2E8555' : isCaution ? '#A86A22' : '#B94A48';

          return (
            <RevealView key={item.id} delay={Math.min(idx * 25, 180)}>
              <View style={[styles.colorCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
                <View style={styles.topRow}>
                  <View style={[styles.colorBubble, { backgroundColor: item.colorHex, borderColor: colors.border }]} />
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.colorName, { color: colors.text }]}>{item.colorName}</Text>
                    <View style={[styles.badge, { backgroundColor: badgeBg }]}>
                      <Text style={[styles.badgeText, { color: badgeColor }]}>{item.badge}</Text>
                    </View>
                  </View>
                </View>

                <Text style={[styles.descText, { color: colors.textSecondary }]}>{item.description}</Text>

                <Text style={[styles.metaText, { color: colors.textSecondary }]}>
                  <Text style={[styles.metaTitle, { color: colors.text }]}>Olası neden: </Text>
                  {item.cause}
                </Text>

                <View style={[styles.adviceBox, { backgroundColor: colors.inputBg }]}>
                  <Ionicons name="information-circle-outline" size={16} color={colors.floTeal} />
                  <Text style={[styles.adviceText, { color: colors.textSecondary }]}>{item.doctorAdvice}</Text>
                </View>
              </View>
            </RevealView>
          );
        })}
      </View>
    </EditorialScreen>
  );
}

const styles = StyleSheet.create({
  introCard: {
    flexDirection: 'row',
    gap: 10,
    padding: 14,
    borderRadius: 18,
    borderWidth: 1,
    marginBottom: 14,
  },
  introText: { flex: 1, fontFamily: Fonts.sansRegular, fontSize: 13, lineHeight: 19 },
  list: { gap: 10 },
  colorCard: { padding: 16, borderRadius: 20, borderWidth: 1 },
  topRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 10 },
  colorBubble: { width: 38, height: 38, borderRadius: 19, borderWidth: 1.5 },
  colorName: { fontFamily: Fonts.serifSemiBold, fontSize: 16.5 },
  badge: { paddingHorizontal: 9, paddingVertical: 3, borderRadius: 8, alignSelf: 'flex-start', marginTop: 4 },
  badgeText: { fontFamily: Fonts.sansBold, fontSize: 11 },
  descText: { fontFamily: Fonts.sansRegular, fontSize: 13, lineHeight: 19, marginBottom: 6 },
  metaText: { fontFamily: Fonts.sansRegular, fontSize: 12.5, lineHeight: 18, marginBottom: 10 },
  metaTitle: { fontFamily: Fonts.sansBold },
  adviceBox: { flexDirection: 'row', gap: 8, padding: 11, borderRadius: 12, alignItems: 'center' },
  adviceText: { flex: 1, fontFamily: Fonts.sansMedium, fontSize: 12.5, lineHeight: 17 },
});
