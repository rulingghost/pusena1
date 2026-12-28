import React, { useState, useRef } from 'react';
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  Dimensions,
  FlatList,
  type NativeSyntheticEvent,
  type NativeScrollEvent,
} from 'react-native';
import { useRouter, Redirect } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Path, G, Line } from 'react-native-svg';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useTheme } from '@/src/theme/useTheme';
import { Fonts } from '@/src/theme/typography';
import { useLanguage } from '@/src/contexts/LanguageContext';
import { useAuth } from '@/src/contexts/AuthContext';
import { BrandLogo } from '@/src/components/BrandLogo';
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
  softBgLight: string;
  softBgDark: string;
}

const SLIDES: SlideItem[] = [
  {
    id: 'period',
    kicker: 'DÖNGÜ TAKİBİ',
    kickerEn: 'CYCLE TRACKING',
    title: 'Bedeninin ritmini sade ve net izle',
    titleEn: 'Follow your body’s rhythm with clarity',
    desc: 'Regl günlerini, yumurtlama penceresini ve günlük belirtilerini karmaşadan uzak, sakin bir takvimde takip et.',
    descEn: 'Track periods, fertile windows, and daily symptoms in a calm, distraction-free calendar.',
    accent: '#C25569',
    softBgLight: '#F4E8EA',
    softBgDark: '#261A1D',
  },
  {
    id: 'pregnancy',
    kicker: 'GEBELİK VE SAĞLIK',
    kickerEn: 'PREGNANCY & CARE',
    title: 'Her haftaya güvenle eşlik et',
    titleEn: 'Guided week by week',
    desc: 'Haftalık gelişim notları, tekme ve kasılma sayaçları, semptom geçmişi ve doktor randevusu için tek tıkla sağlık özeti.',
    descEn: 'Weekly milestones, kick and contraction timers, symptom history, and one-tap PDF health summaries for visits.',
    accent: '#C4813D',
    softBgLight: '#F5ECE2',
    softBgDark: '#261F18',
  },
  {
    id: 'partner',
    kicker: 'ORTAK ALAN VE GİZLİLİK',
    kickerEn: 'PARTNER & PRIVACY',
    title: 'İstersen paylaş, kontrol hep sende kalsın',
    titleEn: 'Share on your terms, stay in control',
    desc: 'Özel eşleşme koduyla partnerinle döngü özetini ve özel günleri paylaş. Sağlık verilerin her zaman senin kontrolünde.',
    descEn: 'Pair with a private code to share cycle summaries and milestones while keeping full privacy over your data.',
    accent: '#4A8B7A',
    softBgLight: '#E8F0ED',
    softBgDark: '#192421',
  },
];

