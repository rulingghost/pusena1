import React, { useEffect, useState } from 'react';
import { Alert, Platform, Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/src/theme/useTheme';
import { Fonts } from '@/src/theme/typography';
import { useSettingsControllerGetSettings } from '@/src/api/generated/api';
import { usePatchNotificationSettings } from '@/src/api/bloomClient';
import { LoadingScreen } from '@/src/components/LoadingScreen';
import { ALARM_OFFSETS, ensureNotificationPermission } from '@/src/notifications/bloomAlerts';
import { EditorialScreen, EditorialSectionHeader } from '@/src/components/ScreenShell';
import { RevealView, SpringButton, triggerHaptic } from '@/src/components/MotionKit';

type BoolKeys =
  | 'pregnancyWeekly'
  | 'pregnancyTips'
  | 'periodReminder'
  | 'fertilityAlert'
  | 'specialDateReminder'
  | 'communityLikes'
  | 'communityComments'
  | 'medicationReminder'
  | 'countdownReminder';

const SETTINGS: { key: BoolKeys; label: string; desc?: string; section: string }[] = [
  { key: 'pregnancyWeekly', label: 'Haftalık gebelik bildirimi', desc: 'Haftalık gelişim özeti', section: 'Gebelik' },
  { key: 'pregnancyTips', label: 'Gebelik ipuçları', desc: 'Günlük kısa notlar', section: 'Gebelik' },
  {
    key: 'countdownReminder',
    label: 'Kalan gün alarmları',
    desc: 'Doğum ve regl için seçtiğiniz aralıklarla',
    section: 'Gebelik',
  },
  { key: 'periodReminder', label: 'Regl hatırlatması', section: 'Regl' },
  { key: 'fertilityAlert', label: 'Doğurganlık uyarısı', section: 'Regl' },
  {
    key: 'medicationReminder',
    label: 'İlaç ve vitamin saati',
    desc: 'Belirlediğiniz saatlerde yerel hatırlatma',
    section: 'Sağlık',
  },
  {
    key: 'specialDateReminder',
    label: 'Özel gün hatırlatması',
    desc: 'Yıldönümü ve ortak tarihler',
    section: 'İlişki',
  },
  { key: 'communityLikes', label: 'Beğeni bildirimi', section: 'Topluluk' },
  { key: 'communityComments', label: 'Yorum bildirimi', section: 'Topluluk' },
];

const OFFSET_LABELS: Record<number, string> = {
  7: '1 hafta önce',
  3: '3 gün önce',
  1: '1 gün önce',
};

export default function NotificationSettingsScreen() {
  const { colors } = useTheme();
  const { data: settings, isLoading } = useSettingsControllerGetSettings();
  const updateMutation = usePatchNotificationSettings();
  const [values, setValues] = useState<Record<BoolKeys, boolean>>({} as Record<BoolKeys, boolean>);
  const [offsets, setOffsets] = useState<number[]>([7, 3, 1]);

  useEffect(() => {
    if (settings?.notifications) {
      const n = settings.notifications as Record<string, any>;
      setValues({
        pregnancyWeekly: !!n.pregnancyWeekly,
        pregnancyTips: !!n.pregnancyTips,
        periodReminder: !!n.periodReminder,
        fertilityAlert: !!n.fertilityAlert,
        specialDateReminder: !!n.specialDateReminder,
        communityLikes: !!n.communityLikes,
        communityComments: !!n.communityComments,
        medicationReminder: n.medicationReminder !== false,
        countdownReminder: n.countdownReminder !== false,
      });
      if (Array.isArray(n.reminderOffsets) && n.reminderOffsets.length) {
        setOffsets(n.reminderOffsets.filter((x: number) => x !== 30));
      }
    }
  }, [settings]);

  const patch = (data: Record<string, unknown>, rollback?: () => void) => {
    updateMutation.mutate(data, {
      onError: () => {
        rollback?.();
        Alert.alert('Kaydedilemedi', 'Bildirim ayarı güncellenemedi. İnternet bağlantınızı kontrol edin.');
      },
    });
  };

  const toggle = (key: BoolKeys) => {
    triggerHaptic('light');
    const prevVal = values[key];
    const newVal = !prevVal;
    setValues((prev) => ({ ...prev, [key]: newVal }));
    patch({ [key]: newVal }, () => setValues((prev) => ({ ...prev, [key]: prevVal })));
  };

  const toggleOffset = (n: number) => {
    triggerHaptic('light');
    const next = offsets.includes(n)
      ? offsets.filter((x) => x !== n)
      : [...offsets, n].sort((a, b) => b - a);
    const prev = offsets;
    setOffsets(next);
    patch({ reminderOffsets: next }, () => setOffsets(prev));
  };

  if (isLoading) return <LoadingScreen />;

  let lastSection = '';
  return (
    <EditorialScreen
      kicker="Tercihler"
      title="Bildirim ayarları"
      subtitle="Hangi konuların size hatırlatılacağını seçin"
    >
      <RevealView delay={25}>
        <View style={[styles.infoCard, { backgroundColor: colors.cardElevated, borderColor: colors.border }]}>
          <View style={styles.infoRow}>
            <Ionicons name="alarm-outline" size={18} color={colors.floTeal} />
            <Text style={[styles.infoText, { color: colors.textSecondary }]}>
              Yerel alarmlar (ilaç, vitamin, kalan gün) cihaz kuyruğuna kaydedilir; internet olmadan da çalar.
            </Text>
          </View>
          <View style={styles.infoRow}>
            <Ionicons name="notifications-outline" size={18} color={colors.primary} />
            <Text style={[styles.infoText, { color: colors.textSecondary }]}>
              Partner mesajları ve ipuçları bildirim merkezinde listelenir.
            </Text>
          </View>
          <View style={styles.infoRow}>
            <Ionicons name="shield-checkmark-outline" size={18} color={colors.accent} />
            <Text style={[styles.infoText, { color: colors.textSecondary }]}>
              Bildirim izni kapalı olsa dahi tüm takip modüllerini eksiksiz kullanabilirsiniz.
            </Text>
          </View>
        </View>

        <SpringButton
          title="Bildirim iznini kontrol et"
          icon="shield-checkmark-outline"
          variant="secondary"
          onPress={() =>
            void ensureNotificationPermission().then((ok) =>
              Alert.alert(
                ok ? 'İzin açık' : 'İzin kapalı',
                ok
                  ? 'Yerel ve uygulama içi bildirimler etkin.'
                  : 'Bildirim izni kapalı. Alarmları duymak için Ayarlar > Pusena > Bildirimler yolunu açabilirsiniz.',
              ),
            )
          }
          style={styles.permBtn}
        />
      </RevealView>

      <RevealView delay={65}>
        {SETTINGS.map((item) => {
          const showSection = item.section !== lastSection;
          lastSection = item.section;
          return (
            <React.Fragment key={item.key}>
              {showSection ? (
                <View style={styles.sectionWrap}>
                  <EditorialSectionHeader title={item.section} />
                </View>
              ) : null}
              <View
                style={[styles.row, { backgroundColor: colors.card, borderColor: colors.border }]}
              >
                <View style={{ flex: 1, paddingRight: 12 }}>
                  <Text style={[styles.rowLabel, { color: colors.text }]}>{item.label}</Text>
                  {item.desc ? <Text style={[styles.rowDesc, { color: colors.textMuted }]}>{item.desc}</Text> : null}
                </View>
                <Switch
                  value={!!values[item.key]}
                  onValueChange={() => toggle(item.key)}
                  trackColor={{ false: colors.border, true: colors.primary }}
                  thumbColor={Platform.OS === 'android' ? '#FFFFFF' : undefined}
                />
              </View>
            </React.Fragment>
          );
        })}
      </RevealView>

      <RevealView delay={100} style={styles.offsetSection}>
        <EditorialSectionHeader title="Kalan gün alarmları" />
        <Text style={[styles.offsetDesc, { color: colors.textMuted }]}>
          Özel gün, tahmini doğum ve regl için kaç gün öncesinden haber verilsin?
        </Text>
        <View style={styles.chipRow}>
          {ALARM_OFFSETS.map((n) => {
            const on = offsets.includes(n);
            return (
              <Pressable
                key={n}
                onPress={() => toggleOffset(n)}
                style={[
                  styles.chip,
                  {
                    backgroundColor: on ? colors.primary : colors.card,
                    borderColor: on ? colors.primary : colors.border,
                  },
                ]}
              >
                <Text style={[styles.chipText, { color: on ? '#FFFFFF' : colors.text }]}>
                  {OFFSET_LABELS[n]}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </RevealView>
    </EditorialScreen>
  );
}

const styles = StyleSheet.create({
  infoCard: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 15,
    gap: 11,
    marginBottom: 12,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  infoText: {
    flex: 1,
    fontSize: 12.5,
    fontFamily: Fonts.sansRegular,
    lineHeight: 18,
  },
  permBtn: {
    marginBottom: 10,
  },
  sectionWrap: {
    marginTop: 12,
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
    fontSize: 14,
    fontFamily: Fonts.sansSemiBold,
  },
  rowDesc: {
    fontSize: 12,
    fontFamily: Fonts.sansRegular,
    marginTop: 2,
    lineHeight: 17,
  },
  offsetSection: {
    marginTop: 12,
  },
  offsetDesc: {
    fontSize: 12.5,
    fontFamily: Fonts.sansRegular,
    marginBottom: 10,
    lineHeight: 18,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 16,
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
});
