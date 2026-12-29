import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Alert, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import DateTimePicker from '@react-native-community/datetimepicker';
import { useTheme } from '@/src/theme/useTheme';
import { Fonts } from '@/src/theme/typography';
import { AppImages } from '@/src/theme/images';
import {
  ensureNotificationPermission,
  loadMedications,
  saveMedications,
  syncMedicationAlertsOnly,
  type MedItem,
} from '@/src/notifications/bloomAlerts';
import { localDateKey } from '@/src/utils/dateOnly';
import { useSettingsControllerGetSettings } from '@/src/api/generated/api';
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

const EXTRA_TIME_CANDIDATES = ['12:00', '15:00', '18:00', '21:00', '07:30', '22:30'];

function todayKey() {
  return localDateKey();
}

function toDate(hhmm: string) {
  const [h, m] = hhmm.split(':').map(Number);
  const d = new Date();
  d.setHours(Number.isFinite(h) ? h : 9, Number.isFinite(m) ? m : 0, 0, 0);
  return d;
}

function minutesOfDay(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
}

export default function MedicationsScreen() {
  const { colors } = useTheme();
  const { user } = useAuth();
  const { data: settings } = useSettingsControllerGetSettings();

  const [meds, setMeds] = useState<MedItem[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [nameInput, setNameInput] = useState('');
  const [dosageInput, setDosageInput] = useState('1 tablet');
  const [times, setTimes] = useState<string[]>(['09:00']);
  const [pickerFor, setPickerFor] = useState<number | null>(null);
  const [celebrateKey, setCelebrateKey] = useState(0);

  const medReminderEnabled = useMemo(() => {
    const n = (settings?.notifications ?? {}) as Record<string, any>;
    return n.medicationReminder !== false;
  }, [settings]);

  const persistWithAlerts = useCallback(
    async (updated: MedItem[], syncAlerts: boolean) => {
      setMeds(updated);
      await saveMedications(updated, user?.id);
      if (syncAlerts) {
        return syncMedicationAlertsOnly(updated, medReminderEnabled);
      }
      return { scheduled: 0, permission: true };
    },
    [medReminderEnabled, user?.id],
  );

  useEffect(() => {
    void loadMedications(user?.id).then(setMeds);
  }, [user?.id]);

  const takenToday = (med: MedItem, time: string) => med.takenOn?.[time] === todayKey();

  const toggleTaken = (id: string, time: string) => {
    triggerHaptic('selection');
    const updated = meds.map((m) => {
      if (m.id !== id) return m;
      const takenOn = { ...(m.takenOn || {}) };
      if (takenOn[time] === todayKey()) delete takenOn[time];
      else takenOn[time] = todayKey();
      return { ...m, takenOn };
    });
    // Check if all doses are now completed today!
    const allDone =
      updated.length > 0 &&
      updated.every((m) => m.times.every((t) => m.takenOn?.[t] === todayKey()));
    if (allDone) {
      setCelebrateKey((k) => k + 1);
      triggerHaptic('success');
    }
    // Simple check-off does NOT cancel/reschedule OS alarms
    void persistWithAlerts(updated, false);
  };

  const resetForm = () => {
    setEditingId(null);
    setNameInput('');
    setDosageInput('1 tablet');
    setTimes(['09:00']);
    setPickerFor(null);
  };

  const startEdit = (med: MedItem) => {
    triggerHaptic('selection');
    setEditingId(med.id);
    setNameInput(med.name);
    setDosageInput(med.dosage || '1 tablet');
    setTimes(med.times.length > 0 ? [...med.times] : ['09:00']);
    setPickerFor(null);
  };

  const saveMed = async () => {
    const cleanName = nameInput.trim();
    if (!cleanName) {
      Alert.alert('Ad gerekli', 'İlaç veya vitamin adını yazmalısın.');
      return;
    }
    const uniqueTimes = [...new Set(times.filter(Boolean))].sort();
    if (!uniqueTimes.length) {
      Alert.alert('Saat seçin', 'En az bir alınış saati belirlemelisin.');
      return;
    }

    const ok = await ensureNotificationPermission();

    let updated: MedItem[];
    if (editingId) {
      updated = meds.map((m) =>
        m.id === editingId
          ? {
              ...m,
              name: cleanName,
              dosage: dosageInput.trim() || '1 adet',
              times: uniqueTimes,
            }
          : m,
      );
    } else {
      const newItem: MedItem = {
        id: `${Date.now()}`,
        name: cleanName,
        dosage: dosageInput.trim() || '1 adet',
        times: uniqueTimes,
        takenOn: {},
      };
      updated = [newItem, ...meds];
    }

    await persistWithAlerts(updated, true);
    triggerHaptic('success');
    const wasEdit = Boolean(editingId);
    resetForm();

    Alert.alert(
      wasEdit ? 'Güncellendi' : 'Kaydedildi',
      ok
        ? `"${cleanName}" için ${uniqueTimes.join(', ')} saatlerinde hatırlatma ${wasEdit ? 'güncellendi' : 'kuruldu'}.`
        : 'Kayıt saklandı. Bildirimlerin çalması için telefon ayarlarından bildirim iznini açabilirsin.',
    );
  };

  const deleteMed = (id: string) => {
    Alert.alert('Kayıt silinsin mi?', 'Bu ilaç/vitamin listeden ve hatırlatmalardan kaldırılır.', [
      { text: 'Vazgeç', style: 'cancel' },
      {
        text: 'Sil',
        style: 'destructive',
        onPress: () => {
          if (editingId === id) resetForm();
          void persistWithAlerts(
            meds.filter((m) => m.id !== id),
            true,
          );
        },
      },
    ]);
  };

  const addExtraTime = () => {
    triggerHaptic('selection');
    const nextHour =
      EXTRA_TIME_CANDIDATES.find((c) => !times.includes(c)) ?? '19:00';
    setTimes([...times, nextHour]);
  };

  const onPickTime = (event: any, date?: Date) => {
    if (Platform.OS === 'android') {
      setPickerFor(null);
      if (event?.type !== 'set') return;
    }
    if (!date || pickerFor == null) return;
    const hh = String(date.getHours()).padStart(2, '0');
    const mm = String(date.getMinutes()).padStart(2, '0');
    const nextVal = `${hh}:${mm}`;
    setTimes((prev) => prev.map((t, i) => (i === pickerFor ? nextVal : t)));
  };

  const totalDoses = meds.reduce((acc, m) => acc + m.times.length, 0);
  const doneDoses = meds.reduce(
    (acc, m) => acc + m.times.filter((t) => takenToday(m, t)).length,
    0,
  );
  const pending = Math.max(0, totalDoses - doneDoses);
  const adherencePct = totalDoses > 0 ? Math.round((doneDoses / totalDoses) * 100) : 0;

  const nextUpcomingDose = useMemo(() => {
    const now = new Date();
    const nowMin = now.getHours() * 60 + now.getMinutes();
    const upcoming: Array<{ name: string; time: string; min: number }> = [];
    for (const m of meds) {
      for (const t of m.times) {
        if (takenToday(m, t)) continue;
        upcoming.push({ name: m.name, time: t, min: minutesOfDay(t) });
      }
    }
    if (!upcoming.length) return null;
    const laterToday = upcoming.filter((u) => u.min >= nowMin).sort((a, b) => a.min - b.min);
    if (laterToday.length) return laterToday[0];
    return upcoming.sort((a, b) => a.min - b.min)[0];
  }, [meds]);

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
            { backgroundColor: colors.cardElevated, borderColor: colors.border },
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

          <TextInput
            style={[
              styles.input,
              { color: colors.text, borderColor: colors.border, backgroundColor: colors.inputBg },
            ]}
            placeholder="Ad (ör. Folik asit, D vitamini, Demir)"
            placeholderTextColor={colors.textMuted}
            value={nameInput}
            onChangeText={setNameInput}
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
                  { borderColor: colors.border, backgroundColor: colors.inputBg },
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
                    setTimes(times.filter((_, i) => i !== idx));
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
            style={styles.submitBtn}
          />
        </View>
      </RevealView>

      {/* Today's Medications List */}
      <RevealView delay={95}>
        <EditorialSectionHeader title="Bugünkü dozlar" />
        {meds.length === 0 ? (
          <EditorialEmptyState
            icon="medkit-outline"
            title="Henüz ilaç veya vitamin yok"
            message="Saatleri yukarıdan eklediğinde günlük hatırlatmalar otomatik kurulur."
          />
        ) : (
          meds.map((med) => {
            const medDoneCount = med.times.filter((t) => takenToday(med, t)).length;
            const medAllDone = med.times.length > 0 && medDoneCount === med.times.length;
            return (
              <View
                key={med.id}
                style={[
                  styles.medCard,
                  {
                    backgroundColor: colors.card,
                    borderColor: medAllDone ? colors.floTeal + '66' : colors.border,
                  },
                ]}
              >
                <View style={styles.medHead}>
                  <View
                    style={[
                      styles.medBadge,
                      {
                        backgroundColor: medAllDone ? colors.floTealLight : colors.accentLight,
                      },
                    ]}
                  >
                    <Ionicons
                      name={medAllDone ? 'checkmark-done' : 'medkit-outline'}
                      size={18}
                      color={medAllDone ? colors.floTeal : colors.primary}
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.medName, { color: colors.text }]}>{med.name}</Text>
                    <Text style={[styles.medSub, { color: colors.textMuted }]}>
                      {med.dosage} · {medDoneCount}/{med.times.length} doz
                    </Text>
                  </View>
                  <Pressable onPress={() => startEdit(med)} hitSlop={8} style={styles.medActionBtn}>
                    <Ionicons name="create-outline" size={18} color={colors.textSecondary} />
                  </Pressable>
                  <Pressable onPress={() => deleteMed(med.id)} hitSlop={8} style={styles.medActionBtn}>
                    <Ionicons name="trash-outline" size={18} color={colors.textMuted} />
                  </Pressable>
                </View>

                <View style={styles.doseChipGrid}>
                  {med.times.map((t) => {
                    const done = takenToday(med, t);
                    return (
                      <Pressable
                        key={t}
                        style={[
                          styles.dosePill,
                          {
                            backgroundColor: done ? colors.floTealLight : colors.inputBg,
                            borderColor: done ? colors.floTeal : colors.border,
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
              </View>
            );
          })
        )}
      </RevealView>
    </EditorialScreen>
  );
}

const styles = StyleSheet.create({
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
  },
  cancelEditText: {
    fontSize: 13,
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
