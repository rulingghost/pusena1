import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useTheme } from '@/src/theme/useTheme';
import { Fonts } from '@/src/theme/typography';
import { customFetch } from '@/src/api/customFetch';
import { useAuth } from '@/src/contexts/AuthContext';
import { getWellnessData, setWellnessData } from '@/src/utils/wellnessStorage';
import { EditorialEmptyState, EditorialScreen } from '@/src/components/ScreenShell';
import { SmoothModalSheet, SpringButton, triggerHaptic } from '@/src/components/MotionKit';

const FEATURE_KEY = 'favorite_baby_names';

interface BabyNameItem {
  id: string;
  name: string;
  gender: 'girl' | 'boy' | 'unisex';
  meaning: string;
  origin: string;
  isPopular: boolean;
}

const ALPHABET = [
  'Tümü', 'A', 'B', 'C', 'Ç', 'D', 'E', 'F', 'G', 'H', 'I', 'İ',
  'K', 'L', 'M', 'N', 'O', 'Ö', 'P', 'R', 'S', 'Ş', 'T', 'U', 'Ü', 'V', 'Y', 'Z',
];

export default function BabyNamesScreen() {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const [genderFilter, setGenderFilter] = useState<'all' | 'girl' | 'boy' | 'unisex' | 'favorites'>('all');
  const [selectedLetter, setSelectedLetter] = useState<string>('Tümü');
  const [search, setSearch] = useState('');
  const [savingName, setSavingName] = useState<string | null>(null);
  const [favorites, setFavorites] = useState<string[]>([]);
  const [randomModalVisible, setRandomModalVisible] = useState(false);
  const [randomName, setRandomName] = useState<BabyNameItem | null>(null);

  useEffect(() => {
    let active = true;
    getWellnessData<string[]>(FEATURE_KEY, user?.id).then((saved) => {
      if (active && Array.isArray(saved)) setFavorites(saved);
    });
    return () => {
      active = false;
    };
  }, [user?.id]);

  const toggleFavorite = async (name: string) => {
    triggerHaptic('selection');
    const updated = favorites.includes(name)
      ? favorites.filter((n) => n !== name)
      : [...favorites, name];
    setFavorites(updated);
    await setWellnessData(FEATURE_KEY, updated, user?.id);
  };

  const { data, isLoading } = useQuery<{ items: BabyNameItem[]; total: number }>({
    queryKey: ['baby-names', genderFilter === 'favorites' ? 'all' : genderFilter, search],
    queryFn: () => {
      const params = new URLSearchParams();
      if (genderFilter !== 'all' && genderFilter !== 'favorites') params.append('gender', genderFilter);
      if (search.trim()) params.append('search', search.trim());
      return customFetch(`/api/pregnancy/baby-names?${params.toString()}`);
    },
  });

  const allItems = data?.items || [];
  const filteredItems = allItems.filter((item) => {
    if (genderFilter === 'favorites' && !favorites.includes(item.name)) return false;
    if (selectedLetter !== 'Tümü') {
      const firstChar = item.name.charAt(0).toLocaleUpperCase('tr-TR');
      if (firstChar !== selectedLetter) return false;
    }
    return true;
  });

  const handleSelectName = async (name: string) => {
    Alert.alert(
      'Bebek ismi belirle',
      `Bebeğinizin ismini "${name}" olarak kaydetmek istiyor musunuz?`,
      [
        { text: 'Vazgeç', style: 'cancel' },
        {
          text: 'Seç',
          onPress: async () => {
            setSavingName(name);
            try {
              await customFetch('/api/pregnancy', {
                method: 'PUT',
                body: JSON.stringify({ babyName: name }),
              });
              await queryClient.invalidateQueries({ queryKey: ['/api/pregnancy'] });
              await queryClient.invalidateQueries({ queryKey: ['/api/dashboard'] });
              setRandomModalVisible(false);
              triggerHaptic('success');
              Alert.alert('Kaydedildi', `Bebeğinizin ismi "${name}" olarak güncellendi.`);
            } catch {
              Alert.alert('Hata', 'İsim kaydedilemedi.');
            } finally {
              setSavingName(null);
            }
          },
        },
      ],
    );
  };

  const handlePickRandom = () => {
    if (filteredItems.length === 0) {
      Alert.alert('Uyarı', 'Seçili filtrelere uygun isim bulunamadı.');
      return;
    }
    triggerHaptic('light');
    const idx = Math.floor(Math.random() * filteredItems.length);
    setRandomName(filteredItems[idx]);
    setRandomModalVisible(true);
  };

  const renderItem = ({ item }: { item: BabyNameItem }) => {
    const isGirl = item.gender === 'girl';
    const isBoy = item.gender === 'boy';
    const tagColor = isGirl ? colors.primary : isBoy ? '#4C7A9B' : colors.floTeal;
    const isFav = favorites.includes(item.name);

    return (
      <View style={[styles.nameCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <View style={styles.nameHeader}>
          <View style={{ flex: 1 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7 }}>
              <Text style={[styles.nameTitle, { color: colors.text }]}>{item.name}</Text>
              <View style={[styles.genderPill, { backgroundColor: tagColor + '18' }]}>
                <Text style={[styles.genderPillText, { color: tagColor }]}>
                  {isGirl ? 'Kız' : isBoy ? 'Erkek' : 'Uniseks'}
                </Text>
              </View>
            </View>
            <View style={{ flexDirection: 'row', gap: 6, marginTop: 5 }}>
              <View style={[styles.pill, { backgroundColor: colors.inputBg }]}>
                <Text style={[styles.pillText, { color: colors.textSecondary }]}>{item.origin}</Text>
              </View>
              {item.isPopular && (
                <View style={[styles.pill, { backgroundColor: colors.floTealLight }]}>
                  <Text style={[styles.pillText, { color: colors.floTeal }]}>Sık tercih edilen</Text>
                </View>
              )}
            </View>
          </View>

          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Pressable onPress={() => toggleFavorite(item.name)} style={styles.favBtn} hitSlop={8}>
              <Ionicons
                name={isFav ? 'heart' : 'heart-outline'}
                size={21}
                color={isFav ? colors.primary : colors.textMuted}
              />
            </Pressable>
            <Pressable
              style={[styles.selectBtn, { backgroundColor: colors.accentLight, borderColor: colors.primary + '44' }]}
              onPress={() => handleSelectName(item.name)}
              disabled={savingName === item.name}
            >
              {savingName === item.name ? (
                <ActivityIndicator size="small" color={colors.primary} />
              ) : (
                <Text style={[styles.selectBtnText, { color: colors.primary }]}>Seç</Text>
              )}
            </Pressable>
          </View>
        </View>
        <Text style={[styles.nameMeaning, { color: colors.textSecondary }]}>{item.meaning}</Text>
      </View>
    );
  };

  return (
    <EditorialScreen
      kicker="İsim rehberi"
      title="Bebek isimleri"
      subtitle={`${filteredItems.length} isim ve anlamları`}
      scrollable={false}
      rightAction={
        <Pressable
          style={[styles.randomBtn, { backgroundColor: colors.primary }]}
          onPress={handlePickRandom}
        >
          <Ionicons name="shuffle-outline" size={16} color="#FFFFFF" />
          <Text style={styles.randomBtnText}>Öneri</Text>
        </Pressable>
      }
    >
      <View style={styles.topControls}>
        <View style={[styles.searchBar, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Ionicons name="search-outline" size={18} color={colors.textMuted} />
          <TextInput
            style={[styles.searchInput, { color: colors.text }]}
            placeholder="İsim veya anlam ara"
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

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterRow}>
          {[
            { key: 'all' as const, label: 'Tümü' },
            { key: 'girl' as const, label: 'Kız' },
            { key: 'boy' as const, label: 'Erkek' },
            { key: 'unisex' as const, label: 'Uniseks' },
            { key: 'favorites' as const, label: `Favoriler (${favorites.length})` },
          ].map((tab) => {
            const active = genderFilter === tab.key;
            return (
              <Pressable
                key={tab.key}
                style={[
                  styles.filterChip,
                  {
                    backgroundColor: active ? colors.primary : colors.card,
                    borderColor: active ? colors.primaryDark : colors.border,
                  },
                ]}
                onPress={() => {
                  triggerHaptic('selection');
                  setGenderFilter(tab.key);
                }}
              >
                <Text style={[styles.filterChipText, { color: active ? '#FFFFFF' : colors.textSecondary }]}>
                  {tab.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.alphabetScroll}>
          {ALPHABET.map((letter) => {
            const active = selectedLetter === letter;
            return (
              <Pressable
                key={letter}
                style={[
                  styles.letterChip,
                  {
                    backgroundColor: active ? colors.floTeal : 'transparent',
                    borderColor: active ? colors.floTeal : colors.border,
                    paddingHorizontal: letter.length > 1 ? 10 : 0,
                  },
                ]}
                onPress={() => {
                  triggerHaptic('selection');
                  setSelectedLetter(letter);
                }}
              >
                <Text style={[styles.letterChipText, { color: active ? '#FFFFFF' : colors.textSecondary }]}>
                  {letter}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      {isLoading ? (
        <ActivityIndicator size="large" color={colors.primary} style={{ marginTop: 40 }} />
      ) : (
        <FlatList
          data={filteredItems}
          keyExtractor={(item) => item.id || item.name}
          renderItem={renderItem}
          contentContainerStyle={{
            paddingHorizontal: 18,
            paddingTop: 4,
            paddingBottom: Math.max(insets.bottom + 24, 32),
            gap: 10,
          }}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            <EditorialEmptyState
              icon="book-outline"
              title="İsim bulunamadı"
              message="Farklı bir arama kelimesi veya harf filtresi deneyebilirsiniz."
            />
          }
        />
      )}

      <SmoothModalSheet
        visible={randomModalVisible}
        onClose={() => setRandomModalVisible(false)}
        title={randomName?.name ?? 'İsim önerisi'}
        subtitle={
          randomName
            ? `${randomName.origin} · ${randomName.gender === 'girl' ? 'Kız' : randomName.gender === 'boy' ? 'Erkek' : 'Uniseks'}`
            : undefined
        }
      >
        <Text style={[styles.randomMeaning, { color: colors.textSecondary }]}>
          {randomName?.meaning}
        </Text>
        <View style={{ gap: 10, marginTop: 12 }}>
          <SpringButton
            title="Bu ismi seç"
            icon="checkmark-circle-outline"
            onPress={() => randomName && handleSelectName(randomName.name)}
          />
          <Pressable
            style={[styles.randomAgainBtn, { borderColor: colors.border, backgroundColor: colors.inputBg }]}
            onPress={handlePickRandom}
          >
            <Ionicons name="refresh-outline" size={16} color={colors.text} />
            <Text style={[styles.randomAgainText, { color: colors.text }]}>Başka isim öner</Text>
          </Pressable>
        </View>
      </SmoothModalSheet>
    </EditorialScreen>
  );
}

const styles = StyleSheet.create({
  randomBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 14,
  },
  randomBtnText: { fontFamily: Fonts.sansBold, color: '#FFFFFF', fontSize: 12.5 },
  topControls: { paddingHorizontal: 18, gap: 9, paddingBottom: 10 },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    height: 45,
    borderRadius: 15,
    borderWidth: 1,
  },
  searchInput: { flex: 1, fontFamily: Fonts.sansRegular, fontSize: 13.5, paddingVertical: 0 },
  filterRow: { gap: 7 },
  filterChip: { paddingHorizontal: 13, paddingVertical: 7, borderRadius: 14, borderWidth: 1 },
  filterChipText: { fontFamily: Fonts.sansSemiBold, fontSize: 12.5 },
  alphabetScroll: { gap: 6 },
  letterChip: {
    minWidth: 31,
    height: 31,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  letterChipText: { fontFamily: Fonts.sansBold, fontSize: 12 },
  nameCard: { padding: 15, borderRadius: 18, borderWidth: 1 },
  nameHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 7 },
  nameTitle: { fontFamily: Fonts.serifSemiBold, fontSize: 19 },
  genderPill: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 8 },
  genderPillText: { fontFamily: Fonts.sansBold, fontSize: 10.5 },
  pill: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8 },
  pillText: { fontFamily: Fonts.sansSemiBold, fontSize: 11 },
  favBtn: { padding: 4 },
  selectBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
    borderWidth: 1,
  },
  selectBtnText: { fontFamily: Fonts.sansBold, fontSize: 12.5 },
  nameMeaning: { fontFamily: Fonts.sansRegular, fontSize: 13, lineHeight: 19 },
  randomMeaning: { fontFamily: Fonts.sansRegular, fontSize: 14.5, lineHeight: 22 },
  randomAgainBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 13,
    borderRadius: 16,
    borderWidth: 1,
  },
  randomAgainText: { fontFamily: Fonts.sansSemiBold, fontSize: 14 },
});
