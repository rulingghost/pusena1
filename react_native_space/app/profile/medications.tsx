import React, { useCallback, useEffect, useState } from 'react';
import { Alert, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import DateTimePicker from '@react-native-community/datetimepicker';
import { useTheme } from '@/src/theme/useTheme';
import { Fonts } from '@/src/theme/typography';
import {
  ensureNotificationPermission,
  loadMedications,
  saveMedications,
  syncBloomAlerts,
  type MedItem,
} from '@/src/notifications/bloomAlerts';
import { localDateKey } from '@/src/utils/dateOnly';
import { useSettingsControllerGetSettings } from '@/src/api/generated/api';
import { useAuth } from '@/src/contexts/AuthContext';
import { EditorialEmptyState, EditorialScreen, EditorialSectionHeader } from '@/src/components/ScreenShell';
import { RevealView, SpringButton, triggerHaptic } from '@/src/components/MotionKit';

const PRESETS: { times: number; label: string; hours: string[] }[] = [
  { times: 1, label: 'Günde 1', hours: ['09:00'] },
  { times: 2, label: 'Günde 2', hours: ['08:00', '20:00'] },
  { times: 3, label: 'Günde 3', hours: ['08:00', '14:00', '21:00'] },
  { times: 4, label: 'Günde 4', hours: ['08:00', '12:00', '16:00', '20:00'] },
];

function todayKey() {
  return localDateKey();
}

function toDate(hhmm: string) {
  const [h, m] = hhmm.split(':').map(Number);
  const d = new Date();
  d.setHours(h || 9, m || 0, 0, 0);
  return d;
}

export default function MedicationsScreen() {
  const { colors } = useTheme();
  const { user } = useAuth();
  const { data: settings } = useSettingsControllerGetSettings();

  const [meds, setMeds] = useState<MedItem[]>([]);
  const [nameInput, setNameInput] = useState('');
  const [dosageInput, setDosageInput] = useState('1 tablet');
  const [times, setTimes] = useState<string[]>(['09:00']);
  const [pickerFor, setPickerFor] = useState<number | null>(null);

  const persist = useCallback(
    async (updated: MedItem[]) => {
      setMeds(updated);
      await saveMedications(updated, user?.id);
      const n = (settings?.notifications ?? {}) as Record<string, any>;
      await syncBloomAlerts({
        prefs: {
          medicationReminder: n.medicationReminder !== false,
          countdownReminder: n.countdownReminder !== false,
          specialDateReminder: n.specialDateReminder !== false,
          periodReminder: n.periodReminder !== false,
          reminderOffsets: n.reminderOffsets ?? [30, 7, 3, 1],
        },
        userId: user?.id,
      });
    },
    [settings, user?.id],
  );

  useEffect(() => {
    void loadMedications(user?.id).then(setMeds);
    void ensureNotificationPermission();
  }, [user?.id]);

  const takenToday = (med: MedItem, time: string) => med.takenOn?.[time] === todayKey();

  const toggleTaken = (id: string, time: string) => {
    triggerHaptic('light');
    const updated = meds.map((m) => {
      if (m.id !== id) return m;
      const takenOn = { ...(m.takenOn || {}) };
      if (takenOn[time] === todayKey()) delete takenOn[time];
      else takenOn[time] = todayKey();
      return { ...m, takenOn };
    });
    void persist(updated);
  };

  const addMed = async () => {
    if (!nameInput.trim()) {
      Alert.alert('Ad gerekli', 'İlaç veya vitamin adını yazın.');
      return;
    }
    const uniqueTimes = [...new Set(times.filter(Boolean))].sort();
    if (!uniqueTimes.length) {
      Alert.alert('Saat seçin', 'En az bir alınış saati belirleyin.');
      return;
    }
    const ok = await ensureNotificationPermission();
    const newItem: MedItem = {
      id: Date.now().toString(),
      name: nameInput.trim(),
      dosage: dosageInput.trim() || '1 adet',
      times: uniqueTimes,
      takenOn: {},
    };
    await persist([...meds, newItem]);
    triggerHaptic('success');
    setNameInput('');
    setTimes(['09:00']);
    Alert.alert(
      'Eklendi',
      ok
        ? `"${newItem.name}" için ${uniqueTimes.join(', ')} saatlerinde hatırlatma kuruldu.`
        : 'Kayıt eklendi. Bildirim almak için telefon ayarlarından izin verin.',
    );
  };

  const deleteMed = (id: string) => {
    Alert.alert('Silinsin mi?', 'Bu kayıt listeden ve hatırlatmalardan kaldırılır.', [
      { text: 'Vazgeç', style: 'cancel' },
      { text: 'Sil', style: 'destructive', onPress: () => void persist(meds.filter((m) => m.id !== id)) },
    ]);
  };

  const onPickTime = (_event: any, date?: Date) => {
    if (Platform.OS === 'android') setPickerFor(null);
    if (!date || pickerFor == null) return;
    const hh = String(date.getHours()).padStart(2, '0');
    const mm = String(date.getMinutes()).padStart(2, '0');
    setTimes((prev) => prev.map((t, i) => (i === pickerFor ? `${hh}:${mm}` : t)));
  };

  const pending = meds.reduce((acc, m) => acc + m.times.filter((t) => !takenToday(m, t)).length, 0);

  return (
    <EditorialScreen
      keyboardAware
      kicker="Günlük düzen"
      title="İlaç ve vitamin takibi"
      subtitle={pending === 0 ? 'Bugünkü dozlar tamamlandı' : `Bugün ${pending} doz bekliyor`}
    >
      <RevealView delay={30}>
        <View style={[styles.addCard, { backgroundColor: colors.cardElevated, borderColor: colors.border }]}>
          <Text style={[styles.addTitle, { color: colors.text }]}>Yeni kayıt ekle</Text>
          <TextInput
            style={[
              styles.input,
              { color: colors.text, borderColor: colors.border, backgroundColor: colors.background },
            ]}
            placeholder="Ad (ör. Folik asit)"
            placeholderTextColor={colors.textMuted}
            value={nameInput}
            onChangeText={setNameInput}
          />
          <TextInput
            style={[
              styles.input,
              { color: colors.text, borderColor: colors.border, backgroundColor: colors.background },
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
                    triggerHaptic('light');
                    setTimes(p.hours);
                  }}
                  style={[
                    styles.chip,
                    {
                      backgroundColor: active ? colors.floTeal : colors.background,
                      borderColor: active ? colors.floTeal : colors.border,
                    },
                  ]}
                >
                  <Text style={[styles.chipText, { color: active ? '#FFFFFF' : colors.text }]}>{p.label}</Text>
                </Pressable>
              );
            })}
          </View>

          <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>Saatler</Text>
          {times.map((t, idx) => (
            <View key={`${t}-${idx}`} style={styles.timeRow}>
              <Pressable
                style={[styles.timeBtn, { borderColor: colors.border, backgroundColor: colors.background }]}
                onPress={() => setPickerFor(idx)}
              >
                <Ionicons name="time-outline" size={18} color={colors.floTeal} />
                <Text style={[styles.timeText, { color: colors.text }]}>{t}</Text>
              </Pressable>
              {times.length > 1 ? (
                <Pressable onPress={() => setTimes(times.filter((_, i) => i !== idx))} hitSlop={8}>
                  <Ionicons name="close-circle-outline" size={22} color={colors.textMuted} />
                </Pressable>
              ) : null}
            </View>
          ))}
          {times.length < 6 ? (
            <Pressable onPress={() => setTimes([...times, '12:00'])} style={styles.addTimeBtn}>
              <Ionicons name="add-outline" size={18} color={colors.floTeal} />
              <Text style={[styles.addTimeText, { color: colors.floTeal }]}>Başka bir saat ekle</Text>
            </Pressable>
          ) : null}

          {pickerFor != null ? (
            <>
              <DateTimePicker
                value={toDate(times[pickerFor] || '09:00')}
                mode="time"
                is24Hour
                display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                onChange={onPickTime}
              />
              {Platform.OS === 'ios' ? (
                <Pressable onPress={() => setPickerFor(null)} style={styles.iosConfirm}>
                  <Text style={[styles.iosConfirmText, { color: colors.floTeal }]}>Saati onayla</Text>
                </Pressable>
              ) : null}
            </>
          ) : null}

          <SpringButton
            title="Kaydet ve hatırlat"
            icon="notifications-outline"
            onPress={() => void addMed()}
            style={styles.submitBtn}
          />
        </View>
      </RevealView>

      <RevealView delay={80}>
        <EditorialSectionHeader title="Bugünkü dozlar" />
        {meds.length === 0 ? (
          <EditorialEmptyState
            icon="medkit-outline"
            title="Henüz ilaç veya vitamin yok"
            message="Saatleri yukarıdan seçtiğinizde günlük hatırlatmalar otomatik kurulur."
          />
        ) : (
          meds.map((med) => (
            <View
              key={med.id}
              style={[styles.medCard, { backgroundColor: colors.card, borderColor: colors.border }]}
            >
              <View style={styles.medHead}>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.medName, { color: colors.text }]}>{med.name}</Text>
                  <Text style={[styles.medSub, { color: colors.textMuted }]}>{med.dosage}</Text>
                </View>
                <Pressable onPress={() => deleteMed(med.id)} hitSlop={8}>
                  <Ionicons name="trash-outline" size={18} color={colors.textMuted} />
                </Pressable>
              </View>
              {med.times.map((t) => {
                const done = takenToday(med, t);
                return (
                  <Pressable key={t} style={styles.doseRow} onPress={() => toggleTaken(med.id, t)}>
                    <Ionicons
                      name={done ? 'checkmark-circle' : 'ellipse-outline'}
                      size={23}
                      color={done ? colors.success : colors.textMuted}
                    />
                    <Text
                      style={[
                        styles.doseText,
                        {
                          color: done ? colors.textMuted : colors.text,
                          textDecorationLine: done ? 'line-through' : 'none',
                        },
                      ]}
                    >
                      {t} · {done ? 'alındı' : 'bekliyor'}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          ))
        )}
      </RevealView>
    </EditorialScreen>
  );
}

const styles = StyleSheet.create({
  addCard: {
    padding: 16,
    borderRadius: 22,
    borderWidth: 1,
    marginBottom: 18,
  },
  addTitle: {
    fontSize: 15,
    fontFamily: Fonts.sansBold,
    marginBottom: 10,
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
  },
  addTimeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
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
    borderRadius: 18,
    borderWidth: 1,
    marginBottom: 10,
  },
  medHead: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  medName: {
    fontSize: 15,
    fontFamily: Fonts.sansBold,
  },
  medSub: {
    fontSize: 12,
    fontFamily: Fonts.sansRegular,
    marginTop: 2,
  },
  doseRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 7,
  },
  doseText: {
    fontSize: 13.5,
    fontFamily: Fonts.sansMedium,
  },
});
