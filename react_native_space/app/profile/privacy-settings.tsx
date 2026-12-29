import React, { useEffect, useState } from 'react';
import { Alert, Platform, Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as WebBrowser from 'expo-web-browser';
import * as Linking from 'expo-linking';
import { useTheme } from '@/src/theme/useTheme';
import { Fonts } from '@/src/theme/typography';
import { useSettingsControllerGetSettings } from '@/src/api/generated/api';
import { usePatchPrivacySettings } from '@/src/api/bloomClient';
import { LoadingScreen } from '@/src/components/LoadingScreen';
import { getApiBase } from '@/src/api/apiBase';
import { EditorialScreen, EditorialSectionHeader } from '@/src/components/ScreenShell';
import { RevealView, triggerHaptic } from '@/src/components/MotionKit';

export default function PrivacySettingsScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const { data: settings, isLoading } = useSettingsControllerGetSettings();
  const updateMutation = usePatchPrivacySettings();

  const [profilePublic, setProfilePublic] = useState(true);
  const [showCommunityPosts, setShowCommunityPosts] = useState(true);
  const [allowFollow, setAllowFollow] = useState(true);

  useEffect(() => {
    if (settings?.privacy) {
      const p = settings.privacy as Record<string, any>;
      setProfilePublic(p.profilePublic ?? true);
      setShowCommunityPosts(p.showCommunityPosts ?? true);
      setAllowFollow(p.allowFollow !== false);
    }
  }, [settings]);

  const handleToggle = (key: 'profilePublic' | 'showCommunityPosts' | 'allowFollow', val: boolean) => {
    triggerHaptic('light');
    const prev = { profilePublic, showCommunityPosts, allowFollow };
    if (key === 'profilePublic') setProfilePublic(val);
    if (key === 'showCommunityPosts') setShowCommunityPosts(val);
    if (key === 'allowFollow') setAllowFollow(val);

    updateMutation.mutate(
      { [key]: val },
      {
        onError: () => {
          setProfilePublic(prev.profilePublic);
          setShowCommunityPosts(prev.showCommunityPosts);
          setAllowFollow(prev.allowFollow);
          Alert.alert('Kaydedilemedi', 'Gizlilik ayarı sunucuya yazılamadı.');
        },
      },
    );
  };

  const openUrl = async (path: string) => {
    const fullUrl = `${getApiBase()}${path}`;
    try {
      await WebBrowser.openBrowserAsync(fullUrl);
    } catch {
      await Linking.openURL(fullUrl).catch(() => {
        Alert.alert('Hata', 'Web sayfası açılamadı.');
      });
    }
  };

  if (isLoading) return <LoadingScreen />;

  return (
    <EditorialScreen
      kicker="Veri kontrolü"
      title="Gizlilik ve güvenlik"
      subtitle="Profil görünürlüğü ve yasal belgeler"
    >
      <RevealView delay={25}>
        <View style={[styles.infoCard, { backgroundColor: colors.cardElevated, borderColor: colors.primary + '32' }]}>
          <View style={[styles.shieldWrap, { backgroundColor: colors.primary + '18' }]}>
            <Ionicons name="shield-checkmark-outline" size={20} color={colors.primary} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.infoCardTitle, { color: colors.text }]}>Sağlık verisi koruması</Text>
            <Text style={[styles.infoCardDesc, { color: colors.textSecondary }]}>
              Döngü, gebelik ve konum verileriniz şifrelenir; üçüncü taraf reklam ağlarıyla paylaşılmaz.
            </Text>
          </View>
        </View>
      </RevealView>

      <RevealView delay={60}>
        <EditorialSectionHeader title="Görünürlük tercihleri" />
        <Text style={[styles.intro, { color: colors.textMuted }]}>
          Bu ayarlar sunucuda saklanır. Kapalıyken diğer kullanıcılar ilgili içeriği göremez veya sizi takip edemez.
        </Text>

        <View style={[styles.row, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={{ flex: 1, paddingRight: 12 }}>
            <Text style={[styles.rowLabel, { color: colors.text }]}>Herkese açık profil</Text>
            <Text style={[styles.rowHint, { color: colors.textMuted }]}>
              Kapalıysa biyografiniz ve gönderileriniz yalnızca takipçilerinize görünür.
            </Text>
          </View>
          <Switch
            value={profilePublic}
            onValueChange={(v) => handleToggle('profilePublic', v)}
            trackColor={{ false: colors.border, true: colors.primary }}
            thumbColor={Platform.OS === 'android' ? '#FFFFFF' : undefined}
          />
        </View>

        <View style={[styles.row, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={{ flex: 1, paddingRight: 12 }}>
            <Text style={[styles.rowLabel, { color: colors.text }]}>Topluluk paylaşımları</Text>
            <Text style={[styles.rowHint, { color: colors.textMuted }]}>
              Kapalıysa gönderileriniz genel akışta listelenmez.
            </Text>
          </View>
          <Switch
            value={showCommunityPosts}
            onValueChange={(v) => handleToggle('showCommunityPosts', v)}
            trackColor={{ false: colors.border, true: colors.primary }}
            thumbColor={Platform.OS === 'android' ? '#FFFFFF' : undefined}
          />
        </View>

        <View style={[styles.row, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={{ flex: 1, paddingRight: 12 }}>
            <Text style={[styles.rowLabel, { color: colors.text }]}>Takip edilmeye izin ver</Text>
            <Text style={[styles.rowHint, { color: colors.textMuted }]}>
              Kapalıysa yeni takipçi istekleri engellenir; mevcut takipçiler kalır.
            </Text>
          </View>
          <Switch
            value={allowFollow}
            onValueChange={(v) => handleToggle('allowFollow', v)}
            trackColor={{ false: colors.border, true: colors.primary }}
            thumbColor={Platform.OS === 'android' ? '#FFFFFF' : undefined}
          />
        </View>
      </RevealView>

      <RevealView delay={100} style={styles.legalSection}>
        <EditorialSectionHeader title="Yasal ve sözleşmeler" />

        <Pressable
          style={[styles.linkCard, { backgroundColor: colors.cardElevated, borderColor: colors.border }]}
          onPress={() => void openUrl('/privacy')}
        >
          <View style={styles.linkLeft}>
            <View style={[styles.iconCircle, { backgroundColor: colors.primary + '16' }]}>
              <Ionicons name="document-text-outline" size={20} color={colors.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.linkTitle, { color: colors.text }]}>Gizlilik politikası ve KVKK</Text>
              <Text style={[styles.linkSubtitle, { color: colors.textMuted }]}>
                Veri işleme, saklama ve haklarınızı tarayıcıda inceleyin
              </Text>
            </View>
          </View>
          <Ionicons name="open-outline" size={18} color={colors.textMuted} />
        </Pressable>

        <Pressable
          style={[styles.linkCard, { backgroundColor: colors.cardElevated, borderColor: colors.border }]}
          onPress={() => void openUrl('/delete-account')}
        >
          <View style={styles.linkLeft}>
            <View style={[styles.iconCircle, { backgroundColor: colors.danger + '16' }]}>
              <Ionicons name="trash-outline" size={20} color={colors.danger} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.linkTitle, { color: colors.text }]}>Web üzerinden hesap silme</Text>
              <Text style={[styles.linkSubtitle, { color: colors.textMuted }]}>
                Uygulama dışından hesap ve verileri kalıcı silme formu
              </Text>
            </View>
          </View>
          <Ionicons name="open-outline" size={18} color={colors.textMuted} />
        </Pressable>

        <Pressable
          style={[styles.linkCard, { backgroundColor: colors.cardElevated, borderColor: colors.border }]}
          onPress={() => router.push('/profile/account-settings')}
        >
          <View style={styles.linkLeft}>
            <View style={[styles.iconCircle, { backgroundColor: colors.background }]}>
              <Ionicons name="settings-outline" size={20} color={colors.text} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.linkTitle, { color: colors.text }]}>Uygulama içi hesap yönetimi</Text>
              <Text style={[styles.linkSubtitle, { color: colors.textMuted }]}>
                Şifre değiştirme veya anında hesap kapatma
              </Text>
            </View>
          </View>
          <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
        </Pressable>

        <Text style={[styles.contactText, { color: colors.textMuted }]}>
          Veri sorumlusu iletişim: destek@pusena.app
        </Text>
      </RevealView>
    </EditorialScreen>
  );
}

