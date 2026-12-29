import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/src/theme/useTheme';
import { Fonts } from '@/src/theme/typography';
import { usePartnerInfo } from '@/src/api/bloomClient';
import { EditorialScreen } from '@/src/components/ScreenShell';
import { SpringButton } from '@/src/components/MotionKit';

export function PartnerGate({ children }: { children: React.ReactNode }) {
  const { colors } = useTheme();
  const router = useRouter();
  const { data, isLoading } = usePartnerInfo();
  const paired = Boolean(data?.isPaired || data?.paired);

  if (isLoading && !data) {
    return <View style={{ flex: 1, backgroundColor: colors.background }} />;
  }
  if (paired) return <>{children}</>;

  return (
    <EditorialScreen
      kicker="Ortak alan"
      title="Partner eşleşmesi"
      subtitle="Bu bölüm eşleşmiş çiftler için açılır"
    >
      <View style={[styles.card, { backgroundColor: colors.cardElevated, borderColor: colors.border }]}>
        <View style={[styles.iconWrap, { backgroundColor: colors.primary + '18' }]}>
          <Ionicons name="lock-closed-outline" size={26} color={colors.primary} />
        </View>
        <Text style={[styles.title, { color: colors.text }]}>Önce partnerinizi bağlayın</Text>
        <Text style={[styles.body, { color: colors.textSecondary }]}>
          Partner sekmesinden kişisel kodunuzu paylaşabilir veya partnerinizin gönderdiği kodu girerek bu alanı açabilirsiniz.
        </Text>
        <SpringButton
          title="Partner sekmesine git"
          icon="heart-outline"
          onPress={() => router.replace('/tabs/story')}
          style={styles.btn}
        />
      </View>
    </EditorialScreen>
  );
}

const styles = StyleSheet.create({
  card: {
    borderWidth: 1,
    borderRadius: 22,
    padding: 22,
    gap: 10,
    marginTop: 8,
  },
  iconWrap: {
    width: 52,
    height: 52,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  title: {
    fontSize: 19,
    fontFamily: Fonts.serifSemiBold,
  },
  body: {
    fontSize: 13.5,
    fontFamily: Fonts.sansRegular,
    lineHeight: 20,
  },
  btn: {
    marginTop: 8,
  },
});
