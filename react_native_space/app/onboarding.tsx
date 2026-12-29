import React, { useState, useRef } from 'react';
import {
  Animated,
  Dimensions,
  FlatList,
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
  type ImageSourcePropType,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';
import { useRouter, Redirect } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useTheme } from '@/src/theme/useTheme';
import { Fonts } from '@/src/theme/typography';
import { AppImages } from '@/src/theme/images';
import { useLanguage } from '@/src/contexts/LanguageContext';
import { useAuth } from '@/src/contexts/AuthContext';
import { BrandLogo } from '@/src/components/BrandLogo';
import { LivingThemeBackdrop } from '@/src/components/LivingThemeBackdrop';
import { FloatingArt, RevealView, SpringButton, triggerHaptic } from '@/src/components/MotionKit';
import { getPostAuthRoute } from '@/src/utils/routing';

export const ONBOARDING_SEEN_KEY = '@pusena_intro_seen_v1';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

interface SlideItem {
  id: 'period' | 'pregnancy' | 'partner';
  kicker: string;
  kickerEn: string;
  title: string;
  titleEn: string;
  desc: string;
  descEn: string;
  accent: string;
  image: ImageSourcePropType;
}

const SLIDES: SlideItem[] = [
  {
    id: 'period',
    kicker: 'DÖNGÜ RİTMİN',
    kickerEn: 'YOUR RHYTHM',
    title: 'Bedeninin sesini yumuşak ve net dinle',
    titleEn: 'Listen to your body with warmth and clarity',
    desc: 'Regl günlerini, yumurtlama dönemini ve günlük hislerini sana özel hareketli temalar eşliğinde huzurla takip et.',
    descEn: 'Track periods, fertile windows, and daily feelings inside a calm, living sanctuary tailored to you.',
    accent: '#C84B68',
    image: AppImages.onboardCycle,
  },
  {
    id: 'pregnancy',
    kicker: 'GEBELİK & ÖZBAKIM',
    kickerEn: 'PREGNANCY & CARE',
    title: 'Her haftaya sevgi ve güvenle eşlik et',
    titleEn: 'Guided gently week by week',
    desc: 'Haftalık gelişim notları, tekme ve kasılma sayaçları, uzman rehberleri ve doktor randevusu için tek tıkla sağlık özeti.',
    descEn: 'Weekly milestones, kick and contraction timers, expert guides, and one-tap health summaries for doctor visits.',
    accent: '#C4813D',
    image: AppImages.onboardPregnancy,
  },
  {
    id: 'partner',
    kicker: 'ORTAK ALAN & GİZLİLİK',
    kickerEn: 'TOGETHER & PRIVATE',
    title: 'İstersen paylaş, kontrol hep sende kalsın',
    titleEn: 'Share on your terms, stay in control',
    desc: 'Özel eşleşme koduyla partnerinle döngü özetini, tatlı notları ve özel günleri paylaş. Verilerin her zaman güvende.',
    descEn: 'Pair with a private code to share cycle summaries, sweet notes, and special dates while keeping full privacy.',
    accent: '#468B7A',
    image: AppImages.onboardPartner,
  },
];

