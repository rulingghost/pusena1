import React, { useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/src/theme/useTheme';
import { Fonts } from '@/src/theme/typography';
import { AppImages } from '@/src/theme/images';
import { useFertilityOverview } from '@/src/api/bloomClient';
import { MedicalDisclaimer } from '@/src/components/MedicalDisclaimer';
import {
  EditorialEmptyState,
  EditorialPillTabs,
  EditorialScreen,
  IllustratedBanner,
} from '@/src/components/ScreenShell';
import { RevealView, SpringButton, triggerHaptic } from '@/src/components/MotionKit';

const MONTHS_TR = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
const DAYS_TR = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];

type TabKey = 'calc' | 'window' | 'tips';

function formatTrDate(value: string | null | undefined, withWeekday = true): string {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '—';
  const base = `${d.getDate()} ${MONTHS_TR[d.getMonth()] ?? ''}`;
  return withWeekday ? `${base} ${DAYS_TR[d.getDay()] ?? ''}`.trim() : base;
}

function impactTone(impact: string | null | undefined, fallback: string): string {
  const key = (impact ?? '').toLocaleLowerCase('tr-TR').trim();
  if (key.includes('hafif') && key.includes('olumsuz')) return '#C4843D';
  if (key.includes('olumsuz')) return '#B94A48';
  if (key.includes('olumlu')) return '#3E7E63';
  return fallback;
}