function EditorialIllustration({
  kind,
  accent,
  isDark,
}: {
  kind: SlideItem['id'];
  accent: string;
  isDark: boolean;
}) {
  const strokeMuted = isDark ? 'rgba(245,239,239,0.16)' : 'rgba(35,26,29,0.12)';
  const strokeSoft = isDark ? 'rgba(245,239,239,0.32)' : 'rgba(35,26,29,0.22)';
  const sage = '#4A8B7A';
  const warmClay = '#DF9AA6';

  if (kind === 'period') {
    return (
      <Svg width={220} height={220} viewBox="0 0 220 220">
        <Circle cx="110" cy="110" r="84" stroke={strokeMuted} strokeWidth="1.5" fill="none" />
        <Circle cx="110" cy="110" r="64" stroke={strokeMuted} strokeWidth="10" fill="none" />
        {/* Menstrual arc */}
        <Path
          d="M 110 46 A 64 64 0 0 1 169 84"
          stroke={accent}
          strokeWidth="10"
          strokeLinecap="round"
          fill="none"
        />
        {/* Fertile window arc */}
        <Path
          d="M 162 148 A 64 64 0 0 1 92 171"
          stroke={sage}
          strokeWidth="10"
          strokeLinecap="round"
          fill="none"
        />
        {/* Subtle day markers */}
        <Circle cx="110" cy="46" r="5" fill={accent} />
        <Circle cx="128" cy="171" r="5" fill={sage} />
        {/* Center crescent + droplet motif */}
        <Path
          d="M 103 86 C 91 92 86 108 93 121 C 99 132 113 136 125 130 C 113 130 103 121 101 109 C 99 99 101 92 103 86 Z"
          fill={accent}
        />
        <Path
          d="M 118 93 C 118 93 129 105 129 113 C 129 119 124 124 118 124 C 112 124 108 119 108 113 C 108 105 118 93 118 93 Z"
          fill={warmClay}
          opacity={0.9}
        />
      </Svg>
    );
  }

  if (kind === 'pregnancy') {
    return (
      <Svg width={220} height={220} viewBox="0 0 220 220">
        <Circle cx="110" cy="110" r="82" stroke={strokeMuted} strokeWidth="1.5" fill="none" />
        <Circle cx="110" cy="110" r="58" stroke={accent} strokeWidth="2" strokeDasharray="4 7" fill="none" opacity={0.55} />
        <Circle cx="110" cy="110" r="38" fill={accent} opacity={0.14} />
        {/* Organic botanical sprout / nurture curve */}
        <Path
          d="M 110 142 C 110 116 110 92 110 74"
          stroke={accent}
          strokeWidth="2.5"
          strokeLinecap="round"
        />
        <Path
          d="M 110 114 C 92 112 80 99 82 82 C 98 82 110 94 110 114 Z"
          fill={accent}
          opacity={0.85}
        />
        <Path
          d="M 110 104 C 126 101 138 89 136 74 C 121 75 111 86 110 104 Z"
          fill={sage}
          opacity={0.8}
        />
        <Circle cx="110" cy="148" r="3.5" fill={strokeSoft} />
        <Line x1="88" y1="148" x2="132" y2="148" stroke={strokeMuted} strokeWidth="1.5" strokeLinecap="round" />
      </Svg>
    );
  }

  return (
    <Svg width={220} height={220} viewBox="0 0 220 220">
      <G>
        <Circle cx="86" cy="110" r="54" stroke="#C25569" strokeWidth="2.5" fill="#C25569" fillOpacity={0.08} />
        <Circle cx="134" cy="110" r="54" stroke={accent} strokeWidth="2.5" fill={accent} fillOpacity={0.08} />
        <Circle cx="110" cy="110" r="8" fill={accent} />
        <Circle cx="86" cy="56" r="4" fill="#C25569" />
        <Circle cx="134" cy="164" r="4" fill={accent} />
      </G>
    </Svg>
  );
}

