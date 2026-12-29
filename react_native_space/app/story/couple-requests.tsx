import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/src/theme/useTheme';
import { Fonts } from '@/src/theme/typography';
import { getErrorMessage } from '@/src/api/customFetch';
import { useKeyboardOverlap } from '@/src/hooks/useKeyboardOverlap';
import {
  useCoupleNudges,
  useDeleteNudge,
  useReplyNudge,
  useSendNudge,
  useTransferNudgeToChat,
} from '@/src/api/bloomClient';
import { EditorialEmptyState, EditorialScreen } from '@/src/components/ScreenShell';
import { triggerHaptic } from '@/src/components/MotionKit';

const QUICK = ['Birazdan olur', 'Şimdi geliyorum', 'Akşam konuşalım', 'Şimdi uygun değil'];

function iconForNudge(id: string): keyof typeof Ionicons.glyphMap {
  if (id.includes('massage')) return 'hand-left-outline';
  if (id.includes('calm')) return 'leaf-outline';
  if (id.includes('hug')) return 'happy-outline';
  if (id.includes('tea') || id.includes('coffee')) return 'cafe-outline';
  if (id.includes('food')) return 'restaurant-outline';
  return 'heart-outline';
}

export default function CoupleRequestsScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const keyboardOverlap = useKeyboardOverlap();
  const { data, isLoading, error } = useCoupleNudges();
  const sendNudge = useSendNudge();
  const replyNudge = useReplyNudge();
  const deleteNudge = useDeleteNudge();
  const transfer = useTransferNudgeToChat();
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [newComment, setNewComment] = useState('');
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const catalog = data?.catalog ?? [];
  const items = data?.items ?? [];

  const flash = (message: string) => {
    setToast(message);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 2200);
  };

  useEffect(
    () => () => {
      if (toastTimer.current) clearTimeout(toastTimer.current);
    },
    [],
  );

  const send = (type: string, label: string) => {
    triggerHaptic('medium');
    const comment = newComment.trim();
    setNewComment('');
    flash(`${label} gönderildi`);
    sendNudge.mutate(
      { type, comment: comment || undefined },
      {
        onError: (err) => {
          setNewComment(comment);
          setToast(null);
          Alert.alert('Gönderilemedi', getErrorMessage(err, 'Biraz bekleyip tekrar deneyin.'));
        },
      },
    );
  };

  const toChat = (nudgeId: string) => {
    transfer.mutate(nudgeId, {
      onSuccess: () => router.push('/story/couple-chat'),
      onError: (err) => Alert.alert('Aktarılamadı', getErrorMessage(err)),
    });
  };

  const remove = (nudgeId: string, label: string) => {
    Alert.alert('İsteği kaldır', `"${label}" listeden silinsin mi?`, [
      { text: 'Vazgeç', style: 'cancel' },
      {
        text: 'Kaldır',
        style: 'destructive',
        onPress: () =>
          deleteNudge.mutate(nudgeId, {
            onError: (err) => Alert.alert('Silinemedi', getErrorMessage(err, 'İstek kaldırılamadı.')),
          }),
      },
    ]);
  };

  const reply = (nudgeId: string, body?: string) => {
    const text = (body ?? drafts[nudgeId] ?? '').trim();
    if (!text) return;
    triggerHaptic('light');
    setDrafts((d) => ({ ...d, [nudgeId]: '' }));
    flash('Yanıt iletildi');
    replyNudge.mutate(
      { nudgeId, body: text },
      {
        onError: (err) => {
          setDrafts((d) => ({ ...d, [nudgeId]: text }));
          setToast(null);
          Alert.alert('Yanıt gitmedi', getErrorMessage(err));
        },
      },
    );
  };

  return (
    <EditorialScreen
      kicker="Küçük dokunuşlar"
      title="İstekler"
      subtitle="Tek dokunuşla partnerinize haber verin"
      contentContainerStyle={{ paddingBottom: 40 + keyboardOverlap }}
      rightAction={
        <Pressable
          onPress={() => router.push('/story/couple-chat')}
          style={[styles.iconBtn, { backgroundColor: colors.accentLight, borderColor: colors.border }]}
        >
          <Ionicons name="chatbubble-outline" size={18} color={colors.primary} />
        </Pressable>
      }
    >
      {toast ? (
        <View style={[styles.toast, { backgroundColor: colors.primary }]}>
          <Ionicons name="checkmark-circle-outline" size={17} color="#FFFFFF" />
          <Text style={styles.toastText}>{toast}</Text>
        </View>
      ) : null}

      {isLoading && !data ? (
        <ActivityIndicator style={{ marginTop: 40 }} color={colors.primary} />
      ) : error && !data ? (
        <EditorialEmptyState
          icon="link-outline"
          title="Partner bağlantısı gerekli"
          message="İstek göndermek için önce partner koduyla eşleşebilirsiniz."
        />
      ) : (
        <>
          <Text style={[styles.section, { color: colors.text }]}>Şimdi gönder</Text>
          <TextInput
            style={[
              styles.noteInput,
              { color: colors.text, backgroundColor: colors.card, borderColor: colors.border },
            ]}
            placeholder="Kısa bir not ekleyebilirsiniz (isteğe bağlı)"
            placeholderTextColor={colors.textMuted}
            value={newComment}
            onChangeText={setNewComment}
          />

          <View style={styles.grid}>
            {catalog.map((item) => (
              <Pressable
                key={item.id}
                onPress={() => send(item.id, item.label)}
                style={({ pressed }) => [
                  styles.nudgeBtn,
                  { backgroundColor: colors.card, borderColor: colors.border },
                  pressed && { opacity: 0.72, transform: [{ scale: 0.98 }] },
                ]}
              >
                <View style={[styles.nudgeIcon, { backgroundColor: colors.accentLight }]}>
                  <Ionicons name={iconForNudge(item.id)} size={20} color={colors.primary} />
                </View>
                <Text style={[styles.nudgeLabel, { color: colors.text }]}>{item.label}</Text>
              </Pressable>
            ))}
          </View>

          <Text style={[styles.section, { color: colors.text, marginTop: 22 }]}>Son istekler</Text>
          {items.length === 0 ? (
            <EditorialEmptyState
              icon="hand-left-outline"
              title="Henüz istek yok"
              message="Yukarıdaki seçeneklerden birine dokunarak ilk isteği iletebilirsiniz."
            />
          ) : (
            items.map((n) => (
              <View key={n.id} style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
                <View style={styles.cardTop}>
                  <Text style={[styles.cardTitle, { color: colors.text, flex: 1 }]}>
                    {n.fromMe ? 'Siz' : 'Partneriniz'} · {n.label}
                    {n.status === 'sending' ? ' · gönderiliyor' : ''}
                  </Text>
                  <Pressable onPress={() => remove(n.id, n.label)} hitSlop={8} disabled={deleteNudge.isPending}>
                    <Ionicons name="trash-outline" size={17} color="#B94A48" />
                  </Pressable>
                </View>
                <Text style={[styles.cardBody, { color: colors.textSecondary }]}>{n.body}</Text>

                {n.replies.map((r) => (
                  <View key={r.id} style={[styles.reply, { backgroundColor: colors.inputBg }]}>
                    <Text style={[styles.replyText, { color: colors.text }]}>
                      <Text style={{ fontFamily: Fonts.sansBold }}>{r.fromMe ? 'Siz: ' : 'Partner: '}</Text>
                      {r.body}
                    </Text>
                  </View>
                ))}

                <Pressable
                  onPress={() => toChat(n.id)}
                  disabled={transfer.isPending}
                  style={[styles.toChatBtn, { borderColor: colors.border, backgroundColor: colors.inputBg }]}
                >
                  <Ionicons name="arrow-forward-circle-outline" size={15} color={colors.primary} />
                  <Text style={[styles.toChatText, { color: colors.primary }]}>Sohbete aktar</Text>
                </Pressable>

                <View style={styles.quickRow}>
                  {QUICK.map((q) => (
                    <Pressable
                      key={q}
                      onPress={() => reply(n.id, q)}
                      style={[styles.chip, { borderColor: colors.border, backgroundColor: colors.inputBg }]}
                    >
                      <Text style={[styles.chipText, { color: colors.textSecondary }]}>{q}</Text>
                    </Pressable>
                  ))}
                </View>

                <View style={styles.replyRow}>
                  <TextInput
                    style={[styles.replyInput, { color: colors.text, backgroundColor: colors.inputBg }]}
                    placeholder="Yanıt yaz"
                    placeholderTextColor={colors.textMuted}
                    value={drafts[n.id] ?? ''}
                    onChangeText={(v) => setDrafts((d) => ({ ...d, [n.id]: v }))}
                  />
                  <Pressable onPress={() => reply(n.id)} style={[styles.miniSend, { backgroundColor: colors.primary }]}>
                    <Ionicons name="send" size={14} color="#FFFFFF" />
                  </Pressable>
                </View>
              </View>
            ))
          )}
        </>
      )}
    </EditorialScreen>
  );
}

