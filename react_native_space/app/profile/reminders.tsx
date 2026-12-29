import React, { useEffect, useState } from 'react';
import { Alert, Platform, Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/src/theme/useTheme';
import { Fonts } from '@/src/theme/typography';
import { useSettingsControllerGetSettings } from '@/src/api/generated/api';
import { usePatchNotificationSettings } from '@/src/api/bloomClient';
import { ALARM_OFFSETS, ensureNotificationPermission } from '@/src/notifications/bloomAlerts';
import { useBloomAlertSync } from '@/src/notifications/useBloomAlertSync';
import { EditorialScreen, EditorialSectionHeader } from '@/src/components/ScreenShell';
import { RevealView, SpringButton, triggerHaptic } from '@/src/components/MotionKit';

const OFFSET_LABELS: Record<number, string> = {
  7: '1 hafta önce',
  3: '3 gün önce',
  1: '1 gün önce',
};

export default function UnifiedRemindersScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const { data: settings } = useSettingsControllerGetSettings();
  const patch = usePatchNotificationSettings();
  useBloomAlertSync(true);

  const n = (settings?.notifications || {}) as Record<string, any>;
  const [offsets, setOffsets] = useState<number[]>([7, 3, 1]);

  useEffect(() => {
    if (Array.isArray(n.reminderOffsets) && n.reminderOffsets.length) {
      setOffsets(n.reminderOffsets.filter((x: number) => x !== 30));
    }
  }, [settings]);

  const enabled = {
    med: n.medicationReminder !== false,
    countdown: n.countdownReminder !== false,
    period: !!n.periodReminder,
    special: !!n.specialDateReminder,
    pregnancy: !!n.pregnancyWeekly,
  };

  const setFlag = (key: string, val: boolean) => {
    triggerHaptic('light');
    patch.mutate({ [key]: val }, { onError: () => Alert.alert('Hata', 'Ayar kaydedilemedi.') });
  };

  const toggleOffset = (day: number) => {
    triggerHaptic('light');
    const next = offsets.includes(day)
      ? offsets.filter((x) => x !== day)
      : [...offsets, day].sort((a, b) => b - a);
    setOffsets(next);
    patch.mutate({ reminderOffsets: next }, { onError: () => Alert.alert('Hata', 'Alarm süreleri kaydedilemedi.') });
  };

  const rows: {
    key: string;
    title: string;
    hint: string;
    on: boolean;
    color: string;
    icon: keyof typeof Ionicons.glyphMap;
  }[] = [
    {
      key: 'medicationReminder',
      title: 'İlaç ve vitamin saati',
      hint: 'Seçtiğiniz saatlerde günlük',
      on: enabled.med,
      color: colors.floTeal,
      icon: 'medkit-outline',
    },
    {
      key: 'countdownReminder',
      title: 'Kalan gün hatırlatması',
      hint: OFFSET_LABELS[offsets[0]] ? 'Seçili sürelerde doğum ve regl' : 'Yukarıdan süre seçin',
      on: enabled.countdown,
      color: colors.primary,
      icon: 'hourglass-outline',
    },
    {
      key: 'periodReminder',
      title: 'Regl tahmini',
      hint: 'Kalan gün bildirimine dahildir',
      on: enabled.period,
      color: colors.primary,
      icon: 'calendar-outline',
    },
    {
      key: 'specialDateReminder',
      title: 'Özel günler',
      hint: 'Yıldönümü ve ortak tarihler',
      on: enabled.special,
      color: colors.relationship,
      icon: 'heart-outline',
    },
    {
      key: 'pregnancyWeekly',
      title: 'Haftalık gebelik özeti',
      hint: 'Sunucudan gönderilen haftalık not',
      on: enabled.pregnancy,
      color: colors.accent,
      icon: 'mail-outline',
    },
  ];

  return (
    <EditorialScreen
      kicker="Bildirim ritmi"
      title="Hatırlatmalar ve alarmlar"
      subtitle="Sistem saatine yazılmaz; Pusena bildirimi olarak çalar"
    >
      <RevealView delay={30}>
        <View style={[styles.banner, { backgroundColor: colors.cardElevated, borderColor: colors.border }]}>
          <View style={[styles.bannerIcon, { backgroundColor: colors.floTeal + '1A' }]}>
            <Ionicons name="alarm-outline" size={20} color={colors.floTeal} />
          </View>
          <Text style={[styles.bannerText, { color: colors.textSecondary }]}>
            Telefon üreticileri uygulamaların sistem saatine alarm eklemesini kısıtlar. Pusena seçtiğiniz günlerde sesli ve titreşimli öncelikli bildirim kurar.
          </Text>
        </View>

        <SpringButton
          title="Bildirim iznini kontrol et"
          icon="notifications-outline"
          variant="secondary"
          onPress={() =>
            void ensureNotificationPermission().then((ok) =>
              Alert.alert(
                ok ? 'İzin açık' : 'İzin gerekli',
                ok ? 'Hatırlatmalar kurulabilir.' : 'Telefon ayarlarından Pusena bildirimlerini açın.',
              ),
            )
          }
          style={styles.permBtn}
        />
      </RevealView>

      <RevealView delay={70}>
        <EditorialSectionHeader title="Olaydan ne kadar önce" />
        <View style={styles.chipRow}>
          {ALARM_OFFSETS.map((d) => {
            const on = offsets.includes(d);
            return (
              <Pressable
                key={d}
                onPress={() => toggleOffset(d)}
                style={[
                  styles.chip,
                  {
                    backgroundColor: on ? colors.primary : colors.card,
                    borderColor: on ? colors.primary : colors.border,
                  },
                ]}
              >
                <Text style={[styles.chipText, { color: on ? '#FFFFFF' : colors.text }]}>
                  {OFFSET_LABELS[d]}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </RevealView>

      <RevealView delay={110}>
        <EditorialSectionHeader title="Bildirim türleri" />
        {rows.map((rem) => (
          <View
            key={rem.key}
            style={[styles.remCard, { backgroundColor: colors.card, borderColor: colors.border }]}
          >
            <View style={[styles.iconCircle, { backgroundColor: rem.color + '18' }]}>
              <Ionicons name={rem.icon} size={20} color={rem.color} />
            </View>
            <View style={styles.remBody}>
              <Text style={[styles.remTitle, { color: colors.text }]}>{rem.title}</Text>
              <Text style={[styles.remHint, { color: colors.textMuted }]}>{rem.hint}</Text>
            </View>
            <Switch
              value={rem.on}
              onValueChange={(v) => setFlag(rem.key, v)}
              trackColor={{ false: colors.border, true: rem.color }}
              thumbColor={Platform.OS === 'android' ? '#FFFFFF' : undefined}
            />
          </View>
        ))}
      </RevealView>

      <RevealView delay={150}>
        <SpringButton
          title="İlaç saatlerini düzenle"
          icon="medkit-outline"
          variant="soft"
          onPress={() => router.push('/profile/medications')}
          style={styles.medLink}
        />
      </RevealView>
    </EditorialScreen>
  );
}

const styles = StyleSheet.create({
  banner: {
    flexDirection: 'row',
    gap: 12,
    padding: 15,
    borderRadius: 18,
    borderWidth: 1,
    alignItems: 'center',
    marginBottom: 12,
  },
  bannerIcon: {
    width: 40,
    height: 40,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bannerText: {
    flex: 1,
    fontSize: 13,
    fontFamily: Fonts.sansRegular,
    lineHeight: 19,
  },
  permBtn: {
    marginBottom: 18,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 18,
  },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 14,
    borderWidth: 1,
  },
  chipText: {
    fontSize: 12.5,
    fontFamily: Fonts.sansSemiBold,
  },
  remCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 15,
    borderRadius: 18,
    borderWidth: 1,
    marginBottom: 10,
  },
  iconCircle: {
    width: 42,
    height: 42,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  remBody: {
    flex: 1,
    marginHorizontal: 12,
  },
  remTitle: {
    fontSize: 14,
    fontFamily: Fonts.sansBold,
  },
  remHint: {
    fontSize: 12,
    fontFamily: Fonts.sansRegular,
    marginTop: 2,
  },
  medLink: {
    marginTop: 6,
  },
});
