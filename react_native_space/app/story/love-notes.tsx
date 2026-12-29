import React, { useEffect, useRef, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/src/theme/useTheme';
import { Fonts } from '@/src/theme/typography';
import { AppImages } from '@/src/theme/images';
import { getErrorMessage } from '@/src/api/customFetch';
import { useKeyboardOverlap } from '@/src/hooks/useKeyboardOverlap';
import { useCoupleMessages, usePartnerInfo, useSendCoupleMessage } from '@/src/api/bloomClient';
import { EditorialEmptyState, EditorialScreen, IllustratedBanner } from '@/src/components/ScreenShell';
import { RevealView, SpringButton, triggerHaptic } from '@/src/components/MotionKit';

interface NoteItem {
  id: string;
  sender: string;
  message: string;
  date: string;
}

const TEMPLATES = [
  'Bugün yanında olmak için teşekkürler. İyi ki hayatımdasın.',
  'Günün nasıl geçti bilmiyorum ama akşam biraz dinlenmeye vaktin olursa birlikte çay içelim.',
  'Zor bir gün olursa haber ver; elimden geleni yaparım.',
  'Küçük şeyleri bile birlikte paylaştığımız için kendimi şanslı hissediyorum.',
  'Bugün biraz yorgun görünüyordun; işlerini hafifletebileceğim bir şey varsa söyle.',
];

export default function LoveNotesScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const { data: partnerInfo, isLoading: partnerLoading } = usePartnerInfo();
  const isPaired = Boolean(partnerInfo?.isPaired || partnerInfo?.paired);
  const { data: chat } = useCoupleMessages(isPaired);
  const sendNote = useSendCoupleMessage();

  const [customMsg, setCustomMsg] = useState('');
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const keyboardOverlap = useKeyboardOverlap();

  const sentNotes: NoteItem[] = (chat?.items ?? [])
    .filter((m) => m.kind === 'note')
    .slice()
    .reverse()
    .map((m) => ({
      id: m.id,
      sender: m.fromMe ? 'Siz' : partnerInfo?.pairedUserName || partnerInfo?.partnerName || 'Partneriniz',
      message: m.body.replace(/^💌\s*/, ''),
      date: new Date(m.createdAt).toLocaleString('tr-TR', {
        hour: '2-digit',
        minute: '2-digit',
        day: 'numeric',
        month: 'short',
      }),
    }));

  const flash = (message: string) => {
    setToast(message);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 2400);
  };

  useEffect(
    () => () => {
      if (toastTimer.current) clearTimeout(toastTimer.current);
    },
    [],
  );

  const handleSend = (text: string) => {
    const body = text.trim();
    if (!body) return;

    if (!isPaired && !partnerLoading && partnerInfo) {
      Alert.alert('Önce eşleşin', 'Not iletmek için partner koduyla bağlanın.', [
        { text: 'Tamam', style: 'cancel' },
        { text: 'Bağlan', onPress: () => router.push('/tabs/story') },
      ]);
      return;
    }

    triggerHaptic('light');
    const isCustom = body === customMsg.trim();
    if (isCustom) setCustomMsg('');
    flash('Notunuz partnerinize iletildi');

    sendNote.mutate(
      { body, kind: 'note' },
      {
        onError: (err) => {
          if (isCustom) setCustomMsg(body);
          setToast(null);
          const status = (err as { status?: number } | undefined)?.status;
          if (status === 403) {
            Alert.alert('Önce eşleşin', 'Not iletmek için partner koduyla bağlanın.', [
              { text: 'Tamam', style: 'cancel' },
              { text: 'Bağlan', onPress: () => router.push('/tabs/story') },
            ]);
            return;
          }
          Alert.alert('İletilemedi', getErrorMessage(err, 'Bağlantıyı kontrol edip tekrar deneyin.'));
        },
      },
    );
  };

  return (
    <EditorialScreen
      kicker="Küçük notlar"
      title="Aşk ve teşekkür notları"
      subtitle="İçten, sade birkaç cümle bırakın"
      contentContainerStyle={{ paddingBottom: 40 + keyboardOverlap }}
      keyboardAware
    >
      <IllustratedBanner
        image={AppImages.artCoupleNotes}
        height={152}
        kicker="Kâğıda dökülmüş gibi"
        title="Bazen tek bir cümle yeter"
        subtitle="Gönderdiğiniz notlar doğrudan sohbetinize düşer"
      />

      {toast ? (
        <View style={[styles.toast, { backgroundColor: colors.primary }]}>
          <Ionicons name="checkmark-circle-outline" size={16} color="#FFFFFF" />
          <Text style={styles.toastText}>{toast}</Text>
        </View>
      ) : null}

      <RevealView delay={25}>
        <View style={[styles.sendCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.sendTitle, { color: colors.text }]}>Yeni not yaz</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.inputBg }]}
            placeholder="İçinizden geçen sade bir cümle yazın"
            placeholderTextColor={colors.textMuted}
            multiline
            value={customMsg}
            onChangeText={setCustomMsg}
          />
          <SpringButton
            title="Gönder"
            icon="paper-plane-outline"
            onPress={() => handleSend(customMsg)}
            disabled={!customMsg.trim()}
          />
        </View>
      </RevealView>

      <Text style={[styles.secTitle, { color: colors.text }]}>Hazır notlar</Text>
      <View style={styles.tplList}>
        {TEMPLATES.map((tpl, i) => (
          <Pressable
            key={i}
            style={[styles.tplCard, { backgroundColor: colors.card, borderColor: colors.border }]}
            onPress={() => handleSend(tpl)}
          >
            <Text style={[styles.tplText, { color: colors.text }]}>{tpl}</Text>
            <View style={styles.tplSendRow}>
              <Ionicons name="send-outline" size={13} color={colors.primary} />
              <Text style={[styles.tplSendLbl, { color: colors.primary }]}>Gönder</Text>
            </View>
          </Pressable>
        ))}
      </View>

      <Text style={[styles.secTitle, { color: colors.text, marginTop: 18 }]}>Geçmiş notlar</Text>
      {sentNotes.length === 0 ? (
        <EditorialEmptyState
          icon="mail-outline"
          title="Henüz not yok"
          message="Yazdığınız veya gönderdiğiniz notlar burada saklanır."
        />
      ) : (
        <View style={{ gap: 8 }}>
          {sentNotes.map((n) => (
            <View key={n.id} style={[styles.noteCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <View style={styles.noteTop}>
                <Text style={[styles.noteSender, { color: colors.primary }]}>{n.sender}</Text>
                <Text style={[styles.noteDate, { color: colors.textMuted }]}>{n.date}</Text>
              </View>
              <Text style={[styles.noteMsg, { color: colors.text }]}>{n.message}</Text>
            </View>
          ))}
        </View>
      )}
    </EditorialScreen>
  );
}

