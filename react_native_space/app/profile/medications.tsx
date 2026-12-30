import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  AppState,
  Keyboard,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import DateTimePicker from '@react-native-community/datetimepicker';
import { useTheme } from '@/src/theme/useTheme';
import { Fonts } from '@/src/theme/typography';
import { AppImages } from '@/src/theme/images';
import {
  loadMedications,
  saveMedications,
  syncMedicationAlertsOnly,
  type MedItem,
} from '@/src/notifications/bloomAlerts';
import { localDateKey } from '@/src/utils/dateOnly';
import { useSettingsControllerGetSettings } from '@/src/api/generated/api';
import { usePatchNotificationSettings } from '@/src/api/bloomClient';
import { useAuth } from '@/src/contexts/AuthContext';
import {
  EditorialEmptyState,
  EditorialScreen,
  EditorialSectionHeader,
  IllustratedBanner,
} from '@/src/components/ScreenShell';
import { CelebrationBurst, RevealView, SpringButton, triggerHaptic } from '@/src/components/MotionKit';

const PRESETS: { times: number; label: string; hours: string[] }[] = [
  { times: 1, label: 'Günde 1', hours: ['09:00'] },
  { times: 2, label: 'Günde 2', hours: ['08:00', '20:00'] },
  { times: 3, label: 'Günde 3', hours: ['08:00', '14:00', '21:00'] },
  { times: 4, label: 'Günde 4', hours: ['08:00', '12:00', '16:00', '20:00'] },
];

const QUICK_SUPPLEMENTS: Array<{ name: string; dosage: string; hours: string[] }> = [
  { name: 'Folik Asit', dosage: '400 mcg · 1 tablet', hours: ['09:00'] },
  { name: 'D Vitamini', dosage: '1000 IU · 1 damla', hours: ['09:00'] },
  { name: 'Demir', dosage: '1 kapsül (aç karnına)', hours: ['08:00'] },
  { name: 'B12 Vitamini', dosage: '1 tablet', hours: ['10:00'] },
  { name: 'Magnezyum', dosage: '200 mg · akşam', hours: ['21:30'] },
  { name: 'Omega-3', dosage: '1 kapsül · yemekle', hours: ['13:00'] },
];

const EXTRA_TIME_CANDIDATES = [
  '12:00',
  '15:00',
  '18:00',
  '21:00',
  '07:30',
  '22:30',
  '10:30',
  '16:30',
  '19:30',
];

function toDate(hhmm: string) {
  const [h, m] = hhmm.split(':').map(Number);
  const d = new Date();
  d.setHours(Number.isFinite(h) ? h : 9, Number.isFinite(m) ? m : 0, 0, 0);
  return d;
}

function minutesOfDay(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return (Number.isFinite(h) ? h : 0) * 60 + (Number.isFinite(m) ? m : 0);
}

function pruneTakenOn(takenOn: Record<string, string> | undefined, activeTimes: string[], today: string) {
  if (!takenOn) return {};
  const allowed = new Set(activeTimes);
  const clean: Record<string, string> = {};
  for (const [k, v] of Object.entries(takenOn)) {
    if (allowed.has(k) && v === today) {
      clean[k] = v;
    }
  }
  return clean;
}

