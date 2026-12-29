import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/src/theme/useTheme';
import { Fonts } from '@/src/theme/typography';
import { AppImages } from '@/src/theme/images';
import { EditorialScreen, IllustratedBanner } from '@/src/components/ScreenShell';
import { RevealView, triggerHaptic } from '@/src/components/MotionKit';

const TABS = [
  { key: 'overview' as const, label: 'Genel bakış' },
  { key: 'diet' as const, label: 'Beslenme' },
  { key: 'supplements' as const, label: 'Takviyeler' },
  { key: 'lifestyle' as const, label: 'Yaşam' },
];

export default function PcosGuideScreen() {
  const { colors } = useTheme();
  const [activeTab, setActiveTab] = useState<'overview' | 'diet' | 'supplements' | 'lifestyle'>('overview');

  return (
    <EditorialScreen
      kicker="Hormon dengesi"
      title="PCOS rehberi"
      subtitle="Polikistik over sendromu üzerine sade, güvenilir bilgiler"
    >
      <IllustratedBanner
        image={AppImages.artPcosBalance}
        height={156}
        kicker="Dengeli ritim"
        title="Beslenme, uyku ve nazik hareket"
        subtitle="Günlük küçük alışkanlıklar hormon dengesini destekler"
      />

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabRow}>
        {TABS.map((t) => {
          const active = activeTab === t.key;
          return (
            <Pressable
              key={t.key}
              onPress={() => {
                triggerHaptic('selection');
                setActiveTab(t.key);
              }}
              style={[
                styles.tabChip,
                {
                  backgroundColor: active ? colors.floTeal : colors.card,
                  borderColor: active ? colors.floTeal : colors.border,
                },
              ]}
            >
              <Text style={[styles.tabText, { color: active ? '#FFFFFF' : colors.textSecondary }]}>
                {t.label}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {activeTab === 'overview' && (
        <RevealView delay={30}>
          <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Text style={[styles.cardTitle, { color: colors.text }]}>PCOS değerlendirme ölçütleri</Text>
            <Text style={[styles.cardDesc, { color: colors.textSecondary }]}>
              PCOS, üreme çağındaki kadınların yaklaşık %10–15’inde görülen yaygın bir endokrin durumdur. Rotterdam ölçütlerine göre 3 durumdan en az 2’si varsa hekim tarafından tanı konur.
            </Text>
            <View style={styles.list}>
              {[
                { name: 'Düzensiz veya seyrek adet', desc: '35 günden uzun döngüler veya yılda 9’dan az adet görme.' },
                { name: 'Yüksek androjen belirtileri', desc: 'Akne, tüylenme artışı veya kanda testosteron yüksekliği.' },
                { name: 'Ultrason bulgusu', desc: 'Yumurtalık çevresinde çok sayıda küçük folikül görünümü.' },
                { name: 'İnsülin direnci', desc: 'Hücrelerin şekeri kullanmasını zorlaştırabilir ve belirtileri artırabilir.' },
              ].map((c, i) => (
                <View key={i} style={[styles.itemBox, { backgroundColor: colors.inputBg }]}>
                  <Ionicons name="checkmark-circle-outline" size={18} color={colors.floTeal} />
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.itemTitle, { color: colors.text }]}>{c.name}</Text>
                    <Text style={[styles.itemDesc, { color: colors.textSecondary }]}>{c.desc}</Text>
                  </View>
                </View>
              ))}
            </View>
          </View>
        </RevealView>
      )}

      {activeTab === 'diet' && (
        <RevealView delay={30}>
          <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Text style={[styles.cardTitle, { color: colors.text }]}>Düşük glisemik beslenme</Text>
            <View style={styles.list}>
              {[
                { icon: 'nutrition-outline' as const, name: 'Protein ve sağlıklı yağ dengesi', desc: 'Her öğüne yumurta, zeytinyağı, avokado veya balık eklemek ani şeker çıkışlarını yumuşatır.' },
                { icon: 'remove-circle-outline' as const, name: 'Rafine şekeri sınırlayın', desc: 'Beyaz un ve eklenmiş şeker insülin yükünü yükseltebilir.' },
                { icon: 'leaf-outline' as const, name: 'Lif alımını artırın', desc: 'Yeşil yapraklı sebzeler, chia ve baklagiller metabolik dengeye katkı sağlar.' },
              ].map((d, i) => (
                <View key={i} style={[styles.itemBox, { backgroundColor: colors.inputBg }]}>
                  <Ionicons name={d.icon} size={18} color={colors.floTeal} />
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.itemTitle, { color: colors.text }]}>{d.name}</Text>
                    <Text style={[styles.itemDesc, { color: colors.textSecondary }]}>{d.desc}</Text>
                  </View>
                </View>
              ))}
            </View>
          </View>
        </RevealView>
      )}

      {activeTab === 'supplements' && (
        <RevealView delay={30}>
          <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Text style={[styles.cardTitle, { color: colors.text }]}>Araştırılan takviyeler</Text>
            <View style={styles.list}>
              {[
                { name: 'Miyo-inositol ve D-kiro-inositol', desc: 'İnsülin duyarlılığını ve yumurtlama düzenini desteklemek için sık incelenir.' },
                { name: 'N-asetil sistein (NAC)', desc: 'Antioksidan özelliğiyle oksidatif stresi azaltmaya yardımcı olabilir.' },
                { name: 'D3 vitamini', desc: 'Folikül gelişimi ve genel enerji düzeyi için eksiklik kontrolü önemlidir.' },
                { name: 'Berberin', desc: 'Kullanmadan önce mutlaka hekime danışılması önerilen bitkisel bir destektir.' },
              ].map((s, i) => (
                <View key={i} style={[styles.itemBox, { backgroundColor: colors.inputBg }]}>
                  <Ionicons name="shield-checkmark-outline" size={18} color={colors.primary} />
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.itemTitle, { color: colors.text }]}>{s.name}</Text>
                    <Text style={[styles.itemDesc, { color: colors.textSecondary }]}>{s.desc}</Text>
                  </View>
                </View>
              ))}
            </View>
          </View>
        </RevealView>
      )}

      {activeTab === 'lifestyle' && (
        <RevealView delay={30}>
          <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Text style={[styles.cardTitle, { color: colors.text }]}>Hareket ve uyku düzeni</Text>
            <View style={styles.list}>
              {[
                { icon: 'barbell-outline' as const, name: 'Direnç antrenmanları', desc: 'Kas dokusu glikozu daha verimli kullanır ve insülin direncini hafifletir.' },
                { icon: 'walk-outline' as const, name: 'Tempolu yürüyüş', desc: 'Aşırı yorucu idmanlar yerine düzenli yürüyüş hormon dengesine iyi gelir.' },
                { icon: 'moon-outline' as const, name: '7–8 saat gece uykusu', desc: 'Düzenli uyku stres hormonlarını sakinleştirir.' },
              ].map((l, i) => (
                <View key={i} style={[styles.itemBox, { backgroundColor: colors.inputBg }]}>
                  <Ionicons name={l.icon} size={18} color={colors.floTeal} />
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.itemTitle, { color: colors.text }]}>{l.name}</Text>
                    <Text style={[styles.itemDesc, { color: colors.textSecondary }]}>{l.desc}</Text>
                  </View>
                </View>
              ))}
            </View>
          </View>
        </RevealView>
      )}
    </EditorialScreen>
  );
}

const styles = StyleSheet.create({
  tabRow: { gap: 8, paddingBottom: 14 },
  tabChip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 16, borderWidth: 1 },
  tabText: { fontFamily: Fonts.sansSemiBold, fontSize: 12.5 },
  card: { padding: 18, borderRadius: 22, borderWidth: 1 },
  cardTitle: { fontFamily: Fonts.serifSemiBold, fontSize: 19, marginBottom: 8 },
  cardDesc: { fontFamily: Fonts.sansRegular, fontSize: 13.5, lineHeight: 20, marginBottom: 14 },
  list: { gap: 10 },
  itemBox: { flexDirection: 'row', gap: 11, alignItems: 'flex-start', padding: 13, borderRadius: 14 },
  itemTitle: { fontFamily: Fonts.sansBold, fontSize: 14, marginBottom: 2 },
  itemDesc: { fontFamily: Fonts.sansRegular, fontSize: 12.5, lineHeight: 18 },
});