export default function OnboardingScreen() {
  const insets = useSafeAreaInsets();
  const { colors, isDark } = useTheme();
  const { language } = useLanguage();
  const { isAuthenticated, user } = useAuth();
  const router = useRouter();

  const [currentIndex, setCurrentIndex] = useState(0);
  const flatListRef = useRef<FlatList<SlideItem>>(null);
  const scrollX = useRef(new Animated.Value(0)).current;

  if (isAuthenticated) {
    return <Redirect href={getPostAuthRoute(user)} />;
  }

  const isEn = language === 'en';
  const isLastSlide = currentIndex === SLIDES.length - 1;

  const handleFinish = async () => {
    triggerHaptic('success');
    try {
      await AsyncStorage.setItem(ONBOARDING_SEEN_KEY, 'true');
    } catch {}
    router.replace('/auth/login');
  };

  const handleNext = () => {
    if (isLastSlide) {
      handleFinish();
    } else {
      triggerHaptic('light');
      const nextIndex = currentIndex + 1;
      flatListRef.current?.scrollToIndex({ index: nextIndex, animated: true });
      setCurrentIndex(nextIndex);
    }
  };

  const onMomentumScrollEnd = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const offsetX = event.nativeEvent.contentOffset.x;
    const index = Math.round(offsetX / SCREEN_WIDTH);
    if (index >= 0 && index < SLIDES.length && index !== currentIndex) {
      triggerHaptic('selection');
      setCurrentIndex(index);
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <LivingThemeBackdrop />

      {/* Top Bar */}
      <RevealView delay={40} style={[styles.topBar, { paddingTop: Math.max(insets.top + 12, 24) }]}>
        <View style={styles.brandRow}>
          <BrandLogo size={32} />
          <Text style={[styles.brandName, { color: colors.text }]}>Pusena</Text>
        </View>

        {!isLastSlide ? (
          <Pressable
            onPress={handleFinish}
            hitSlop={12}
            style={({ pressed }) => [
              styles.skipPill,
              {
                backgroundColor: colors.card,
                borderColor: colors.border,
                opacity: pressed ? 0.65 : 1,
              },
            ]}
          >
            <Text style={[styles.skipText, { color: colors.textSecondary }]}>
              {isEn ? 'Skip' : 'Atla'}
            </Text>
          </Pressable>
        ) : (
          <View style={{ width: 52 }} />
        )}
      </RevealView>

      {/* Parallax Illustrated Slides */}
      <Animated.FlatList
        ref={flatListRef as any}
        data={SLIDES}
        keyExtractor={(item) => item.id}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        bounces={false}
        scrollEventThrottle={16}
        onScroll={Animated.event([{ nativeEvent: { contentOffset: { x: scrollX } } }], {
          useNativeDriver: false,
        })}
        onMomentumScrollEnd={onMomentumScrollEnd}
        renderItem={({ item, index }) => {
          const inputRange = [
            (index - 1) * SCREEN_WIDTH,
            index * SCREEN_WIDTH,
            (index + 1) * SCREEN_WIDTH,
          ];
          const artScale = scrollX.interpolate({
            inputRange,
            outputRange: [0.88, 1, 0.88],
            extrapolate: 'clamp',
          });
          const artOpacity = scrollX.interpolate({
            inputRange,
            outputRange: [0.55, 1, 0.55],
            extrapolate: 'clamp',
          });

          return (
            <View style={[styles.slide, { width: SCREEN_WIDTH }]}>
              <Animated.View
                style={[
                  styles.artOuter,
                  {
                    opacity: artOpacity,
                    transform: [{ scale: artScale }],
                  },
                ]}
              >
                <FloatingArt amplitude={5} duration={3600}>
                  <View
                    style={[
                      styles.artFrame,
                      {
                        backgroundColor: colors.card,
                        borderColor: colors.border,
                        shadowColor: isDark ? '#000' : item.accent,
                      },
                    ]}
                  >
                    <Image source={item.image} style={styles.artImage} resizeMode="cover" />
                    <LinearGradient
                      colors={['transparent', isDark ? 'rgba(20,16,28,0.45)' : 'rgba(255,250,248,0.18)']}
                      style={styles.artSheen}
                    />
                  </View>
                </FloatingArt>
              </Animated.View>

              <View style={styles.copyBlock}>
                <View style={[styles.kickerPill, { backgroundColor: item.accent + '1A' }]}>
                  <Text style={[styles.kicker, { color: item.accent }]}>
                    {isEn ? item.kickerEn : item.kicker}
                  </Text>
                </View>
                <Text style={[styles.title, { color: colors.text }]}>
                  {isEn ? item.titleEn : item.title}
                </Text>
                <Text style={[styles.desc, { color: colors.textSecondary }]}>
                  {isEn ? item.descEn : item.desc}
                </Text>
              </View>
            </View>
          );
        }}
      />

      {/* Footer with animated pill indicators & tactile 3D CTA */}
      <RevealView delay={140} style={[styles.footer, { paddingBottom: Math.max(insets.bottom + 20, 30) }]}>
        <View style={styles.dotsRow}>
          {SLIDES.map((s, idx) => {
            const dotWidth = scrollX.interpolate({
              inputRange: [
                (idx - 1) * SCREEN_WIDTH,
                idx * SCREEN_WIDTH,
                (idx + 1) * SCREEN_WIDTH,
              ],
              outputRange: [8, 28, 8],
              extrapolate: 'clamp',
            });
            const dotOpacity = scrollX.interpolate({
              inputRange: [
                (idx - 1) * SCREEN_WIDTH,
                idx * SCREEN_WIDTH,
                (idx + 1) * SCREEN_WIDTH,
              ],
              outputRange: [0.32, 1, 0.32],
              extrapolate: 'clamp',
            });
            return (
              <Animated.View
                key={s.id}
                style={[
                  styles.dot,
                  {
                    width: dotWidth,
                    opacity: dotOpacity,
                    backgroundColor: colors.primary,
                  },
                ]}
              />
            );
          })}
        </View>

        <SpringButton
          title={
            isLastSlide
              ? isEn
                ? 'Get Started'
                : 'Başlayalım'
              : isEn
                ? 'Continue'
                : 'Devam Et'
          }
          icon={isLastSlide ? 'checkmark-outline' : 'arrow-forward'}
          onPress={handleNext}
          haptic={isLastSlide ? 'success' : 'light'}
        />
      </RevealView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 24,
    paddingBottom: 8,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  brandName: {
    fontFamily: Fonts.serifSemiBold,
    fontSize: 21,
    letterSpacing: 0.2,
  },
  skipPill: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
  },
  skipText: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 13,
  },
  slide: {
    flex: 1,
    paddingHorizontal: 24,
    justifyContent: 'center',
  },
  artOuter: {
    marginBottom: 28,
  },
  artFrame: {
    height: 276,
    borderRadius: 30,
    borderWidth: 1.5,
    overflow: 'hidden',
    shadowOpacity: 0.14,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 10 },
    elevation: 7,
  },
  artImage: {
    width: '100%',
    height: '100%',
  },
  artSheen: {
    ...StyleSheet.absoluteFillObject,
  },
  copyBlock: {
    paddingHorizontal: 4,
  },
  kickerPill: {
    alignSelf: 'flex-start',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
    marginBottom: 12,
  },
  kicker: {
    fontFamily: Fonts.sansBold,
    fontSize: 11,
    letterSpacing: 1.2,
  },
  title: {
    fontFamily: Fonts.serifSemiBold,
    fontSize: 28,
    lineHeight: 36,
    letterSpacing: -0.3,
    marginBottom: 12,
  },
  desc: {
    fontFamily: Fonts.sansRegular,
    fontSize: 15,
    lineHeight: 23,
  },
  footer: {
    paddingHorizontal: 24,
    paddingTop: 10,
    gap: 18,
  },
  dotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  dot: {
    height: 8,
    borderRadius: 4,
  },
});
