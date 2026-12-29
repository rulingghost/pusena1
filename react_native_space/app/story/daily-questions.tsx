import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useTheme } from '@/src/theme/useTheme';
import { Fonts } from '@/src/theme/typography';
import { AppImages } from '@/src/theme/images';
import { useCoupleQuestions, useSaveCoupleAnswer } from '@/src/api/bloomClient';
import { syncDailyQuestionAlert } from '@/src/notifications/bloomAlerts';
import {
  EditorialEmptyState,
  EditorialScreen,
  IllustratedBanner,
} from '@/src/components/ScreenShell';
import { RevealView, SpringButton, triggerHaptic } from '@/src/components/MotionKit';

const STORAGE_KEY = 'couple_daily_questions';

export default function DailyQuestionsScreen() {
  const { colors } = useTheme();
  const { data, isLoading, refetch } = useCoupleQuestions();
  const saveAnswer = useSaveCoupleAnswer();
  const today = data?.today ?? data?.items?.[0] ?? null;
  const isPaired = !!data?.isPaired;
  const partnerName = data?.partnerName || 'Partneriniz';

  const [currentAnswer, setCurrentAnswer] = useState('');
  const [isEditing, setIsEditing] = useState(false);

  useEffect(() => {
    if (!today) return;
    syncDailyQuestionAlert(!!today.myAnswer).catch(() => {});
  }, [today?.id, today?.myAnswer]);

  const handleSaveAnswer = () => {
    if (!today || !currentAnswer.trim()) return;
    triggerHaptic('light');
    const text = currentAnswer.trim();
    saveAnswer.mutate(
      { questionId: today.id, answer: text },
      {
        onSuccess: () => {
          setCurrentAnswer('');
          setIsEditing(false);
          AsyncStorage.removeItem(STORAGE_KEY).catch(() => {});
          syncDailyQuestionAlert(true).catch(() => {});
          refetch();
          triggerHaptic('success');
          Alert.alert(
            'Kaydedildi',
            isPaired
              ? 'Partneriniz de yanıtladıysa cevabını burada görebilirsiniz.'
              : 'Partner koduyla eşleştiğinizde cevaplarınız birbirinize açılır.',
          );
        },
        onError: () => Alert.alert('Kaydedilemedi', 'İnternet bağlantınızı kontrol edin.'),
      },
    );
  };

  if (isLoading && !today) {
    return (
      <EditorialScreen kicker="Birlikte" title="Günün sorusu">
        <ActivityIndicator size="large" color={colors.primary} style={{ marginTop: 48 }} />
      </EditorialScreen>
    );
  }

  if (!today) {
    return (
      <EditorialScreen kicker="Birlikte" title="Günün sorusu">
        <EditorialEmptyState
          icon="chatbubble-ellipses-outline"
          title="Soru yüklenemedi"
          message="Lütfen biraz sonra tekrar deneyin."
        />
      </EditorialScreen>
    );
  }

  const savedAnswer = today.myAnswer;
  const showInput = !savedAnswer || isEditing;

  return (
    <EditorialScreen
      kicker="Her gün bir soru"
      title="Günün çift sorusu"
      subtitle={isPaired ? `${partnerName} ile ortak yanıt alanı` : 'İkiniz de yanıtlayınca açılır'}
      keyboardAware
    >
      <IllustratedBanner
        image={AppImages.artCoupleNotes}
        height={152}
        kicker={today.category}
        title="Bugünü birlikte düşünelim"
        subtitle="İki taraf da yanıt verdiğinde cevaplar görünür olur"
      />

      <RevealView delay={30}>
        <View style={[styles.heroCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.qText, { color: colors.text }]}>{today.question}</Text>

          {showInput ? (
            <View style={{ gap: 12 }}>
              <TextInput
                style={[
                  styles.input,
                  { backgroundColor: colors.inputBg, color: colors.text, borderColor: colors.border },
                ]}
                placeholder="Bugünkü cevabınızı yazın"
                placeholderTextColor={colors.textMuted}
                multiline
                value={currentAnswer}
                onChangeText={setCurrentAnswer}
              />
              <SpringButton
                title="Cevabı gönder"
                icon="checkmark-circle-outline"
                onPress={handleSaveAnswer}
                loading={saveAnswer.isPending}
                disabled={saveAnswer.isPending || !currentAnswer.trim()}
              />
            </View>
          ) : (
            <View style={[styles.answerBox, { backgroundColor: colors.accentLight }]}>
              <Text style={[styles.ansName, { color: colors.primary }]}>Sizin cevabınız</Text>
              <Text style={[styles.ansBody, { color: colors.text }]}>{savedAnswer}</Text>
              <Pressable
                onPress={() => {
                  setCurrentAnswer(savedAnswer ?? '');
                  setIsEditing(true);
                }}
                style={styles.editRow}
              >
                <Text style={[styles.editText, { color: colors.primary }]}>Düzenle</Text>
              </Pressable>
            </View>
          )}

          {today.partnerAnswer ? (
            <View style={[styles.answerBox, { backgroundColor: colors.floTealLight, marginTop: 10 }]}>
              <Text style={[styles.ansName, { color: colors.floTeal }]}>{partnerName}</Text>
              <Text style={[styles.ansBody, { color: colors.text }]}>{today.partnerAnswer}</Text>
            </View>
          ) : isPaired && savedAnswer ? (
            <Text style={[styles.waitHint, { color: colors.textMuted }]}>
              {today.partnerHasAnswered
                ? 'Partneriniz yanıtladı. Cevabını görmek için siz de gönderin.'
                : `${partnerName} henüz yanıtlamadı.`}
            </Text>
          ) : null}
        </View>
      </RevealView>
    </EditorialScreen>
  );
}

const styles = StyleSheet.create({
  heroCard: { padding: 20, borderRadius: 22, borderWidth: 1 },
  qText: { fontFamily: Fonts.serifSemiBold, fontSize: 21, lineHeight: 29, marginBottom: 16 },
  input: {
    minHeight: 88,
    borderRadius: 15,
    borderWidth: 1,
    padding: 13,
    fontFamily: Fonts.sansRegular,
    fontSize: 14.5,
    textAlignVertical: 'top',
  },
  answerBox: { padding: 15, borderRadius: 16 },
  ansName: { fontFamily: Fonts.sansBold, fontSize: 12.5, marginBottom: 4 },
  ansBody: { fontFamily: Fonts.sansRegular, fontSize: 14, lineHeight: 20 },
  editRow: { marginTop: 10, alignSelf: 'flex-start' },
  editText: { fontFamily: Fonts.sansBold, fontSize: 12.5 },
  waitHint: { fontFamily: Fonts.sansMedium, fontSize: 12.5, marginTop: 12 },
});
