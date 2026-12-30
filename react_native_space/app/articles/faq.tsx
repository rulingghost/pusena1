import React, { useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useQuery } from '@tanstack/react-query';
import { useTheme } from '@/src/theme/useTheme';
import { Fonts } from '@/src/theme/typography';
import { AppImages } from '@/src/theme/images';
import { customFetch } from '@/src/api/customFetch';
import {
  EditorialEmptyState,
  EditorialPillTabs,
  EditorialScreen,
  IllustratedBanner,
} from '@/src/components/ScreenShell';
import { RevealView, triggerHaptic } from '@/src/components/MotionKit';

interface FaqItem {
  id: string;
  category: string;
  categoryName: string;
  question: string;
  answer: string;
  doctor: string;
}

interface MythItem {
  id: string;
  statement: string;
  isTrue: boolean;
  explanation: string;
}

const FAKE_DOCTOR_RE =
  /\b(Dr\.|Doç\.|Prof\.|Uzm\.|Op\.|Psk\.|Dyt\.)|Tıp [Kk]urulu|Uzman incelemeli|Buket Tunç|Zeynep Kaya|Melis Erdem|Selin Demir|Derya Güneş|Selin Yıldız|Selin Yılmaz|Nazlı Ateş|Ceyda Aksoy|Emre Aydın|Deniz Arı/i;

function cleanDoctorLabel(raw?: string): string {
  if (!raw || FAKE_DOCTOR_RE.test(raw)) {
    return 'Kaynak: Uluslararası Kadın Sağlığı Rehberleri (ACOG / DSÖ)';
  }
  return raw;
}

