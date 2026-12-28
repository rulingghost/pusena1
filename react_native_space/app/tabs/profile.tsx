import React from 'react';
import { View, Text, ScrollView, Pressable, StyleSheet, Alert, Image } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/src/theme/useTheme';
import { Colors } from '@/src/theme/colors';
import { Fonts } from '@/src/theme/typography';
import { useAuth } from '@/src/contexts/AuthContext';
import { useAppTheme } from '@/src/contexts/ThemeContext';
import { resolveMediaUrl } from '@/src/utils/mediaUrl';
import { useSettingsControllerGetSettings } from '@/src/api/generated/api';
import { isMaleUser } from '@/src/utils/gender';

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
  const { themeMode, setThemeMode, isDark } = useAppTheme();
  const { data: settings } = useSettingsControllerGetSettings();
  const male = isMaleUser(user);
  const modules = settings?.activeModules ?? [];

  const sections: MenuSection[] = [
    {
      id: 'use',
      title: 'ARAÇLAR',
      items: [
        { icon: 'people-outline', label: 'Partner alanı', route: '/tabs/story' },
        ...(!male && modules.includes('period')
          ? [{ icon: 'calendar-outline' as const, label: 'Döngü takvimi', route: '/period' }]
          : []),
        ...(!male && modules.includes('pregnancy')
          ? [{ icon: 'leaf-outline' as const, label: 'Gebelik takibi', route: '/pregnancy' }]
          : []),
        { icon: 'chatbubble-outline', label: 'Sağlık asistanı', route: '/tabs/messages' },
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

  const handleLogout = () => {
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
      <ScrollView
        contentContainerStyle={[styles.scroll, { paddingTop: insets.top + 14 }]}
        showsVerticalScrollIndicator={false}
      >
        <Text style={[styles.pageTitle, { color: colors.text }]}>Profil</Text>

        {/* User Identity Card */}
        <View style={[styles.userCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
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
          <Pressable
            style={[styles.editBtn, { backgroundColor: colors.inputBg, borderColor: colors.border }]}
            onPress={() => router.push('/profile/edit')}
          >
            <Ionicons name="pencil-outline" size={16} color={colors.text} />
          </Pressable>
        </View>

        {sections.map((section) => (
          <View key={section.id} style={styles.sectionWrap}>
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
                    pressed && { opacity: 0.7 },
                  ]}
                  onPress={() => item.route && router.push(item.route as any)}
                >
                  <View style={[styles.menuIconWrap, { backgroundColor: colors.inputBg }]}>
                    <Ionicons name={item.icon} size={18} color={colors.text} />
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
          </View>
        ))}

        {/* Theme Appearance Card */}
        <View style={styles.sectionWrap}>
          <Text style={[styles.sectionTitle, { color: colors.textMuted }]}>GÖRÜNÜM</Text>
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
                    onPress={() => setThemeMode(t.mode as any)}
                  >
                    <Text
                      style={[
                        styles.themeBtnText,
                        { color: active ? colors.text : colors.textSecondary },
                        active && { fontFamily: Fonts.sansSemiBold },
                      ]}
                    >
                      {t.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        </View>

        <Pressable
          style={({ pressed }) => [
            styles.logoutBtn,
            {
              backgroundColor: colors.card,
              borderColor: isDark ? Colors.danger + '38' : Colors.danger + '30',
              opacity: pressed ? 0.75 : 1,
            },
          ]}
          onPress={handleLogout}
        >
          <Ionicons name="log-out-outline" size={18} color={Colors.danger} />
          <Text style={[styles.logoutText, { color: Colors.danger }]}>Çıkış yap</Text>
        </Pressable>

        <View style={{ height: 40 }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: { paddingHorizontal: 20, paddingBottom: 40 },
  pageTitle: {
    fontFamily: Fonts.serifSemiBold,
    fontSize: 26,
    letterSpacing: -0.2,
    marginBottom: 16,
  },
  userCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 20,
    borderWidth: 1,
    marginBottom: 22,
  },
  avatarBox: {
    width: 52,
    height: 52,
    borderRadius: 26,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  avatarImg: { width: 52, height: 52 },
  avatarLetter: { fontFamily: Fonts.serifSemiBold, fontSize: 22 },
  userName: { fontFamily: Fonts.serifSemiBold, fontSize: 18 },
  userEmail: { fontFamily: Fonts.sansRegular, fontSize: 12.5, marginTop: 2 },
  editBtn: {
    width: 36,
    height: 36,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionWrap: { marginBottom: 20 },
  sectionTitle: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 11,
    letterSpacing: 1.2,
    marginBottom: 8,
    marginLeft: 4,
  },
  menuCard: { borderRadius: 18, borderWidth: 1, overflow: 'hidden' },
  menuRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 13, paddingHorizontal: 14 },
  menuIconWrap: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuLabel: { fontFamily: Fonts.sansMedium, fontSize: 14.5 },
  menuSub: { fontFamily: Fonts.sansRegular, fontSize: 11.5, marginTop: 2 },
  themeCard: { padding: 8, borderRadius: 16, borderWidth: 1 },
  themeSegment: { flexDirection: 'row', borderRadius: 12, padding: 3, gap: 4 },
  themeBtn: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 9,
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
    borderRadius: 15,
    borderWidth: 1,
    marginTop: 4,
  },
  logoutText: { fontFamily: Fonts.sansSemiBold, fontSize: 14.5 },
});
