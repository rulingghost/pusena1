import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/src/theme/useTheme';
import { Fonts } from '@/src/theme/typography';
import { useLanguage } from '@/src/contexts/LanguageContext';
import { LANGUAGES, type Language } from '@/src/i18n/translations';
import { EditorialScreen } from '@/src/components/ScreenShell';
import { RevealView, triggerHaptic } from '@/src/components/MotionKit';

export default function LanguageScreen() {
  const { colors } = useTheme();
  const { language, setLanguage, t } = useLanguage();

  const handleSelect = (code: Language) => {
    if (code === language) return;
    triggerHaptic('light');
    setLanguage(code);
  };

  return (
    <EditorialScreen
      kicker={language === 'en' ? 'Preferences' : 'Tercihler'}
      title={t.profile.language}
      subtitle={language === 'en' ? 'App and content language' : 'Uygulama ve içerik dili'}
    >
      <RevealView delay={25}>
        <View style={[styles.infoCard, { backgroundColor: colors.cardElevated, borderColor: colors.border }]}>
          <Ionicons name="information-circle-outline" size={19} color={colors.primary} />
          <Text style={[styles.infoText, { color: colors.textSecondary }]}>{t.auth.languageHint}</Text>
        </View>
      </RevealView>

      <RevealView delay={60} style={styles.list}>
        {LANGUAGES.map((l) => {
          const active = language === l.code;
          return (
            <Pressable
              key={l.code}
              onPress={() => handleSelect(l.code)}
              style={[
                styles.row,
                {
                  backgroundColor: colors.cardElevated,
                  borderColor: active ? colors.primary : colors.border,
                  borderWidth: active ? 1.5 : 1,
                },
              ]}
            >
              <View
                style={[
                  styles.codeBadge,
                  { backgroundColor: active ? colors.primary + '1A' : colors.background },
                ]}
              >
                <Text style={[styles.codeText, { color: active ? colors.primary : colors.text }]}>
                  {l.code.toUpperCase()}
                </Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.rowTitle, { color: colors.text }]}>{l.nativeLabel}</Text>
                <Text style={[styles.rowSub, { color: colors.textMuted }]}>{l.label}</Text>
              </View>
              <Ionicons
                name={active ? 'checkmark-circle' : 'ellipse-outline'}
                size={23}
                color={active ? colors.primary : colors.border}
              />
            </Pressable>
          );
        })}
      </RevealView>
    </EditorialScreen>
  );
}

const styles = StyleSheet.create({
  infoCard: {
    flexDirection: 'row',
    gap: 10,
    alignItems: 'flex-start',
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 14,
  },
  infoText: {
    flex: 1,
    fontSize: 12.5,
    fontFamily: Fonts.sansRegular,
    lineHeight: 18,
  },
  list: {
    gap: 10,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 16,
    borderRadius: 18,
  },
  codeBadge: {
    width: 44,
    height: 44,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  codeText: {
    fontSize: 13.5,
    fontFamily: Fonts.sansBold,
    letterSpacing: 0.6,
  },
  rowTitle: {
    fontSize: 15.5,
    fontFamily: Fonts.sansBold,
  },
  rowSub: {
    fontSize: 12,
    fontFamily: Fonts.sansRegular,
    marginTop: 2,
  },
});
