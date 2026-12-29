import React, { useCallback, useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/src/theme/useTheme';
import { Fonts } from '@/src/theme/typography';
import { AppImages } from '@/src/theme/images';
import { useAuth } from '@/src/contexts/AuthContext';
import { Notifications } from '@/src/notifications/expoLocal';
import { customFetch } from '@/src/api/customFetch';
import { DatePickerModal } from '@/src/components/DatePickerModal';
import { POSTPARTUM_TASKS, tasksForDay, upcomingTasks } from '@/src/data/postpartumTasks';
import { ageInDays, loadBabyProfile, saveBabyProfile, type BabyProfile } from '@/src/data/babyProfile';
import { localDateKey } from '@/src/utils/dateOnly';
import { EditorialEmptyState, EditorialScreen, IllustratedBanner } from '@/src/components/ScreenShell';
import { triggerHaptic } from '@/src/components/MotionKit';

async function ensureNotifPermission() {
  const cur = await Notifications.getPermissionsAsync();
  if (cur.status !== 'granted') {
    await Notifications.requestPermissionsAsync();
  }
}

export default function PostpartumGuideScreen() {
  const { colors } = useTheme();
  const { user } = useAuth();
  const [profile, setProfile] = useState<BabyProfile>({ birthDate: null, sex: 'unknown' });
  const [doneIds, setDoneIds] = useState<string[]>([]);
  const [showPicker, setShowPicker] = useState(false);
  const [syncMsg, setSyncMsg] = useState<string | null>(null);

  const day = ageInDays(profile.birthDate);

  useEffect(() => {
    loadBabyProfile(user?.id).then(setProfile);
  }, [user?.id]);

  const scheduleLocal = useCallback(async (birthDate: string) => {
    try {
      await ensureNotifPermission();
      const existing = await Notifications.getAllScheduledNotificationsAsync();
      await Promise.all(
        existing
          .filter((n) => n.identifier.startsWith('postpartum-'))
          .map((n) => Notifications.cancelScheduledNotificationAsync(n.identifier)),
      );
      const birth = new Date(birthDate + 'T09:00:00');
      for (const task of POSTPARTUM_TASKS) {
        const fire = new Date(birth.getTime() + task.dayFrom * 24 * 60 * 60 * 1000);
        if (fire.getTime() <= Date.now()) continue;
        await Notifications.scheduleNotificationAsync({
          identifier: `postpartum-${task.id}`,
          content: { title: task.notifyTitle, body: task.body, sound: true },
          trigger: {
            type: Notifications.SchedulableTriggerInputTypes.DATE,
            date: fire,
          },
        });
      }
    } catch {
      /* cihaz izni yoksa sessizce geç */
    }
  }, []);

  const syncServer = useCallback(async (birthDate: string) => {
    try {
      const res = await customFetch<{ day: number; created: number }>('/api/pregnancy/postpartum/reminders', {
        method: 'POST',
        body: JSON.stringify({ birthDate }),
      });
      if (res.created > 0) setSyncMsg(`Bugün ${res.created} lohusalık görevi bildirimlere eklendi.`);
    } catch {
      setSyncMsg(null);
    }
  }, []);

  useEffect(() => {
    if (!profile.birthDate) return;
    void scheduleLocal(profile.birthDate);
    void syncServer(profile.birthDate);
  }, [profile.birthDate, scheduleLocal, syncServer]);

  const todayTasks = day == null ? [] : tasksForDay(day);
  const soon = day == null ? [] : upcomingTasks(day);
  const inWindow = day != null && day >= 0 && day <= 42;

  return (
    <EditorialScreen
      kicker="Doğum sonrası bakım"
      title="Lohusalık 40 gün"
      subtitle="Doğum tarihine göre günlük bakım hatırlatmaları"
    >
      <IllustratedBanner
        image={AppImages.artMindfulCalm}
        kicker="Kendinize iyi bakın"
        title="İlk altı hafta dingin bir iyileşme dönemidir"
        subtitle="Görev ve kontrol günleri doğum tarihinize göre planlanır"
        height={138}
      />

      <Pressable
        style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}
        onPress={() => {
          triggerHaptic('selection');
          setShowPicker(true);
        }}
      >
        <Text style={[styles.cardTitle, { color: colors.text }]}>Doğum tarihi</Text>
        <Text style={[styles.cardSub, { color: colors.textSecondary }]}>
          {profile.birthDate
            ? `${new Date(profile.birthDate + 'T00:00:00').toLocaleDateString('tr-TR')} · ${day}. gün`
            : 'Tarih seçin; bugünün görevleri buna göre sıralansın.'}
        </Text>
      </Pressable>

      {syncMsg ? <Text style={[styles.sync, { color: colors.floTeal }]}>{syncMsg}</Text> : null}

      {!profile.birthDate && (
        <EditorialEmptyState
          icon="heart-outline"
          title="Doğum tarihi bekleniyor"
          message="Tarih girildiğinde 40 günlük bakım hatırlatmaları otomatik hazırlanır."
        />
      )}

      {profile.birthDate && !inWindow && day != null && day > 42 && (
        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.cardSub, { color: colors.textSecondary }]}>
            6 haftalık lohusa dönemi tamamlandı. Herhangi bir şikâyetiniz varsa kadın doğum uzmanınıza danışabilirsiniz.
          </Text>
        </View>
      )}

      {inWindow && (
        <>
          <Text style={[styles.sec, { color: colors.text }]}>Bugünün bakım notları</Text>
          {todayTasks.length === 0 ? (
            <Text style={[styles.cardSub, { color: colors.textMuted, marginBottom: 12 }]}>
              Bugüne özel madde yok; yaklaşan maddelere göz atabilirsiniz.
            </Text>
          ) : (
            todayTasks.map((t) => {
              const done = doneIds.includes(t.id);
              return (
                <Pressable
                  key={t.id}
                  style={[
                    styles.task,
                    { backgroundColor: colors.card, borderColor: colors.border, opacity: done ? 0.6 : 1 },
                  ]}
                  onPress={() => {
                    triggerHaptic('selection');
                    setDoneIds((prev) =>
                      prev.includes(t.id) ? prev.filter((x) => x !== t.id) : [...prev, t.id],
                    );
                  }}
                >
                  <Ionicons
                    name={done ? 'checkbox' : 'square-outline'}
                    size={22}
                    color={done ? colors.floTeal : colors.primary}
                  />
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.itemTitle, { color: colors.text }]}>{t.title}</Text>
                    <Text style={[styles.itemDesc, { color: colors.textSecondary }]}>{t.body}</Text>
                    <Text style={[styles.dayTag, { color: colors.primary }]}>
                      {t.dayFrom === t.dayTo ? `${t.dayFrom}. gün` : `${t.dayFrom}–${t.dayTo}. günler`}
                    </Text>
                  </View>
                </Pressable>
              );
            })
          )}

          {soon.length > 0 && (
            <>
              <Text style={[styles.sec, { color: colors.text }]}>Önümüzdeki 7 gün</Text>
              {soon.map((t) => (
                <View
                  key={t.id}
                  style={[styles.task, { backgroundColor: colors.card, borderColor: colors.border }]}
                >
                  <Ionicons name="notifications-outline" size={20} color={colors.floTeal} />
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.itemTitle, { color: colors.text }]}>{t.title}</Text>
                    <Text style={[styles.itemDesc, { color: colors.textSecondary }]}>{t.body}</Text>
                  </View>
                </View>
              ))}
            </>
          )}
        </>
      )}

      <View style={styles.warn}>
        <Text style={styles.warnTitle}>Aynı gün hekim veya 112</Text>
        <Text style={[styles.itemDesc, { color: colors.textSecondary }]}>
          1 saatte ped dolduran kanama, yoğun pıhtı, ateş, nefes darlığı, bacakta şişlik ve kızarıklık ya da bebekte emmeme durumunda vakit kaybetmeden sağlık kuruluşuna başvurun.
        </Text>
      </View>

      <DatePickerModal
        visible={showPicker}
        onClose={() => setShowPicker(false)}
        onSelect={async (d) => {
          const next = { ...profile, birthDate: localDateKey(d) };
          setProfile(next);
          await saveBabyProfile(next, user?.id);
          setShowPicker(false);
        }}
        selectedDate={profile.birthDate ? new Date(profile.birthDate + 'T00:00:00') : new Date()}
        maxDate={new Date()}
        accentColor={colors.primary}
      />
    </EditorialScreen>
  );
}

