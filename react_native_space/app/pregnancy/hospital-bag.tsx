import React, { useCallback, useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/src/theme/useTheme';
import { Fonts } from '@/src/theme/typography';
import { AppImages } from '@/src/theme/images';
import { usePregnancyControllerGet, useRelationshipControllerGet } from '@/src/api/generated/api';
import { useAuth } from '@/src/contexts/AuthContext';
import { isMaleUser } from '@/src/utils/gender';
import { getWellnessData, setWellnessData } from '@/src/utils/wellnessStorage';
import { loadBabyProfile } from '@/src/data/babyProfile';
import {
  bagStageCopy,
  buildSuggestedBag,
  mergeBag,
  type BagItem,
  type BirthPlan,
} from '@/src/data/hospitalBag';
import { EditorialScreen, IllustratedBanner } from '@/src/components/ScreenShell';
import { RevealView, triggerHaptic } from '@/src/components/MotionKit';

const STORE_KEY = 'hospital_bag_items';
const PLAN_KEY = 'hospital_bag_birth_plan';

export default function HospitalBagScreen() {
  const { colors } = useTheme();
  const { user } = useAuth();
  const router = useRouter();
  const male = isMaleUser(user);

  const { data: pregnancy } = usePregnancyControllerGet({
    query: { retry: false, enabled: !male },
  });
  const { data: relationship } = useRelationshipControllerGet({ query: { retry: false } });

  const [activeTab, setActiveTab] = useState<'all' | 'mom' | 'baby' | 'partner'>('all');
  const [items, setItems] = useState<BagItem[]>([]);
  const [newTitle, setNewTitle] = useState('');
  const [newCat, setNewCat] = useState<'mom' | 'baby' | 'partner'>('mom');
  const [birthPlan, setBirthPlan] = useState<BirthPlan>('unknown');
  const [week, setWeek] = useState<number | null>(null);

  useEffect(() => {
    if (male) router.replace('/tabs/home');
  }, [male, router]);

  const rebuild = useCallback(
    async (plan: BirthPlan) => {
      const preg = pregnancy as any;
      const w = typeof preg?.currentWeek === 'number' ? preg.currentWeek : null;
      setWeek(w);
      const due = preg?.dueDate ? new Date(preg.dueDate) : null;
      const baby = await loadBabyProfile(user?.id);
      const suggested = buildSuggestedBag({
        week: w,
        dueMonth: due && !Number.isNaN(due.getTime()) ? due.getMonth() : null,
        babySex: baby.sex,
        hasPartner: !!(relationship as any)?.partnerName,
        birthPlan: plan,
      });
      const saved = (await getWellnessData<BagItem[]>(STORE_KEY, user?.id)) || [];
      const merged = mergeBag(saved, suggested);
      setItems(merged);
      await setWellnessData(STORE_KEY, merged, user?.id);
    },
    [pregnancy, relationship, user?.id],
  );

  useEffect(() => {
    if (male) return;
    getWellnessData<string>(PLAN_KEY, user?.id).then((p) => {
      const plan = p === 'vaginal' || p === 'csection' ? (p as BirthPlan) : 'unknown';
      setBirthPlan(plan);
      void rebuild(plan);
    });
  }, [male, rebuild, user?.id]);

  const saveItems = (updated: BagItem[]) => {
    setItems(updated);
    void setWellnessData(STORE_KEY, updated, user?.id);
  };

  const setPlan = (plan: BirthPlan) => {
    triggerHaptic('selection');
    setBirthPlan(plan);
    void setWellnessData(PLAN_KEY, plan, user?.id);
    void rebuild(plan);
  };

  const toggleItem = (id: string) => {
    triggerHaptic('selection');
    saveItems(items.map((it) => (it.id === id ? { ...it, completed: !it.completed } : it)));
  };

  const addItem = () => {
    if (!newTitle.trim()) return;
    triggerHaptic('light');
    saveItems([
      { id: `c-${Date.now()}`, title: newTitle.trim(), category: newCat, completed: false, custom: true },
      ...items,
    ]);
    setNewTitle('');
  };

  const filtered = activeTab === 'all' ? items : items.filter((it) => it.category === activeTab);
  const totalCount = items.length;
  const completedCount = items.filter((it) => it.completed).length;
  const percent = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

  if (male) return null;

  return (
    <EditorialScreen
      kicker="Hazırlık listesi"
      title="Doğum çantası"
      subtitle={`${completedCount} / ${totalCount} tamamlandı · %${percent}`}
    >
      <IllustratedBanner
        image={AppImages.artHospitalBag}
        height={152}
        kicker="Sakin hazırlık"
        title="Eksiksiz bir hastane çantası"
        subtitle={bagStageCopy(week)}
      />

      <RevealView delay={25}>
        <Text style={[styles.mini, { color: colors.textMuted }]}>Planlanan doğum şekli</Text>
        <View style={styles.chipRow}>
          {([
            ['unknown', 'Belirsiz'],
            ['vaginal', 'Vajinal'],
            ['csection', 'Sezaryen'],
          ] as const).map(([id, label]) => {
            const active = birthPlan === id;
            return (
              <Pressable
                key={id}
                onPress={() => setPlan(id)}
                style={[
                  styles.chip,
                  {
                    backgroundColor: active ? colors.primary : colors.card,
                    borderColor: active ? colors.primaryDark : colors.border,
                  },
                ]}
              >
                <Text style={[styles.chipText, { color: active ? '#FFFFFF' : colors.textSecondary }]}>
                  {label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </RevealView>

      <RevealView delay={45}>
        <View style={[styles.progressCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={styles.progTop}>
            <Text style={[styles.progLabel, { color: colors.text }]}>Hazırlık oranı</Text>
            <Text style={[styles.progValue, { color: colors.primary }]}>%{percent}</Text>
          </View>
          <View style={[styles.barTrack, { backgroundColor: colors.inputBg }]}>
            <View style={[styles.barFill, { width: `${percent}%` as any, backgroundColor: colors.primary }]} />
          </View>
        </View>
      </RevealView>

      <View style={styles.chipRow}>
        {[
          { key: 'all' as const, label: 'Tümü' },
          { key: 'mom' as const, label: 'Anne' },
          { key: 'baby' as const, label: 'Bebek' },
          { key: 'partner' as const, label: 'Partner' },
        ].map((tab) => {
          const active = activeTab === tab.key;
          return (
            <Pressable
              key={tab.key}
              style={[
                styles.tabChip,
                {
                  backgroundColor: active ? colors.floTeal : colors.card,
                  borderColor: active ? colors.floTeal : colors.border,
                },
              ]}
              onPress={() => {
                triggerHaptic('selection');
                setActiveTab(tab.key);
              }}
            >
              <Text style={[styles.tabText, { color: active ? '#FFFFFF' : colors.textSecondary }]}>
                {tab.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <View style={[styles.addBox, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <TextInput
          style={[styles.addInput, { color: colors.text }]}
          placeholder="Kendi maddenizi ekleyin"
          placeholderTextColor={colors.textMuted}
          value={newTitle}
          onChangeText={setNewTitle}
          onSubmitEditing={addItem}
        />
        <View style={styles.addActions}>
          <View style={styles.catSelectors}>
            {(['mom', 'baby', 'partner'] as const).map((cat) => {
              const active = newCat === cat;
              return (
                <Pressable
                  key={cat}
                  style={[
                    styles.catSmallBtn,
                    { backgroundColor: active ? colors.accentLight : colors.inputBg },
                  ]}
                  onPress={() => setNewCat(cat)}
                >
                  <Text
                    style={[
                      styles.catSmallText,
                      { color: active ? colors.primary : colors.textMuted },
                    ]}
                  >
                    {cat === 'mom' ? 'Anne' : cat === 'baby' ? 'Bebek' : 'Partner'}
                  </Text>
                </Pressable>
              );
            })}
          </View>
          <Pressable style={[styles.addBtn, { backgroundColor: colors.primary }]} onPress={addItem}>
            <Ionicons name="add" size={20} color="#FFFFFF" />
          </Pressable>
        </View>
      </View>

      <View style={{ gap: 8 }}>
        {filtered.map((item) => (
          <Pressable
            key={item.id}
            style={[
              styles.itemCard,
              { backgroundColor: colors.card, borderColor: colors.border },
              item.completed && { opacity: 0.65 },
            ]}
            onPress={() => toggleItem(item.id)}
          >
            <Ionicons
              name={item.completed ? 'checkbox' : 'square-outline'}
              size={22}
              color={item.completed ? colors.floTeal : colors.textMuted}
            />
            <View style={{ flex: 1 }}>
              <Text
                style={[
                  styles.itemTitle,
                  { color: colors.text },
                  item.completed && { textDecorationLine: 'line-through', color: colors.textMuted },
                ]}
              >
                {item.title}
              </Text>
              {!!item.hint && (
                <Text style={[styles.itemHint, { color: colors.textMuted }]}>{item.hint}</Text>
              )}
            </View>
            <Pressable onPress={() => saveItems(items.filter((it) => it.id !== item.id))} hitSlop={8}>
              <Ionicons name="trash-outline" size={16} color={colors.textMuted} />
            </Pressable>
          </Pressable>
        ))}
      </View>
    </EditorialScreen>
  );
}

const styles = StyleSheet.create({
  mini: { fontFamily: Fonts.sansSemiBold, fontSize: 12, marginBottom: 7 },
  chipRow: { flexDirection: 'row', gap: 8, flexWrap: 'wrap', marginBottom: 12 },
  chip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 14, borderWidth: 1 },
  chipText: { fontFamily: Fonts.sansSemiBold, fontSize: 12.5 },
  progressCard: { padding: 15, borderRadius: 18, borderWidth: 1, marginBottom: 14 },
  progTop: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  progLabel: { fontFamily: Fonts.sansSemiBold, fontSize: 13.5 },
  progValue: { fontFamily: Fonts.serifSemiBold, fontSize: 18 },
  barTrack: { height: 7, borderRadius: 4, overflow: 'hidden' },
  barFill: { height: '100%', borderRadius: 4 },
  tabChip: { paddingHorizontal: 13, paddingVertical: 7, borderRadius: 14, borderWidth: 1 },
  tabText: { fontFamily: Fonts.sansSemiBold, fontSize: 12.5 },
  addBox: { padding: 13, borderRadius: 18, borderWidth: 1, marginBottom: 14 },
  addInput: { fontFamily: Fonts.sansRegular, fontSize: 14, paddingVertical: 4 },
  addActions: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 10 },
  catSelectors: { flexDirection: 'row', gap: 6 },
  catSmallBtn: { paddingHorizontal: 11, paddingVertical: 5, borderRadius: 10 },
  catSmallText: { fontFamily: Fonts.sansBold, fontSize: 11.5 },
  addBtn: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
  itemCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 13,
    borderRadius: 16,
    borderWidth: 1,
  },
  itemTitle: { fontFamily: Fonts.sansMedium, fontSize: 14, lineHeight: 20 },
  itemHint: { fontFamily: Fonts.sansRegular, fontSize: 11.5, marginTop: 2 },
});
