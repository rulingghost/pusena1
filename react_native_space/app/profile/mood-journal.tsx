import React, { useEffect, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/src/theme/useTheme';
import { Fonts } from '@/src/theme/typography';
import { AppImages } from '@/src/theme/images';
import { useAuth } from '@/src/contexts/AuthContext';
import { getWellnessData, setWellnessData } from '@/src/utils/wellnessStorage';
import {
  EditorialEmptyState,
  EditorialScreen,
  EditorialSectionHeader,
  IllustratedBanner,
} from '@/src/components/ScreenShell';
import { RevealView, SpringButton, triggerHaptic } from '@/src/components/MotionKit';

const FEATURE_KEY = 'mood_journal';

interface MoodLog {
  id: string;
  moodEmoji: string;
  moodName: string;
  gratitudeText: string;
  notes: string;
  date: string;
  createdAt: string;
}

type MoodOption = {
  icon: keyof typeof Ionicons.glyphMap;
  shortLabel: string;
  name: string;
  toneKey: 'primary' | 'floTeal' | 'warning' | 'accent' | 'textMuted';
};

const MOODS: MoodOption[] = [
  { icon: 'sunny-outline', shortLabel: 'Huzurlu', name: 'Huzurlu ve mutlu', toneKey: 'primary' },
  { icon: 'flash-outline', shortLabel: 'Enerjik', name: 'Enerjik ve canlı', toneKey: 'warning' },
  { icon: 'leaf-outline', shortLabel: 'Sakin', name: 'Sakin ve dingin', toneKey: 'floTeal' },
  { icon: 'water-outline', shortLabel: 'Hassas', name: 'Duygusal ve hassas', toneKey: 'accent' },
  { icon: 'moon-outline', shortLabel: 'Yorgun', name: 'Yorgun ve dinlenmeye ihtiyaç duyan', toneKey: 'textMuted' },
];

const KNOWN_ICONS = new Set<string>(MOODS.map((m) => m.icon));

function resolveMoodIcon(storedIcon: string, moodName: string): keyof typeof Ionicons.glyphMap {
  if (KNOWN_ICONS.has(storedIcon)) {
    return storedIcon as keyof typeof Ionicons.glyphMap;
  }
  const lower = (moodName || '').toLowerCase();
  if (lower.includes('huzurlu') || lower.includes('mutlu')) return 'sunny-outline';
  if (lower.includes('enerjik') || lower.includes('canlı')) return 'flash-outline';
  if (lower.includes('sakin') || lower.includes('dingin')) return 'leaf-outline';
  if (lower.includes('duygusal') || lower.includes('hassas')) return 'water-outline';
  if (lower.includes('yorgun') || lower.includes('bitkin')) return 'moon-outline';
  return 'ellipse-outline';
}

export default function MoodJournalScreen() {
  const { colors } = useTheme();
  const { user } = useAuth();

  const [selectedMood, setSelectedMood] = useState<MoodOption>(MOODS[0]);
  const [gratitude, setGratitude] = useState('');
  const [notes, setNotes] = useState('');
  const [logs, setLogs] = useState<MoodLog[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const getToneColor = (toneKey: MoodOption['toneKey']) => {
    switch (toneKey) {
      case 'floTeal':
        return colors.floTeal;
      case 'warning':
        return colors.warning;
      case 'accent':
        return colors.accent;
      case 'textMuted':
        return colors.textMuted;
      default:
        return colors.primary;
    }
  };

  useEffect(() => {
    let active = true;
    setLoaded(false);
    getWellnessData<MoodLog[]>(FEATURE_KEY, user?.id).then((saved) => {
      if (!active) return;
      setLogs(Array.isArray(saved) ? saved : []);
      setLoaded(true);
    });
    return () => {
      active = false;
    };
  }, [user?.id]);

  useEffect(() => {
    if (!loaded) return;
    void setWellnessData(FEATURE_KEY, logs, user?.id);
  }, [logs, loaded, user?.id]);

  const resetForm = () => {
    setGratitude('');
    setNotes('');
    setEditingId(null);
    setSelectedMood(MOODS[0]);
  };

  const handleSave = () => {
    if (!gratitude.trim() && !notes.trim()) {
      Alert.alert('Eksik alan', 'En azından kısa bir şükür notu veya günlük satırı ekleyin.');
      return;
    }
    triggerHaptic('success');
    if (editingId) {
      setLogs((prev) =>
        prev.map((l) =>
          l.id === editingId
            ? {
                ...l,
                moodEmoji: selectedMood.icon,
                moodName: selectedMood.name,
                gratitudeText: gratitude.trim(),
                notes: notes.trim(),
              }
            : l,
        ),
      );
      resetForm();
      return;
    }
    const now = new Date();
    const newLog: MoodLog = {
      id: `${Date.now()}`,
      moodEmoji: selectedMood.icon,
      moodName: selectedMood.name,
      gratitudeText: gratitude.trim(),
      notes: notes.trim(),
      date: now.toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' }),
      createdAt: now.toISOString(),
    };
    setLogs((prev) => [newLog, ...prev]);
    resetForm();
  };

  const startEdit = (log: MoodLog) => {
    triggerHaptic('light');
    setEditingId(log.id);
    setGratitude(log.gratitudeText);
    setNotes(log.notes);
    const resolvedIcon = resolveMoodIcon(log.moodEmoji, log.moodName);
    setSelectedMood(MOODS.find((m) => m.icon === resolvedIcon) ?? MOODS[0]);
  };

  const remove = (id: string) => {
    Alert.alert('Günlüğü sil', 'Bu kayıt silinsin mi?', [
      { text: 'Vazgeç', style: 'cancel' },
      {
        text: 'Sil',
        style: 'destructive',
        onPress: () => {
          triggerHaptic('light');
          setLogs((prev) => prev.filter((l) => l.id !== id));
          if (editingId === id) resetForm();
        },
      },
    ]);
  };

  const activeTone = getToneColor(selectedMood.toneKey);

  return (
    <EditorialScreen
      keyboardAware
      kicker="İç gözlem"
      title="Duygu ve şükür günlüğü"
      subtitle={editingId ? 'Seçili kaydı düzenliyorsunuz' : 'Yazdıklarınız yalnızca bu cihazda saklanır'}
    >
      <IllustratedBanner
        image={AppImages.artFaqWisdom}
        kicker="Günlük notlar"
        title="Kendine birkaç satır bırak"
        subtitle="İyi hissettiren küçük anları ve duygularını sakin bir yerde sakla"
        height={146}
        style={{ marginBottom: 14 }}
      />
      <RevealView delay={30}>
        <View style={[styles.card, { backgroundColor: colors.cardElevated, borderColor: colors.border }]}>
          <Text style={[styles.cardTitle, { color: colors.text }]}>Bugün nasıl hissediyorsunuz?</Text>
          <View style={styles.moodRow}>
            {MOODS.map((m) => {
              const isSel = selectedMood.icon === m.icon;
              const tone = getToneColor(m.toneKey);
              return (
                <Pressable
                  key={m.icon}
                  style={[
                    styles.moodBtn,
                    {
                      backgroundColor: isSel ? tone + '1A' : colors.background,
                      borderColor: isSel ? tone : colors.border,
                    },
                  ]}
                  onPress={() => {
                    triggerHaptic('light');
                    setSelectedMood(m);
                  }}
                >
                  <Ionicons name={m.icon} size={22} color={isSel ? tone : colors.textMuted} />
                  <Text style={[styles.moodLabel, { color: isSel ? tone : colors.textMuted }]} numberOfLines={1}>
                    {m.shortLabel}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <Text style={[styles.inputLabel, { color: colors.text }]}>İyi ki dediğiniz küçük bir şey</Text>
          <TextInput
            style={[
              styles.input,
              { color: colors.text, borderColor: colors.border, backgroundColor: colors.background },
            ]}
            placeholder="İsteğe bağlı"
            placeholderTextColor={colors.textMuted}
            value={gratitude}
            onChangeText={setGratitude}
          />

          <Text style={[styles.inputLabel, { color: colors.text, marginTop: 10 }]}>Kısa notlar</Text>
          <TextInput
            style={[
              styles.input,
              styles.textArea,
              { color: colors.text, borderColor: colors.border, backgroundColor: colors.background },
            ]}
            placeholder="Bugün zihninizden geçenler"
            placeholderTextColor={colors.textMuted}
            multiline
            value={notes}
            onChangeText={setNotes}
          />

          <SpringButton
            title={editingId ? 'Değişiklikleri kaydet' : 'Günlüğe ekle'}
            icon={editingId ? 'checkmark-outline' : 'add-outline'}
            color={activeTone}
            lipColor={activeTone}
            onPress={handleSave}
            style={styles.saveBtn}
          />
          {editingId ? (
            <Pressable onPress={resetForm} style={styles.cancelEdit}>
              <Text style={[styles.cancelText, { color: colors.textMuted }]}>Düzenlemeyi iptal et</Text>
            </Pressable>
          ) : null}
        </View>
      </RevealView>

      <RevealView delay={80}>
        <EditorialSectionHeader title={`Kayıtlar (${logs.length})`} />
        {loaded && logs.length === 0 ? (
          <EditorialEmptyState
            icon="journal-outline"
            title="Henüz günlük kaydı yok"
            message="Kısa bir şükür notu ya da günün duygusunu yazarak başlayabilirsiniz."
          />
        ) : (
          logs.map((log) => {
            const iconName = resolveMoodIcon(log.moodEmoji, log.moodName);
            const matchedMood = MOODS.find((m) => m.icon === iconName) ?? MOODS[0];
            const tone = getToneColor(matchedMood.toneKey);
            return (
              <View
                key={log.id}
                style={[styles.logCard, { backgroundColor: colors.card, borderColor: colors.border }]}
              >
                <View style={styles.logHeader}>
                  <View style={styles.logHeadLeft}>
                    <View style={[styles.logIconWrap, { backgroundColor: tone + '1A' }]}>
                      <Ionicons name={iconName} size={18} color={tone} />
                    </View>
                    <Text style={[styles.logMood, { color: colors.text }]} numberOfLines={1}>
                      {log.moodName}
                    </Text>
                  </View>
                  <Text style={[styles.logDate, { color: colors.textMuted }]}>{log.date}</Text>
                </View>

                {log.gratitudeText ? (
                  <View style={[styles.gratBox, { backgroundColor: tone + '12', borderColor: tone + '28' }]}>
                    <Text style={[styles.gratLabel, { color: tone }]}>Şükür notu</Text>
                    <Text style={[styles.gratText, { color: colors.text }]}>{log.gratitudeText}</Text>
                  </View>
                ) : null}

                {log.notes ? (
                  <Text style={[styles.notesText, { color: colors.textSecondary }]}>{log.notes}</Text>
                ) : null}

                <View style={styles.actions}>
                  <Pressable onPress={() => startEdit(log)} style={styles.actBtn} hitSlop={6}>
                    <Ionicons name="create-outline" size={16} color={colors.floTeal} />
                    <Text style={[styles.actLabel, { color: colors.floTeal }]}>Düzenle</Text>
                  </Pressable>
                  <Pressable onPress={() => remove(log.id)} style={styles.actBtn} hitSlop={6}>
                    <Ionicons name="trash-outline" size={16} color={colors.danger} />
                    <Text style={[styles.actLabel, { color: colors.danger }]}>Sil</Text>
                  </Pressable>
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
  card: {
    padding: 18,
    borderRadius: 22,
    borderWidth: 1,
    marginBottom: 18,
  },
  cardTitle: {
    fontSize: 15,
    fontFamily: Fonts.sansBold,
    marginBottom: 12,
  },
  moodRow: {
    flexDirection: 'row',
    gap: 6,
    marginBottom: 16,
  },
  moodBtn: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 11,
    paddingHorizontal: 2,
    borderRadius: 14,
    borderWidth: 1,
    gap: 5,
  },
  moodLabel: {
    fontSize: 10.5,
    fontFamily: Fonts.sansSemiBold,
  },
  inputLabel: {
    fontSize: 13,
    fontFamily: Fonts.sansSemiBold,
    marginBottom: 6,
  },
  input: {
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 13,
    paddingVertical: 11,
    fontSize: 13.5,
    fontFamily: Fonts.sansRegular,
    marginBottom: 4,
  },
  textArea: {
    minHeight: 76,
    textAlignVertical: 'top',
  },
  saveBtn: {
    marginTop: 12,
  },
  cancelEdit: {
    marginTop: 10,
    alignItems: 'center',
    paddingVertical: 4,
  },
  cancelText: {
    fontSize: 13,
    fontFamily: Fonts.sansSemiBold,
  },
  logCard: {
    padding: 16,
    borderRadius: 20,
    borderWidth: 1,
    marginBottom: 10,
  },
  logHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
    gap: 10,
  },
  logHeadLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  logIconWrap: {
    width: 34,
    height: 34,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logMood: {
    flex: 1,
    fontSize: 14,
    fontFamily: Fonts.sansBold,
  },
  logDate: {
    fontSize: 12,
    fontFamily: Fonts.sansMedium,
  },
  gratBox: {
    padding: 11,
    borderRadius: 12,
    borderWidth: 1,
    marginVertical: 6,
    gap: 2,
  },
  gratLabel: {
    fontSize: 11,
    fontFamily: Fonts.sansBold,
  },
  gratText: {
    fontSize: 13,
    fontFamily: Fonts.sansRegular,
    lineHeight: 19,
  },
  notesText: {
    fontSize: 13,
    fontFamily: Fonts.sansRegular,
    lineHeight: 19,
    marginTop: 4,
  },
  actions: {
    flexDirection: 'row',
    gap: 18,
    marginTop: 12,
  },
  actBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  actLabel: {
    fontSize: 12.5,
    fontFamily: Fonts.sansSemiBold,
  },
});
