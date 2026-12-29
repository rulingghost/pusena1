import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/src/theme/useTheme';
import { Fonts } from '@/src/theme/typography';
import { AppImages } from '@/src/theme/images';
import { useAuth } from '@/src/contexts/AuthContext';
import { usePregnancyControllerGet } from '@/src/api/generated/api';
import { useAssessment } from '@/src/api/bloomClient';
import { ageInDays, loadBabyProfile } from '@/src/data/babyProfile';
import {
  describeStage,
  FOOD_SAFETY_CATALOG,
  resolveFood,
  type LifeStage,
} from '@/src/data/foodSafety';
import { EditorialScreen, IllustratedBanner } from '@/src/components/ScreenShell';
import { RevealView, triggerHaptic } from '@/src/components/MotionKit';

export default function FoodSafetyScreen() {
  const { colors } = useTheme();
  const { user } = useAuth();
  const { data: preg } = usePregnancyControllerGet({ query: { retry: false } });
  const { data: assessment } = useAssessment();
  const [birthDays, setBirthDays] = useState<number | null>(null);
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState<'all' | 'safe' | 'caution' | 'danger'>('all');

  useEffect(() => {
    loadBabyProfile(user?.id).then((p) => setBirthDays(ageInDays(p.birthDate)));
  }, [user?.id]);

  const stage: LifeStage = useMemo(() => {
    if (birthDays != null && birthDays >= 0 && birthDays <= 42) return 'postpartum';
    if (preg?.isActive) {
      const w = preg.currentWeek ?? 1;
      if (w <= 13) return 'pregnancy_t1';
      if (w <= 27) return 'pregnancy_t2';
      return 'pregnancy_t3';
    }
    if (assessment?.goal === 'ttc') return 'ttc';
    return 'cycle';
  }, [preg, assessment, birthDays]);

  const meta = describeStage(stage);

  const rows = FOOD_SAFETY_CATALOG.map((f) => {
    const r = resolveFood(f, stage);
    return { ...f, status: r.status, reason: r.reason };
  }).filter((f) => {
    if (filterStatus !== 'all' && f.status !== filterStatus) return false;
    const q = search.trim().toLocaleLowerCase('tr-TR');
    if (
      q &&
      !f.name.toLocaleLowerCase('tr-TR').includes(q) &&
      !f.category.toLocaleLowerCase('tr-TR').includes(q)
    ) {
      return false;
    }
    return true;
  });

  return (
    <EditorialScreen
      kicker="Beslenme rehberi"
      title="Besin güvenliği"
      subtitle={meta.title}
    >
      <IllustratedBanner
        image={AppImages.artWellnessTea}
        kicker="Döneme göre"
        title={meta.title}
        subtitle={meta.subtitle}
        height={142}
      />

      <View style={[styles.searchBar, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <Ionicons name="search-outline" size={18} color={colors.textMuted} />
        <TextInput
          style={[styles.searchInput, { color: colors.text }]}
          placeholder="Besin veya kategori ara"
          placeholderTextColor={colors.textMuted}
          value={search}
          onChangeText={setSearch}
        />
        {search.length > 0 && (
          <Pressable onPress={() => setSearch('')} hitSlop={8}>
            <Ionicons name="close-circle" size={18} color={colors.textMuted} />
          </Pressable>
        )}
      </View>

      <View style={styles.filterRow}>
        {[
          { key: 'all' as const, label: 'Tümü' },
          { key: 'safe' as const, label: 'Uygun' },
          { key: 'caution' as const, label: 'Sınırlı' },
          { key: 'danger' as const, label: 'Kaçının' },
        ].map((item) => {
          const active = filterStatus === item.key;
          return (
            <Pressable
              key={item.key}
              style={[
                styles.filterChip,
                {
                  backgroundColor: active ? colors.primary : colors.card,
                  borderColor: active ? colors.primaryDark : colors.border,
                },
              ]}
              onPress={() => {
                triggerHaptic('selection');
                setFilterStatus(item.key);
              }}
            >
              <Text style={[styles.filterChipText, { color: active ? '#FFFFFF' : colors.textSecondary }]}>
                {item.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <View style={{ gap: 10 }}>
        {rows.map((food, idx) => {
          const isSafe = food.status === 'safe';
          const isCaution = food.status === 'caution';
          const badgeBg = isSafe
            ? 'rgba(46,133,85,0.12)'
            : isCaution
              ? 'rgba(196,132,61,0.14)'
              : 'rgba(185,74,72,0.13)';
          const badgeColor = isSafe ? '#2E8555' : isCaution ? '#A86A22' : '#B94A48';
          const badgeLabel = isSafe ? 'Uygun' : isCaution ? 'Sınırlı' : 'Kaçının';
          return (
            <RevealView key={food.id} delay={Math.min(idx * 20, 180)}>
              <View style={[styles.foodCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
                <View style={styles.cardTop}>
                  <View style={[styles.statusBadge, { backgroundColor: badgeBg }]}>
                    <Text style={[styles.statusBadgeText, { color: badgeColor }]}>{badgeLabel}</Text>
                  </View>
                  <Text style={[styles.catLabel, { color: colors.textMuted }]}>{food.category}</Text>
                </View>
                <Text style={[styles.foodName, { color: colors.text }]}>{food.name}</Text>
                <Text style={[styles.foodReason, { color: colors.textSecondary }]}>{food.reason}</Text>
              </View>
            </RevealView>
          );
        })}
      </View>
    </EditorialScreen>
  );
}

const styles = StyleSheet.create({
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    height: 45,
    borderRadius: 15,
    borderWidth: 1,
    marginBottom: 10,
  },
  searchInput: { flex: 1, fontFamily: Fonts.sansRegular, fontSize: 13.5, paddingVertical: 0 },
  filterRow: { flexDirection: 'row', gap: 7, flexWrap: 'wrap', marginBottom: 12 },
  filterChip: { paddingHorizontal: 13, paddingVertical: 7, borderRadius: 14, borderWidth: 1 },
  filterChipText: { fontFamily: Fonts.sansSemiBold, fontSize: 12.5 },
  foodCard: { padding: 15, borderRadius: 18, borderWidth: 1 },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 7 },
  statusBadge: { paddingHorizontal: 9, paddingVertical: 3, borderRadius: 8 },
  statusBadgeText: { fontFamily: Fonts.sansBold, fontSize: 11 },
  catLabel: { fontFamily: Fonts.sansMedium, fontSize: 11.5 },
  foodName: { fontFamily: Fonts.serifSemiBold, fontSize: 17, marginBottom: 4 },
  foodReason: { fontFamily: Fonts.sansRegular, fontSize: 13, lineHeight: 19 },
});
