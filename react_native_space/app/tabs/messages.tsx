import React, { useState, useEffect, useRef } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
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
import { apiClient } from '@/src/api/client';
import { customFetch } from '@/src/api/customFetch';
import { useRouter } from 'expo-router';
import { BrandLogo } from '@/src/components/BrandLogo';
import { useAuth } from '@/src/contexts/AuthContext';
import { isMaleUser } from '@/src/utils/gender';
import { LivingThemeBackdrop } from '@/src/components/LivingThemeBackdrop';
import { RevealView, SmoothModalSheet, SpringButton, triggerHaptic } from '@/src/components/MotionKit';
import { buildHealthGuideReply } from '@/src/utils/healthGuideEngine';
import AsyncStorage from '@react-native-async-storage/async-storage';

interface ChatMessage {
  id: string;
  sender: 'assistant' | 'user';
  text: string;
  options?: string[];
  timestamp: string;
}

const AI_CONSENT_KEY = 'pusena_ai_consent_accepted';

const STARTER_QUESTIONS_FEMALE = [
  'Regl sancısına ne iyi gelir?',
  'Yumurtlama gününü nasıl anlarım?',
  'PMS döneminde uyku ve ruh hali',
  'Bugün nasıl beslenmeliyim?',
];

const STARTER_QUESTIONS_MALE = [
  'Regl döneminde partnerime nasıl destek olabilirim?',
  'Stres için kısa nefes egzersizi',
  'Daha iyi uyku için öneriler',
  'İlişkide iletişim önerileri',
];

