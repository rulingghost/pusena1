import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/src/theme/useTheme';
import { Fonts } from '@/src/theme/typography';
import { AppImages } from '@/src/theme/images';
import { EditorialScreen, IllustratedBanner } from '@/src/components/ScreenShell';
import { RevealView, triggerHaptic } from '@/src/components/MotionKit';

const TABS = [
  { key: 'symptoms' as const, label: 'Belirtiler' },
  { key: 'cramps' as const, label: 'Kasık ağrısı' },
  { key: 'cravings' as const, label: 'İştah değişimi' },
  { key: 'supplements' as const, label: 'Takviyeler' },
];

export default function PmsGuideScreen() {
  const { colors } = useTheme();
  const [activeTab, setActiveTab] = useState<'symptoms' | 'cramps' | 'cravings' | 'supplements'>('symptoms');

  return (
    <EditorialScreen
      kicker="Luteal dönem"
      title="PMS ve kramplar"
      subtitle="Adet öncesi süreci daha konforlu yönetmek için sade öneriler"
    >
      <IllustratedBanner
        image={AppImages.artWellnessTea}
        kicker="Kendinize alan açın"
        title="Sakinlik, ısı ve dengeli beslenme"
        subtitle="Bu günlerde bedenin dinlenme ihtiyacı doğaldır"
        height={146}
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
                  backgroundColor: active ? colors.primary : colors.card,
                  borderColor: active ? colors.primaryDark : colors.border,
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

      {activeTab === 'symptoms' && (
        <RevealView delay={30}>
          <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Text style={[styles.cardTitle, { color: colors.text }]}>PMS evresi (luteal dönem)</Text>
            <Text style={[styles.cardDesc, { color: colors.textSecondary }]}>
              Yumurtlamadan sonraki 7–10 günde progesteron yükselir ve regl başlangıcında düşer. Bu değişim fiziksel ve duygusal belirtileri tetikleyebilir.
            </Text>
            <View style={styles.list}>
              {[
                { name: 'Göğüs hassasiyeti ve şişkinlik', desc: 'Hormon dalgalanmaları geçici sıvı tutulmasına yol açabilir.' },
                { name: 'Duygu durum değişimleri', desc: 'Serotonin seviyesindeki dalgalanmalar hassasiyeti artırabilir.' },
                { name: 'Yorgunluk ve halsizlik', desc: 'Yükselen bazal vücut ısısı uykuyu derinleştirme ihtiyacı doğurur.' },
              ].map((s, i) => (
                <View key={i} style={[styles.itemBox, { backgroundColor: colors.inputBg }]}>
                  <Ionicons name="ellipse" size={7} color={colors.primary} style={{ marginTop: 7 }} />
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

      {activeTab === 'cramps' && (
        <RevealView delay={30}>
          <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Text style={[styles.cardTitle, { color: colors.text }]}>Adet kramplarını hafifletme</Text>
            <View style={styles.list}>
              {[
                { icon: 'thermometer-outline' as const, title: 'Sıcak su torbası', desc: 'Alt karına 15–20 dk ılık uygulama yapmak kas spazmlarını gevşetir.' },
                { icon: 'leaf-outline' as const, title: 'Magnezyum ve çinko', desc: 'Hekim onayıyla alınan destekler kasılma şiddetini azaltmaya yardımcı olabilir.' },
                { icon: 'walk-outline' as const, title: 'Hafif yürüyüş ve esneme', desc: 'Pelvik dolaşımı artırır ve doğal rahatlama hissi sağlar.' },
              ].map((t, i) => (
                <View key={i} style={[styles.itemBox, { backgroundColor: colors.inputBg }]}>
                  <Ionicons name={t.icon} size={19} color={colors.primary} />
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.itemTitle, { color: colors.text }]}>{t.title}</Text>
                    <Text style={[styles.itemDesc, { color: colors.textSecondary }]}>{t.desc}</Text>
                  </View>
                </View>
              ))}
            </View>
          </View>
        </RevealView>
      )}

      {activeTab === 'cravings' && (
        <RevealView delay={30}>
          <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Text style={[styles.cardTitle, { color: colors.text }]}>Tatlı ve karbonhidrat isteği</Text>
            <View style={styles.list}>
              {[
                { icon: 'nutrition-outline' as const, title: 'Bitter çikolata (%70+)', desc: 'Magnezyum ve kakao flavonoidleriyle ruh halini destekler.' },
                { icon: 'restaurant-outline' as const, title: 'Kompleks karbonhidratlar', desc: 'Yulaf, kinoa ve tatlı patates kan şekerini daha dengeli tutar.' },
                { icon: 'water-outline' as const, title: 'Tuz ve kafein dengesi', desc: 'Tuzu azaltmak ödemi, kafeini azaltmak gerginliği hafifletir.' },
              ].map((t, i) => (
                <View key={i} style={[styles.itemBox, { backgroundColor: colors.inputBg }]}>
                  <Ionicons name={t.icon} size={19} color={colors.floTeal} />
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.itemTitle, { color: colors.text }]}>{t.title}</Text>
                    <Text style={[styles.itemDesc, { color: colors.textSecondary }]}>{t.desc}</Text>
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
            <Text style={[styles.cardTitle, { color: colors.text }]}>Sık tercih edilen destekler</Text>
            <View style={styles.list}>
              {[
                { icon: 'medkit-outline' as const, title: 'Magnezyum bisglisinat', desc: 'Kas gevşemesini ve gece uykusunu destekler. Dozu hekiminize danışın.' },
                { icon: 'sunny-outline' as const, title: 'B6 vitamini', desc: 'PMS dönemindeki duygu durum dalgalanmalarını yumuşatmaya katkı sunar.' },
                { icon: 'leaf-outline' as const, title: 'Hayıt otu (Vitex)', desc: 'Prolaktin dengesi üzerine araştırılır; düzenli kullanım öncesi hekim görüşü önerilir.' },
              ].map((t, i) => (
                <View key={i} style={[styles.itemBox, { backgroundColor: colors.inputBg }]}>
                  <Ionicons name={t.icon} size={19} color={colors.floTeal} />
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.itemTitle, { color: colors.text }]}>{t.title}</Text>
                    <Text style={[styles.itemDesc, { color: colors.textSecondary }]}>{t.desc}</Text>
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
