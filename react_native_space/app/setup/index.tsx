import React, { useEffect, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useQueryClient } from '@tanstack/react-query';
import { useTheme } from '@/src/theme/useTheme';
import { Fonts } from '@/src/theme/typography';
import {
  useSettingsControllerGetSettings,
  useSettingsControllerUpdateModules,
  useUsersControllerUpdateProfile,
} from '@/src/api/generated/api';
import { useAuth } from '@/src/contexts/AuthContext';
import { BrandLogo } from '@/src/components/BrandLogo';
import { isMaleUser, userGender } from '@/src/utils/gender';
import { finishOnboarding } from '@/src/utils/onboarding';
import { EditorialScreen } from '@/src/components/ScreenShell';
import { RevealView, SpringButton, triggerHaptic } from '@/src/components/MotionKit';

const MODULES = [
  {
    id: 'pregnancy',
    label: 'Gebelik ve bebek takibi',
    tag: 'Hamileyim',
    desc: 'Hafta hafta gelişim, tekme ve kasılma sayaçları, hastane çantası ve aşı takvimi',
    icon: 'flower-outline' as const,
  },
  {
    id: 'period',
    label: 'Regl ve doğurganlık',
    tag: 'Döngü',
    desc: 'Döngü evreleri, semptom günlüğü, yumurtlama penceresi ve PMS rehberi',
    icon: 'water-outline' as const,
  },
  {
    id: 'relationship',
    label: 'İlişki ve ortak alan',
    tag: 'Birlikte',
    desc: 'Özel günler, küçük dokunuşlar, günün sorusu ve ikinize özel notlar',
    icon: 'heart-outline' as const,
  },
];