export default function FertilityGuideScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<TabKey>('calc');
  const { data, isLoading } = useFertilityOverview();

  const fertileWindow = data?.fertileWindow ?? [];
  const factors = data?.factors ?? [];
  const tips = data?.tips ?? [];

  const maxChance = useMemo(
    () => fertileWindow.reduce((acc, item) => Math.max(acc, item.chance ?? 0), 0) || 1,
    [fertileWindow],
  );

  if (isLoading) {
    return (
      <EditorialScreen kicker="Döngü analizi" title="Doğurganlık rehberi">
        <ActivityIndicator size="large" color={colors.primary} style={{ marginTop: 48 }} />
      </EditorialScreen>
    );
  }

  if (!data || data.hasData === false) {
    return (
      <EditorialScreen kicker="Döngü analizi" title="Doğurganlık rehberi">
        <IllustratedBanner
          image={AppImages.artFertilityBloom}
          kicker="Kişisel hesap"
          title="Doğurganlık pencerenizi keşfedin"
          subtitle="Kayıtlarınız oluştukça bu alan size özel tahminlerle dolar"
          height={150}
        />
        <EditorialEmptyState
          icon="flower-outline"
          title="Henüz yeterli veri yok"
          message={
            data?.message ??
            'Doğurganlık tahmini çıkarabilmek için önce son regl tarihinizi kaydetmeniz gerekir.'
          }
          actionLabel="Regl takibini ayarla"
          onAction={() => router.push('/setup/period')}
        />
      </EditorialScreen>
    );
  }

  return (
    <EditorialScreen
      kicker="Kişisel döngü analizi"
      title="Doğurganlık rehberi"
      subtitle="Kendi döngü uzunluğunuz ve kayıtlarınıza göre hesaplandı"
    >
      <IllustratedBanner
        image={AppImages.artFertilityBloom}
        kicker="Bu döngü"
        title={data.monthlyChance != null ? `Tahmini şans: %${Math.round(data.monthlyChance)}` : 'Doğurganlık özeti'}
        subtitle={data.phase?.label ?? 'Döngü kayıtlarınıza göre güncel durum'}
        height={146}
      />

      <EditorialPillTabs
        items={[
          { key: 'calc', label: 'Hesap' },
          { key: 'window', label: 'Pencerem' },
          { key: 'tips', label: 'Öneriler' },
        ]}
        activeKey={activeTab}
        onChange={setActiveTab}
      />

      {activeTab === 'calc' && (
        <View style={{ gap: 12 }}>
          <RevealView delay={30}>
            <View style={[styles.heroCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <View style={[styles.chanceRing, { borderColor: colors.floTeal, backgroundColor: colors.floTealLight }]}>
                <Text style={[styles.chancePercent, { color: colors.floTeal }]}>
                  {data.monthlyChance != null ? `%${Math.round(data.monthlyChance)}` : '—'}
                </Text>
              </View>
              <Text style={[styles.heroSub, { color: colors.text }]}>
                Bu döngüdeki gebe kalma şansı
              </Text>
              <Text style={[styles.heroDesc, { color: colors.textSecondary }]}>
                Bu oran genel bir ortalama yerine regl düzenliliğiniz, döngü süreniz ve profil bilgileriniz birlikte değerlendirilerek üretilir.
              </Text>

              {(data.cycleLength != null || data.cycleCount != null || data.cycleVariation != null) && (
                <View style={styles.metaRow}>
                  {data.cycleLength != null && (
                    <Text style={[styles.metaChip, { color: colors.floTeal, backgroundColor: colors.floTealLight }]}>
                      Döngü {data.cycleLength} gün
                    </Text>
                  )}
                  {data.cycleVariation != null && (
                    <Text style={[styles.metaChip, { color: colors.floTeal, backgroundColor: colors.floTealLight }]}>
                      ±{data.cycleVariation} gün sapma
                    </Text>
                  )}
                  {data.cycleCount != null && (
                    <Text style={[styles.metaChip, { color: colors.floTeal, backgroundColor: colors.floTealLight }]}>
                      {data.cycleCount} kayıt
                    </Text>
                  )}
                </View>
              )}
            </View>
          </RevealView>

          <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Text style={[styles.cardTitle, { color: colors.text }]}>Oranı etkileyen başlıklar</Text>
            {factors.length === 0 ? (
              <Text style={[styles.bodyText, { color: colors.textMuted }]}>
                Döngü kayıtlarınız arttıkça bu alanda kişisel etkenler listelenir.
              </Text>
            ) : (
              <View style={{ gap: 10 }}>
                {factors.map((factor, idx) => {
                  const tone = impactTone(factor.impact, colors.textMuted);
                  return (
                    <View key={`${factor.label}-${idx}`} style={[styles.factorItem, { borderColor: colors.border }]}>
                      <View style={styles.factorTop}>
                        <Text style={[styles.factorLabel, { color: colors.text }]}>{factor.label}</Text>
                        <View style={[styles.tag, { backgroundColor: tone + '1A' }]}>
                          <Text style={[styles.tagText, { color: tone }]}>
                            {factor.impact ?? 'Nötr'}
                          </Text>
                        </View>
                      </View>
                      <Text style={[styles.bodyText, { color: colors.textSecondary }]}>{factor.detail}</Text>
                    </View>
                  );
                })}
              </View>
            )}
          </View>
        </View>
      )}

      {activeTab === 'window' && (
        <View style={{ gap: 12 }}>
          <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
            {data.currentCycleDay != null && (
              <Text style={[styles.summaryDay, { color: colors.primary }]}>
                Döngünün {data.currentCycleDay}. günü
              </Text>
            )}
            {data.phase && (
              <>
                <Text style={[styles.cardTitle, { color: colors.text }]}>{data.phase.label}</Text>
                <Text style={[styles.bodyText, { color: colors.textSecondary }]}>{data.phase.description}</Text>
              </>
            )}
            <View style={[styles.divider, { backgroundColor: colors.border }]} />
            <View style={styles.metaLine}>
              <Ionicons name="leaf-outline" size={16} color={colors.floTeal} />
              <Text style={[styles.bodyText, { color: colors.textSecondary }]}>
                Tahmini yumurtlama: {formatTrDate(data.nextOvulationDate)}
              </Text>
            </View>
          </View>

          <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Text style={[styles.cardTitle, { color: colors.text }]}>Doğurgan günler</Text>
            {fertileWindow.length === 0 ? (
              <Text style={[styles.bodyText, { color: colors.textMuted }]}>
                Henüz yeterli döngü kaydı bulunmuyor.
              </Text>
            ) : (
              <View style={{ gap: 9 }}>
                {fertileWindow.map((item, idx) => (
                  <View
                    key={`${item.date}-${idx}`}
                    style={[
                      styles.winItem,
                      {
                        backgroundColor: item.isToday ? colors.floTealLight : colors.inputBg,
                        borderColor: item.isToday ? colors.floTeal : 'transparent',
                      },
                    ]}
                  >
                    <View style={styles.winHeader}>
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.winDate, { color: colors.text }]}>
                          {formatTrDate(item.date)}
                          {item.isToday ? ' · Bugün' : ''}
                        </Text>
                        <Text style={[styles.winLabel, { color: colors.textSecondary }]}>{item.label}</Text>
                      </View>
                      <Text style={[styles.winChance, { color: item.isToday ? colors.floTeal : colors.text }]}>
                        %{Math.round(item.chance ?? 0)}
                      </Text>
                    </View>
                    <View style={[styles.barTrack, { backgroundColor: colors.border }]}>
                      <View
                        style={[
                          styles.barFill,
                          {
                            width: `${Math.max(4, Math.round(((item.chance ?? 0) / maxChance) * 100))}%` as any,
                            backgroundColor: item.isToday ? colors.floTeal : colors.primary,
                          },
                        ]}
                      />
                    </View>
                  </View>
                ))}
              </View>
            )}
          </View>

          <SpringButton
            title="BBT sıcaklık grafiğine git"
            icon="thermometer-outline"
            onPress={() => {
              triggerHaptic('selection');
              router.push('/period/bbt-chart');
            }}
          />
        </View>
      )}

      {activeTab === 'tips' && (
        <View style={{ gap: 10 }}>
          {tips.length === 0 ? (
            <EditorialEmptyState
              icon="bulb-outline"
              title="Öneri hazırlanıyor"
              message="Döngü kayıtlarınızı güncel tuttukça burada kişisel öneriler görünecektir."
            />
          ) : (
            tips.map((tip, idx) => (
              <RevealView key={`${tip.title}-${idx}`} delay={Math.min(idx * 30, 180)}>
                <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
                  <View style={styles.tipHeaderRow}>
                    <View style={[styles.tipNumCircle, { backgroundColor: colors.accentLight }]}>
                      <Text style={[styles.tipNumText, { color: colors.primary }]}>{idx + 1}</Text>
                    </View>
                    <Text style={[styles.tipItemTitle, { color: colors.text }]}>{tip.title}</Text>
                  </View>
                  <Text style={[styles.bodyText, { color: colors.textSecondary }]}>{tip.body}</Text>
                </View>
              </RevealView>
            ))
          )}
        </View>
      )}

      <MedicalDisclaimer variant="fertility" style={{ marginTop: 16 }} />
    </EditorialScreen>
  );
}

