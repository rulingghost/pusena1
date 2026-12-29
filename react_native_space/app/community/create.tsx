import React, { useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import { useTheme } from '@/src/theme/useTheme';
import { Fonts } from '@/src/theme/typography';
import { useCommunityControllerCreatePost } from '@/src/api/generated/api';
import { EditorialScreen } from '@/src/components/ScreenShell';
import { RevealView, SpringButton, triggerHaptic } from '@/src/components/MotionKit';

const CATEGORIES = [
  { key: 'genel', label: 'Genel' },
  { key: 'gebelik', label: 'Gebelik' },
  { key: 'regl', label: 'Regl' },
  { key: 'ilişki', label: 'İlişki' },
  { key: 'sağlık', label: 'Sağlık' },
];

export default function CreatePostScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const queryClient = useQueryClient();
  const createMutation = useCommunityControllerCreatePost();
  const [content, setContent] = useState('');
  const [category, setCategory] = useState('genel');

  const handlePost = () => {
    if (!content.trim()) {
      Alert.alert('Boş paylaşım', 'Lütfen paylaşmak istediğiniz notu yazın.');
      return;
    }
    createMutation.mutate(
      { data: { content: content.trim(), category } },
      {
        onSuccess: () => {
          triggerHaptic('success');
          void queryClient.invalidateQueries({ queryKey: ['/api/community/posts'] });
          router.back();
        },
        onError: () => Alert.alert('Hata', 'Paylaşım oluşturulamadı. Lütfen tekrar deneyin.'),
      },
    );
  };

  return (
    <EditorialScreen
      keyboardAware
      kicker="Topluluk"
      title="Yeni paylaşım"
      subtitle="Deneyiminizi veya sorunuzu sakin bir dille paylaşın"
      footer={
        <SpringButton
          title={createMutation.isPending ? 'Paylaşılıyor...' : 'Paylaşımı gönder'}
          icon="send-outline"
          onPress={handlePost}
          disabled={createMutation.isPending || !content.trim()}
          loading={createMutation.isPending}
        />
      }
    >
      <RevealView delay={25}>
        <Text style={[styles.label, { color: colors.textSecondary }]}>Kategori</Text>
        <View style={styles.chipRow}>
          {CATEGORIES.map((c) => {
            const active = category === c.key;
            return (
              <Pressable
                key={c.key}
                style={[
                  styles.chip,
                  {
                    backgroundColor: active ? colors.primary : colors.card,
                    borderColor: active ? colors.primary : colors.border,
                  },
                ]}
                onPress={() => {
                  triggerHaptic('light');
                  setCategory(c.key);
                }}
              >
                <Text style={[styles.chipText, { color: active ? '#FFFFFF' : colors.text }]}>
                  {c.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </RevealView>

      <RevealView delay={65}>
        <View style={[styles.editorCard, { backgroundColor: colors.cardElevated, borderColor: colors.border }]}>
          <TextInput
            style={[styles.textArea, { color: colors.text }]}
            placeholder="Düşüncelerinizi veya deneyiminizi buraya yazın..."
            placeholderTextColor={colors.textMuted}
            value={content}
            onChangeText={setContent}
            multiline
            autoFocus
            textAlignVertical="top"
            maxLength={1200}
          />
          <Text style={[styles.counter, { color: colors.textMuted }]}>{content.length}/1200</Text>
        </View>
      </RevealView>
    </EditorialScreen>
  );
}

const styles = StyleSheet.create({
  label: {
    fontSize: 12.5,
    fontFamily: Fonts.sansSemiBold,
    marginBottom: 8,
  },
  chipRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 16,
    flexWrap: 'wrap',
  },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 14,
    borderWidth: 1,
  },
  chipText: {
    fontSize: 13,
    fontFamily: Fonts.sansSemiBold,
  },
  editorCard: {
    borderRadius: 22,
    borderWidth: 1,
    padding: 16,
    minHeight: 220,
    justifyContent: 'space-between',
  },
  textArea: {
    fontSize: 15.5,
    fontFamily: Fonts.sansRegular,
    lineHeight: 23,
    minHeight: 170,
  },
  counter: {
    fontSize: 11.5,
    fontFamily: Fonts.sansMedium,
    textAlign: 'right',
    marginTop: 8,
  },
});