export default function MedicationsScreen() {
  const { colors } = useTheme();
  const { user } = useAuth();
  const { data: settings } = useSettingsControllerGetSettings();
  const patchNotif = usePatchNotificationSettings();

  const [dayKey, setDayKey] = useState<string>(() => localDateKey());
  const [meds, setMeds] = useState<MedItem[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [nameInput, setNameInput] = useState('');
  const [dosageInput, setDosageInput] = useState('1 tablet');
  const [times, setTimes] = useState<string[]>(['09:00']);
  const [pickerFor, setPickerFor] = useState<number | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [statusBanner, setStatusBanner] = useState<string | null>(null);
  const [celebrateKey, setCelebrateKey] = useState(0);

  const persistChainRef = useRef<Promise<unknown>>(Promise.resolve());
  const bannerTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const medReminderEnabled = useMemo(() => {
    const n = (settings?.notifications ?? {}) as Record<string, any>;
    return n.medicationReminder !== false;
  }, [settings]);

  const flashBanner = useCallback((msg: string) => {
    setStatusBanner(msg);
    if (bannerTimerRef.current) clearTimeout(bannerTimerRef.current);
    bannerTimerRef.current = setTimeout(() => setStatusBanner(null), 3200);
  }, []);

  useEffect(() => {
    return () => {
      if (bannerTimerRef.current) clearTimeout(bannerTimerRef.current);
    };
  }, []);

  // Refresh today's key whenever app returns to foreground (handles midnight rollover cleanly)
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        const nextKey = localDateKey();
        setDayKey((prev) => (prev === nextKey ? prev : nextKey));
      }
    });
    return () => sub.remove();
  }, []);

  useEffect(() => {
    let active = true;
    void loadMedications(user?.id).then((list) => {
      if (!active) return;
      setMeds(list);
      setLoaded(true);
    });
    return () => {
      active = false;
    };
  }, [user?.id]);

  // Serialized storage + optional non-blocking alert sync so rapid taps never race
  const enqueuePersist = useCallback(
    (updated: MedItem[], syncAlerts: boolean) => {
      persistChainRef.current = persistChainRef.current
        .then(async () => {
          await saveMedications(updated, user?.id);
          if (syncAlerts) {
            await syncMedicationAlertsOnly(updated, medReminderEnabled);
          }
        })
        .catch(() => {});
      return persistChainRef.current;
    },
    [medReminderEnabled, user?.id],
  );

  const takenToday = useCallback(
    (med: MedItem, time: string) => med.takenOn?.[time] === dayKey,
    [dayKey],
  );

  const toggleTaken = useCallback(
    (id: string, time: string) => {
      triggerHaptic('selection');
      setMeds((prev) => {
        const updated = prev.map((m) => {
          if (m.id !== id) return m;
          const takenOn = { ...(m.takenOn || {}) };
          if (takenOn[time] === dayKey) delete takenOn[time];
          else takenOn[time] = dayKey;
          return { ...m, takenOn };
        });

        const activeMeds = updated.filter((m) => !m.paused);
        const allDone =
          activeMeds.length > 0 &&
          activeMeds.every((m) => m.times.every((t) => m.takenOn?.[t] === dayKey));
        if (allDone) {
          setCelebrateKey((k) => k + 1);
          triggerHaptic('success');
        }

        void enqueuePersist(updated, false);
        return updated;
      });
    },
    [dayKey, enqueuePersist],
  );

  const togglePause = useCallback(
    (id: string) => {
      triggerHaptic('light');
      setMeds((prev) => {
        let nextPaused = false;
        let medName = '';
        const updated = prev.map((m) => {
          if (m.id !== id) return m;
          nextPaused = !m.paused;
          medName = m.name;
          return { ...m, paused: nextPaused };
        });
        void enqueuePersist(updated, true);
        if (medName) {
          flashBanner(
            nextPaused
              ? `"${medName}" duraklatıldı (alarmları kapatıldı)`
              : `"${medName}" yeniden aktif edildi`,
          );
        }
        return updated;
      });
    },
    [enqueuePersist, flashBanner],
  );

  const resetForm = useCallback(() => {
    setEditingId(null);
    setNameInput('');
    setDosageInput('1 tablet');
    setTimes(['09:00']);
    setPickerFor(null);
  }, []);

  const startEdit = useCallback((med: MedItem) => {
    triggerHaptic('selection');
    setEditingId(med.id);
    setNameInput(med.name);
    setDosageInput(med.dosage || '1 tablet');
    setTimes(med.times.length > 0 ? [...med.times] : ['09:00']);
    setPickerFor(null);
  }, []);

  const applyQuickSupplement = useCallback((preset: (typeof QUICK_SUPPLEMENTS)[number]) => {
    triggerHaptic('selection');
    setEditingId(null);
    setNameInput(preset.name);
    setDosageInput(preset.dosage);
    setTimes([...preset.hours]);
    setPickerFor(null);
  }, []);

  const saveMed = useCallback(async () => {
    if (isSaving) return;
    const cleanName = nameInput.trim();
    if (!cleanName) {
      Alert.alert('Ad gerekli', 'İlaç veya vitamin adını yazmalısın.');
      return;
    }
    const uniqueTimes = [...new Set(times.map((t) => t.trim()).filter(Boolean))].sort();
    if (!uniqueTimes.length) {
      Alert.alert('Saat seçin', 'En az bir alınış saati belirlemelisin.');
      return;
    }

    Keyboard.dismiss();
    setIsSaving(true);
    const wasEdit = Boolean(editingId);
    const cleanDosage = dosageInput.trim() || '1 adet';

    try {
      let nextList: MedItem[] = [];
      setMeds((prev) => {
        if (editingId) {
          nextList = prev.map((m) =>
            m.id === editingId
              ? {
                  ...m,
                  name: cleanName,
                  dosage: cleanDosage,
                  times: uniqueTimes,
                  takenOn: pruneTakenOn(m.takenOn, uniqueTimes, dayKey),
                }
              : m,
          );
        } else {
          const newItem: MedItem = {
            id: `med-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            name: cleanName,
            dosage: cleanDosage,
            times: uniqueTimes,
            takenOn: {},
            paused: false,
          };
          nextList = [newItem, ...prev];
        }
        return nextList;
      });

      // Persist to AsyncStorage immediately; schedule OS notifications safely in background
      await saveMedications(nextList, user?.id);
      triggerHaptic('success');
      resetForm();

      flashBanner(
        wasEdit
          ? `"${cleanName}" güncellendi (${uniqueTimes.join(', ')})`
          : `"${cleanName}" kaydedildi (${uniqueTimes.join(', ')})`,
      );

      // Schedule local OS alerts without blocking UI or risking unhandled errors
      void syncMedicationAlertsOnly(nextList, medReminderEnabled).catch(() => {});
    } finally {
      setIsSaving(false);
    }
  }, [dayKey, dosageInput, editingId, flashBanner, isSaving, medReminderEnabled, nameInput, resetForm, times, user?.id]);

  const deleteMed = useCallback(
    (id: string) => {
      Alert.alert('Kayıt silinsin mi?', 'Bu ilaç/vitamin listeden ve hatırlatmalardan kaldırılır.', [
        { text: 'Vazgeç', style: 'cancel' },
        {
          text: 'Sil',
          style: 'destructive',
          onPress: () => {
            triggerHaptic('light');
            if (editingId === id) resetForm();
            setMeds((prev) => {
              const updated = prev.filter((m) => m.id !== id);
              void enqueuePersist(updated, true);
              return updated;
            });
            flashBanner('Kayıt ve alarmları kaldırıldı');
          },
        },
      ]);
    },
    [editingId, enqueuePersist, flashBanner, resetForm],
  );

  const addExtraTime = useCallback(() => {
    triggerHaptic('selection');
    setTimes((prev) => {
      if (prev.length >= 6) return prev;
      const candidate = EXTRA_TIME_CANDIDATES.find((c) => !prev.includes(c));
      if (candidate) return [...prev, candidate];
      for (let h = 7; h <= 23; h++) {
        const slot = `${String(h).padStart(2, '0')}:00`;
        if (!prev.includes(slot)) return [...prev, slot];
      }
      return prev;
    });
  }, []);

  const onPickTime = useCallback(
    (event: any, date?: Date) => {
      const targetIndex = pickerFor;
      if (Platform.OS === 'android') {
        setPickerFor(null);
        if (event?.type !== 'set') return;
      }
      if (!date || targetIndex == null) return;
      const hh = String(date.getHours()).padStart(2, '0');
      const mm = String(date.getMinutes()).padStart(2, '0');
      const nextVal = `${hh}:${mm}`;
      setTimes((prev) => prev.map((t, i) => (i === targetIndex ? nextVal : t)));
    },
    [pickerFor],
  );

  const activeMeds = useMemo(() => meds.filter((m) => !m.paused), [meds]);
  const totalDoses = activeMeds.reduce((acc, m) => acc + m.times.length, 0);
  const doneDoses = activeMeds.reduce(
    (acc, m) => acc + m.times.filter((t) => takenToday(m, t)).length,
    0,
  );
  const pending = Math.max(0, totalDoses - doneDoses);
  const adherencePct = totalDoses > 0 ? Math.round((doneDoses / totalDoses) * 100) : 0;

  const nextUpcomingDose = useMemo(() => {
    const now = new Date();
    const nowMin = now.getHours() * 60 + now.getMinutes();
    const upcoming: Array<{ name: string; time: string; min: number }> = [];
    for (const m of activeMeds) {
      for (const t of m.times) {
        if (takenToday(m, t)) continue;
        upcoming.push({ name: m.name, time: t, min: minutesOfDay(t) });
      }
    }
    if (!upcoming.length) return null;
    const laterToday = upcoming.filter((u) => u.min >= nowMin).sort((a, b) => a.min - b.min);
    if (laterToday.length) return laterToday[0];
    return upcoming.sort((a, b) => a.min - b.min)[0];
  }, [activeMeds, takenToday]);

  return (
    <EditorialScreen
      keyboardAware
      kicker="Günlük düzen"
      title="İlaç ve vitamin"
      subtitle={
        totalDoses === 0
          ? 'Düzenli hatırlatmalarını kolayca kur'
          : pending === 0
            ? 'Bugünkü tüm dozlar tamamlandı'
            : `Bugün ${pending} doz bekliyor`
      }
    >
      <CelebrationBurst triggerKey={celebrateKey} />

      <RevealView delay={20}>
        <IllustratedBanner
          image={AppImages.artMedicationsCare}
          kicker={totalDoses > 0 ? `BUGÜN %${adherencePct} TAMAMLANDI` : 'GÜNLÜK TAKİP'}
          title={
            totalDoses === 0
              ? 'Vitamin ve ilaç rutinin'
              : pending === 0
                ? 'Harika, bugünkü dozlar tam!'
                : nextUpcomingDose
                  ? `Sıradaki: ${nextUpcomingDose.name} · ${nextUpcomingDose.time}`
                  : `${pending} doz seni bekliyor`
          }
          subtitle={
            totalDoses > 0
              ? `${doneDoses} / ${totalDoses} doz işaretlendi`
              : 'Saatlerini ekle, diğer hatırlatmalarını bozmadan yalnızca ilaçlarını çalsın'
          }
          height={146}
          style={{ marginBottom: 14 }}
        />
      </RevealView>

      {!medReminderEnabled && (
        <RevealView delay={25}>
          <Pressable
            onPress={() => {
              triggerHaptic('light');
              patchNotif.mutate({ medicationReminder: true });
              void syncMedicationAlertsOnly(meds, true).catch(() => {});
              flashBanner('İlaç hatırlatma bildirimleri açıldı');
            }}
            style={[
              styles.alertOffBanner,
              { backgroundColor: colors.primary + '14', borderColor: colors.primary + '44' },
            ]}
          >
            <Ionicons name="notifications-off-outline" size={18} color={colors.primary} />
            <Text style={[styles.alertOffText, { color: colors.text }]}>
              İlaç bildirimleri şu an kapalı. Açmak için dokun.
            </Text>
            <Ionicons name="chevron-forward" size={16} color={colors.primary} />
          </Pressable>
        </RevealView>
      )}

      {statusBanner && (
        <View
          style={[
            styles.toastBanner,
            { backgroundColor: colors.floTeal + '18', borderColor: colors.floTeal + '44' },
          ]}
        >
          <Ionicons name="checkmark-circle" size={17} color={colors.floTeal} />
          <Text style={[styles.toastText, { color: colors.text }]}>{statusBanner}</Text>
        </View>
      )}

      {/* Daily adherence progress bar */}
      {totalDoses > 0 && (
        <RevealView delay={35}>
          <View
            style={[
              styles.progressCard,
              { backgroundColor: colors.cardElevated, borderColor: colors.border },
            ]}
          >
            <View style={styles.progressHeader}>
              <Text style={[styles.progressTitle, { color: colors.text }]}>
                Bugünkü ilerleme
              </Text>
              <Text style={[styles.progressPct, { color: colors.floTeal }]}>
                {doneDoses}/{totalDoses} (%{adherencePct})
              </Text>
            </View>
            <View style={[styles.progressTrack, { backgroundColor: colors.inputBg }]}>
              <View
                style={[
                  styles.progressFill,
                  { width: `${adherencePct}%`, backgroundColor: colors.floTeal },
                ]}
              />
            </View>
          </View>
        </RevealView>
      )}

      {/* Add / Edit Medication Card */}
      <RevealView delay={55}>
        <View
          style={[
            styles.addCard,
            {
              backgroundColor: colors.cardElevated,
              borderColor: editingId ? colors.floTeal : colors.border,
            },
          ]}
        >
          <View style={styles.formHeaderRow}>
            <Text style={[styles.addTitle, { color: colors.text }]}>
              {editingId ? 'Kaydı düzenle' : 'Yeni ilaç veya vitamin ekle'}
            </Text>
            {editingId && (
              <Pressable onPress={resetForm} hitSlop={8}>
                <Text style={[styles.cancelEditText, { color: colors.primary }]}>İptal</Text>
              </Pressable>
            )}
          </View>

          {!editingId && (
            <View style={styles.quickWrap}>
              <Text style={[styles.quickLabel, { color: colors.textMuted }]}>Hızlı ekle</Text>
              <View style={styles.quickRow}>
                {QUICK_SUPPLEMENTS.map((item) => {
                  const selected = nameInput.trim().toLowerCase() === item.name.toLowerCase();
                  return (
                    <Pressable
                      key={item.name}
                      onPress={() => applyQuickSupplement(item)}
                      style={[
                        styles.quickChip,
                        {
                          backgroundColor: selected ? colors.floTeal + '20' : colors.inputBg,
                          borderColor: selected ? colors.floTeal : colors.border,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.quickChipText,
                          { color: selected ? colors.floTeal : colors.textSecondary },
                        ]}
                      >
                        {item.name}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          )}

          <TextInput
            style={[
              styles.input,
              { color: colors.text, borderColor: colors.border, backgroundColor: colors.inputBg },
            ]}
            placeholder="Ad (ör. Folik asit, D vitamini, Demir)"
            placeholderTextColor={colors.textMuted}
            value={nameInput}
            onChangeText={setNameInput}
            returnKeyType="next"
          />
          <TextInput
            style={[
              styles.input,
              { color: colors.text, borderColor: colors.border, backgroundColor: colors.inputBg },
            ]}
            placeholder="Doz (ör. 400 mcg · 1 tablet)"
            placeholderTextColor={colors.textMuted}
            value={dosageInput}
            onChangeText={setDosageInput}
            returnKeyType="done"
          />

          <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>Günde kaç kez?</Text>
          <View style={styles.chipRow}>
            {PRESETS.map((p) => {
              const active = times.length === p.times;
              return (
                <Pressable
                  key={p.times}
                  onPress={() => {
                    triggerHaptic('selection');
                    setPickerFor(null);
                    setTimes([...p.hours]);
                  }}
                  style={[
                    styles.chip,
                    {
                      backgroundColor: active ? colors.floTeal : colors.inputBg,
                      borderColor: active ? colors.floTeal : colors.border,
                    },
                  ]}
                >
                  <Text style={[styles.chipText, { color: active ? '#FFFFFF' : colors.text }]}>
                    {p.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>Hatırlatma saatleri</Text>
          {times.map((t, idx) => (
            <View key={`slot-${idx}`} style={styles.timeRow}>
              <Pressable
                style={[
                  styles.timeBtn,
                  { borderColor: pickerFor === idx ? colors.floTeal : colors.border, backgroundColor: colors.inputBg },
                ]}
                onPress={() => {
                  triggerHaptic('selection');
                  setPickerFor(idx);
                }}
              >
                <Ionicons name="time-outline" size={18} color={colors.floTeal} />
                <Text style={[styles.timeText, { color: colors.text }]}>{t}</Text>
                <Text style={[styles.timeChangeHint, { color: colors.textMuted }]}>Değiştir</Text>
              </Pressable>
              {times.length > 1 && (
                <Pressable
                  onPress={() => {
                    triggerHaptic('selection');
                    setPickerFor(null);
                    setTimes((prev) => prev.filter((_, i) => i !== idx));
                  }}
                  hitSlop={8}
                >
                  <Ionicons name="close-circle-outline" size={22} color={colors.textMuted} />
                </Pressable>
              )}
            </View>
          ))}

          {times.length < 6 && (
            <Pressable onPress={addExtraTime} style={styles.addTimeBtn}>
              <Ionicons name="add-circle-outline" size={18} color={colors.floTeal} />
              <Text style={[styles.addTimeText, { color: colors.floTeal }]}>
                Başka bir saat ekle
              </Text>
            </Pressable>
          )}

          {pickerFor != null && (
            <>
              <DateTimePicker
                value={toDate(times[pickerFor] || '09:00')}
                mode="time"
                is24Hour
                display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                onChange={onPickTime}
              />
              {Platform.OS === 'ios' && (
                <Pressable onPress={() => setPickerFor(null)} style={styles.iosConfirm}>
                  <Text style={[styles.iosConfirmText, { color: colors.floTeal }]}>
                    Saati onayla
                  </Text>
                </Pressable>
              )}
            </>
          )}

          <SpringButton
            title={editingId ? 'Değişiklikleri kaydet' : 'Kaydet ve hatırlat'}
            icon={editingId ? 'checkmark-outline' : 'notifications-outline'}
            onPress={() => void saveMed()}
            loading={isSaving}
            disabled={isSaving}
            style={styles.submitBtn}
          />
        </View>
      </RevealView>

      {/* Today's Medications List */}
      <RevealView delay={95}>
        <EditorialSectionHeader title="Bugünkü dozlar" />
        {!loaded ? null : meds.length === 0 ? (
          <EditorialEmptyState
            icon="medkit-outline"
            title="Henüz ilaç veya vitamin yok"
            message="Yukarıdan hızlı seçim yapıp saatini kaydettiğinde günlük hatırlatmalar otomatik kurulur."
          />
        ) : (
          meds.map((med) => {
            const medDoneCount = med.times.filter((t) => takenToday(med, t)).length;
            const medAllDone = !med.paused && med.times.length > 0 && medDoneCount === med.times.length;
            return (
              <View
                key={med.id}
                style={[
                  styles.medCard,
                  {
                    backgroundColor: colors.card,
                    borderColor: med.paused
                      ? colors.border
                      : medAllDone
                        ? colors.floTeal + '66'
                        : colors.border,
                    opacity: med.paused ? 0.72 : 1,
                  },
                ]}
              >
                <View style={styles.medHead}>
                  <View
                    style={[
                      styles.medBadge,
                      {
                        backgroundColor: med.paused
                          ? colors.inputBg
                          : medAllDone
                            ? colors.floTealLight
                            : colors.accentLight,
                      },
                    ]}
                  >
                    <Ionicons
                      name={med.paused ? 'pause' : medAllDone ? 'checkmark-done' : 'medkit-outline'}
                      size={18}
                      color={med.paused ? colors.textMuted : medAllDone ? colors.floTeal : colors.primary}
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.medName, { color: colors.text }]}>{med.name}</Text>
                    <Text style={[styles.medSub, { color: colors.textMuted }]}>
                      {med.dosage} · {med.paused ? 'Duraklatıldı' : `${medDoneCount}/${med.times.length} doz`}
                    </Text>
                  </View>
                  <Pressable
                    onPress={() => togglePause(med.id)}
                    hitSlop={8}
                    style={styles.medActionBtn}
                    accessibilityLabel={med.paused ? 'Devam ettir' : 'Duraklat'}
                  >
                    <Ionicons
                      name={med.paused ? 'play-outline' : 'pause-outline'}
                      size={18}
                      color={med.paused ? colors.floTeal : colors.textSecondary}
                    />
                  </Pressable>
                  <Pressable onPress={() => startEdit(med)} hitSlop={8} style={styles.medActionBtn}>
                    <Ionicons name="create-outline" size={18} color={colors.textSecondary} />
                  </Pressable>
                  <Pressable onPress={() => deleteMed(med.id)} hitSlop={8} style={styles.medActionBtn}>
                    <Ionicons name="trash-outline" size={18} color={colors.textMuted} />
                  </Pressable>
                </View>

                {!med.paused && (
                  <View style={styles.doseChipGrid}>
                    {med.times.map((t) => {
                      const done = takenToday(med, t);
                      return (
                        <Pressable
                          key={t}
                          style={({ pressed }) => [
                            styles.dosePill,
                            {
                              backgroundColor: done ? colors.floTealLight : colors.inputBg,
                              borderColor: done ? colors.floTeal : colors.border,
                              opacity: pressed ? 0.85 : 1,
                            },
                          ]}
                          onPress={() => toggleTaken(med.id, t)}
                        >
                          <Ionicons
                            name={done ? 'checkmark-circle' : 'ellipse-outline'}
                            size={20}
                            color={done ? colors.floTeal : colors.textMuted}
                          />
                          <Text
                            style={[
                              styles.doseText,
                              {
                                color: done ? colors.floTeal : colors.text,
                                textDecorationLine: done ? 'line-through' : 'none',
                              },
                            ]}
                          >
                            {t} · {done ? 'Alındı' : 'Bekliyor'}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                )}
              </View>
            );
          })
        )}
      </RevealView>
    </EditorialScreen>
  );
}

const styles = StyleSheet.create({
  alertOffBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 12,
  },
  alertOffText: {
    flex: 1,
    fontSize: 12.5,
    fontFamily: Fonts.sansSemiBold,
  },
  toastBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderRadius: 14,
    borderWidth: 1,
    marginBottom: 12,
  },
  toastText: {
    flex: 1,
    fontSize: 12.5,
    fontFamily: Fonts.sansSemiBold,
  },
  progressCard: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 14,
    marginBottom: 14,
    gap: 8,
  },
  progressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  progressTitle: { fontFamily: Fonts.sansBold, fontSize: 13.5 },
  progressPct: { fontFamily: Fonts.sansBold, fontSize: 13 },
  progressTrack: { height: 8, borderRadius: 4, overflow: 'hidden' },
  progressFill: { height: '100%', borderRadius: 4 },
  addCard: {
    padding: 16,
    borderRadius: 22,
    borderWidth: 1,
    marginBottom: 18,
  },
  formHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  addTitle: {
    fontSize: 15.5,
    fontFamily: Fonts.serifSemiBold,
    flex: 1,
  },
  cancelEditText: {
    fontSize: 13,
    fontFamily: Fonts.sansSemiBold,
  },
  quickWrap: {
    marginBottom: 10,
  },
  quickLabel: {
    fontSize: 11.5,
    fontFamily: Fonts.sansSemiBold,
    marginBottom: 6,
  },
  quickRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  quickChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    borderWidth: 1,
  },
  quickChipText: {
    fontSize: 11.5,
    fontFamily: Fonts.sansSemiBold,
  },
  input: {
    height: 46,
    borderRadius: 13,
    borderWidth: 1,
    paddingHorizontal: 13,
    fontSize: 13.5,
    fontFamily: Fonts.sansRegular,
    marginBottom: 8,
  },
  fieldLabel: {
    fontSize: 12.5,
    fontFamily: Fonts.sansSemiBold,
    marginTop: 6,
    marginBottom: 8,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 10,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
  },
  chipText: {
    fontSize: 12,
    fontFamily: Fonts.sansSemiBold,
  },
  timeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  timeBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    height: 44,
    borderRadius: 13,
    borderWidth: 1,
    paddingHorizontal: 13,
  },
  timeText: {
    fontSize: 16,
    fontFamily: Fonts.sansBold,
    letterSpacing: 0.6,
    flex: 1,
  },
  timeChangeHint: {
    fontSize: 11.5,
    fontFamily: Fonts.sansMedium,
  },
  addTimeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 6,
    marginBottom: 6,
  },
  addTimeText: {
    fontSize: 13,
    fontFamily: Fonts.sansSemiBold,
  },
  iosConfirm: {
    alignSelf: 'flex-end',
    paddingVertical: 6,
  },
  iosConfirmText: {
    fontSize: 13.5,
    fontFamily: Fonts.sansBold,
  },
  submitBtn: {
    marginTop: 6,
  },
  medCard: {
    padding: 15,
    borderRadius: 20,
    borderWidth: 1,
    marginBottom: 11,
    gap: 10,
  },
  medHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  medBadge: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  medName: {
    fontSize: 15.5,
    fontFamily: Fonts.serifSemiBold,
  },
  medSub: {
    fontSize: 12,
    fontFamily: Fonts.sansMedium,
    marginTop: 1,
  },
  medActionBtn: {
    padding: 4,
  },
  doseChipGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  dosePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 13,
    borderWidth: 1,
  },
  doseText: {
    fontSize: 13,
    fontFamily: Fonts.sansSemiBold,
  },
});
