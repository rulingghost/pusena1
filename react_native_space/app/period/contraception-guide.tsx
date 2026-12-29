import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/src/theme/useTheme';
import { Fonts } from '@/src/theme/typography';
import { EditorialScreen } from '@/src/components/ScreenShell';
import { RevealView, triggerHaptic } from '@/src/components/MotionKit';

interface Method {
  id: string;
  shortLabel: string;
  name: string;
  type: string;
  effectiveness: string;
  duration: string;
  pros: string[];
  cons: string[];
  reversibility: string;
}

const METHODS: Method[] = [
  {
    id: '1',
    shortLabel: 'Hormonlu RİA',
    name: 'Hormonlu spiral (Mirena / Kyleena)',
    type: 'Uzun etkili rahim içi araç',
    effectiveness: '%99.8',
    duration: '3–8 yıl',
    pros: ['Günlük hatırlatma gerektirmez', 'Kanamayı ve krampları belirgin azaltır', 'Çıkarıldığında doğurganlık hızla döner'],
    cons: ['İlk aylarda lekelenme yapabilir', 'Uzman hekim tarafından yerleştirilir'],
    reversibility: 'Çıkarıldığında hemen',
  },
  {
    id: '2',
    shortLabel: 'Bakırlı RİA',
    name: 'Bakırlı spiral (hormonsuz RİA)',
    type: 'Hormonsuz rahim içi araç',
    effectiveness: '%99.2',
    duration: '5–10 yıl',
    pros: ['Hormon içermez', 'Emzirme döneminde kullanılabilir', 'Uzun süreli koruma sağlar'],
    cons: ['İlk aylarda kanama miktarını ve krampları artırabilir'],
    reversibility: 'Çıkarıldığında hemen',
  },
  {
    id: '3',
    shortLabel: 'Doğum kontrol hapı',
    name: 'Kombine doğum kontrol hapı',
    type: 'Oral kontraseptif',
    effectiveness: '%99.7',
    duration: 'Günlük',
    pros: ['Döngüyü düzenler', 'Akne ve ağrıyı hafifletebilir', 'Hekim takibiyle kolay uyarlanır'],
    cons: ['Her gün aynı saatte alınmalıdır', 'Unutulduğunda koruma düşebilir'],
    reversibility: '1–3 ay içinde',
  },
  {
    id: '4',
    shortLabel: 'İmplant',
    name: 'Deri altı implant (Nexplanon)',
    type: 'Progestin içeren kol çubuğu',
    effectiveness: '%99.9',
    duration: '3 yıl',
    pros: ['Çok yüksek koruma oranı', 'Östrojen içermez'],
    cons: ['Düzensiz lekelenme yapabilir', 'Küçük bir işlemle kola uygulanır'],
    reversibility: 'Çıkarıldığında hemen',
  },
  {
    id: '5',
    shortLabel: 'Kondom',
    name: 'Prezervatif (kondom)',
    type: 'Bariyer yöntem',
    effectiveness: '%98',
    duration: 'İlişki başına',
    pros: ['Cinsel yolla bulaşan enfeksiyonlara karşı koruyan tek yöntemdir', 'Hormonsuz ve reçetesizdir'],
    cons: ['Doğru kullanım gerektirir; yırtılma riski olabilir'],
    reversibility: 'Anında',
  },
];