export default function FaqScreen() {
  const { colors } = useTheme();
  const [mainTab, setMainTab] = useState<'faq' | 'myths'>('faq');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [search, setSearch] = useState<string>('');
  const [expandedId, setExpandedId] = useState<string | null>('faq-1');

  const { data: faqData, isLoading: isFaqLoading } = useQuery<{
    items: FaqItem[];
    categories: { id: string; name: string }[];
  }>({
    queryKey: ['faqs', selectedCategory, search],
    queryFn: () => {
      const params = new URLSearchParams();
      if (selectedCategory !== 'all') params.append('category', selectedCategory);
      if (search.trim()) params.append('search', search.trim());
      return customFetch(`/api/articles/faqs?${params.toString()}`);
    },
  });

  const { data: mythData, isLoading: isMythLoading } = useQuery<{ items: MythItem[] }>({
    queryKey: ['myths'],
    queryFn: () => customFetch('/api/articles/myths'),
  });

  const categories = faqData?.categories || [
    { id: 'all', name: 'Tümü' },
    { id: 'pregnancy', name: 'Hamilelik' },
    { id: 'fertility', name: 'Doğurganlık' },
    { id: 'cycle', name: 'Döngü ve regl' },
    { id: 'wellness', name: 'Beslenme' },
  ];

  const faqItems = faqData?.items || [];
  const mythItems = mythData?.items || [];

  const toggleExpand = (id: string) => {
    triggerHaptic('selection');
    setExpandedId((cur) => (cur === id ? null : id));
  };

  return (
    <EditorialScreen
      kicker="Sağlık kütüphanesi"
      title="Sık sorulanlar ve gerçekler"
      subtitle="Bilimsel kaynaklara dayalı sade yanıtlar ve doğru bilinen yanlışlar"
    >
      <IllustratedBanner
        image={AppImages.artFaqWisdom}
        height={148}
        kicker="Sağlık rehberi"
        title="Merak ettiklerinize sade yanıtlar"
        subtitle="Günlük döngü, gebelik ve beslenme üzerine derlenmiş bilgiler"
      />

      <EditorialPillTabs
        items={[
          { key: 'faq', label: 'Sık sorulan sorular' },
          { key: 'myths', label: 'Doğru bilinen yanlışlar' },
        ]}
        activeKey={mainTab}
        onChange={setMainTab}
      />

      {mainTab === 'faq' ? (
        <View>
          <View
            style={[
              styles.searchBar,
              { backgroundColor: colors.card, borderColor: colors.border },
            ]}
          >
            <Ionicons name="search-outline" size={18} color={colors.textMuted} />
            <TextInput
              style={[styles.searchInput, { color: colors.text }]}
              placeholder="Sorularda ara (örn. lekelenme, folik asit)"
              placeholderTextColor={colors.textMuted}
              value={search}
              onChangeText={setSearch}
              returnKeyType="search"
            />
            {search.length > 0 && (
              <Pressable onPress={() => setSearch('')} hitSlop={8}>
                <Ionicons name="close-circle" size={18} color={colors.textMuted} />
              </Pressable>
            )}
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.catScroll}
          >
            {categories.map((cat) => {
              const active = selectedCategory === cat.id;
              return (
                <Pressable
                  key={cat.id}
                  onPress={() => {
                    triggerHaptic('selection');
                    setSelectedCategory(cat.id);
                  }}
                  style={[
                    styles.catChip,
                    {
                      backgroundColor: active ? colors.primary : colors.card,
                      borderColor: active ? colors.primaryDark : colors.border,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.catChipText,
                      { color: active ? '#FFFFFF' : colors.textSecondary },
                    ]}
                  >
                    {cat.name}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>

          {isFaqLoading ? (
            <ActivityIndicator size="large" color={colors.primary} style={{ marginTop: 32 }} />
          ) : faqItems.length === 0 ? (
            <EditorialEmptyState
              icon="search-outline"
              title="Sonuç bulunamadı"
              message="Farklı bir arama kelimesi ya da kategori deneyebilirsiniz."
              actionLabel="Aramayı temizle"
              onAction={() => {
                setSearch('');
                setSelectedCategory('all');
              }}
            />
          ) : (
            <View style={styles.list}>
              {faqItems.map((faq, idx) => {
                const isExpanded = expandedId === faq.id;
                return (
                  <RevealView key={faq.id} delay={Math.min(idx * 25, 200)}>
                    <View
                      style={[
                        styles.faqCard,
                        {
                          backgroundColor: colors.card,
                          borderColor: isExpanded ? colors.primary + '55' : colors.border,
                        },
                      ]}
                    >
                      <Pressable
                        style={styles.faqQuestionRow}
                        onPress={() => toggleExpand(faq.id)}
                      >
                        <Text style={[styles.faqQuestionText, { color: colors.text }]}>
                          {faq.question}
                        </Text>
                        <View
                          style={[
                            styles.chevronCircle,
                            {
                              backgroundColor: isExpanded
                                ? colors.accentLight
                                : colors.inputBg,
                            },
                          ]}
                        >
                          <Ionicons
                            name={isExpanded ? 'chevron-up' : 'chevron-down'}
                            size={16}
                            color={isExpanded ? colors.primary : colors.textMuted}
                          />
                        </View>
                      </Pressable>

                      {isExpanded && (
                        <View
                          style={[
                            styles.faqAnswerWrap,
                            { borderTopColor: colors.border },
                          ]}
                        >
                          <Text
                            style={[styles.faqAnswerText, { color: colors.textSecondary }]}
                          >
                            {faq.answer}
                          </Text>
                          <View
                            style={[
                              styles.doctorBadge,
                              { backgroundColor: colors.floTealLight },
                            ]}
                          >
                            <Ionicons
                              name="shield-checkmark-outline"
                              size={14}
                              color={colors.floTeal}
                            />
                            <Text style={[styles.doctorText, { color: colors.floTeal }]}>
                              {cleanDoctorLabel(faq.doctor)}
                            </Text>
                          </View>
                        </View>
                      )}
                    </View>
                  </RevealView>
                );
              })}
            </View>
          )}
        </View>
      ) : (
        <View style={styles.list}>
          <RevealView delay={30}>
            <View
              style={[
                styles.mythIntro,
                { backgroundColor: colors.card, borderColor: colors.border },
              ]}
            >
              <View
                style={[styles.mythIntroIcon, { backgroundColor: colors.accentLight }]}
              >
                <Ionicons name="book-outline" size={20} color={colors.primary} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.mythIntroTitle, { color: colors.text }]}>
                  Bilimsel çerçeve
                </Text>
                <Text style={[styles.mythIntroDesc, { color: colors.textSecondary }]}>
                  Toplumda sık tekrarlanan inanışları güncel tıbbi bilgilerle karşılaştırdık.
                </Text>
              </View>
            </View>
          </RevealView>

          {isMythLoading ? (
            <ActivityIndicator size="large" color={colors.primary} style={{ marginTop: 28 }} />
          ) : (
            mythItems.map((myth, idx) => (
              <RevealView key={myth.id} delay={Math.min(idx * 30, 220)}>
                <View
                  style={[
                    styles.mythCard,
                    { backgroundColor: colors.card, borderColor: colors.border },
                  ]}
                >
                  <View
                    style={[
                      styles.verdictBadge,
                      {
                        backgroundColor: myth.isTrue
                          ? 'rgba(46, 133, 85, 0.12)'
                          : 'rgba(186, 65, 65, 0.12)',
                      },
                    ]}
                  >
                    <Ionicons
                      name={myth.isTrue ? 'checkmark-circle-outline' : 'close-circle-outline'}
                      size={15}
                      color={myth.isTrue ? '#2E8555' : '#BA4141'}
                    />
                    <Text
                      style={[
                        styles.verdictText,
                        { color: myth.isTrue ? '#2E8555' : '#BA4141' },
                      ]}
                    >
                      {myth.isTrue ? 'Doğru' : 'Yanlış'}
                    </Text>
                  </View>

                  <Text style={[styles.mythStatement, { color: colors.text }]}>
                    {myth.statement}
                  </Text>
                  <Text style={[styles.mythExp, { color: colors.textSecondary }]}>
                    {myth.explanation}
                  </Text>
                </View>
              </RevealView>
            ))
          )}
        </View>
      )}
    </EditorialScreen>
  );
}

const styles = StyleSheet.create({
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    height: 46,
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 10,
  },
  searchInput: {
    flex: 1,
    fontFamily: Fonts.sansRegular,
    fontSize: 13.5,
    paddingVertical: 0,
  },
  catScroll: {
    gap: 8,
    paddingBottom: 12,
  },
  catChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 18,
    borderWidth: 1,
  },
  catChipText: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 12.5,
  },
  list: {
    gap: 10,
  },
  faqCard: {
    borderRadius: 20,
    borderWidth: 1,
    overflow: 'hidden',
  },
  faqQuestionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 15,
    gap: 10,
  },
  faqQuestionText: {
    flex: 1,
    fontFamily: Fonts.sansSemiBold,
    fontSize: 14.5,
    lineHeight: 21,
  },
  chevronCircle: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  faqAnswerWrap: {
    paddingHorizontal: 15,
    paddingTop: 12,
    paddingBottom: 15,
    borderTopWidth: 1,
  },
  faqAnswerText: {
    fontFamily: Fonts.sansRegular,
    fontSize: 13.5,
    lineHeight: 21,
  },
  doctorBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    alignSelf: 'flex-start',
    marginTop: 12,
  },
  doctorText: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 11.5,
  },
  mythIntro: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 15,
    borderRadius: 20,
    borderWidth: 1,
    marginBottom: 4,
  },
  mythIntroIcon: {
    width: 42,
    height: 42,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mythIntroTitle: {
    fontFamily: Fonts.serifSemiBold,
    fontSize: 16,
  },
  mythIntroDesc: {
    fontFamily: Fonts.sansRegular,
    fontSize: 12.5,
    lineHeight: 18,
    marginTop: 2,
  },
  mythCard: {
    padding: 17,
    borderRadius: 20,
    borderWidth: 1,
  },
  verdictBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10,
    alignSelf: 'flex-start',
    marginBottom: 10,
  },
  verdictText: {
    fontFamily: Fonts.sansBold,
    fontSize: 11.5,
  },
  mythStatement: {
    fontFamily: Fonts.serifSemiBold,
    fontSize: 16.5,
    lineHeight: 23,
    marginBottom: 8,
  },
  mythExp: {
    fontFamily: Fonts.sansRegular,
    fontSize: 13.5,
    lineHeight: 20,
  },
});