export default function MessagesScreen() {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const { user } = useAuth();
  const male = isMaleUser(user);
  const router = useRouter();
  const scrollViewRef = useRef<ScrollView>(null);
  const keyboardOverlap = useKeyboardOverlap();

  const [loading, setLoading] = useState(true);
  const [insight, setInsight] = useState<any>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputText, setInputText] = useState('');
  const [isSending, setIsSending] = useState(false);

  const [hasConsent, setHasConsent] = useState<boolean | null>(null);
  const [reportingMsg, setReportingMsg] = useState<ChatMessage | null>(null);
  const [reportReason, setReportReason] = useState<string>('Hatalı veya yanıltıcı sağlık bilgisi');
  const [isSubmittingReport, setIsSubmittingReport] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(AI_CONSENT_KEY)
      .then((val) => setHasConsent(val === 'true'))
      .catch(() => setHasConsent(false));
  }, []);

  const handleAcceptConsent = async () => {
    triggerHaptic('success');
    try {
      await AsyncStorage.setItem(AI_CONSENT_KEY, 'true');
    } catch {}
    setHasConsent(true);
  };

  const submitReport = async () => {
    if (!reportingMsg) return;
    setIsSubmittingReport(true);
    try {
      await customFetch('/api/assistant/report', {
        method: 'POST',
        body: JSON.stringify({
          messageId: reportingMsg.id,
          responseText: reportingMsg.text,
          reason: reportReason,
        }),
      });
      setReportingMsg(null);
      Alert.alert('Geri bildirim alındı', 'Bu yanıt incelenmek üzere iletildi. Teşekkürler.');
    } catch {
      Alert.alert('Hata', 'Bildirim iletilemedi. Bağlantını kontrol edip tekrar dene.');
    } finally {
      setIsSubmittingReport(false);
    }
  };

  const fetchDailyInsight = async () => {
    try {
      setLoading(true);
      const res = await apiClient.get<any>('/api/assistant/daily-insight');
      const data = res?.data || res;
      if (data && data.phaseName && !male) {
        setInsight(data);
        if (data.conversation && data.conversation.length > 0) {
          setMessages(data.conversation);
        } else {
          setMessages([
            {
              id: 'init-1',
              sender: 'assistant',
              text: data.phaseDescription || 'Merhaba, bugün sana nasıl yardımcı olabilirim?',
              options: STARTER_QUESTIONS_FEMALE,
              timestamp: 'Bugün',
            },
          ]);
        }
      } else {
        setInsight({
          title: 'Pusena rehberi',
          phaseName: male ? 'Partner desteği ve yaşam' : 'Genel sağlık rehberi',
          headline: 'Bugün ne merak ediyorsun?',
          phaseDescription: male
            ? 'Partnerine destek, stres yönetimi, uyku ve iletişim hakkında sorularını yazabilirsin.'
            : 'Döngü, belirtiler, uyku, beslenme ve gebelik hakkında sorularını yazabilirsin.',
        });
        setMessages([
          {
            id: 'init-local',
            sender: 'assistant',
            text: male
              ? 'Merhaba, ben Pusena rehberi. Partnerine nasıl destek olabileceğin, stres yönetimi veya uyku düzeni hakkında sorabilirsin.'
              : 'Merhaba, ben Pusena rehberi. Döngü, kramplar, beslenme, uyku veya belirtilerin hakkında sorabilirsin.',
            options: male ? STARTER_QUESTIONS_MALE : STARTER_QUESTIONS_FEMALE,
            timestamp: 'Bugün',
          },
        ]);
      }
    } catch {
      setInsight({
        title: 'Pusena rehberi',
        phaseName: male ? 'Partner desteği' : 'Sağlık rehberi',
        headline: 'Bugün ne merak ediyorsun?',
        phaseDescription:
          'Çevrimdışı sağlık rehberi hazır; sık sorulan konulara anında sade yanıtlar alabilirsin.',
      });
      setMessages([
        {
          id: 'init-offline',
          sender: 'assistant',
          text: male
            ? 'Merhaba, ben Pusena rehberi. Şu an yerleşik rehber modundayım; partner desteği, uyku ve stres yönetimi konularında yazabilirsin.'
            : 'Merhaba, ben Pusena rehberi. Şu an yerleşik rehber modundayım; döngü, kramplar, beslenme ve belirtilerin hakkında yazabilirsin.',
          options: male ? STARTER_QUESTIONS_MALE : STARTER_QUESTIONS_FEMALE,
          timestamp: 'Bugün',
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDailyInsight();
  }, [male]);

  const handleResetChat = () => {
    triggerHaptic('selection');
    Alert.alert(
      'Sohbeti sıfırla',
      'Mevcut sohbet temizlenecek ve güncel bilgilerle yeniden başlatılacak. Devam etmek istiyor musun?',
      [
        { text: 'Vazgeç', style: 'cancel' },
        { text: 'Sıfırla', style: 'destructive', onPress: fetchDailyInsight },
      ],
    );
  };

  const handleOptionPress = (opt: string) => {
    triggerHaptic('selection');
    const routeMap: Record<string, string> = {
      'Semptom ekle': '/period/symptoms',
      'Döngü takvimi': '/period',
      'PMS rehberi': '/period/pms-guide',
      'PCOS rehberi': '/period/pcos-guide',
      'Akıntı rehberi': '/period/discharge-guide',
      'Korunma rehberi': '/period/contraception-guide',
      'Doğurganlık rehberi': '/period/fertility-guide',
      'BBT grafiği': '/period/bbt-chart',
      'Gebelik takibi': '/pregnancy',
      'Tekme sayacı': '/pregnancy/kick-counter',
      'Kasılma sayacı': '/pregnancy/contraction-timer',
      'Besin güvenliği': '/pregnancy/food-safety',
      'Uyku sesleri': '/pregnancy/sleep-sounds',
      'Nefes ritmi aç': '/profile/breathing',
      'Duygu günlüğü': '/profile/mood-journal',
      'Döngüye göre hareket': '/profile/cycle-fitness',
      'Kegel egzersizi': '/profile/kegel',
      'İlaç & vitamin': '/profile/medications',
      'Sağlık özeti': '/profile/health-report',
      'Partner rehberi': '/story/partner-guide',
      'Partnerime yaz': '/story/couple-chat',
      'Özel günler': '/story/dates',
      'Makalelere göz at': '/tabs/articles',
    };
    if (routeMap[opt]) {
      router.push(routeMap[opt] as any);
      return;
    }
    sendMessage(opt);
  };

  const sendMessage = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || isSending) return;

    if (hasConsent === false) {
      Alert.alert(
        'Bilgilendirme onayı',
        'Sohbete başlamak için yukarıdaki gizlilik ve bilgilendirme notunu onaylayabilirsin.',
      );
      return;
    }

    triggerHaptic('light');
    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      sender: 'user',
      text: trimmed,
      timestamp: 'Şimdi',
    };

    setMessages((prev) => [...prev, userMsg]);
    setInputText('');
    setIsSending(true);

    setTimeout(() => scrollViewRef.current?.scrollToEnd({ animated: true }), 100);

    try {
      const payload = {
        question: trimmed,
        history: messages.slice(-8).map((m) => ({ sender: m.sender, text: m.text })),
      };
      const res = await apiClient.post<any>('/api/assistant/chat', payload);
      const msg = res?.data || res;
      const replyText = String(msg?.text ?? '');
      const isGenericOffline =
        !replyText ||
        replyText.includes('canlı asistan yanıtına ulaşamadım') ||
        replyText.includes('genel bir not bırakıyorum');

      if (isGenericOffline) {
        const local = buildHealthGuideReply(trimmed, {
          mode: insight?.mode,
          phaseName: insight?.phaseName,
          cycleDay: insight?.cycleDay,
          male,
        });
        setMessages((prev) => [
          ...prev,
          {
            id: `guide-${Date.now()}`,
            sender: 'assistant',
            text: local.text,
            options: local.options,
            timestamp: 'Şimdi',
          },
        ]);
      } else {
        setMessages((prev) => [...prev, msg as ChatMessage]);
      }
    } catch {
      const local = buildHealthGuideReply(trimmed, {
        mode: insight?.mode,
        phaseName: insight?.phaseName,
        cycleDay: insight?.cycleDay,
        male,
      });
      setMessages((prev) => [
        ...prev,
        {
          id: `guide-${Date.now()}`,
          sender: 'assistant',
          text: local.text,
          options: local.options,
          timestamp: 'Şimdi',
        },
      ]);
    } finally {
      setIsSending(false);
      setTimeout(() => scrollViewRef.current?.scrollToEnd({ animated: true }), 120);
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <LivingThemeBackdrop subtle />

      {/* Header */}
      <RevealView delay={15} yOffset={8} style={[styles.header, { paddingTop: insets.top + 10 }]}>
        <Pressable
          onPress={() => {
            triggerHaptic('selection');
            router.back();
          }}
          style={[styles.backBtn, { backgroundColor: colors.card, borderColor: colors.border }]}
        >
          <Ionicons name="chevron-back" size={20} color={colors.text} />
        </Pressable>

        <View style={styles.avatarRow}>
          <BrandLogo size={36} />
          <View style={{ flex: 1 }}>
            <Text style={[styles.headerTitle, { color: colors.text }]} numberOfLines={1}>
              {insight?.title || 'Pusena rehberi'}
            </Text>
            <Text style={[styles.headerSubtitle, { color: colors.textMuted }]} numberOfLines={1}>
              {insight?.phaseName || 'Sağlık ve yaşam rehberi'}
            </Text>
          </View>
        </View>

        <Pressable
          style={[styles.iconPill, { backgroundColor: colors.card, borderColor: colors.border }]}
          onPress={handleResetChat}
          accessibilityLabel="Sohbeti sıfırla"
        >
          <Ionicons name="refresh-outline" size={17} color={colors.textSecondary} />
        </Pressable>

        {!male && (
          <Pressable
            style={[styles.symptomPill, { backgroundColor: colors.accentLight, borderColor: colors.border }]}
            onPress={() => {
              triggerHaptic('light');
              router.push('/period/symptoms');
            }}
          >
            <Ionicons name="add" size={16} color={colors.primary} />
            <Text style={[styles.symptomPillText, { color: colors.primary }]}>Semptom</Text>
          </Pressable>
        )}
      </RevealView>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        {/* Chat Stream */}
        <ScrollView
          ref={scrollViewRef}
          contentContainerStyle={styles.chatScroll}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {insight && (
            <RevealView
              delay={40}
              style={[styles.phaseCard, { backgroundColor: colors.card, borderColor: colors.border }]}
            >
              <Text style={[styles.phaseKicker, { color: colors.primary }]}>
                {insight.phaseName}
              </Text>
              <Text style={[styles.phaseHeadline, { color: colors.text }]}>
                {insight.headline || 'Bugün ne konuşalım?'}
              </Text>
              <Text style={[styles.phaseDesc, { color: colors.textSecondary }]}>
                {insight.phaseDescription || insight.cardPrompt}
              </Text>
            </RevealView>
          )}

          {hasConsent === false && (
            <RevealView
              delay={60}
              style={[styles.consentCard, { backgroundColor: colors.cardElevated, borderColor: colors.border }]}
            >
              <View style={styles.consentHeader}>
                <View style={[styles.consentIconCircle, { backgroundColor: colors.accentLight }]}>
                  <Ionicons name="shield-checkmark-outline" size={19} color={colors.primary} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.consentTitle, { color: colors.text }]}>Gizlilik ve bilgilendirme</Text>
                  <Text style={[styles.consentSub, { color: colors.textMuted }]}>Sadece genel sağlık rehberliği</Text>
                </View>
              </View>
              <Text style={[styles.consentBody, { color: colors.textSecondary }]}>
                Adın ve e-posta adresin dış servislerle paylaşılmaz. Yanıtlar genel bilgilendirme amaçlıdır ve tıbbi tanı yerine geçmez.
              </Text>
              <SpringButton title="Anladım, devam et" onPress={handleAcceptConsent} />
            </RevealView>
          )}

          {loading ? (
            <View style={styles.loadingBox}>
              <ActivityIndicator size="large" color={colors.primary} />
              <Text style={[styles.loadingText, { color: colors.textMuted }]}>Rehber hazırlanıyor...</Text>
            </View>
          ) : (
            messages.map((msg) => {
              const isAsst = msg.sender === 'assistant';
              return (
                <View key={msg.id}>
                  <View
                    style={[
                      styles.messageWrapper,
                      isAsst ? styles.assistantWrapper : styles.userWrapper,
                    ]}
                  >
                    <View
                      style={[
                        styles.messageBubble,
                        isAsst
                          ? { backgroundColor: colors.card, borderColor: colors.border, borderWidth: 1 }
                          : { backgroundColor: colors.primary },
                      ]}
                    >
                      <Text
                        style={[
                          styles.messageText,
                          { color: isAsst ? colors.text : '#FFFFFF' },
                        ]}
                      >
                        {msg.text}
                      </Text>
                    </View>
                  </View>

                  {isAsst && (msg.options?.length ?? 0) > 0 && (
                    <View style={styles.optionsWrap}>
                      {msg.options!.map((opt) => (
                        <Pressable
                          key={`${msg.id}-${opt}`}
                          onPress={() => handleOptionPress(opt)}
                          style={[
                            styles.optionChip,
                            { backgroundColor: colors.card, borderColor: colors.border },
                          ]}
                        >
                          <Text style={[styles.optionChipText, { color: colors.primary }]}>{opt}</Text>
                        </Pressable>
                      ))}
                    </View>
                  )}

                  {isAsst && msg.id !== 'init-local' && msg.id !== 'init-offline' && msg.id !== 'init-1' && (
                    <Pressable
                      onPress={() => setReportingMsg(msg)}
                      style={styles.flagBtn}
                      hitSlop={8}
                    >
                      <Ionicons name="flag-outline" size={12} color={colors.textMuted} />
                      <Text style={[styles.flagBtnText, { color: colors.textMuted }]}>Yanıtı bildir</Text>
                    </Pressable>
                  )}
                </View>
              );
            })
          )}

          {isSending && (
            <View style={[styles.messageWrapper, styles.assistantWrapper]}>
              <View
                style={[
                  styles.messageBubble,
                  { backgroundColor: colors.card, borderColor: colors.border, borderWidth: 1 },
                ]}
              >
                <ActivityIndicator size="small" color={colors.primary} />
              </View>
            </View>
          )}
          <View style={{ height: 24 }} />
        </ScrollView>

        {/* Unobstructed Input Bar */}
        <View
          style={[
            styles.inputContainer,
            {
              backgroundColor: colors.cardElevated,
              borderTopColor: colors.border,
              paddingBottom: keyboardOverlap > 0 ? 10 : Math.max(insets.bottom, 12),
              marginBottom: keyboardOverlap,
            },
          ]}
        >
          <TextInput
            style={[
              styles.chatInput,
              { backgroundColor: colors.inputBg, color: colors.text, borderColor: colors.border },
            ]}
            placeholder="Bir soru veya belirti yaz..."
            placeholderTextColor={colors.textMuted}
            value={inputText}
            onChangeText={setInputText}
            onSubmitEditing={() => sendMessage(inputText)}
            onFocus={() => setTimeout(() => scrollViewRef.current?.scrollToEnd({ animated: true }), 140)}
            returnKeyType="send"
          />
          <Pressable
            style={[
              styles.sendBtn,
              { backgroundColor: inputText.trim() ? colors.primary : colors.border },
            ]}
            onPress={() => sendMessage(inputText)}
            disabled={!inputText.trim() || isSending}
          >
            <Ionicons name="arrow-up" size={20} color="#FFFFFF" />
          </Pressable>
        </View>
      </KeyboardAvoidingView>

      {/* Smooth Bottom Sheet Report Modal */}
      <SmoothModalSheet
        visible={Boolean(reportingMsg)}
        onClose={() => setReportingMsg(null)}
        title="Yanıtı bildir"
        subtitle="Bu yanıtı neden bildirmek istiyorsun?"
      >
        <View style={{ gap: 8 }}>
          {[
            'Hatalı veya yanıltıcı sağlık bilgisi',
            'Güvensiz öneri',
            'Uygunsuz dil veya ifade',
            'Konuyla ilgisiz yanıt',
          ].map((r) => {
            const active = reportReason === r;
            return (
              <Pressable
                key={r}
                onPress={() => setReportReason(r)}
                style={[
                  styles.reasonRow,
                  {
                    backgroundColor: active ? colors.accentLight : colors.card,
                    borderColor: active ? colors.primary : colors.border,
                  },
                ]}
              >
                <Ionicons
                  name={active ? 'radio-button-on' : 'radio-button-off'}
                  size={18}
                  color={active ? colors.primary : colors.textMuted}
                />
                <Text style={[styles.reasonText, { color: colors.text }]}>{r}</Text>
              </Pressable>
            );
          })}
          <SpringButton
            title={isSubmittingReport ? 'Gönderiliyor...' : 'Bildirimi gönder'}
            onPress={submitReport}
            loading={isSubmittingReport}
            style={{ marginTop: 8 }}
          />
        </View>
      </SmoothModalSheet>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingBottom: 10,
    gap: 8,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarRow: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 9 },
  headerTitle: { fontFamily: Fonts.serifSemiBold, fontSize: 17 },
  headerSubtitle: { fontFamily: Fonts.sansMedium, fontSize: 11.5 },
  iconPill: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  symptomPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 10,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
  },
  symptomPillText: { fontFamily: Fonts.sansBold, fontSize: 12 },
  chatScroll: { paddingHorizontal: 16, paddingTop: 8, paddingBottom: 18 },
  phaseCard: { borderRadius: 20, borderWidth: 1, padding: 16, marginBottom: 14 },
  phaseKicker: {
    fontFamily: Fonts.sansBold,
    fontSize: 11,
    letterSpacing: 0.9,
    textTransform: 'uppercase',
    marginBottom: 4,
  },
  phaseHeadline: { fontFamily: Fonts.serifSemiBold, fontSize: 19, marginBottom: 5 },
  phaseDesc: { fontFamily: Fonts.sansRegular, fontSize: 13.5, lineHeight: 20 },
  consentCard: { borderRadius: 20, borderWidth: 1, padding: 16, marginBottom: 14, gap: 12 },
  consentHeader: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  consentIconCircle: {
    width: 40,
    height: 40,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  consentTitle: { fontFamily: Fonts.sansBold, fontSize: 14.5 },
  consentSub: { fontFamily: Fonts.sansRegular, fontSize: 12 },
  consentBody: { fontFamily: Fonts.sansRegular, fontSize: 13.5, lineHeight: 20 },
  loadingBox: { alignItems: 'center', paddingVertical: 32, gap: 10 },
  loadingText: { fontFamily: Fonts.sansMedium, fontSize: 13 },
  messageWrapper: { flexDirection: 'row', marginBottom: 8 },
  assistantWrapper: { justifyContent: 'flex-start' },
  userWrapper: { justifyContent: 'flex-end' },
  messageBubble: {
    maxWidth: '86%',
    borderRadius: 18,
    paddingHorizontal: 15,
    paddingVertical: 12,
  },
  messageText: { fontFamily: Fonts.sansRegular, fontSize: 14.5, lineHeight: 21 },
  optionsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 10 },
  optionChip: {
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: 14,
    borderWidth: 1,
  },
  optionChipText: { fontFamily: Fonts.sansSemiBold, fontSize: 12.5 },
  flagBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, marginBottom: 12, marginLeft: 4 },
  flagBtnText: { fontFamily: Fonts.sansMedium, fontSize: 11.5 },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
    paddingTop: 10,
    borderTopWidth: 1,
  },
  chatInput: {
    flex: 1,
    minHeight: 46,
    maxHeight: 110,
    borderRadius: 18,
    borderWidth: 1,
    paddingHorizontal: 15,
    fontFamily: Fonts.sansRegular,
    fontSize: 14.5,
  },
  sendBtn: {
    width: 46,
    height: 46,
    borderRadius: 23,
    alignItems: 'center',
    justifyContent: 'center',
  },
  reasonRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 13,
    borderRadius: 14,
    borderWidth: 1,
  },
  reasonText: { fontFamily: Fonts.sansMedium, fontSize: 14, flex: 1 },
});
