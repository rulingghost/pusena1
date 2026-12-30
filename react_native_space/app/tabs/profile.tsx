import React, { useState } from 'react';
import { Alert, Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '@/src/theme/useTheme';
import { Fonts } from '@/src/theme/typography';
import { LIVING_THEME_LIST, type LivingThemeId } from '@/src/theme/livingThemes';
import { useAuth } from '@/src/contexts/AuthContext';
import { useAppTheme } from '@/src/contexts/ThemeContext';
import { resolveMediaUrl } from '@/src/utils/mediaUrl';
import { useSettingsControllerGetSettings } from '@/src/api/generated/api';
import { filterModulesForGender, genderLabelTr, isMaleUser } from '@/src/utils/gender';
import { LivingThemeBackdrop } from '@/src/components/LivingThemeBackdrop';
import {
  RevealView,
  SpringCard,
  ThemeTransitionEffect,
  triggerHaptic,
} from '@/src/components/MotionKit';

interface SectionItem {
  icon: keyof typeof Ionicons.glyphMap;
  tint: string;
  label: string;
  subtitle?: string;
  route?: string;
}

interface MenuSection {
  id: string;
  title: string;
  items: SectionItem[];
}

export default function ProfileScreen() {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const router = useRouter();
  const { user, logout } = useAuth();
  const { themeMode, setThemeMode, isDark, livingThemeId, setLivingTheme } = useAppTheme();
  const { data: settings } = useSettingsControllerGetSettings();
  const male = isMaleUser(user);
  const modules = filterModulesForGender(settings?.activeModules, user?.gender);

  const [fxTheme, setFxTheme] = useState<LivingThemeId | null>(null);
  const [fxKey, setFxKey] = useState(0);

  const sections: MenuSection[] = [
    {
      id: 'wellness',
      title: 'Özbakım atölyesi',
      items: [
        {
          icon: 'cloudy-outline',
          tint: colors.floTeal,
          label: 'Nefes seansı',
          subtitle: '4-7-8, kutu ve ritim nefesi',
          route: '/profile/breathing',
        },
        {
          icon: 'journal-outline',
          tint: colors.primary,
          label: 'Duygu ve şükür günlüğü',
          subtitle: 'Günlük kısa notlar',
          route: '/profile/mood-journal',
        },
        ...(!male
          ? [
              {
                icon: 'walk-outline' as const,
                tint: '#C4813D',
                label: 'Döngüye göre hareket',
                subtitle: 'Bugünkü evrene özel egzersizler',
                route: '/profile/cycle-fitness',
              },
              {
                icon: 'fitness-outline' as const,
                tint: '#8C647E',
                label: 'Pelvik taban (Kegel)',
                subtitle: 'Anatomi rehberi ve zamanlayıcı',
                route: '/profile/kegel',
              },
            ]
          : []),
        {
          icon: 'footsteps-outline',
          tint: '#4F7E94',
          label: 'Günlük aktivite',
          subtitle: 'Adım sayacı ve haftalık grafik',
          route: '/profile/activity',
        },
      ],
    },
    {
      id: 'tools',
      title: 'Takip araçları',
      items: [
        { icon: 'heart-outline', tint: colors.primary, label: 'Partner alanı', route: '/tabs/story' },
        ...(!male && (modules.includes('period') || modules.length === 0)
          ? [{ icon: 'calendar-outline' as const, tint: colors.primary, label: 'Döngü takvimi', route: '/period' }]
          : []),
        ...(!male && modules.includes('pregnancy')
          ? [{ icon: 'leaf-outline' as const, tint: colors.floTeal, label: 'Gebelik takibi', route: '/pregnancy' }]
          : []),
        ...(!male
          ? [
              {
                icon: 'analytics-outline' as const,
                tint: '#C4813D',
                label: 'Doğurganlık değerlendirmesi',
                route: '/profile/assessment',
              },
            ]
          : []),
        { icon: 'medkit-outline', tint: colors.floTeal, label: 'İlaç ve vitamin takibi', route: '/profile/medications' },
        { icon: 'alarm-outline', tint: '#B95A42', label: 'Hatırlatmalar', route: '/profile/reminders' },
        { icon: 'bookmark-outline', tint: colors.accent, label: 'Kaydedilenler', route: '/profile/saved' },
        {
          icon: 'chatbubble-ellipses-outline',
          tint: '#4F7E94',
          label: 'Sağlık rehberi asistanı',
          route: '/tabs/messages',
        },
        { icon: 'document-text-outline', tint: colors.textSecondary, label: 'PDF doktor raporu', route: '/profile/health-report' },
      ],
    },
    {
      id: 'settings',
      title: 'Hesap ve tercihler',
      items: [
        { icon: 'person-outline', tint: colors.primary, label: 'Profili düzenle', route: '/profile/edit' },
        { icon: 'grid-outline', tint: colors.floTeal, label: 'Aktif modüller', route: '/setup' },
        { icon: 'notifications-outline', tint: '#C4813D', label: 'Bildirim tercihleri', route: '/profile/notification-settings' },
        { icon: 'shield-checkmark-outline', tint: '#4E7A65', label: 'Gizlilik ve güvenlik', route: '/profile/privacy-settings' },
        { icon: 'globe-outline', tint: '#4F7E94', label: 'Dil seçimi', route: '/profile/language' },
        { icon: 'lock-closed-outline', tint: colors.textSecondary, label: 'Hesap ayarları', route: '/profile/account-settings' },
      ],
    },
  ];

  const handleSelectLivingTheme = (id: LivingThemeId) => {
    // Same theme tapped again: do nothing (no repetitive animation)
    if (id === livingThemeId) return;
    triggerHaptic('selection');
    setLivingTheme(id);
    setFxTheme(id);
    setFxKey((k) => k + 1);
  };

  const handleLogout = () => {
    triggerHaptic('medium');
    Alert.alert('Çıkış yap', 'Hesabından çıkış yapmak istediğine emin misin?', [
      { text: 'Vazgeç', style: 'cancel' },
      {
        text: 'Çıkış yap',
        style: 'destructive',
        onPress: async () => {
          await logout();
          router.replace('/auth/login');
        },
      },
    ]);
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <LivingThemeBackdrop />
      <ThemeTransitionEffect themeId={fxTheme} triggerKey={fxKey} />

      <ScrollView
        contentContainerStyle={[styles.scroll, { paddingTop: insets.top + 14 }]}
        showsVerticalScrollIndicator={false}
      >
        <RevealView delay={20}>
          <Text style={[styles.pageTitle, { color: colors.text }]} allowFontScaling={false}>
            Profil
          </Text>
        </RevealView>

        {/* User Identity Card */}
        <SpringCard
          delay={50}
          onPress={() => router.push('/profile/edit')}
          style={[styles.userCard, { backgroundColor: colors.cardElevated, borderColor: colors.border }]}
        >
          <View style={[styles.avatarBox, { backgroundColor: colors.accentLight, borderColor: colors.border }]}>
            {user?.avatarUrl ? (
              <Image source={{ uri: resolveMediaUrl(user.avatarUrl) }} style={styles.avatarImg} />
            ) : (
              <Text style={[styles.avatarLetter, { color: colors.primary }]}>
                {user?.name ? user.name[0].toLocaleUpperCase('tr-TR') : 'P'}
              </Text>
            )}
          </View>
          <View style={{ flex: 1, marginLeft: 14 }}>
            <Text
              style={[styles.userName, { color: colors.text }]}
              numberOfLines={2}
              adjustsFontSizeToFit
              minimumFontScale={0.82}
            >
              {user?.name || 'Pusena kullanıcısı'}
            </Text>
            <Text
              style={[styles.userEmail, { color: colors.textMuted }]}
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.82}
            >
              {user?.email}
            </Text>
            <View style={[styles.genderPill, { backgroundColor: colors.inputBg }]}>
              <Ionicons
                name={male ? 'male-outline' : 'female-outline'}
                size={11}
                color={colors.textSecondary}
              />
              <Text style={[styles.genderPillText, { color: colors.textSecondary }]}>
                {genderLabelTr(user?.gender)}
              </Text>
            </View>
          </View>
          <View style={[styles.editBtn, { backgroundColor: colors.inputBg, borderColor: colors.border }]}>
            <Ionicons name="pencil-outline" size={16} color={colors.primary} />
          </View>
        </SpringCard>

        {/* Painted 9:16 Living Themes Gallery */}
        <RevealView delay={85} style={styles.sectionWrap}>
          <View style={styles.themeHeadingRow}>
            <Text style={[styles.sectionTitle, { color: colors.textMuted, marginBottom: 0 }]}>
              Canlı temalar
            </Text>
            <Text style={[styles.themeHint, { color: colors.primary }]}>
              {isDark ? 'Koyu atmosfer' : 'Açık atmosfer'}
            </Text>
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.themeGallery}
          >
            {LIVING_THEME_LIST.map((theme) => {
              const active = livingThemeId === theme.id;
              const palette = isDark ? theme.dark : theme.light;
              return (
                <Pressable
                  key={theme.id}
                  onPress={() => handleSelectLivingTheme(theme.id)}
                  style={[
                    styles.themeGalleryCard,
                    {
                      backgroundColor: palette.cardElevated,
                      borderColor: active ? palette.primary : palette.border,
                      borderWidth: active ? 2 : 1,
                    },
                  ]}
                >
                  <View style={[styles.themeGalleryPreview, { backgroundColor: palette.background }]}>
                    {theme.id === 'moonlight' && !isDark ? (
                      <LinearGradient
                        colors={['#E6ECFA', '#F2EFF9', '#DCE5F8']}
                        style={StyleSheet.absoluteFill}
                      />
                    ) : (
                      <Image
                        source={theme.backgroundImage}
                        style={[
                          StyleSheet.absoluteFill,
                          { opacity: isDark ? (theme.id === 'moonlight' ? 0.92 : 0.34) : 0.94 },
                        ]}
                        resizeMode="cover"
                      />
                    )}
                    <LinearGradient
                      colors={[
                        isDark ? 'rgba(10,12,20,0.08)' : 'rgba(255,255,255,0.04)',
                        isDark ? 'rgba(10,12,20,0.52)' : 'rgba(20,16,24,0.22)',
                      ]}
                      style={StyleSheet.absoluteFill}
                    />
                    <View style={[styles.themeBadgeCircle, { backgroundColor: palette.cardElevated }]}>
                      <Ionicons name={theme.iconName} size={17} color={palette.primary} />
                    </View>
                    {active && (
                      <View style={[styles.themeCheck, { backgroundColor: palette.primary }]}>
                        <Ionicons name="checkmark" size={12} color="#FFFFFF" />
                      </View>
                    )}
                  </View>
                  <View style={styles.themeGalleryBody}>
                    <Text style={[styles.themeGalleryName, { color: palette.text }]} numberOfLines={1}>
                      {theme.name}
                    </Text>
                    <Text style={[styles.themeGallerySub, { color: palette.textSecondary }]} numberOfLines={2}>
                      {theme.tagline}
                    </Text>
                  </View>
                </Pressable>
              );
            })}
          </ScrollView>
        </RevealView>

        {/* Appearance Mode (iOS / HyperOS segmented glass control) */}
        <RevealView delay={115} style={styles.sectionWrap}>
          <Text style={[styles.sectionTitle, { color: colors.textMuted }]}>Görünüm modu</Text>
          <View style={[styles.themeCard, { backgroundColor: colors.cardElevated, borderColor: colors.border }]}>
            <View style={[styles.themeSegment, { backgroundColor: colors.inputBg }]}>
              {[
                { mode: 'light', label: 'Açık', icon: 'sunny-outline' as const },
                { mode: 'dark', label: 'Koyu', icon: 'moon-outline' as const },
                { mode: 'system', label: 'Sistem', icon: 'phone-portrait-outline' as const },
              ].map((t) => {
                const active = themeMode === t.mode;
                return (
                  <Pressable
                    key={t.mode}
                    style={[
                      styles.themeBtn,
                      active && {
                        backgroundColor: colors.cardElevated,
                        borderColor: colors.border,
                        borderWidth: 1,
                      },
                    ]}
                    onPress={() => {
                      if (themeMode === t.mode) return;
                      triggerHaptic('selection');
                      setThemeMode(t.mode as any);
                    }}
                  >
                    <Ionicons
                      name={t.icon}
                      size={14}
                      color={active ? colors.primary : colors.textMuted}
                    />
                    <Text
                      style={[
                        styles.themeBtnText,
                        { color: active ? colors.text : colors.textSecondary },
                        active && { fontFamily: Fonts.sansBold },
                      ]}
                    >
                      {t.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        </RevealView>

        {sections.map((section, sIdx) => (
          <RevealView key={section.id} delay={140 + sIdx * 35} style={styles.sectionWrap}>
            <Text style={[styles.sectionTitle, { color: colors.textMuted }]}>{section.title}</Text>
            <View style={[styles.menuCard, { backgroundColor: colors.cardElevated, borderColor: colors.border }]}>
              {section.items.map((item, idx) => (
                <Pressable
                  key={item.label}
                  style={({ pressed }) => [
                    styles.menuRow,
                    idx < section.items.length - 1 && {
                      borderBottomWidth: StyleSheet.hairlineWidth,
                      borderBottomColor: colors.border,
                    },
                    pressed && { opacity: 0.72, transform: [{ scale: 0.992 }] },
                  ]}
                  onPress={() => {
                    triggerHaptic('light');
                    item.route && router.push(item.route as any);
                  }}
                >
                  <View style={[styles.menuIconWrap, { backgroundColor: item.tint + (isDark ? '24' : '16') }]}>
                    <Ionicons name={item.icon} size={18} color={item.tint} />
                  </View>
                  <View style={{ flex: 1, marginLeft: 12 }}>
                    <Text style={[styles.menuLabel, { color: colors.text }]}>{item.label}</Text>
                    {item.subtitle ? (
                      <Text style={[styles.menuSub, { color: colors.textMuted }]}>{item.subtitle}</Text>
                    ) : null}
                  </View>
                  <Ionicons name="chevron-forward" size={16} color={colors.textMuted} />
                </Pressable>
              ))}
            </View>
          </RevealView>
        ))}

        <RevealView delay={240}>
          <Pressable
            style={({ pressed }) => [
              styles.logoutBtn,
              {
                backgroundColor: colors.cardElevated,
                borderColor: colors.danger + '38',
                opacity: pressed ? 0.78 : 1,
              },
            ]}
            onPress={handleLogout}
          >
            <Ionicons name="log-out-outline" size={18} color={colors.danger} />
            <Text style={[styles.logoutText, { color: colors.danger }]}>Çıkış yap</Text>
          </Pressable>
        </RevealView>

        <View style={{ height: 112 }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: { paddingHorizontal: 18, paddingBottom: 40 },
  pageTitle: {
    fontFamily: Fonts.serifSemiBold,
    fontSize: 28,
    letterSpacing: -0.2,
    marginBottom: 16,
    includeFontPadding: false,
  },
  userCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 15,
    borderRadius: 22,
    borderWidth: 1,
    marginBottom: 20,
  },
  avatarBox: {
    width: 56,
    height: 56,
    borderRadius: 28,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  avatarImg: { width: 56, height: 56 },
  avatarLetter: { fontFamily: Fonts.serifSemiBold, fontSize: 22 },
  userName: { fontFamily: Fonts.serifSemiBold, fontSize: 19, includeFontPadding: false },
  userEmail: { fontFamily: Fonts.sansRegular, fontSize: 12.5, marginTop: 2 },
  genderPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    alignSelf: 'flex-start',
    marginTop: 6,
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 9,
  },
  genderPillText: { fontFamily: Fonts.sansSemiBold, fontSize: 11 },
  editBtn: {
    width: 38,
    height: 38,
    borderRadius: 13,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionWrap: { marginBottom: 20 },
  themeHeadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
    paddingHorizontal: 4,
  },
  themeHint: { fontFamily: Fonts.sansSemiBold, fontSize: 11.5 },
  themeGallery: { gap: 11, paddingVertical: 2, paddingRight: 8 },
  themeGalleryCard: { width: 138, borderRadius: 19, overflow: 'hidden' },
  themeGalleryPreview: {
    height: 112,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  themeBadgeCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  themeCheck: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  themeGalleryBody: { padding: 10 },
  themeGalleryName: { fontFamily: Fonts.sansBold, fontSize: 13 },
  themeGallerySub: { fontFamily: Fonts.sansRegular, fontSize: 11, lineHeight: 15, marginTop: 2 },
  sectionTitle: {
    fontFamily: Fonts.sansBold,
    fontSize: 11,
    letterSpacing: 0.9,
    textTransform: 'uppercase',
    marginBottom: 8,
    paddingLeft: 4,
  },
  menuCard: { borderRadius: 22, borderWidth: 1, overflow: 'hidden' },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 13,
  },
  menuIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuLabel: { fontFamily: Fonts.sansSemiBold, fontSize: 14.5 },
  menuSub: { fontFamily: Fonts.sansRegular, fontSize: 12, marginTop: 1 },
  themeCard: { borderRadius: 18, borderWidth: 1, padding: 5 },
  themeSegment: { flexDirection: 'row', borderRadius: 13, padding: 3, gap: 4 },
  themeBtn: {
    flex: 1,
    height: 38,
    borderRadius: 10,
    flexDirection: 'row',
    gap: 5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  themeBtnText: { fontFamily: Fonts.sansMedium, fontSize: 13 },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    height: 50,
    borderRadius: 16,
    borderWidth: 1,
    marginTop: 4,
  },
  logoutText: { fontFamily: Fonts.sansBold, fontSize: 14.5 },
});