const styles = StyleSheet.create({
  iconBtn: { width: 38, height: 38, borderRadius: 19, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  toast: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 14,
  },
  toastText: { fontFamily: Fonts.sansBold, color: '#FFFFFF', fontSize: 13, flex: 1 },
  section: { fontFamily: Fonts.serifSemiBold, fontSize: 18, marginBottom: 10 },
  noteInput: {
    height: 46,
    borderRadius: 15,
    borderWidth: 1,
    paddingHorizontal: 14,
    fontFamily: Fonts.sansRegular,
    fontSize: 13.5,
    marginBottom: 12,
  },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 10 },
  nudgeBtn: {
    width: '48.4%',
    borderRadius: 18,
    borderWidth: 1,
    paddingVertical: 14,
    paddingHorizontal: 10,
    alignItems: 'center',
    gap: 8,
  },
  nudgeIcon: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center' },
  nudgeLabel: { fontFamily: Fonts.sansBold, fontSize: 13.5 },
  card: { borderWidth: 1, borderRadius: 18, padding: 14, marginBottom: 10 },
  cardTop: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  cardTitle: { fontFamily: Fonts.sansBold, fontSize: 14 },
  cardBody: { fontFamily: Fonts.sansRegular, fontSize: 13, marginTop: 4, marginBottom: 8 },
  reply: { borderRadius: 11, padding: 9, marginBottom: 6 },
  replyText: { fontFamily: Fonts.sansRegular, fontSize: 13 },
  toChatBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 5,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 5,
    marginVertical: 6,
  },
  toChatText: { fontFamily: Fonts.sansBold, fontSize: 12 },
  quickRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 9 },
  chip: { borderWidth: 1, borderRadius: 12, paddingHorizontal: 9, paddingVertical: 5 },
  chipText: { fontFamily: Fonts.sansMedium, fontSize: 11.5 },
  replyRow: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  replyInput: { flex: 1, height: 42, borderRadius: 13, paddingHorizontal: 12, fontFamily: Fonts.sansRegular, fontSize: 13.5 },
  miniSend: { width: 42, height: 42, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
});
