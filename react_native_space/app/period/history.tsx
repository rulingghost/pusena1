import React, { useCallback, useEffect, useState } from 'react';
import { Alert, FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useTheme } from '@/src/theme/useTheme';
import { Fonts } from '@/src/theme/typography';
import { usePeriodControllerHistory } from '@/src/api/generated/api';
import type { CycleHistoryItemDto } from '@/src/api/generated/schemas';
import { customFetch } from '@/src/api/customFetch';
import { DatePickerModal } from '@/src/components/DatePickerModal';
import { getSymptomInsights } from '@/src/utils/symptomInsights';
import { localDateKey } from '@/src/utils/dateOnly';
import { useAuth } from '@/src/contexts/AuthContext';
import { isMaleUser } from '@/src/utils/gender';
import { EditorialEmptyState, EditorialPillTabs, EditorialScreen } from '@/src/components/ScreenShell';
import { RevealView, triggerHaptic } from '@/src/components/MotionKit';

interface SymptomHistoryItem {
  id: string;
  date: string;
  type: string;
  severity: number;
  notes?: string | null;
  createdAt: string;
}

export default function HistoryScreen() {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const male = isMaleUser(user);

  const [tab, setTab] = useState<'cycles' | 'symptoms'>('cycles');
  const [refreshing, setRefreshing] = useState(false);
  const [endCycleId, setEndCycleId] = useState<string | null>(null);
  const [endCycleStart, setEndCycleStart] = useState<Date>(new Date());
  const [showEndPicker, setShowEndPicker] = useState(false);

  useEffect(() => {
    if (male) {
      Alert.alert('Erişim kısıtlandı', 'Döngü geçmişi erkek kullanıcılar için geçerli değildir.');
      router.replace('/tabs/home');
    }
  }, [male, router]);

  const { data: cyclesData, isLoading: cyclesLoading, refetch: refetchCycles } = usePeriodControllerHistory(
    { page: 1, limit: 50 },
    { query: { enabled: !male } },
  );

  const { data: symptomsData, isLoading: symptomsLoading, refetch: refetchSymptoms } = useQuery<{
    items: SymptomHistoryItem[];
    total: number;
  }>({
    queryKey: ['/api/symptoms/history'],
    queryFn: () => customFetch('/api/symptoms/history'),
    enabled: !male,
  });

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await Promise.all([refetchCycles(), refetchSymptoms()]);
    setRefreshing(false);
  }, [refetchCycles, refetchSymptoms]);

  const handleDeleteSymptom = (id: string, name: string) => {
    Alert.alert('Belirtiyi sil', `"${name}" kaydını silmek istiyor musunuz?`, [
      { text: 'Vazgeç', style: 'cancel' },
      {
        text: 'Sil',
        style: 'destructive',
        onPress: async () => {
          try {
            await customFetch(`/api/symptoms/${id}`, { method: 'DELETE' });
            await queryClient.invalidateQueries({ queryKey: ['/api/symptoms/history'] });
            await queryClient.invalidateQueries({ queryKey: ['/api/period/calendar'] });
            refetchSymptoms();
          } catch {
            Alert.alert('Hata', 'Kayıt silinemedi.');
          }
        },
      },
    ]);
  };

  const handleEndCycle = (item: CycleHistoryItemDto) => {
    triggerHaptic('selection');
    setEndCycleId(item.id);
    setEndCycleStart(item.startDate ? new Date(item.startDate) : new Date());
    setShowEndPicker(true);
  };

  const saveCycleEnd = async (date: Date) => {
    if (!endCycleId) return;
    const dateStr = localDateKey(date);
    try {
      await customFetch(`/api/period/cycles/${endCycleId}/end`, {
        method: 'PATCH',
        body: JSON.stringify({ date: dateStr }),
      });
      await queryClient.invalidateQueries({ queryKey: ['/api/period/history'] });
      await queryClient.invalidateQueries({ queryKey: ['/api/period'] });
      await queryClient.invalidateQueries({ queryKey: ['/api/dashboard'] });
      refetchCycles();
      triggerHaptic('success');
      Alert.alert('Kaydedildi', 'Regl bitiş tarihi güncellendi.');
    } catch {
      Alert.alert('Hata', 'Bitiş tarihi kaydedilemedi.');
    } finally {
      setShowEndPicker(false);
      setEndCycleId(null);
    }
  };

  const renderCycleItem = ({ item, index }: { item: CycleHistoryItemDto; index: number }) => (
    <RevealView delay={Math.min(index * 20, 160)}>
      <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <View style={[styles.dot, { backgroundColor: colors.primary }]} />
        <View style={{ flex: 1 }}>
          <Text style={[styles.dateRange, { color: colors.text }]}>
            {item?.startDate
              ? new Date(item.startDate).toLocaleDateString('tr-TR', { day: 'numeric', month: 'short', year: 'numeric' })
              : ''}
            {item?.endDate
              ? ` – ${new Date(item.endDate).toLocaleDateString('tr-TR', { day: 'numeric', month: 'short', year: 'numeric' })}`
              : ' – Devam ediyor'}
          </Text>
          <Text style={[styles.info, { color: colors.textSecondary }]}>
            Döngü: {item?.cycleLength ?? '—'} gün · Kanama: {item?.periodLength ?? '—'} gün
          </Text>
          {!item?.endDate && (
            <Pressable
              style={[styles.endBtn, { borderColor: colors.primary + '55', backgroundColor: colors.accentLight }]}
              onPress={() => handleEndCycle(item)}
            >
              <Ionicons name="calendar-outline" size={14} color={colors.primary} />
              <Text style={[styles.endBtnText, { color: colors.primary }]}>Bitiş tarihini gir</Text>
            </Pressable>
          )}
        </View>
      </View>
    </RevealView>
  );

  const renderSymptomItem = ({ item, index }: { item: SymptomHistoryItem; index: number }) => {
    const insight = getSymptomInsights([item.type])[0];
    return (
      <RevealView delay={Math.min(index * 20, 160)}>
        <View style={[styles.symptomCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={styles.symptomTop}>
            <View style={[styles.dot, { backgroundColor: colors.floTeal }]} />
            <View style={{ flex: 1 }}>
              <View style={styles.symptomHeader}>
                <Text style={[styles.symptomType, { color: colors.text }]}>{item.type}</Text>
                <View style={[styles.sevBadge, { backgroundColor: colors.accentLight }]}>
                  <Text style={[styles.sevText, { color: colors.primary }]}>Şiddet {item.severity}/3</Text>
                </View>
              </View>
              <Text style={[styles.symptomDate, { color: colors.textMuted }]}>
                {new Date(item.date).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' })}
              </Text>
              {item.notes ? (
                <Text style={[styles.symptomNotes, { color: colors.textSecondary }]}>{item.notes}</Text>
              ) : null}
            </View>
            <Pressable onPress={() => handleDeleteSymptom(item.id, item.type)} style={styles.deleteBtn} hitSlop={8}>
              <Ionicons name="trash-outline" size={18} color="#B94A48" />
            </Pressable>
          </View>
          {insight && (
            <View style={[styles.insightBox, { backgroundColor: colors.floTealLight }]}>
              <View style={styles.insightHead}>
                <Ionicons name="leaf-outline" size={14} color={colors.floTeal} />
                <Text style={[styles.insightTitle, { color: colors.floTeal }]}>{insight.title}</Text>
              </View>
              <Text style={[styles.insightText, { color: colors.textSecondary }]}>{insight.explanation}</Text>
              {insight.tip ? (
                <Text style={[styles.insightTip, { color: colors.textMuted }]}>Öneri: {insight.tip}</Text>
              ) : null}
            </View>
          )}
        </View>
      </RevealView>
    );
  };

  return (
    <EditorialScreen
      kicker="Döngü günlüğü"
      title="Geçmiş kayıtlar"
      scrollable={false}
    >
      <View style={styles.tabsPad}>
        <EditorialPillTabs
          items={[
            { key: 'cycles', label: `Döngüler (${cyclesData?.total ?? 0})` },
            { key: 'symptoms', label: `Belirtiler (${symptomsData?.items?.length ?? 0})` },
          ]}
          activeKey={tab}
          onChange={setTab}
        />
      </View>

      {tab === 'cycles' ? (
        <FlatList
          data={cyclesData?.items ?? []}
          keyExtractor={(item, idx) => item?.id ?? `cycle-${idx}`}
          renderItem={renderCycleItem}
          contentContainerStyle={{ paddingHorizontal: 18, paddingBottom: Math.max(insets.bottom + 24, 32) }}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            <EditorialEmptyState
              icon="calendar-outline"
              title={cyclesLoading ? 'Yükleniyor' : 'Henüz döngü kaydı yok'}
              message="Regl başlangıçlarınızı kaydettikçe geçmiş dönemleriniz burada sıralanır."
            />
          }
        />
      ) : (
        <FlatList
          data={symptomsData?.items ?? []}
          keyExtractor={(item) => item.id}
          renderItem={renderSymptomItem}
          contentContainerStyle={{ paddingHorizontal: 18, paddingBottom: Math.max(insets.bottom + 24, 32) }}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            <EditorialEmptyState
              icon="document-text-outline"
              title={symptomsLoading ? 'Yükleniyor' : 'Henüz belirti kaydı yok'}
              message="Günlük belirti, ruh hali ve ağrı notlarınız burada toplanır."
            />
          }
        />
      )}

      <DatePickerModal
        visible={showEndPicker}
        onClose={() => {
          setShowEndPicker(false);
          setEndCycleId(null);
        }}
        onSelect={saveCycleEnd}
        selectedDate={new Date()}
        minDate={endCycleStart}
        maxDate={new Date()}
        accentColor={colors.primary}
      />
    </EditorialScreen>
  );
}

