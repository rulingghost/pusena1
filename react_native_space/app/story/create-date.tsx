import React, { useState } from 'react';
import { Alert, Pressable, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useQueryClient } from '@tanstack/react-query';
import { useTheme } from '@/src/theme/useTheme';
import { Fonts } from '@/src/theme/typography';
import { useSpecialDatesControllerCreate } from '@/src/api/generated/api';
import { DatePickerModal } from '@/src/components/DatePickerModal';
import { localDateKey } from '@/src/utils/dateOnly';
import { EditorialScreen } from '@/src/components/ScreenShell';
import { RevealView, SpringButton, triggerHaptic } from '@/src/components/MotionKit';

const REMINDER_OPTIONS = [
  { value: 1, label: '1 gün önce' },
  { value: 7, label: '1 hafta önce' },
  { value: 30, label: '1 ay önce' },
] as const;

export default function CreateDateScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const queryClient = useQueryClient();
  const createMutation = useSpecialDatesControllerCreate();

  const [title, setTitle] = useState('');
  const [date, setDate] = useState(new Date());
  const [description, setDescription] = useState('');
  const [isRecurring, setIsRecurring] = useState(true);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [reminderDays, setReminderDays] = useState<number[]>([1, 7]);

  const toggleReminder = (val: number) => {
    triggerHaptic('selection');
    setReminderDays((prev) => (prev.includes(val) ? prev.filter((v) => v !== val) : [...prev, val]));
  };

  const handleSave = () => {
    if (!title.trim()) {
      Alert.alert('Uyarı', 'Lütfen bir başlık girin.');
      return;
    }
    createMutation.mutate(
      {
        data: {
          title: title.trim(),
          date: localDateKey(date),
          description: description.trim() || undefined,
          isRecurring,
          reminderDaysList: reminderDays,
        },
      },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: ['/api/special-dates'] });
          queryClient.invalidateQueries({ queryKey: ['/api/dashboard'] });
          triggerHaptic('success');
          Alert.alert('Kaydedildi', 'Özel gününüz eklendi.');
          router.back();
        },
        onError: () => Alert.alert('Hata', 'Özel gün eklenemedi.'),
      },
    );
  };

  return (
    <EditorialScreen
      kicker="Ortak takvim"
      title="Özel gün ekle"
      subtitle="Yıldönümü, doğum günü veya unutmak istemediğiniz tarihler"
      keyboardAware
    >
      <RevealView delay={25}>
        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.label, { color: colors.text }]}>Başlık</Text>
          <View style={[styles.inputBox, { backgroundColor: colors.inputBg, borderColor: colors.border }]}>
            <Ionicons name="gift-outline" size={18} color={colors.primary} />
            <TextInput
              style={[styles.input, { color: colors.text }]}
              value={title}
              onChangeText={setTitle}
              placeholder="Örn. İlk buluşma, doğum günü"
              placeholderTextColor={colors.textMuted}
            />
          </View>

          <Text style={[styles.label, { color: colors.text }]}>Tarih</Text>
          <Pressable
            style={[styles.inputBox, { backgroundColor: colors.inputBg, borderColor: colors.border }]}
            onPress={() => {
              triggerHaptic('selection');
              setShowDatePicker(true);
            }}
          >
            <Ionicons name="calendar-outline" size={18} color={colors.primary} />
            <Text style={[styles.inputText, { color: colors.text }]}>
              {date.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' })}
            </Text>
          </Pressable>

          <DatePickerModal
            visible={showDatePicker}
            selectedDate={date}
            onSelect={(d) => {
              setDate(d);
              setShowDatePicker(false);
            }}
            onClose={() => setShowDatePicker(false)}
            accentColor={colors.primary}
          />

          <Text style={[styles.label, { color: colors.text }]}>Not (isteğe bağlı)</Text>
          <TextInput
            style={[styles.textArea, { backgroundColor: colors.inputBg, color: colors.text, borderColor: colors.border }]}
            value={description}
            onChangeText={setDescription}
            placeholder="Kısa bir açıklama yazabilirsiniz"
            placeholderTextColor={colors.textMuted}
            multiline
            numberOfLines={3}
            textAlignVertical="top"
          />

          <View style={[styles.switchRow, { borderTopColor: colors.border, borderBottomColor: colors.border }]}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.switchLabel, { color: colors.text }]}>Her yıl tekrarla</Text>
              <Text style={[styles.switchSub, { color: colors.textMuted }]}>Yıldönümü gibi her yıl hatırlatılsın</Text>
            </View>
            <Switch
              value={isRecurring}
              onValueChange={setIsRecurring}
              trackColor={{ true: colors.primary, false: colors.border }}
              thumbColor="#FFFFFF"
            />
          </View>

          <Text style={[styles.label, { color: colors.text, marginTop: 14 }]}>Hatırlatma zamanı</Text>
          <View style={styles.reminderRow}>
            {REMINDER_OPTIONS.map((opt) => {
              const selected = reminderDays.includes(opt.value);
              return (
                <Pressable
                  key={opt.value}
                  style={[
                    styles.reminderChip,
                    {
                      backgroundColor: selected ? colors.accentLight : colors.inputBg,
                      borderColor: selected ? colors.primary : colors.border,
                    },
                  ]}
                  onPress={() => toggleReminder(opt.value)}
                >
                  <Ionicons
                    name={selected ? 'checkmark-circle' : 'ellipse-outline'}
                    size={16}
                    color={selected ? colors.primary : colors.textMuted}
                  />
                  <Text
                    style={[
                      styles.reminderChipText,
                      { color: selected ? colors.primary : colors.textSecondary },
                    ]}
                  >
                    {opt.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <View style={{ marginTop: 20 }}>
            <SpringButton
              title={createMutation.isPending ? 'Kaydediliyor...' : 'Özel günü kaydet'}
              icon="checkmark-circle-outline"
              onPress={handleSave}
              loading={createMutation.isPending}
              disabled={createMutation.isPending}
            />
          </View>
        </View>
      </RevealView>
    </EditorialScreen>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 22, padding: 18, borderWidth: 1 },
  label: { fontFamily: Fonts.sansSemiBold, fontSize: 13, marginBottom: 6, marginTop: 10 },
  inputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderRadius: 15,
    paddingHorizontal: 14,
    height: 50,
  },
  input: { flex: 1, fontFamily: Fonts.sansRegular, fontSize: 14.5 },
  inputText: { fontFamily: Fonts.sansMedium, fontSize: 14.5 },
  textArea: {
    borderWidth: 1,
    borderRadius: 15,
    padding: 13,
    fontFamily: Fonts.sansRegular,
    fontSize: 14,
    minHeight: 82,
  },
  switchRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 14,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    marginTop: 14,
  },
  switchLabel: { fontFamily: Fonts.sansSemiBold, fontSize: 14.5 },
  switchSub: { fontFamily: Fonts.sansRegular, fontSize: 12, marginTop: 2 },
  reminderRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 4 },
  reminderChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 13,
    borderWidth: 1,
  },
  reminderChipText: { fontFamily: Fonts.sansSemiBold, fontSize: 12.5 },
});
