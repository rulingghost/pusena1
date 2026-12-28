import React, { useState } from 'react';
import { Alert, Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '@/src/theme/useTheme';
import { Colors } from '@/src/theme/colors';
import { Fonts } from '@/src/theme/typography';
import { LIVING_THEME_LIST, type LivingThemeId } from '@/src/theme/livingThemes';
import { useAuth } from '@/src/contexts/AuthContext';
import { useAppTheme } from '@/src/contexts/ThemeContext';
import { resolveMediaUrl } from '@/src/utils/mediaUrl';
import { useSettingsControllerGetSettings } from '@/src/api/generated/api';
import { isMaleUser } from '@/src/utils/gender';
import { LivingThemeBackdrop } from '@/src/components/LivingThemeBackdrop';
import { CelebrationBurst, RevealView, SpringCard, triggerHaptic } from '@/src/components/MotionKit';

interface SectionItem {
  icon: keyof typeof Ionicons.glyphMap;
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
  const modules = settings?.activeModules ?? [];
  const [celebrateKey, setCelebrateKey] = useState(0);

  const sections: MenuSection[] = [
    {
      id: 'use',
      title: 'ARAÇLAR',
      items: [
        { icon: 'heart-outline', label: 'Partner alanı', route: '/tabs/story' },
        ...(!male && modules.includes('period')
          ? [{ icon: 'calendar-outline' as const, label: 'Döngü takvimi', route: '/period' }]
          : []),
        ...(!male && modules.includes('pregnancy')
          ? [{ icon: 'leaf-outline' as const, label: 'Gebelik takibi', route: '/pregnancy' }]
          : []),
        { icon: 'sparkles-outline', label: 'Sağlık asistanı', route: '/tabs/messages' },
        { icon: 'document-text-outline', label: 'PDF sağlık özeti', route: '/profile/health-report' },
      ],
    },
    {
      id: 'settings',
      title: 'HESAP VE TERCİHLER',
      items: [
        { icon: 'person-outline', label: 'Profili düzenle', route: '/profile/edit' },
        { icon: 'grid-outline', label: 'Aktif modüller', route: '/setup' },
        { icon: 'notifications-outline', label: 'Bildirimler', route: '/profile/notification-settings' },
        { icon: 'shield-checkmark-outline', label: 'Gizlilik', route: '/profile/privacy-settings' },
        { icon: 'globe-outline', label: 'Dil', route: '/profile/language' },
        { icon: 'lock-closed-outline', label: 'Hesap ayarları', route: '/profile/account-settings' },
      ],
    },
  ];

  const handleSelectLivingTheme = (id: LivingThemeId) => {
    setLivingTheme(id);
    setCelebrateKey((k) => k + 1);
  };

  const handleLogout = () => {
    triggerHaptic('medium');
    Alert.alert('Çıkış yap', 'Hesabınızdan çıkış yapmak istediğinize emin misiniz?', [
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
      <CelebrationBurst triggerKey={celebrateKey} />

      <ScrollView
        contentContainerStyle={[styles.scroll, { paddingTop: insets.top + 14 }]}
        showsVerticalScrollIndicator={false}
      >
        <RevealView delay={20}>
          <Text style={[styles.pageTitle, { color: colors.text }]}>Profil</Text>
        </RevealView>

        {/* User Identity Card */}
        <SpringCard
          delay={60}
          onPress={() => router.push('/profile/edit')}
          style={[styles.userCard, { backgroundColor: colors.card, borderColor: colors.border }]}
        >
          <View style={[styles.avatarBox, { backgroundColor: colors.accentLight, borderColor: colors.border }]}>
            {user?.avatarUrl ? (
              <Image source={{ uri: resolveMediaUrl(user.avatarUrl) }} style={styles.avatarImg} />
            ) : (
              <Text style={[styles.avatarLetter, { color: colors.primary }]}>
                {user?.name ? user.name[0].toUpperCase() : 'P'}
              </Text>
            )}
          </View>
          <View style={{ flex: 1, marginLeft: 14 }}>
            <Text style={[styles.userName, { color: colors.text }]}>{user?.name || 'Pusena kullanıcısı'}</Text>
            <Text style={[styles.userEmail, { color: colors.textMuted }]} numberOfLines={1}>
              {user?.email}
            </Text>
          </View>
          <View style={[styles.editBtn, { backgroundColor: colors.inputBg, borderColor: colors.border }]}>
            <Ionicons name="pencil-outline" size={16} color={colors.primary} />
          </View>
        </SpringCard>

        {/* Xiaomi-Style Living Animated Themes Gallery */}
        <RevealView delay={100} style={styles.sectionWrap}>
          <View style={styles.themeHeadingRow}>
            <Text style={[styles.sectionTitle, { color: colors.textMuted, marginBottom: 0 }]}>
              CANLI TEMALAR
            </Text>
            <Text style={[styles.themeHint, { color: colors.primary }]}>Hareketli arka plan</Text>
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.themeGallery}
          >
            {LIVING_THEME_LIST.map((theme) => {
              const active = livingThemeId === theme.id;
              return (
                <Pressable
                  key={theme.id}
                  onPress={() => handleSelectLivingTheme(theme.id)}
                  style={[
                    styles.themeGalleryCard,
                    {
                      backgroundColor: colors.card,
                      borderColor: active ? theme.primary : colors.border,
                      borderWidth: active ? 2.2 : 1,
                    },
                  ]}
                >
                  <LinearGradient
                    colors={theme.previewGradient}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={styles.themeGalleryPreview}
                  >
                    <Text style={{ fontSize: 28 }}>{theme.badge}</Text>
                    {active && (
                      <View style={[styles.themeCheck, { backgroundColor: theme.primary }]}>
                        <Ionicons name="checkmark" size={12} color="#FFFFFF" />
                      </View>
                    )}
                  </LinearGradient>
                  <View style={styles.themeGalleryBody}>
                    <Text style={[styles.themeGalleryName, { color: colors.text }]} numberOfLines={1}>
                      {theme.name}
                    </Text>
                    <Text style={[styles.themeGallerySub, { color: colors.textMuted }]} numberOfLines={2}>
                      {theme.tagline}
                    </Text>
                  </View>
                </Pressable>
              );
            })}
          </ScrollView>
        </RevealView>

        {/* Light/Dark Mode Selector */}
        <RevealView delay={140} style={styles.sectionWrap}>
          <Text style={[styles.sectionTitle, { color: colors.textMuted }]}>IŞIK MODU</Text>
          <View style={[styles.themeCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <View style={[styles.themeSegment, { backgroundColor: colors.inputBg }]}>
              {[
                { mode: 'light', label: 'Açık' },
                { mode: 'dark', label: 'Koyu' },
                { mode: 'system', label: 'Sistem' },
              ].map((t) => {
                const active = themeMode === t.mode;
                return (
                  <Pressable
                    key={t.mode}
                    style={[
                      styles.themeBtn,
                      active && {
                        backgroundColor: colors.card,
                        borderColor: colors.border,
                        borderWidth: 1,
                      },
                    ]}
                    onPress={() => {
                      triggerHaptic('selection');
                      setThemeMode(t.mode as any);
                    }}
                  >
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
          <RevealView key={section.id} delay={170 + sIdx * 45} style={styles.sectionWrap}>
            <Text style={[styles.sectionTitle, { color: colors.textMuted }]}>{section.title}</Text>
            <View style={[styles.menuCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
              {section.items.map((item, idx) => (
                <Pressable
                  key={item.label}
                  style={({ pressed }) => [
                    styles.menuRow,
                    idx < section.items.length - 1 && {
                      borderBottomWidth: 1,
                      borderBottomColor: colors.border,
                    },
                    pressed && { opacity: 0.72, transform: [{ scale: 0.99 }] },
                  ]}
                  onPress={() => {
                    triggerHaptic('light');
                    item.route && router.push(item.route as any);
                  }}
                >
                  <View style={[styles.menuIconWrap, { backgroundColor: colors.accentLight }]}>
                    <Ionicons name={item.icon} size={18} color={colors.primary} />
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

        <RevealView delay={250}>
          <Pressable
            style={({ pressed }) => [
              styles.logoutBtn,
              {
                backgroundColor: colors.card,
                borderColor: isDark ? Colors.danger + '38' : Colors.danger + '30',
                opacity: pressed ? 0.78 : 1,
              },
            ]}
            onPress={handleLogout}
          >
            <Ionicons name="log-out-outline" size={18} color={Colors.danger} />
            <Text style={[styles.logoutText, { color: Colors.danger }]}>Çıkış yap</Text>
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
    letterSpacing: -0.3,
    marginBottom: 16,
  },
  userCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 24,
    borderWidth: 1,
    marginBottom: 22,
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
  userName: { fontFamily: Fonts.serifSemiBold, fontSize: 19 },
  userEmail: { fontFamily: Fonts.sansRegular, fontSize: 12.5, marginTop: 2 },
  editBtn: {
    width: 38,
    height: 38,
    borderRadius: 14,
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
  themeHint: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 11.5,
  },
  themeGallery: {
    gap: 12,
    paddingVertical: 2,
    paddingRight: 8,
  },
  themeGalleryCard: {
    width: 146,
    borderRadius: 22,
    overflow: 'hidden',
  },
  themeGalleryPreview: {
    height: 76,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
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
  themeGalleryBody: {
    padding: 11,
  },
  themeGalleryName: {
    fontFamily: Fonts.sansBold,
    fontSize: 13.5,
  },
  themeGallerySub: {
    fontFamily: Fonts.sansRegular,
    fontSize: 11,
    lineHeight: 15,
    marginTop: 3,
  },
  sectionTitle: {
    fontFamily: Fonts.sansBold,
    fontSize: 11,
    letterSpacing: 1.1,
    marginBottom: 9,
    paddingLeft: 4,
  },
  menuCard: {
    borderRadius: 24,
    borderWidth: 1,
    overflow: 'hidden',
  },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 15,
    paddingVertical: 14,
  },
  menuIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuLabel: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 14.5,
  },
  menuSub: {
    fontFamily: Fonts.sansRegular,
    fontSize: 12,
    marginTop: 2,
  },
  themeCard: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 6,
  },
  themeSegment: {
    flexDirection: 'row',
    borderRadius: 15,
    padding: 4,
    gap: 4,
  },
  themeBtn: {
    flex: 1,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  themeBtnText: {
    fontFamily: Fonts.sansMedium,
    fontSize: 13.5,
  },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    height: 52,
    borderRadius: 18,
    borderWidth: 1,
    marginTop: 4,
  },
  logoutText: {
    fontFamily: Fonts.sansBold,
    fontSize: 14.5,
  },
});