const styles = StyleSheet.create({
  infoCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    padding: 15,
    borderRadius: 18,
    borderWidth: 1,
    marginBottom: 18,
  },
  shieldWrap: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  infoCardTitle: {
    fontSize: 14,
    fontFamily: Fonts.sansBold,
    marginBottom: 3,
  },
  infoCardDesc: {
    fontSize: 12.5,
    fontFamily: Fonts.sansRegular,
    lineHeight: 18,
  },
  intro: {
    fontSize: 12.5,
    fontFamily: Fonts.sansRegular,
    lineHeight: 18,
    marginBottom: 10,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 15,
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 8,
  },
  rowLabel: {
    fontSize: 14.5,
    fontFamily: Fonts.sansSemiBold,
    marginBottom: 2,
  },
  rowHint: {
    fontSize: 12,
    fontFamily: Fonts.sansRegular,
    lineHeight: 17,
  },
  legalSection: {
    marginTop: 14,
  },
  linkCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 10,
  },
  linkLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
    paddingRight: 8,
  },
  iconCircle: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  linkTitle: {
    fontSize: 14,
    fontFamily: Fonts.sansSemiBold,
    marginBottom: 2,
  },
  linkSubtitle: {
    fontSize: 12,
    fontFamily: Fonts.sansRegular,
    lineHeight: 16,
  },
  contactText: {
    fontSize: 12,
    fontFamily: Fonts.sansRegular,
    textAlign: 'center',
    marginTop: 10,
  },
});
