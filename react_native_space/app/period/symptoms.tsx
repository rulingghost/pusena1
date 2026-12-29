import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useQueryClient } from '@tanstack/react-query';
import { useTheme } from '@/src/theme/useTheme';
import { Fonts } from '@/src/theme/typography';
import {
  usePeriodControllerGet,
  useSymptomsControllerCreate,
  useSymptomsControllerGet,
  useSymptomsControllerGetTypes,
} from '@/src/api/generated/api';
import { getSymptomInsights } from '@/src/utils/symptomInsights';
import { localDateKey } from '@/src/utils/dateOnly';
import { getWellnessData, setWellnessData } from '@/src/utils/wellnessStorage';
import { useAuth } from '@/src/contexts/AuthContext';
import { isMaleUser } from '@/src/utils/gender';
import { EditorialScreen } from '@/src/components/ScreenShell';
import { AnimatedWaterGlass } from '@/src/components/AnimatedVisuals';
import { RevealView, SpringButton, triggerHaptic } from '@/src/components/MotionKit';

interface DailyMetrics {
  waterLiters: number;
  weightKg: string;
  bbtTemp: string;
  note: string;
}

const METRICS_FEATURE = 'daily_metrics_by_date';

export default function SymptomsScreen() {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const male = isMaleUser(user);

  const [currentDate, setCurrentDate] = useState(new Date());
  const dateStr = localDateKey(currentDate);

  const { data: periodData } = usePeriodControllerGet({
    query: { enabled: !male, retry: false },
  });
  const { data: typesData, isLoading } = useSymptomsControllerGetTypes({
    query: { enabled: !male },
  });
  const { data: existingSymptoms } = useSymptomsControllerGet(
    { date: dateStr },
    { query: { enabled: !male, retry: false } },
  );
  const createMutation = useSymptomsControllerCreate();

  useEffect(() => {
    if (male) {
      Alert.alert('Erişim kısıtlandı', 'Belirti kaydı erkek kullanıcılar için geçerli değildir.');
      router.replace('/tabs/home');
    }
  }, [male, router]);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedChips, setSelectedChips] = useState<Set<string>>(new Set());
  const [waterLiters, setWaterLiters] = useState<number>(0);
  const [weightKg, setWeightKg] = useState<string>('60.0');
  const [bbtTemp, setBbtTemp] = useState<string>('36.5');
  const [dailyNote, setDailyNote] = useState<string>('');

  // Compute REAL dynamic cycle day for the selected date
  const cycleDayLabel = useMemo(() => {
    const cur = (periodData as any)?.currentCycle;
    const baseDay = Number(cur?.currentCycleDay ?? 0);
    if (!baseDay || Number.isNaN(baseDay)) return 'Döngü günü';
    const todayMid = new Date();
    todayMid.setHours(0, 0, 0, 0);
    const selMid = new Date(currentDate);
    selMid.setHours(0, 0, 0, 0);
    const diffDays = Math.round((selMid.getTime() - todayMid.getTime()) / 86400000);
    const cycleLen = Number(cur?.cycleLength ?? (periodData as any)?.averageCycleLength ?? 28);
    const rawDay = baseDay + diffDays;
    if (rawDay >= 1 && rawDay <= cycleLen) return `Döngü günü: ${rawDay}`;
    return rawDay > cycleLen
      ? `Döngü günü: ${((rawDay - 1) % cycleLen) + 1} (tahmini)`
      : 'Önceki döngü';
  }, [periodData, currentDate]);

  // Hydrate server symptoms for the selected date
  useEffect(() => {
    const list = (existingSymptoms as any)?.symptoms;
    if (Array.isArray(list)) {
      setSelectedChips(new Set(list.map((s: any) => s?.type).filter(Boolean)));
      const noteFound = list.find((s: any) => s?.notes)?.notes;
      if (typeof noteFound === 'string') setDailyNote(noteFound);
    } else {
      setSelectedChips(new Set());
    }
  }, [existingSymptoms, dateStr]);

  // Hydrate local water / weight / BBT metrics per user per date
  useEffect(() => {
    let active = true;
    getWellnessData<Record<string, DailyMetrics>>(METRICS_FEATURE, user?.id, {}).then((map) => {
      if (!active) return;
      const entry = map?.[dateStr];
      if (entry) {
        setWaterLiters(Number(entry.waterLiters) || 0);
        setWeightKg(entry.weightKg || '60.0');
        setBbtTemp(entry.bbtTemp || '36.5');
        if (entry.note && !dailyNote) setDailyNote(entry.note);
      } else {
        setWaterLiters(0);
      }
    });
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dateStr, user?.id]);

  const getChipMeta = (name: string) => {
    const n = name.toLocaleLowerCase('tr-TR');
    if (n.includes('yapmadım') || n.includes('akıntı yok')) return { icon: 'close-circle-outline' as const, color: colors.textMuted };
    if (n.includes('pozitif')) return { icon: 'checkmark-circle-outline' as const, color: colors.floTeal };
    if (n.includes('negatif')) return { icon: 'remove-circle-outline' as const, color: '#B94A48' };
    if (n.includes('korunmalı')) return { icon: 'lock-closed-outline' as const, color: colors.primary };
    if (n.includes('korunmasız')) return { icon: 'lock-open-outline' as const, color: '#C27438' };
    if (n.includes('sakin') || n.includes('mutlu')) return { icon: 'happy-outline' as const, color: colors.floTeal };
    if (n.includes('enerji') || n.includes('cıvıl')) return { icon: 'sunny-outline' as const, color: '#C4843D' };
    if (n.includes('kramp') || n.includes('ağrı')) return { icon: 'alert-circle-outline' as const, color: colors.primaryDark };
    if (n.includes('baş ağrısı')) return { icon: 'fitness-outline' as const, color: '#7D6A58' };
    if (n.includes('kaygan') || n.includes('sulu') || n.includes('yumurta')) return { icon: 'water-outline' as const, color: '#4B8296' };
    if (n.includes('yoga') || n.includes('yürüyüş') || n.includes('koşu')) return { icon: 'walk-outline' as const, color: colors.floTeal };
    if (n.includes('stres') || n.includes('endişe')) return { icon: 'cloud-outline' as const, color: colors.textSecondary };
    if (n.includes('meditasyon') || n.includes('nefes')) return { icon: 'leaf-outline' as const, color: colors.floTeal };
    if (n.includes('ilaç')) return { icon: 'medkit-outline' as const, color: '#4B8296' };
    return { icon: 'ellipse-outline' as const, color: colors.primary };
  };

  const toggleChip = (name: string) => {
    triggerHaptic('selection');
    setSelectedChips((prev) => {
      const next = new Set(prev);
      if (next.has(name)) next.delete(name);
      else next.add(name);
      return next;
    });
  };

  const adjustDate = (days: number) => {
    triggerHaptic('selection');
    const next = new Date(currentDate);
    next.setDate(next.getDate() + days);
    setCurrentDate(next);
  };

  const persistMetrics = async () => {
    const existingMap = await getWellnessData<Record<string, DailyMetrics>>(METRICS_FEATURE, user?.id, {});
    const updatedMap = {
      ...(existingMap || {}),
      [dateStr]: { waterLiters, weightKg, bbtTemp, note: dailyNote },
    };
    await setWellnessData(METRICS_FEATURE, updatedMap, user?.id);

    // Sync latest BBT reading into bbt_records so BBT Chart stays in sync
    const parsedTemp = parseFloat(bbtTemp);
    if (!Number.isNaN(parsedTemp) && parsedTemp >= 35 && parsedTemp <= 40) {
      const bbtList = (await getWellnessData<Array<{ date: string; temp: number }>>('bbt_records', user?.id, [])) || [];
      const filtered = bbtList.filter((r) => r.date !== dateStr);
      await setWellnessData('bbt_records', [...filtered, { date: dateStr, temp: parsedTemp }].sort((a, b) => a.date.localeCompare(b.date)), user?.id);
    }
  };

  const handleSave = () => {
    const symptoms = Array.from(selectedChips).map((type) => ({
      type,
      severity: 1,
      notes: dailyNote || undefined,
    }));

    createMutation.mutate(
      { data: { date: dateStr, symptoms } },
      {
        onSuccess: async () => {
          await persistMetrics();
          queryClient.invalidateQueries({ queryKey: ['/api/symptoms'] });
          queryClient.invalidateQueries({ queryKey: ['/api/period/calendar'] });
          queryClient.invalidateQueries({ queryKey: ['/api/period/history'] });
          triggerHaptic('success');
          Alert.alert('Kaydedildi', 'Günlük ölçümleriniz ve belirtileriniz güncellendi.');
          router.back();
        },
        onError: () => Alert.alert('Hata', 'Kayıt yapılırken bir sorun oluştu.'),
      },
    );
  };

  const isToday = currentDate.toDateString() === new Date().toDateString();
  const formattedDate = isToday
    ? 'Bugün'
    : currentDate.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' });

  const categories = typesData?.categories ?? [];
  const insights = getSymptomInsights(Array.from(selectedChips));

  return (
    <EditorialScreen
      kicker={cycleDayLabel}
      title={formattedDate}
      subtitle="Ruh hali, fiziksel belirtiler, su ve ısı kaydı"
      keyboardAware
      rightAction={
        <View style={styles.navArrows}>
          <Pressable
            onPress={() => adjustDate(-1)}
            style={[styles.arrowBtn, { backgroundColor: colors.card, borderColor: colors.border }]}
            hitSlop={6}
          >
            <Ionicons name="chevron-back" size={18} color={colors.text} />
          </Pressable>
          <Pressable
            onPress={() => adjustDate(1)}
            style={[styles.arrowBtn, { backgroundColor: colors.card, borderColor: colors.border }]}
            hitSlop={6}
          >
            <Ionicons name="chevron-forward" size={18} color={colors.text} />
          </Pressable>
        </View>
      }
      footer={
        <View
          style={[
            styles.saveFooter,
            {
              backgroundColor: colors.cardElevated,
              borderTopColor: colors.border,
              paddingBottom: Math.max(insets.bottom, 16),
            },
          ]}
        >
          <SpringButton
            title={createMutation.isPending ? 'Kaydediliyor...' : `Kaydet (${selectedChips.size} belirti)`}
            icon="checkmark-circle-outline"
            onPress={handleSave}
            loading={createMutation.isPending}
            disabled={createMutation.isPending}
          />
        </View>
      }
    >
      {/* Search Box */}
      <View style={[styles.searchBox, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <Ionicons name="search-outline" size={18} color={colors.textMuted} />
        <TextInput
          style={[styles.searchInput, { color: colors.text }]}
          placeholder="Semptom, ruh hali veya aktivite ara"
          placeholderTextColor={colors.textMuted}
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
        {searchQuery.length > 0 && (
          <Pressable onPress={() => setSearchQuery('')} hitSlop={8}>
            <Ionicons name="close-circle" size={18} color={colors.textMuted} />
          </Pressable>
        )}
      </View>

      {/* Selected Chips Quick Bar */}
      {selectedChips.size > 0 && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.selectedScroll}>
          {Array.from(selectedChips).map((name) => (
            <Pressable
              key={name}
              style={[styles.selectedPill, { backgroundColor: colors.primary }]}
              onPress={() => toggleChip(name)}
            >
              <Text style={styles.selectedPillText}>{name}</Text>
              <Ionicons name="close" size={13} color="#FFFFFF" />
            </Pressable>
          ))}
        </ScrollView>
      )}

      {/* Contextual Insights */}
      {insights.length > 0 && (
        <View style={styles.insightStack}>
          {insights.map((ins, i) => (
            <View
              key={i}
              style={[styles.insightCard, { backgroundColor: colors.floTealLight, borderColor: colors.floTeal + '40' }]}
            >
              <View style={styles.insightHead}>
                <Ionicons name="leaf-outline" size={15} color={colors.floTeal} />
                <Text style={[styles.insightTitle, { color: colors.floTeal }]}>{ins.title}</Text>
              </View>
              <Text style={[styles.insightBody, { color: colors.text }]}>{ins.explanation}</Text>
              {ins.tip ? (
                <Text style={[styles.insightTip, { color: colors.textSecondary }]}>Öneri: {ins.tip}</Text>
              ) : null}
            </View>
          ))}
        </View>
      )}

      {/* Hydrated Metrics Card with Animated Water Glass */}
      <RevealView delay={30}>
        <View style={[styles.metricsCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={styles.metricRow}>
            <View style={styles.metricLeft}>
              <AnimatedWaterGlass liters={waterLiters} goal={2.25} size={46} />
              <View>
                <Text style={[styles.metricTitle, { color: colors.textSecondary }]}>Su tüketimi</Text>
                <Text style={[styles.metricValue, { color: colors.text }]}>
                  {waterLiters.toFixed(2)} / 2.25 L
                </Text>
              </View>
            </View>
            <View style={styles.stepperRow}>
              <Pressable
                style={[styles.stepBtn, { backgroundColor: colors.inputBg }]}
                onPress={() => {
                  triggerHaptic('selection');
                  setWaterLiters((prev) => Math.max(0, parseFloat((prev - 0.25).toFixed(2))));
                }}
              >
                <Ionicons name="remove" size={18} color={colors.text} />
              </Pressable>
              <Pressable
                style={[styles.stepBtn, { backgroundColor: colors.floTealLight }]}
                onPress={() => {
                  triggerHaptic('selection');
                  setWaterLiters((prev) => parseFloat((prev + 0.25).toFixed(2)));
                }}
              >
                <Ionicons name="add" size={18} color={colors.floTeal} />
              </Pressable>
            </View>
          </View>

          <View style={[styles.metricRow, styles.metricDivider, { borderTopColor: colors.border }]}>
            <View style={styles.metricLeft}>
              <View style={[styles.metricIconBox, { backgroundColor: colors.accentLight }]}>
                <Ionicons name="scale-outline" size={20} color={colors.primary} />
              </View>
              <View>
                <Text style={[styles.metricTitle, { color: colors.textSecondary }]}>Ağırlık</Text>
                <Text style={[styles.metricValue, { color: colors.text }]}>{weightKg} kg</Text>
              </View>
            </View>
            <View style={styles.stepperRow}>
              <Pressable
                style={[styles.stepBtn, { backgroundColor: colors.inputBg }]}
                onPress={() => {
                  triggerHaptic('selection');
                  setWeightKg((prev) => Math.max(30, parseFloat(prev) - 0.5).toFixed(1));
                }}
              >
                <Ionicons name="remove" size={18} color={colors.text} />
              </Pressable>
              <Pressable
                style={[styles.stepBtn, { backgroundColor: colors.accentLight }]}
                onPress={() => {
                  triggerHaptic('selection');
                  setWeightKg((prev) => (parseFloat(prev) + 0.5).toFixed(1));
                }}
              >
                <Ionicons name="add" size={18} color={colors.primary} />
              </Pressable>
            </View>
          </View>

          <View style={[styles.metricRow, styles.metricDivider, { borderTopColor: colors.border }]}>
            <View style={styles.metricLeft}>
              <View style={[styles.metricIconBox, { backgroundColor: colors.accentLight }]}>
                <Ionicons name="thermometer-outline" size={20} color={colors.primaryDark} />
              </View>
              <View>
                <Text style={[styles.metricTitle, { color: colors.textSecondary }]}>Bazal vücut ısısı</Text>
                <Text style={[styles.metricValue, { color: colors.text }]}>{bbtTemp} °C</Text>
              </View>
            </View>
            <View style={styles.stepperRow}>
              <Pressable
                style={[styles.stepBtn, { backgroundColor: colors.inputBg }]}
                onPress={() => {
                  triggerHaptic('selection');
                  setBbtTemp((prev) => Math.max(35.0, parseFloat(prev) - 0.1).toFixed(1));
                }}
              >
                <Ionicons name="remove" size={18} color={colors.text} />
              </Pressable>
              <Pressable
                style={[styles.stepBtn, { backgroundColor: colors.accentLight }]}
                onPress={() => {
                  triggerHaptic('selection');
                  setBbtTemp((prev) => Math.min(39.5, parseFloat(prev) + 0.1).toFixed(1));
                }}
              >
                <Ionicons name="add" size={18} color={colors.primaryDark} />
              </Pressable>
            </View>
          </View>
        </View>
      </RevealView>

      {/* Daily Note */}
      <RevealView delay={60}>
        <View style={[styles.notesCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={styles.notesHeader}>
            <Ionicons name="document-text-outline" size={17} color={colors.primary} />
            <Text style={[styles.notesTitle, { color: colors.text }]}>Günlük not</Text>
          </View>
          <TextInput
            style={[styles.noteInput, { color: colors.text }]}
            placeholder="Bugün nasıl hissettiğinizi veya ek belirtileri yazın"
            placeholderTextColor={colors.textMuted}
            multiline
            numberOfLines={2}
            value={dailyNote}
            onChangeText={setDailyNote}
          />
        </View>
      </RevealView>

      {/* Symptom Categories */}
      {isLoading ? (
        <ActivityIndicator size="large" color={colors.primary} style={{ marginVertical: 32 }} />
      ) : (
        categories.map((cat, idx) => {
          const filteredTypes = (cat.types || []).filter((t) =>
            searchQuery ? t.toLocaleLowerCase('tr-TR').includes(searchQuery.toLocaleLowerCase('tr-TR')) : true,
          );
          if (filteredTypes.length === 0) return null;

          return (
            <RevealView key={cat.name} delay={Math.min(70 + idx * 25, 220)}>
              <View style={[styles.categoryCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
                <Text style={[styles.categoryHeading, { color: colors.text }]}>{cat.name}</Text>
                <View style={styles.chipsWrap}>
                  {filteredTypes.map((type) => {
                    const isSelected = selectedChips.has(type);
                    const meta = getChipMeta(type);
                    return (
                      <Pressable
                        key={type}
                        style={[
                          styles.chipPill,
                          {
                            backgroundColor: isSelected ? colors.primary : colors.inputBg,
                            borderColor: isSelected ? colors.primaryDark : colors.border,
                          },
                        ]}
                        onPress={() => toggleChip(type)}
                      >
                        <Ionicons
                          name={isSelected ? 'checkmark-circle' : meta.icon}
                          size={16}
                          color={isSelected ? '#FFFFFF' : meta.color}
                        />
                        <Text
                          style={[
                            styles.chipLabel,
                            {
                              color: isSelected ? '#FFFFFF' : colors.text,
                              fontFamily: isSelected ? Fonts.sansBold : Fonts.sansMedium,
                            },
                          ]}
                        >
                          {type}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            </RevealView>
          );
        })
      )}

      <View style={{ height: 96 }} />
    </EditorialScreen>
  );
}

const styles = StyleSheet.create({
  navArrows: { flexDirection: 'row', gap: 6 },
  arrowBtn: {
    width: 34,
    height: 34,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    height: 46,
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 10,
  },
  searchInput: { flex: 1, fontFamily: Fonts.sansRegular, fontSize: 13.5, paddingVertical: 0 },
  selectedScroll: { gap: 8, paddingBottom: 10 },
  selectedPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  selectedPillText: { fontFamily: Fonts.sansBold, color: '#FFFFFF', fontSize: 12 },
  insightStack: { gap: 8, marginBottom: 12 },
  insightCard: { padding: 14, borderRadius: 16, borderWidth: 1 },
  insightHead: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 4 },
  insightTitle: { fontFamily: Fonts.sansBold, fontSize: 13 },
  insightBody: { fontFamily: Fonts.sansRegular, fontSize: 12.5, lineHeight: 18 },
  insightTip: { fontFamily: Fonts.sansMedium, fontSize: 11.5, marginTop: 6 },
  metricsCard: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 22,
    borderWidth: 1,
    marginBottom: 14,
  },
  metricRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 11,
  },
  metricDivider: { borderTopWidth: 1 },
  metricLeft: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  metricIconBox: {
    width: 44,
    height: 44,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  metricTitle: { fontFamily: Fonts.sansMedium, fontSize: 12 },
  metricValue: { fontFamily: Fonts.serifSemiBold, fontSize: 18, marginTop: 1 },
  stepperRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  stepBtn: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
  notesCard: { padding: 15, borderRadius: 20, borderWidth: 1, marginBottom: 14 },
  notesHeader: { flexDirection: 'row', alignItems: 'center', gap: 7, marginBottom: 8 },
  notesTitle: { fontFamily: Fonts.serifSemiBold, fontSize: 15.5 },
  noteInput: { fontFamily: Fonts.sansRegular, fontSize: 13.5, minHeight: 44, padding: 0 },
  categoryCard: { padding: 16, borderRadius: 20, borderWidth: 1, marginBottom: 12 },
  categoryHeading: { fontFamily: Fonts.serifSemiBold, fontSize: 16.5, marginBottom: 10 },
  chipsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chipPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: 18,
    borderWidth: 1,
  },
  chipLabel: { fontSize: 13 },
  saveFooter: {
    paddingHorizontal: 18,
    paddingTop: 10,
    borderTopWidth: 1,
  },
});