export default function OnboardingScreen() {
  const insets = useSafeAreaInsets();
  const { colors, isDark } = useTheme();
  const { language } = useLanguage();
  const { isAuthenticated, user } = useAuth();
  const router = useRouter();

  const [currentIndex, setCurrentIndex] = useState(0);
  const flatListRef = useRef<FlatList<SlideItem>>(null);

  if (isAuthenticated) {
    return <Redirect href={getPostAuthRoute(user)} />;
  }

  const isEn = language === 'en';
  const isLastSlide = currentIndex === SLIDES.length - 1;

  const handleFinish = async () => {
    try {
      await AsyncStorage.setItem(ONBOARDING_SEEN_KEY, 'true');
    } catch {}
    router.replace('/auth/login');
  };

  const handleNext = () => {
    if (isLastSlide) {
      handleFinish();
    } else {
      const nextIndex = currentIndex + 1;
      flatListRef.current?.scrollToIndex({ index: nextIndex, animated: true });
      setCurrentIndex(nextIndex);
    }
  };

  const onMomentumScrollEnd = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const offsetX = event.nativeEvent.contentOffset.x;
    const index = Math.round(offsetX / SCREEN_WIDTH);
    if (index >= 0 && index < SLIDES.length && index !== currentIndex) {
      setCurrentIndex(index);
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Top Bar */}
      <View style={[styles.topBar, { paddingTop: Math.max(insets.top + 10, 22) }]}>
        <View style={styles.brandRow}>
          <BrandLogo size={28} />
          <Text style={[styles.brandName, { color: colors.text }]}>Pusena</Text>
        </View>

        {!isLastSlide ? (
          <Pressable
            onPress={handleFinish}
            hitSlop={12}
            style={({ pressed }) => [{ opacity: pressed ? 0.55 : 1 }]}
            accessibilityRole="button"
            accessibilityLabel={isEn ? 'Skip' : 'Atla'}
          >
            <Text style={[styles.skipText, { color: colors.textSecondary }]}>
              {isEn ? 'Skip' : 'Atla'}
            </Text>
          </Pressable>
        ) : (
          <View style={{ width: 40 }} />
        )}
      </View>

      {/* Slides */}
      <FlatList
        ref={flatListRef}
        data={SLIDES}
        keyExtractor={(item) => item.id}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        bounces={false}
        onMomentumScrollEnd={onMomentumScrollEnd}
        renderItem={({ item }) => (
          <View style={[styles.slide, { width: SCREEN_WIDTH }]}>
            <View
              style={[
                styles.artFrame,
                {
                  backgroundColor: isDark ? item.softBgDark : item.softBgLight,
                  borderColor: colors.border,
                },
              ]}
            >
              <EditorialIllustration kind={item.id} accent={item.accent} isDark={isDark} />
            </View>

            <View style={styles.copyBlock}>
              <Text style={[styles.kicker, { color: item.accent }]}>
                {isEn ? item.kickerEn : item.kicker}
              </Text>
              <Text style={[styles.title, { color: colors.text }]}>
                {isEn ? item.titleEn : item.title}
              </Text>
              <Text style={[styles.desc, { color: colors.textSecondary }]}>
                {isEn ? item.descEn : item.desc}
              </Text>
            </View>
          </View>
        )}
      />

      {/* Footer */}
      <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom + 18, 28) }]}>
        <View style={styles.dotsRow}>
          {SLIDES.map((s, idx) => {
            const active = idx === currentIndex;
            return (
              <View
                key={s.id}
                style={[
                  styles.dot,
                  {
                    width: active ? 24 : 7,
                    backgroundColor: active ? colors.primary : colors.border,
                  },
                ]}
              />
            );
          })}
        </View>

        <Pressable
          style={({ pressed }) => [
            styles.ctaBtn,
            { backgroundColor: colors.primary, opacity: pressed ? 0.9 : 1 },
          ]}
          onPress={handleNext}
        >
          <Text style={styles.ctaText}>
            {isLastSlide
              ? isEn
                ? 'Get Started'
                : 'Başla'
              : isEn
                ? 'Continue'
                : 'Devam Et'}
          </Text>
        </Pressable>
      </View>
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
    paddingBottom: 12,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  brandName: {
    fontFamily: Fonts.serifSemiBold,
    fontSize: 20,
    letterSpacing: 0.2,
  },
  skipText: {
    fontFamily: Fonts.sansMedium,
    fontSize: 14,
  },
  slide: {
    flex: 1,
    paddingHorizontal: 24,
    justifyContent: 'center',
  },
  artFrame: {
    height: 272,
    borderRadius: 28,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 34,
  },
  copyBlock: {
    paddingHorizontal: 4,
  },
  kicker: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 11,
    letterSpacing: 1.4,
    marginBottom: 10,
  },
  title: {
    fontFamily: Fonts.serifSemiBold,
    fontSize: 29,
    lineHeight: 37,
    letterSpacing: -0.3,
    marginBottom: 14,
  },
  desc: {
    fontFamily: Fonts.sansRegular,
    fontSize: 15,
    lineHeight: 23,
  },
  footer: {
    paddingHorizontal: 24,
    paddingTop: 12,
    gap: 20,
  },
  dotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  dot: {
    height: 7,
    borderRadius: 4,
  },
  ctaBtn: {
    height: 54,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ctaText: {
    fontFamily: Fonts.sansSemiBold,
    color: '#FFFFFF',
    fontSize: 15.5,
    letterSpacing: 0.2,
  },
});
