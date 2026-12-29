import React from 'react';
import { StyleProp, StyleSheet, Text, View, ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/src/theme/useTheme';
import { Fonts } from '@/src/theme/typography';

export interface MedicalDisclaimerProps {
  variant?: 'fertility' | 'pregnancy' | 'general';
  style?: StyleProp<ViewStyle>;
}

export function MedicalDisclaimer({ variant = 'general', style }: MedicalDisclaimerProps) {
  const { colors } = useTheme();

  const getDetails = () => {
    switch (variant) {
      case 'fertility':
        return {
          icon: 'leaf-outline' as const,
          color: colors.primary,
          title: 'Bilgilendirme notu',
          text: 'Takvim ve doğurganlık hesaplamaları istatistiksel tahminlere dayanır; kesin korunma yöntemi veya tıbbi tanı yerine geçmez. Sağlık kararlarınız için hekiminize danışın.',
        };
      case 'pregnancy':
        return {
          icon: 'shield-checkmark-outline' as const,
          color: colors.floTeal,
          title: 'Genel bilgilendirme',
          text: 'Haftalık gebelik ve gelişim rehberi yalnızca genel bilgi sunar; ultrason değerlendirmesi veya hekim önerisi yerine geçmez. Acil belirtilerde sağlık kuruluşuna başvurun.',
        };
      case 'general':
      default:
        return {
          icon: 'information-circle-outline' as const,
          color: colors.textSecondary,
          title: 'Tıbbi sorumluluk notu',
          text: 'Pusena kişisel farkındalık ve kayıt tutma aracıdır; tıbbi teşhis veya tedavi sunmaz. Sağlık sorularınız için daima bir uzmana danışın.',
        };
    }
  };

  const details = getDetails();

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: colors.card,
          borderColor: colors.border,
        },
        style,
      ]}
    >
      <View style={[styles.iconBox, { backgroundColor: details.color + '16' }]}>
        <Ionicons name={details.icon} size={16} color={details.color} />
      </View>
      <View style={styles.content}>
        <Text style={[styles.title, { color: colors.text }]}>{details.title}</Text>
        <Text style={[styles.text, { color: colors.textSecondary }]}>{details.text}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 11,
    padding: 13,
    borderRadius: 16,
    borderWidth: 1,
    marginVertical: 12,
  },
  iconBox: {
    width: 30,
    height: 30,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  content: {
    flex: 1,
  },
  title: {
    fontSize: 12.5,
    fontFamily: Fonts.sansBold,
    marginBottom: 2,
  },
  text: {
    fontSize: 11.5,
    fontFamily: Fonts.sansRegular,
    lineHeight: 17,
  },
});