const styles = StyleSheet.create({
  heroCard: { padding: 20, borderRadius: 22, borderWidth: 1, alignItems: 'center' },
  chanceRing: {
    width: 118,
    height: 118,
    borderRadius: 59,
    borderWidth: 5,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  chancePercent: { fontFamily: Fonts.serifSemiBold, fontSize: 34 },
  heroSub: { fontFamily: Fonts.serifSemiBold, fontSize: 18, textAlign: 'center', marginBottom: 6 },
  heroDesc: { fontFamily: Fonts.sansRegular, fontSize: 13, lineHeight: 19, textAlign: 'center' },
  metaRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, justifyContent: 'center', marginTop: 12 },
  metaChip: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 11.5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10,
    overflow: 'hidden',
  },
  card: { padding: 16, borderRadius: 20, borderWidth: 1 },
  cardTitle: { fontFamily: Fonts.serifSemiBold, fontSize: 17.5, marginBottom: 8 },
  bodyText: { fontFamily: Fonts.sansRegular, fontSize: 13, lineHeight: 19 },
  factorItem: { padding: 12, borderRadius: 14, borderWidth: 1, gap: 4 },
  factorTop: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  factorLabel: { flex: 1, fontFamily: Fonts.sansBold, fontSize: 13.5 },
  tag: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8 },
  tagText: { fontFamily: Fonts.sansBold, fontSize: 10.5 },
  summaryDay: { fontFamily: Fonts.sansBold, fontSize: 12.5, marginBottom: 4 },
  divider: { height: 1, marginVertical: 12 },
  metaLine: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  winItem: { padding: 12, borderRadius: 14, borderWidth: 1.2, gap: 8 },
  winHeader: { flexDirection: 'row', alignItems: 'center' },
  winDate: { fontFamily: Fonts.sansBold, fontSize: 13.5 },
  winLabel: { fontFamily: Fonts.sansRegular, fontSize: 11.5, marginTop: 1 },
  winChance: { fontFamily: Fonts.serifSemiBold, fontSize: 18 },
  barTrack: { height: 6, borderRadius: 3, overflow: 'hidden' },
  barFill: { height: '100%', borderRadius: 3 },
  tipHeaderRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 6 },
  tipNumCircle: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  tipNumText: { fontFamily: Fonts.sansBold, fontSize: 13 },
  tipItemTitle: { flex: 1, fontFamily: Fonts.sansBold, fontSize: 14.5 },
});