const styles = StyleSheet.create({
  card: { padding: 15, borderRadius: 18, borderWidth: 1, marginBottom: 12 },
  cardTitle: { fontFamily: Fonts.serifSemiBold, fontSize: 16.5 },
  cardSub: { fontFamily: Fonts.sansRegular, fontSize: 13.5, lineHeight: 19, marginTop: 4 },
  sync: { fontFamily: Fonts.sansSemiBold, fontSize: 12.5, marginBottom: 10 },
  sec: { fontFamily: Fonts.serifSemiBold, fontSize: 18, marginTop: 8, marginBottom: 10 },
  task: {
    flexDirection: 'row',
    gap: 11,
    padding: 14,
    borderRadius: 17,
    borderWidth: 1,
    marginBottom: 8,
  },
  itemTitle: { fontFamily: Fonts.sansBold, fontSize: 14, marginBottom: 2 },
  itemDesc: { fontFamily: Fonts.sansRegular, fontSize: 13, lineHeight: 18 },
  dayTag: { fontFamily: Fonts.sansBold, fontSize: 11.5, marginTop: 5 },
  warn: {
    padding: 15,
    borderRadius: 17,
    borderWidth: 1,
    borderColor: 'rgba(185,74,72,0.32)',
    backgroundColor: 'rgba(185,74,72,0.08)',
    marginTop: 14,
  },
  warnTitle: { fontFamily: Fonts.sansBold, color: '#B94A48', fontSize: 13.5, marginBottom: 4 },
});
