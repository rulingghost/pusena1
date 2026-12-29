import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Keyboard,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/src/theme/useTheme';
import { Fonts } from '@/src/theme/typography';
import { useKeyboardOverlap } from '@/src/hooks/useKeyboardOverlap';
import {
  useCoupleMessages,
  useSendCoupleMessage,
  type CoupleChatMessage,
} from '@/src/api/bloomClient';
import { EditorialEmptyState, EditorialScreen } from '@/src/components/ScreenShell';
import { triggerHaptic } from '@/src/components/MotionKit';

function timeLabel(iso: string) {
  const d = new Date(iso);
  return d.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
}

function Receipt({ message }: { message: CoupleChatMessage }) {
  const tint = 'rgba(255,255,255,0.85)';
  if (message.failed) return <Ionicons name="alert-circle" size={13} color="#FFE0E0" />;
  if (message.pending) return <Ionicons name="time-outline" size={13} color={tint} />;
  if (message.readAt) return <Ionicons name="checkmark-done" size={14} color="#D8F3EA" />;
  return <Ionicons name="checkmark" size={14} color={tint} />;
}

export default function CoupleChatScreen() {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const keyboardOverlap = useKeyboardOverlap();
  const { data, isLoading, error } = useCoupleMessages();
  const send = useSendCoupleMessage();
  const [text, setText] = useState('');
  const listRef = useRef<FlatList>(null);

  const items = data?.items ?? [];
  const lastMine = [...items].reverse().find((m) => m.fromMe);

  const scrollToEnd = useCallback((animated = true) => {
    requestAnimationFrame(() => listRef.current?.scrollToEnd({ animated }));
  }, []);

  useEffect(() => {
    if (items.length) scrollToEnd();
  }, [items.length, scrollToEnd]);

  useEffect(() => {
    if (keyboardOverlap > 0) scrollToEnd();
  }, [keyboardOverlap, scrollToEnd]);

  const onSend = () => {
    const body = text.trim();
    if (!body) return;
    triggerHaptic('light');
    setText('');
    send.mutate(body);
    scrollToEnd();
  };

  const retry = (message: CoupleChatMessage) => {
    if (!message.failed) return;
    send.mutate(message.body);
  };

  return (
    <EditorialScreen
      kicker="İkinize özel"
      title={data?.partnerName || 'Özel sohbet'}
      subtitle={lastMine?.readAt ? 'Son mesajınız okundu' : 'Yalnızca ikiniz görebilirsiniz'}
      scrollable={false}
      footer={
        <View
          style={[
            styles.composer,
            {
              paddingBottom: keyboardOverlap > 0 ? 10 : Math.max(insets.bottom, 10),
              marginBottom: keyboardOverlap,
              borderTopColor: colors.border,
              backgroundColor: colors.cardElevated,
            },
          ]}
        >
          <TextInput
            style={[styles.input, { color: colors.text, backgroundColor: colors.inputBg }]}
            placeholder="Bir şey yazın"
            placeholderTextColor={colors.textMuted}
            value={text}
            onChangeText={setText}
            onSubmitEditing={onSend}
            onFocus={() => scrollToEnd()}
            multiline
            blurOnSubmit={false}
            returnKeyType="send"
          />
          <Pressable
            onPress={onSend}
            disabled={!text.trim()}
            style={[styles.send, { backgroundColor: text.trim() ? colors.primary : colors.border }]}
          >
            <Ionicons name="arrow-up" size={18} color="#FFFFFF" />
          </Pressable>
        </View>
      }
    >
      {isLoading && !data ? (
        <ActivityIndicator style={{ marginTop: 40 }} color={colors.primary} />
      ) : error && !data ? (
        <View style={{ paddingHorizontal: 18 }}>
          <EditorialEmptyState
            icon="link-outline"
            title="Henüz eşleşmediniz"
            message="Özel sohbet yalnızca partner koduyla eşleşmiş çiftler için açıktır."
          />
        </View>
      ) : (
        <FlatList
          ref={listRef}
          data={items}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.list}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="interactive"
          onScrollBeginDrag={Keyboard.dismiss}
          onContentSizeChange={() => scrollToEnd(false)}
          renderItem={({ item }) => (
            <Pressable
              onPress={() => retry(item)}
              style={[styles.row, item.fromMe ? styles.rowMe : styles.rowThem]}
            >
              <View
                style={[
                  styles.bubble,
                  item.fromMe
                    ? { backgroundColor: colors.primary, opacity: item.pending ? 0.75 : 1 }
                    : { backgroundColor: colors.card, borderColor: colors.border, borderWidth: 1 },
                ]}
              >
                <Text
                  style={[
                    styles.msgText,
                    { color: item.fromMe ? '#FFFFFF' : colors.text },
                  ]}
                >
                  {item.body}
                </Text>
                <View style={styles.metaRow}>
                  <Text
                    style={[
                      styles.metaText,
                      { color: item.fromMe ? 'rgba(255,255,255,0.78)' : colors.textMuted },
                    ]}
                  >
                    {item.failed ? 'İletilemedi · tekrar dene' : timeLabel(item.createdAt)}
                  </Text>
                  {item.fromMe && <Receipt message={item} />}
                </View>
              </View>
            </Pressable>
          )}
          ListEmptyComponent={
            <EditorialEmptyState
              icon="chatbubble-outline"
              title="Sohbetiniz boş"
              message="İlk notu siz bırakabilirsiniz. Küçük dokunuşlar da burada görünür."
            />
          }
        />
      )}
    </EditorialScreen>
  );
}

const styles = StyleSheet.create({
  list: { paddingHorizontal: 16, paddingTop: 6, paddingBottom: 20 },
  row: { marginBottom: 9, maxWidth: '84%' },
  rowMe: { alignSelf: 'flex-end' },
  rowThem: { alignSelf: 'flex-start' },
  bubble: { borderRadius: 20, paddingHorizontal: 14, paddingVertical: 10 },
  msgText: { fontFamily: Fonts.sansRegular, fontSize: 14.5, lineHeight: 21 },
  metaRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: 4, marginTop: 4 },
  metaText: { fontFamily: Fonts.sansMedium, fontSize: 10.5 },
  composer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 8,
    paddingHorizontal: 14,
    paddingTop: 10,
    borderTopWidth: 1,
  },
  input: {
    flex: 1,
    minHeight: 44,
    maxHeight: 120,
    borderRadius: 22,
    paddingHorizontal: 16,
    paddingTop: 11,
    paddingBottom: 11,
    fontFamily: Fonts.sansRegular,
    fontSize: 14.5,
  },
  send: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
});
