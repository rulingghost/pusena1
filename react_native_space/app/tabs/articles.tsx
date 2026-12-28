import React, { useState, useEffect } from 'react';
import {
  ActivityIndicator,
  Image,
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
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '@/src/theme/useTheme';
import { Colors } from '@/src/theme/colors';
import { Fonts } from '@/src/theme/typography';
import { AppImages } from '@/src/theme/images';
import { useAuth } from '@/src/contexts/AuthContext';
import { isMaleUser } from '@/src/utils/gender';
import { apiClient } from '@/src/api/client';
import { useSavedArticles, useToggleSavedArticle } from '@/src/api/bloomClient';
import { matchesTr } from '@/src/utils/text';
import { LivingThemeBackdrop } from '@/src/components/LivingThemeBackdrop';
import {
  RevealView,
  SmoothModalSheet,
  SpringCard,
  triggerHaptic,
} from '@/src/components/MotionKit';

interface ArticleItem {
  id: string;
  title: string;
  subtitle: string;
  category: string;
  categoryName: string;
  author: string;
  authorTitle: string;
  readTime: string;
  hasAudio: boolean;
  audioDuration?: string;
  summary: string;
  content: string[];
  tags: string[];
  reviewedBy: string;
}

const DEFAULT_CATEGORIES = [
  { id: 'all', name: 'Tümü' },
  { id: 'cycle', name: 'Döngü' },
  { id: 'pregnancy', name: 'Gebelik' },
  { id: 'fertility', name: 'Doğurganlık' },
  { id: 'wellness', name: 'Yaşam' },
  { id: 'mood', name: 'Ruh hali' },
];

const FALLBACK_ARTICLES: ArticleItem[] = [
  {
    id: 'art-1',
    title: 'Foliküler Evrede Bedeninizde Neler Değişir?',
    subtitle: 'Foliküler evre regl ile başlar; östrojen yavaşça yükselirken enerji tazelenir',
    category: 'cycle',
    categoryName: 'Döngü & Hormonlar',
    author: 'Dr. Zeynep Kaya',
    authorTitle: 'Kadın Hastalıkları ve Doğum Uzmanı',
    readTime: '4 dk',
    hasAudio: false,
    summary: 'Foliküler evre adetin ilk gününde başlar ve yumurtlamaya kadar sürer. Enerji artışı genelde kanama bittikten sonra hissedilir.',
    content: [
      'Foliküler evre, adetin 1. gününden yumurtlamaya kadar sürer. Regl bu evrenin başlangıcıdır.',
      'FSH hormonu yeni bir folikülün olgunlaşmasını destekler. Kanama bittikten sonra östrojen daha belirgin yükselir.',
      'Birçok kişide odaklanma, sosyal enerji ve uyku kalitesi bu dönemde toparlanır. Bedeninin ritmini takip etmek planlarını kolaylaştırır.',
      'Taze sebzeler, yeterli protein ve düzenli su tüketimi bu dönemi destekler. Olağan dışı şikayetlerde hekiminize danışın.',
    ],
    tags: ['Foliküler Evre', 'Östrojen', 'Enerji', 'Hormonlar'],
    reviewedBy: 'Tıp Kurulu Onaylı • Dr. Zeynep Kaya',
  },
  {
    id: 'art-2',
    title: 'Ovülasyon (Yumurtlama) Gününü Nasıl Anlarsınız?',
    subtitle: 'Servikal akıntı, bazal sıcaklık ve vücudun verdiği 5 temel sinyal',
    category: 'fertility',
    categoryName: 'Doğurganlık & Ovülasyon',
    author: 'Prof. Dr. Melis Erdem',
    authorTitle: 'Üreme Sağlığı Uzmanı',
    readTime: '5 dk',
    hasAudio: false,
    summary: 'Doğurgan dönemin en kritik günü olan ovülasyonu yakalamanın bilimsel ve pratik yolları.',
    content: [
      'Ovülasyon, olgunlaşan yumurtanın fallop tüpüne bırakılmasıdır ve yumurta yaklaşık 12-24 saat canlı kalır.',
      'Servikal mukus yumurtlamaya yaklaşırken şeffaf, kaygan ve esnek bir yapıya dönüşür.',
      'Bazal vücut sıcaklığı yumurtlamadan hemen sonra progesteron artışıyla yaklaşık 0.3 - 0.5 °C yükselir.',
      'Bazı kadınlar yumurtlama anında kasıkta tek taraflı hafif bir dolgunluk veya batma hissedebilir.',
    ],
    tags: ['Ovülasyon', 'Doğurganlık', 'Mukus', 'BBT'],
    reviewedBy: 'Tıp Kurulu Onaylı • Prof. Dr. Melis Erdem',
  },
  {
    id: 'art-3',
    title: 'PMS ve Adet Kramplarını Doğal Yollarla Hafifletme',
    subtitle: 'Magnezyum, sıcak kompres, nefes ve bitkisel çayların sakinleştirici etkisi',
    category: 'wellness',
    categoryName: 'Beslenme & Yaşam',
    author: 'Uzm. Dyt. Selin Yılmaz',
    authorTitle: 'Fonksiyonel Beslenme Uzmanı',
    readTime: '4 dk',
    hasAudio: false,
    summary: 'Adet öncesi gerginlik ve kasık ağrılarını nazik günlük alışkanlıklarla yatıştırma rehberi.',
    content: [
      'Prostaglandin salgısının artması rahim kaslarında kasılmaya ve kramp hissine yol açabilir.',
      'Ilık papatya veya rezene çayı ile alt karına sıcak su torbası koymak kan dolaşımını rahatlatır.',
      'Kafeini azaltmak, magnezyumdan zengin badem-kabak çekirdeği tüketmek ve kısa esneme hareketleri sancıyı hafifletmeye yardımcı olur.',
    ],
    tags: ['PMS', 'Adet Sancısı', 'Bitki Çayı', 'Magnezyum'],
    reviewedBy: 'Tıp Kurulu Onaylı • Uzm. Dyt. Selin Yılmaz',
  },
  {
    id: 'art-4',
    title: 'Luteal Evrede Ruh Halini ve Uykuyu Dengelemek',
    subtitle: 'Regl öncesi hassas günlerde kendine şefkatli bir akşam rutini',
    category: 'mood',
    categoryName: 'Ruh Hali & Uyku',
    author: 'Uzm. Psk. Deniz Arı',
    authorTitle: 'Klinik Psikolog',
    readTime: '4 dk',
    hasAudio: false,
    summary: 'Progesteronun yükseldiği luteal fazda duygusal hassasiyeti anlamak ve uykuyu korumak.',
    content: [
      'Yumurtlamadan sonraki iki haftada progesteron yükselir; bu dönem içe dönme ve dinlenme ihtiyacını artırabilir.',
      'Akşam saatlerinde ekran ışığını kısmak, 4-7-8 nefes egzersizi yapmak ve düşünceleri kısa notlarla yazmak zihni sakinleştirir.',
      'Duyguların yoğunlaşması bir zayıflık değil, hormonal geçişin doğal bir parçasıdır.',
    ],
    tags: ['Luteal Evre', 'Ruh Hali', 'Uyku', 'Nefes'],
    reviewedBy: 'Uzman İncelemeli • Uzm. Psk. Deniz Arı',
  },
  {
    id: 'art-5',
    title: 'Hamilelikte 1. Trimester: Bebeğinizin İlk Haftaları',
    subtitle: 'İlk 12 haftada kalp atışı, sinir sistemi ve annenin adaptasyonu',
    category: 'pregnancy',
    categoryName: 'Hamilelik & Doğum',
    author: 'Op. Dr. Elif Arslan',
    authorTitle: 'Perinatoloji Uzmanı',
    readTime: '6 dk',
    hasAudio: false,
    summary: 'Gebeliğin ilk 3 ayı bebeğin temel organ gelişiminin başladığı en hassas ve heyecanlı dönemdir.',
    content: [
      '5-6. haftalarda bebeğin kalbi atmaya başlar ve ilk ultrason kontrollerinde izlenebilir.',
      'Nöral tüp gelişimi için hekiminizin önerdiği günlük folik asit desteğini aksatmamak önemlidir.',
      'Sabah bulantılarında az ve sık beslenmek, zencefil çayı veya sade krakerler rahatlama sağlayabilir.',
    ],
    tags: ['Hamilelik', '1. Trimester', 'Folik Asit'],
    reviewedBy: 'Tıp Kurulu Onaylı • Op. Dr. Elif Arslan',
  },
];

const MALE_HIDE_CATS = new Set(['cycle', 'pregnancy', 'conception', 'fertility']);

export default function ArticlesScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { colors } = useTheme();
  const { user } = useAuth();
  const male = isMaleUser(user);
  const [selectedCat, setSelectedCat] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [articles, setArticles] = useState<ArticleItem[]>(FALLBACK_ARTICLES);
  const [categories, setCategories] = useState<{ id: string; name: string }[]>(DEFAULT_CATEGORIES);
  const [loading, setLoading] = useState(true);
  const [activeArticle, setActiveArticle] = useState<ArticleItem | null>(null);

  const { data: savedArticlesData } = useSavedArticles();
  const toggleSavedArticle = useToggleSavedArticle();
  const bookmarked = new Set((savedArticlesData?.items ?? []).map((s) => s.articleId));

  const fetchArticles = async () => {
    try {
      setLoading(true);
      const res = await apiClient.get<any>(
        `/api/articles?category=${selectedCat}&search=${encodeURIComponent(searchQuery)}`,
      );
      const items = Array.isArray(res?.items)
        ? res.items
        : Array.isArray(res?.data?.items)
          ? res.data.items
          : null;
      const cats = res?.categories || res?.data?.categories || [];

      if (items && items.length > 0) {
        setArticles(male ? items.filter((a: ArticleItem) => !MALE_HIDE_CATS.has(a.category)) : items);
      } else {
        let filtered = FALLBACK_ARTICLES;
        if (male) filtered = filtered.filter((a) => !MALE_HIDE_CATS.has(a.category));
        if (selectedCat !== 'all') filtered = filtered.filter((a) => a.category === selectedCat);
        if (searchQuery.trim()) {
          filtered = filtered.filter(
            (a) => matchesTr(a.title, searchQuery) || matchesTr(a.subtitle, searchQuery),
          );
        }
        setArticles(filtered);
      }
      if (cats.length > 0) {
        setCategories(
          male ? cats.filter((c: { id: string }) => c.id === 'all' || !MALE_HIDE_CATS.has(c.id)) : cats,
        );
      }
    } catch {
      let filtered = FALLBACK_ARTICLES;
      if (male) filtered = filtered.filter((a) => !MALE_HIDE_CATS.has(a.category));
      if (selectedCat !== 'all') filtered = filtered.filter((a) => a.category === selectedCat);
      if (searchQuery.trim()) {
        filtered = filtered.filter(
          (a) => matchesTr(a.title, searchQuery) || matchesTr(a.subtitle, searchQuery),
        );
      }
      setArticles(filtered);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchArticles();
  }, [selectedCat, searchQuery, male]);

  useEffect(() => {
    if (!male) return;
    setCategories((prev) => prev.filter((c) => c.id === 'all' || !MALE_HIDE_CATS.has(c.id)));
    if (MALE_HIDE_CATS.has(selectedCat)) setSelectedCat('all');
  }, [male]);

  const toggleBookmark = (id: string) => {
    triggerHaptic('selection');
    toggleSavedArticle.mutate({ articleId: id, kind: 'article' });
  };

  const getCategoryColor = (cat: string) => {
    switch (cat) {
      case 'cycle':
        return colors.primary;
      case 'fertility':
        return colors.floTeal;
      case 'pregnancy':
        return Colors.pregnancy;
      case 'mood':
        return '#7D5BA6';
      case 'fitness':
        return '#4C8B72';
      default:
        return colors.primary;
    }
  };

  const getArticleImage = (article?: ArticleItem, index = 0) => {
    if (!article) return AppImages.artFertilityBloom;
    if (article.category === 'cycle') return AppImages.onboardCycle;
    if (article.category === 'pregnancy') return AppImages.onboardPregnancy;
    if (article.category === 'fertility') return AppImages.artFertilityBloom;
    if (article.category === 'fitness') return AppImages.artYogaFlow;
    if (article.category === 'mood') return AppImages.artMindfulCalm;
    if (article.category === 'wellness') return AppImages.artWellnessTea;
    const pool = [
      AppImages.onboardCycle,
      AppImages.artWellnessTea,
      AppImages.artMindfulCalm,
      AppImages.artFertilityBloom,
      AppImages.artYogaFlow,
    ];
    return pool[index % pool.length];
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <LivingThemeBackdrop subtle />

      {/* Header */}
      <RevealView delay={20} style={[styles.header, { paddingTop: insets.top + 12 }]}>
        <Text style={[styles.screenTitle, { color: colors.text }]}>Rehber</Text>
        <Text style={[styles.screenSubtitle, { color: colors.textSecondary }]}>
          Bedenin ve ruh halin için sakin, güvenilir okumalar
        </Text>

        {/* Search Bar */}
        <View style={[styles.searchBar, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Ionicons name="search" size={18} color={colors.textMuted} />
          <TextInput
            style={[styles.searchInput, { color: colors.text }]}
            placeholder="Makale, semptom veya konu ara..."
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

        {/* Category Pills */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.catScroll}
        >
          {categories.map((cat) => {
            const isActive = selectedCat === cat.id;
            return (
              <Pressable
                key={cat.id}
                onPress={() => {
                  triggerHaptic('selection');
                  setSelectedCat(cat.id);
                }}
                style={[
                  styles.catChip,
                  {
                    backgroundColor: isActive ? colors.primary : colors.card,
                    borderColor: isActive ? colors.primaryDark : colors.border,
                    borderBottomWidth: isActive ? 3 : 1,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.catChipText,
                    {
                      color: isActive ? '#FFFFFF' : colors.textSecondary,
                      fontFamily: isActive ? Fonts.sansBold : Fonts.sansMedium,
                    },
                  ]}
                >
                  {cat.name}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </RevealView>

      {/* Content */}
      <ScrollView contentContainerStyle={styles.contentScroll} showsVerticalScrollIndicator={false}>
        {/* Illustrated Quick Guides */}
        <View style={styles.quickResourceRow}>
          <SpringCard
            delay={60}
            style={[styles.quickResCard, { backgroundColor: colors.card, borderColor: colors.border }]}
            onPress={() => router.push('/articles/faq' as any)}
          >
            <Image source={AppImages.artWellnessTea} style={styles.quickResImg} resizeMode="cover" />
            <View style={{ flex: 1 }}>
              <Text style={[styles.quickResTitle, { color: colors.text }]}>Sık Sorulanlar</Text>
              <Text style={[styles.quickResSub, { color: colors.textMuted }]}>Hızlı yanıtlar</Text>
            </View>
            <Ionicons name="chevron-forward" size={16} color={colors.textMuted} />
          </SpringCard>

          <SpringCard
            delay={100}
            style={[styles.quickResCard, { backgroundColor: colors.card, borderColor: colors.border }]}
            onPress={() => router.push('/period/fertility-guide' as any)}
          >
            <Image source={AppImages.artFertilityBloom} style={styles.quickResImg} resizeMode="cover" />
            <View style={{ flex: 1 }}>
              <Text style={[styles.quickResTitle, { color: colors.text }]}>Doğurganlık</Text>
              <Text style={[styles.quickResSub, { color: colors.textMuted }]}>Evre rehberi</Text>
            </View>
            <Ionicons name="chevron-forward" size={16} color={colors.textMuted} />
          </SpringCard>
        </View>

        {loading ? (
          <View style={styles.loadingBox}>
            <ActivityIndicator size="large" color={colors.primary} />
            <Text style={[styles.loadingText, { color: colors.textMuted }]}>Makaleler hazırlanıyor...</Text>
          </View>
        ) : articles.length === 0 ? (
          <View style={styles.emptyBox}>
            <Text style={{ fontSize: 36, marginBottom: 8 }}>🌿</Text>
            <Text style={[styles.emptyTitle, { color: colors.text }]}>Sonuç Bulunamadı</Text>
            <Text style={[styles.emptySubtitle, { color: colors.textMuted }]}>
              Farklı bir kelime veya kategori deneyebilirsin.
            </Text>
          </View>
        ) : (
          <>
            {/* Featured Magazine Cover Card */}
            {articles[0] && (
              <SpringCard
                delay={120}
                style={[styles.featuredCard, { backgroundColor: colors.card, borderColor: colors.border }]}
                onPress={() => setActiveArticle(articles[0])}
              >
                <View style={styles.featuredCoverWrap}>
                  <Image
                    source={getArticleImage(articles[0], 0)}
                    style={styles.featuredCoverImg}
                    resizeMode="cover"
                  />
                  <LinearGradient
                    colors={['rgba(24,14,18,0.05)', 'rgba(24,14,18,0.62)']}
                    style={StyleSheet.absoluteFill}
                  />
                  <View style={styles.featuredOverlayTop}>
                    <View style={[styles.featuredPill, { backgroundColor: 'rgba(255,255,255,0.92)' }]}>
                      <Text
                        style={[
                          styles.featuredPillText,
                          { color: getCategoryColor(articles[0].category) },
                        ]}
                      >
                        {articles[0].categoryName}
                      </Text>
                    </View>
                    <Pressable
                      hitSlop={10}
                      onPress={() => toggleBookmark(articles[0].id)}
                      style={styles.featuredBookmarkBtn}
                    >
                      <Ionicons
                        name={bookmarked.has(articles[0].id) ? 'bookmark' : 'bookmark-outline'}
                        size={18}
                        color={bookmarked.has(articles[0].id) ? colors.primary : '#FFFFFF'}
                      />
                    </Pressable>
                  </View>
                  <View style={styles.featuredOverlayBottom}>
                    <Text style={styles.featuredCoverTitle} numberOfLines={2}>
                      {articles[0].title}
                    </Text>
                  </View>
                </View>

                <View style={styles.featuredBody}>
                  <Text style={[styles.featuredSubtitle, { color: colors.textSecondary }]} numberOfLines={2}>
                    {articles[0].subtitle}
                  </Text>
                  <View style={styles.featuredMetaRow}>
                    <Text style={[styles.authorName, { color: colors.text }]}>{articles[0].author}</Text>
                    <Text style={[styles.readTimeBadge, { color: colors.primary }]}>
                      {articles[0].readTime} okuma
                    </Text>
                  </View>
                </View>
              </SpringCard>
            )}

            {/* Editorial Article Cards with Hand-Painted Thumbnails */}
            <Text style={[styles.sectionHeading, { color: colors.text }]}>Senin İçin Seçtiklerimiz</Text>
            {articles.slice(1).map((item, idx) => (
              <SpringCard
                key={item.id}
                delay={Math.min(160 + idx * 45, 360)}
                style={[styles.articleCard, { backgroundColor: colors.card, borderColor: colors.border }]}
                onPress={() => setActiveArticle(item)}
              >
                <Image
                  source={getArticleImage(item, idx + 1)}
                  style={styles.articleThumb}
                  resizeMode="cover"
                />
                <View style={styles.articleCardBody}>
                  <View style={styles.articleTopRow}>
                    <Text style={[styles.articleCategory, { color: getCategoryColor(item.category) }]}>
                      {item.categoryName}
                    </Text>
                    <Text style={[styles.articleReadTime, { color: colors.textMuted }]}>
                      {item.readTime}
                    </Text>
                  </View>

                  <Text style={[styles.articleTitle, { color: colors.text }]} numberOfLines={2}>
                    {item.title}
                  </Text>
                  <Text style={[styles.articleSummary, { color: colors.textMuted }]} numberOfLines={2}>
                    {item.summary}
                  </Text>

                  <View style={styles.articleFooter}>
                    <Text style={[styles.articleAuthor, { color: colors.textSecondary }]} numberOfLines={1}>
                      {item.author}
                    </Text>
                    <Pressable hitSlop={10} onPress={() => toggleBookmark(item.id)}>
                      <Ionicons
                        name={bookmarked.has(item.id) ? 'bookmark' : 'bookmark-outline'}
                        size={17}
                        color={bookmarked.has(item.id) ? colors.primary : colors.textMuted}
                      />
                    </Pressable>
                  </View>
                </View>
              </SpringCard>
            ))}
          </>
        )}

        <View style={{ height: 112 }} />
      </ScrollView>

      {/* Silky Smooth Article Reader Bottom Sheet */}
      <SmoothModalSheet
        visible={Boolean(activeArticle)}
        onClose={() => setActiveArticle(null)}
        title={activeArticle?.categoryName}
        subtitle={activeArticle ? `${activeArticle.author} · ${activeArticle.readTime}` : undefined}
      >
        {activeArticle && (
          <ScrollView showsVerticalScrollIndicator={false} style={{ maxHeight: 500 }}>
            <Image
              source={getArticleImage(activeArticle, 0)}
              style={styles.readerHeroImg}
              resizeMode="cover"
            />
            <Text style={[styles.readerTitle, { color: colors.text }]}>{activeArticle.title}</Text>
            <Text style={[styles.readerSub, { color: colors.textSecondary }]}>
              {activeArticle.subtitle}
            </Text>
            <View style={{ gap: 12, marginTop: 14 }}>
              {(activeArticle.content ?? []).map((para, i) => (
                <Text key={i} style={[styles.readerPara, { color: colors.text }]}>
                  {para}
                </Text>
              ))}
            </View>
            {activeArticle.reviewedBy ? (
              <View style={[styles.reviewedBox, { backgroundColor: colors.accentLight }]}>
                <Ionicons name="shield-checkmark" size={16} color={colors.primary} />
                <Text style={[styles.reviewedText, { color: colors.primary }]}>
                  {activeArticle.reviewedBy}
                </Text>
              </View>
            ) : null}
            <View style={{ height: 24 }} />
          </ScrollView>
        )}
      </SmoothModalSheet>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { paddingHorizontal: 18, paddingBottom: 8 },
  screenTitle: { fontFamily: Fonts.serifSemiBold, fontSize: 28, letterSpacing: -0.3 },
  screenSubtitle: { fontFamily: Fonts.sansRegular, fontSize: 13.5, marginTop: 2, marginBottom: 14 },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 18,
    borderWidth: 1,
    paddingHorizontal: 14,
    height: 46,
    gap: 10,
    marginBottom: 12,
  },
  searchInput: { flex: 1, fontFamily: Fonts.sansRegular, fontSize: 14.5 },
  catScroll: { gap: 8, paddingBottom: 6 },
  catChip: {
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 16,
    borderWidth: 1,
  },
  catChipText: { fontSize: 13 },
  contentScroll: { paddingHorizontal: 18, paddingTop: 6 },
  quickResourceRow: { flexDirection: 'row', gap: 10, marginBottom: 16 },
  quickResCard: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 10,
    borderRadius: 20,
    borderWidth: 1,
  },
  quickResImg: { width: 42, height: 42, borderRadius: 13 },
  quickResTitle: { fontFamily: Fonts.sansBold, fontSize: 13 },
  quickResSub: { fontFamily: Fonts.sansRegular, fontSize: 11.5, marginTop: 1 },
  loadingBox: { alignItems: 'center', paddingVertical: 48, gap: 10 },
  loadingText: { fontFamily: Fonts.sansMedium, fontSize: 13.5 },
  emptyBox: { alignItems: 'center', paddingVertical: 48 },
  emptyTitle: { fontFamily: Fonts.serifSemiBold, fontSize: 19 },
  emptySubtitle: { fontFamily: Fonts.sansRegular, fontSize: 13.5, marginTop: 4 },
  featuredCard: {
    borderRadius: 26,
    borderWidth: 1,
    overflow: 'hidden',
    marginBottom: 20,
  },
  featuredCoverWrap: { height: 192, position: 'relative' },
  featuredCoverImg: { width: '100%', height: '100%' },
  featuredOverlayTop: {
    position: 'absolute',
    top: 14,
    left: 14,
    right: 14,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  featuredPill: { paddingHorizontal: 11, paddingVertical: 5, borderRadius: 999 },
  featuredPillText: { fontFamily: Fonts.sansBold, fontSize: 11 },
  featuredBookmarkBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'rgba(24,14,18,0.42)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  featuredOverlayBottom: {
    position: 'absolute',
    left: 16,
    right: 16,
    bottom: 14,
  },
  featuredCoverTitle: {
    fontFamily: Fonts.serifSemiBold,
    fontSize: 20,
    lineHeight: 26,
    color: '#FFFFFF',
  },
  featuredBody: { padding: 16 },
  featuredSubtitle: { fontFamily: Fonts.sansRegular, fontSize: 13.5, lineHeight: 20 },
  featuredMetaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 12,
  },
  authorName: { fontFamily: Fonts.sansSemiBold, fontSize: 12.5 },
  readTimeBadge: { fontFamily: Fonts.sansBold, fontSize: 12 },
  sectionHeading: {
    fontFamily: Fonts.serifSemiBold,
    fontSize: 20,
    marginBottom: 12,
  },
  articleCard: {
    flexDirection: 'row',
    borderRadius: 22,
    borderWidth: 1,
    padding: 11,
    marginBottom: 12,
    gap: 12,
  },
  articleThumb: {
    width: 88,
    height: 102,
    borderRadius: 16,
  },
  articleCardBody: { flex: 1, justifyContent: 'space-between' },
  articleTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  articleCategory: { fontFamily: Fonts.sansBold, fontSize: 11 },
  articleReadTime: { fontFamily: Fonts.sansMedium, fontSize: 11 },
  articleTitle: { fontFamily: Fonts.serifSemiBold, fontSize: 15.5, lineHeight: 21, marginTop: 3 },
  articleSummary: { fontFamily: Fonts.sansRegular, fontSize: 12, lineHeight: 17, marginTop: 3 },
  articleFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 6,
  },
  articleAuthor: { fontFamily: Fonts.sansMedium, fontSize: 11.5, flex: 1 },
  readerHeroImg: {
    width: '100%',
    height: 168,
    borderRadius: 20,
    marginBottom: 14,
  },
  readerTitle: { fontFamily: Fonts.serifSemiBold, fontSize: 22, lineHeight: 29 },
  readerSub: { fontFamily: Fonts.sansMedium, fontSize: 14, lineHeight: 20, marginTop: 6 },
  readerPara: { fontFamily: Fonts.sansRegular, fontSize: 15, lineHeight: 24 },
  reviewedBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    borderRadius: 14,
    marginTop: 18,
  },
  reviewedText: { fontFamily: Fonts.sansSemiBold, fontSize: 12.5, flex: 1 },
});