export default function ContraceptionGuideScreen() {
  const { colors } = useTheme();
  const [selectedId, setSelectedId] = useState<string>('1');
  const selectedMethod = METHODS.find((m) => m.id === selectedId) || METHODS[0];

  return (
    <EditorialScreen
      kicker="Karşılaştırma"
      title="Korunma yöntemleri"
      subtitle="Etkinlik, süre ve geri dönüş özellikleri"
    >
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipScroll}>
        {METHODS.map((m) => {
          const active = selectedId === m.id;
          return (
            <Pressable
              key={m.id}
              onPress={() => {
                triggerHaptic('selection');
                setSelectedId(m.id);
              }}
              style={[
                styles.chip,
                {
                  backgroundColor: active ? colors.primary : colors.card,
                  borderColor: active ? colors.primaryDark : colors.border,
                },
              ]}
            >
              <Text style={[styles.chipText, { color: active ? '#FFFFFF' : colors.textSecondary }]}>
                {m.shortLabel}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      <RevealView key={selectedMethod.id} delay={15}>
        <View style={[styles.heroCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={styles.heroTop}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.methodName, { color: colors.text }]}>{selectedMethod.name}</Text>
              <Text style={[styles.methodType, { color: colors.primary }]}>{selectedMethod.type}</Text>
            </View>
            <View style={styles.effBadge}>
              <Text style={styles.effText}>{selectedMethod.effectiveness}</Text>
              <Text style={styles.effSub}>Etkinlik</Text>
            </View>
          </View>

          <View style={styles.metaRow}>
            <View style={[styles.metaBox, { backgroundColor: colors.inputBg }]}>
              <Text style={[styles.metaVal, { color: colors.floTeal }]}>{selectedMethod.duration}</Text>
              <Text style={[styles.metaLbl, { color: colors.textMuted }]}>Kullanım süresi</Text>
            </View>
            <View style={[styles.metaBox, { backgroundColor: colors.inputBg }]}>
              <Text style={[styles.metaVal, { color: colors.primary }]}>{selectedMethod.reversibility}</Text>
              <Text style={[styles.metaLbl, { color: colors.textMuted }]}>Doğurganlığa dönüş</Text>
            </View>
          </View>

          <Text style={[styles.secHeader, { color: colors.text }]}>Avantajlar</Text>
          <View style={styles.proList}>
            {selectedMethod.pros.map((p, i) => (
              <View key={i} style={styles.proRow}>
                <Ionicons name="checkmark-circle-outline" size={18} color="#2E8555" />
                <Text style={[styles.proText, { color: colors.textSecondary }]}>{p}</Text>
              </View>
            ))}
          </View>

          <Text style={[styles.secHeader, { color: colors.text, marginTop: 14 }]}>Dikkat edilmesi gerekenler</Text>
          <View style={styles.proList}>
            {selectedMethod.cons.map((c, i) => (
              <View key={i} style={styles.proRow}>
                <Ionicons name="alert-circle-outline" size={18} color="#A86A22" />
                <Text style={[styles.proText, { color: colors.textSecondary }]}>{c}</Text>
              </View>
            ))}
          </View>
        </View>
      </RevealView>

      <View style={[styles.noteBox, { backgroundColor: colors.floTealLight, borderColor: colors.floTeal + '40' }]}>
        <Ionicons name="medkit-outline" size={19} color={colors.floTeal} />
        <Text style={[styles.noteText, { color: colors.text }]}>
          En uygun yöntem sağlık geçmişiniz ve planlarınız doğrultusunda hekiminizle birlikte belirlenmelidir.
        </Text>
      </View>
    </EditorialScreen>
  );
}

const styles = StyleSheet.create({
  chipScroll: { gap: 8, paddingBottom: 14 },
  chip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 16, borderWidth: 1 },
  chipText: { fontFamily: Fonts.sansSemiBold, fontSize: 12.5 },
  heroCard: { padding: 18, borderRadius: 22, borderWidth: 1, marginBottom: 14 },
  heroTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10, marginBottom: 14 },
  methodName: { fontFamily: Fonts.serifSemiBold, fontSize: 20, lineHeight: 25 },
  methodType: { fontFamily: Fonts.sansSemiBold, fontSize: 12.5, marginTop: 3 },
  effBadge: {
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 12,
    alignItems: 'center',
    backgroundColor: 'rgba(46,133,85,0.12)',
  },
  effText: { color: '#2E8555', fontFamily: Fonts.serifSemiBold, fontSize: 16 },
  effSub: { color: '#2E8555', fontFamily: Fonts.sansBold, fontSize: 10 },
  metaRow: { flexDirection: 'row', gap: 10, marginBottom: 14 },
  metaBox: { flex: 1, padding: 12, borderRadius: 14, alignItems: 'center' },
  metaVal: { fontFamily: Fonts.sansBold, fontSize: 13.5, marginBottom: 2, textAlign: 'center' },
  metaLbl: { fontFamily: Fonts.sansRegular, fontSize: 11 },
  secHeader: { fontFamily: Fonts.serifSemiBold, fontSize: 16, marginBottom: 8 },
  proList: { gap: 7 },
  proRow: { flexDirection: 'row', gap: 8, alignItems: 'flex-start' },
  proText: { flex: 1, fontFamily: Fonts.sansRegular, fontSize: 13, lineHeight: 19 },
  noteBox: { flexDirection: 'row', gap: 10, padding: 14, borderRadius: 18, borderWidth: 1 },
  noteText: { flex: 1, fontFamily: Fonts.sansRegular, fontSize: 12.5, lineHeight: 18 },
});
