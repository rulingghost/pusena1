import React, { useCallback, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import { Colors } from '@/src/theme/colors';
import { Fonts } from '@/src/theme/typography';
import { useTheme } from '@/src/theme/useTheme';
import {
  addCustomCoupleTool,
  hideCoupleTool,
  loadCoupleTools,
  restoreCoupleTool,
  type CoupleTool,
} from '@/src/utils/coupleTools';
import { SmoothModalSheet, SpringButton, SpringCard, triggerHaptic } from '@/src/components/MotionKit';

export function CoupleToolsGrid({ isPaired }: { isPaired: boolean }) {
  const { colors } = useTheme();
  const router = useRouter();
  const [visible, setVisible] = useState<CoupleTool[]>([]);
  const [hidden, setHidden] = useState<CoupleTool[]>([]);
  const [manage, setManage] = useState(false);
  const [noteTool, setNoteTool] = useState<CoupleTool | null>(null);
  const [newTitle, setNewTitle] = useState('');
  const [newNote, setNewNote] = useState('');

  const reload = useCallback(async () => {
    const data = await loadCoupleTools();
    setVisible(data.visible);
    setHidden(data.hidden);
  }, []);

  useFocusEffect(
    useCallback(() => {
      reload();
    }, [reload]),
  );

  const openTool = (tool: CoupleTool) => {
    if (!isPaired) return;
    triggerHaptic('light');
    if (tool.route) {
      router.push(tool.route as any);
      return;
    }
    setNoteTool(tool);
  };

  const addTool = async () => {
    const title = newTitle.trim();
    if (!title) return;
    triggerHaptic('success');
    await addCustomCoupleTool({
      title,
      sub: 'Ortak not',
      icon: 'bookmark',
      color: colors.primary,
      note: newNote.trim() || 'Kısa bir ortak not.',
    });
    setNewTitle('');
    setNewNote('');
    await reload();
  };

  return (
    <View>
      <View style={styles.head}>
        <Text style={[styles.heading, { color: colors.text }]}>Çift Araçları</Text>
        {isPaired && (
          <Pressable
            onPress={() => {
              triggerHaptic('selection');
              setManage(true);
            }}
            style={[styles.editPill, { backgroundColor: colors.accentLight }]}
          >
            <Ionicons name="options-outline" size={14} color={colors.primary} />
            <Text style={[styles.editPillText, { color: colors.primary }]}>Düzenle</Text>
          </Pressable>
        )}
      </View>

      {!isPaired ? (
        <View style={[styles.lockCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={[styles.lockIconBox, { backgroundColor: colors.accentLight }]}>
            <Ionicons name="lock-closed" size={20} color={colors.primary} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.lockTitle, { color: colors.text }]}>Partner eşleşmesi bekleniyor</Text>
            <Text style={[styles.lockBody, { color: colors.textSecondary }]}>
              Sohbet, tatlı istekler, konum, günün sorusu ve notlar eşleştikten sonra açılır.
            </Text>
          </View>
        </View>
      ) : (
        <View style={styles.grid}>
          {visible.map((tool, idx) => (
            <View key={tool.id} style={styles.cardWrap}>
              <SpringCard
                delay={idx * 35}
                style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}
                onPress={() => openTool(tool)}
              >
                <View style={[styles.icon, { backgroundColor: tool.color + '1C' }]}>
                  <Ionicons name={tool.icon as any} size={21} color={tool.color} />
                </View>
                <Text style={[styles.title, { color: colors.text }]}>{tool.title}</Text>
                <Text style={[styles.sub, { color: colors.textMuted }]} numberOfLines={1}>
                  {tool.sub}
                </Text>
              </SpringCard>
            </View>
          ))}
        </View>
      )}

      <SmoothModalSheet
        visible={manage}
        onClose={() => setManage(false)}
        title="Çift Araçlarını Düzenle"
        subtitle="Görünmesini istediğin araçları seç veya ortak not ekle"
      >
        <View style={{ gap: 6 }}>
          {visible.map((tool) => (
            <View key={tool.id} style={styles.row}>
              <Text style={[styles.rowTitle, { color: colors.text }]}>{tool.title}</Text>
              <Pressable
                onPress={async () => {
                  triggerHaptic('selection');
                  await hideCoupleTool(tool.id);
                  await reload();
                }}
              >
                <Text style={{ color: Colors.danger, fontFamily: Fonts.sansBold, fontSize: 12.5 }}>Çıkar</Text>
              </Pressable>
            </View>
          ))}
          {hidden.map((tool) => (
            <View key={tool.id} style={styles.row}>
              <Text style={[styles.rowTitle, { color: colors.textMuted }]}>{tool.title}</Text>
              <Pressable
                onPress={async () => {
                  triggerHaptic('selection');
                  await restoreCoupleTool(tool.id);
                  await reload();
                }}
              >
                <Text style={{ color: colors.floTeal, fontFamily: Fonts.sansBold, fontSize: 12.5 }}>Ekle</Text>
              </Pressable>
            </View>
          ))}

          <Text style={[styles.addLabel, { color: colors.textSecondary }]}>Yeni küçük ortak not</Text>
          <TextInput
            value={newTitle}
            onChangeText={setNewTitle}
            placeholder="Başlık"
            placeholderTextColor={colors.textMuted}
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.inputBg }]}
          />
          <TextInput
            value={newNote}
            onChangeText={setNewNote}
            placeholder="Kısa not (isteğe bağlı)"
            placeholderTextColor={colors.textMuted}
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.inputBg }]}
          />
          <SpringButton title="Not Aracı Ekle" icon="add-circle" onPress={addTool} style={{ marginTop: 4 }} />
        </View>
      </SmoothModalSheet>

      <SmoothModalSheet
        visible={!!noteTool}
        onClose={() => setNoteTool(null)}
        title={noteTool?.title}
        subtitle="Ortak Notunuz"
      >
        <View style={{ gap: 16 }}>
          <Text style={[styles.lockBody, { color: colors.text }]}>{noteTool?.note}</Text>
          <SpringButton title="Tamam" onPress={() => setNoteTool(null)} />
        </View>
      </SmoothModalSheet>
    </View>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 },
  heading: { fontFamily: Fonts.serifSemiBold, fontSize: 20 },
  editPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 14,
  },
  editPillText: { fontFamily: Fonts.sansBold, fontSize: 12 },
  lockCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 22,
    padding: 16,
    marginBottom: 18,
    gap: 14,
  },
  lockIconBox: {
    width: 44,
    height: 44,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  lockTitle: { fontFamily: Fonts.sansBold, fontSize: 14.5 },
  lockBody: { fontFamily: Fonts.sansRegular, fontSize: 13, lineHeight: 19, marginTop: 2 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 14 },
  cardWrap: { width: '48.2%' },
  card: { padding: 15, borderRadius: 22, borderWidth: 1 },
  icon: {
    width: 42,
    height: 42,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  title: { fontFamily: Fonts.sansBold, fontSize: 14, marginBottom: 2 },
  sub: { fontFamily: Fonts.sansRegular, fontSize: 11.5 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 8 },
  rowTitle: { fontFamily: Fonts.sansSemiBold, fontSize: 14, flex: 1, paddingRight: 8 },
  addLabel: { fontFamily: Fonts.sansBold, fontSize: 12, marginTop: 10, marginBottom: 4 },
  input: {
    borderWidth: 1,
    borderRadius: 14,
    height: 46,
    paddingHorizontal: 14,
    marginBottom: 6,
    fontFamily: Fonts.sansRegular,
    fontSize: 14,
  },
});