export default function ModuleSetupScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { user, refreshUser } = useAuth();
  const { data: settingsData } = useSettingsControllerGetSettings();
  const updateModulesMutation = useSettingsControllerUpdateModules();
  const updateProfile = useUsersControllerUpdateProfile();
  const male = isMaleUser(user);

  const [selected, setSelected] = useState<string[]>(male ? ['relationship'] : ['period']);
  const [noticeMessage, setNoticeMessage] = useState<string | null>(null);
  const [pickedGender, setPickedGender] = useState<string | null>(userGender(user));

  useEffect(() => {
    setPickedGender(userGender(user));
  }, [user?.gender]);

  useEffect(() => {
    if (male) {
      setSelected(['relationship']);
      return;
    }
    if (settingsData?.activeModules && settingsData.activeModules.length > 0) {
      setSelected(settingsData.activeModules);
    }
  }, [settingsData, male]);

  const toggleModule = (id: string) => {
    triggerHaptic('selection');
    setNoticeMessage(null);

    if (id === 'pregnancy') {
      if (selected.includes('pregnancy')) {
        setSelected((prev) => prev.filter((m) => m !== 'pregnancy'));
      } else {
        const filtered = selected.filter((m) => m !== 'period');
        setSelected([...filtered, 'pregnancy']);
        if (selected.includes('period')) {
          setNoticeMessage('Gebelik takibi seçildi; regl takibi geçici olarak kapatıldı.');
        }
      }
    } else if (id === 'period') {
      if (selected.includes('period')) {
        setSelected((prev) => prev.filter((m) => m !== 'period'));
      } else {
        const filtered = selected.filter((m) => m !== 'pregnancy');
        setSelected([...filtered, 'period']);
        if (selected.includes('pregnancy')) {
          setNoticeMessage('Regl takibi seçildi; gebelik takibi geçici olarak kapatıldı.');
        }
      }
    } else if (id === 'relationship') {
      setSelected((prev) =>
        prev.includes('relationship')
          ? prev.filter((m) => m !== 'relationship')
          : [...prev, 'relationship'],
      );
    }
  };

  const handleSave = async () => {
    if (!pickedGender) {
      Alert.alert('Cinsiyet gerekli', 'Modülleri açmadan önce cinsiyetinizi seçin.');
      return;
    }

    if (pickedGender !== user?.gender) {
      try {
        await updateProfile.mutateAsync({ data: { gender: pickedGender } as any });
        await refreshUser();
      } catch {
        Alert.alert('Hata', 'Cinsiyet kaydedilemedi.');
        return;
      }
    }

    const modules = pickedGender === 'male' ? ['relationship'] : selected;
    if (modules.length === 0) {
      Alert.alert('Uyarı', 'Devam etmek için en az bir özellik seçin.');
      return;
    }

    updateModulesMutation.mutate(
      { data: { activeModules: modules } },
      {
        onSuccess: async () => {
          await refreshUser();
          await queryClient.invalidateQueries({ queryKey: ['/api/settings'] });
          await queryClient.invalidateQueries({ queryKey: ['/api/dashboard'] });
          await queryClient.invalidateQueries({ queryKey: ['/api/auth/me'] });

          if (pickedGender === 'male') {
            if (user?.hasCompletedSetup) router.back();
            else {
              await finishOnboarding(refreshUser);
              router.replace('/tabs/home');
            }
            return;
          }

          if (user?.hasCompletedSetup) {
            const prevModules = settingsData?.activeModules ?? [];
            const added = modules.filter((m) => !prevModules.includes(m));
            if (added.includes('pregnancy')) router.push('/setup/pregnancy');
            else if (added.includes('period')) router.push('/setup/period');
            else router.back();
          } else if (modules.includes('pregnancy')) {
            router.push('/setup/pregnancy');
          } else if (modules.includes('period')) {
            router.push('/setup/period');
          } else {
            await finishOnboarding(refreshUser);
            router.replace('/tabs/home');
          }
        },
        onError: () => Alert.alert('Hata', 'Modüller kaydedilemedi. Lütfen tekrar deneyin.'),
      },
    );
  };

  const canSubmit = Boolean(pickedGender) && (pickedGender === 'male' || selected.length > 0);
  const visibleModules =
    pickedGender === 'male' ? MODULES.filter((m) => m.id === 'relationship') : MODULES;

  return (
    <EditorialScreen
      kicker="Adım 1 / 2"
      title="Size göre ayarlayalım"
      subtitle={
        userGender(user)
          ? 'Kullanmak istediğiniz bölümleri seçin; dilediğiniz zaman değiştirebilirsiniz.'
          : 'Hangi araçların açılacağını belirlemek için önce kendinizden söz edin.'
      }
      hideBack={!user?.hasCompletedSetup}
      rightAction={<BrandLogo size={38} />}
    >
      {!userGender(user) && (
        <RevealView delay={30} style={styles.genderSection}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>Cinsiyetiniz</Text>
          <Text style={[styles.sectionHint, { color: colors.textMuted }]}>
            Erkek profillerde döngü ve gebelik ekranları gizlenir, doğrudan partner alanı açılır.
          </Text>
          <View style={styles.genderRow}>
            {[
              { key: 'female', label: 'Kadın', icon: 'female-outline' as const },
              { key: 'male', label: 'Erkek', icon: 'male-outline' as const },
            ].map((g) => {
              const active = pickedGender === g.key;
              return (
                <Pressable
                  key={g.key}
                  onPress={() => {
                    triggerHaptic('selection');
                    setPickedGender(g.key);
                    if (g.key === 'male') setSelected(['relationship']);
                  }}
                  style={[
                    styles.genderChip,
                    {
                      borderColor: active ? colors.primary : colors.border,
                      backgroundColor: active ? colors.accentLight : colors.card,
                    },
                  ]}
                >
                  <Ionicons
                    name={g.icon}
                    size={18}
                    color={active ? colors.primary : colors.textMuted}
                  />
                  <Text
                    style={[
                      styles.genderChipText,
                      { color: active ? colors.primary : colors.text },
                    ]}
                  >
                    {g.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </RevealView>
      )}

      {pickedGender === 'male' ? (
        <RevealView delay={50}>
          <View
            style={[
              styles.noticeBanner,
              { backgroundColor: colors.card, borderColor: colors.border },
            ]}
          >
            <Ionicons name="information-circle-outline" size={20} color={colors.primary} />
            <Text style={[styles.noticeText, { color: colors.textSecondary }]}>
              Erkek profilde regl ve gebelik takibi gösterilmez. Doğrudan ilişki ve partner alanına yönlendirilirsiniz.
            </Text>
          </View>
        </RevealView>
      ) : noticeMessage ? (
        <RevealView delay={50}>
          <View
            style={[
              styles.noticeBanner,
              { backgroundColor: colors.accentLight, borderColor: colors.primary + '33' },
            ]}
          >
            <Ionicons name="information-circle-outline" size={20} color={colors.primary} />
            <Text style={[styles.noticeText, { color: colors.text }]}>{noticeMessage}</Text>
          </View>
        </RevealView>
      ) : null}

      <View style={styles.modules}>
        {visibleModules.map((m, idx) => {
          const isSelected = selected.includes(m.id);
          return (
            <RevealView key={m.id} delay={60 + idx * 45}>
              <Pressable
                style={[
                  styles.moduleCard,
                  {
                    backgroundColor: colors.card,
                    borderColor: isSelected ? colors.primary : colors.border,
                    borderWidth: isSelected ? 1.8 : 1,
                  },
                ]}
                onPress={() => toggleModule(m.id)}
              >
                <View
                  style={[
                    styles.moduleThumb,
                    {
                      backgroundColor: isSelected ? colors.primary : colors.accentLight,
                      alignItems: 'center',
                      justifyContent: 'center',
                    },
                  ]}
                >
                  <Ionicons
                    name={m.icon}
                    size={26}
                    color={isSelected ? '#FFFFFF' : colors.primary}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <View style={styles.titleRow}>
                    <Text style={[styles.moduleTitle, { color: colors.text }]} numberOfLines={1}>
                      {m.label}
                    </Text>
                  </View>
                  <Text style={[styles.moduleDesc, { color: colors.textSecondary }]}>
                    {m.desc}
                  </Text>
                  <View style={[styles.tagBadge, { backgroundColor: isSelected ? colors.accentLight : colors.inputBg }]}>
                    <Text style={[styles.tagBadgeText, { color: isSelected ? colors.primary : colors.textMuted }]}>
                      {m.tag}
                    </Text>
                  </View>
                </View>

                <View
                  style={[
                    styles.checkCircle,
                    {
                      backgroundColor: isSelected ? colors.primary : colors.inputBg,
                      borderColor: isSelected ? colors.primary : colors.border,
                    },
                  ]}
                >
                  {isSelected && <Ionicons name="checkmark" size={15} color="#FFFFFF" />}
                </View>
              </Pressable>
            </RevealView>
          );
        })}
      </View>

      <View style={[styles.infoCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <Ionicons name="leaf-outline" size={18} color={colors.floTeal} />
        <Text style={[styles.infoCardText, { color: colors.textSecondary }]}>
          Partner eşleşmesini daha sonra Partner sekmesinden de yapabilirsiniz. Gebelik ve regl takibi aynı anda açık tutulmaz.
        </Text>
      </View>

      <SpringButton
        title={user?.hasCompletedSetup ? 'Kaydet' : 'Devam et'}
        onPress={handleSave}
        loading={updateModulesMutation.isPending || updateProfile.isPending}
        disabled={!canSubmit || updateModulesMutation.isPending || updateProfile.isPending}
      />
    </EditorialScreen>
  );
}

const styles = StyleSheet.create({
  genderSection: { marginBottom: 18 },
  sectionTitle: { fontFamily: Fonts.serifSemiBold, fontSize: 18, marginBottom: 4 },
  sectionHint: { fontFamily: Fonts.sansRegular, fontSize: 12.5, lineHeight: 18, marginBottom: 10 },
  genderRow: { flexDirection: 'row', gap: 10 },
  genderChip: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 13,
    borderRadius: 16,
    borderWidth: 1.4,
  },
  genderChipText: { fontFamily: Fonts.sansBold, fontSize: 14 },
  noticeBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 13,
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 14,
  },
  noticeText: { flex: 1, fontFamily: Fonts.sansMedium, fontSize: 12.5, lineHeight: 18 },
  modules: { gap: 12, marginBottom: 16 },
  moduleCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 22,
    padding: 12,
    gap: 12,
  },
  moduleThumb: {
    width: 68,
    height: 82,
    borderRadius: 16,
  },
  titleRow: { marginBottom: 3 },
  moduleTitle: { fontFamily: Fonts.serifSemiBold, fontSize: 16 },
  moduleDesc: { fontFamily: Fonts.sansRegular, fontSize: 12.5, lineHeight: 17.5, marginBottom: 7 },
  tagBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 8,
  },
  tagBadgeText: { fontFamily: Fonts.sansBold, fontSize: 10.5 },
  checkCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 1.4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  infoCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 20,
  },
  infoCardText: { flex: 1, fontFamily: Fonts.sansRegular, fontSize: 12.5, lineHeight: 18 },
});