const styles = StyleSheet.create({
  tabsPad: { paddingHorizontal: 18, paddingTop: 2 },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 15,
    borderRadius: 18,
    borderWidth: 1,
    marginBottom: 10,
    gap: 12,
  },
  symptomCard: {
    padding: 15,
    borderRadius: 18,
    borderWidth: 1,
    marginBottom: 10,
  },
  symptomTop: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  dot: { width: 9, height: 9, borderRadius: 5 },
  dateRange: { fontFamily: Fonts.serifSemiBold, fontSize: 16 },
  info: { fontFamily: Fonts.sansRegular, fontSize: 13, marginTop: 3 },
  symptomHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  symptomType: { fontFamily: Fonts.sansBold, fontSize: 14.5 },
  sevBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8 },
  sevText: { fontFamily: Fonts.sansBold, fontSize: 11 },
  symptomDate: { fontFamily: Fonts.sansRegular, fontSize: 12, marginTop: 3 },
  symptomNotes: { fontFamily: Fonts.sansRegular, fontSize: 13, marginTop: 4, lineHeight: 18 },
  deleteBtn: { padding: 6 },
  endBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 10,
    paddingVertical: 7,
    paddingHorizontal: 11,
    borderRadius: 10,
    borderWidth: 1,
    alignSelf: 'flex-start',
  },
  endBtnText: { fontFamily: Fonts.sansBold, fontSize: 12 },
  insightBox: { marginTop: 12, padding: 12, borderRadius: 12 },
  insightHead: { flexDirection: 'row', alignItems: 'center', gap: 5, marginBottom: 4 },
  insightTitle: { fontFamily: Fonts.sansBold, fontSize: 12.5 },
  insightText: { fontFamily: Fonts.sansRegular, fontSize: 12.5, lineHeight: 18 },
  insightTip: { fontFamily: Fonts.sansMedium, fontSize: 11.5, marginTop: 5 },
});