const styles = StyleSheet.create({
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
  sendCard: { padding: 16, borderRadius: 22, borderWidth: 1, marginBottom: 18 },
  sendTitle: { fontFamily: Fonts.serifSemiBold, fontSize: 17, marginBottom: 10 },
  input: {
    minHeight: 78,
    borderRadius: 14,
    borderWidth: 1,
    padding: 13,
    fontFamily: Fonts.sansRegular,
    fontSize: 14,
    marginBottom: 12,
    textAlignVertical: 'top',
  },
  secTitle: { fontFamily: Fonts.serifSemiBold, fontSize: 18, marginBottom: 10 },
  tplList: { gap: 8 },
  tplCard: { padding: 14, borderRadius: 16, borderWidth: 1 },
  tplText: { fontFamily: Fonts.serifMedium, fontSize: 14.5, lineHeight: 21, marginBottom: 6 },
  tplSendRow: { flexDirection: 'row', alignItems: 'center', gap: 5, alignSelf: 'flex-end' },
  tplSendLbl: { fontFamily: Fonts.sansBold, fontSize: 12 },
  noteCard: { padding: 14, borderRadius: 16, borderWidth: 1 },
  noteTop: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 },
  noteSender: { fontFamily: Fonts.sansBold, fontSize: 12.5 },
  noteDate: { fontFamily: Fonts.sansRegular, fontSize: 11.5 },
  noteMsg: { fontFamily: Fonts.sansRegular, fontSize: 14, lineHeight: 20 },
});
