import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  Pressable,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  ActivityIndicator,
  Linking,
} from 'react-native';
import { Link, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { BrandLogo } from '@/src/components/BrandLogo';
import { useAuth } from '@/src/contexts/AuthContext';
import { useTheme } from '@/src/theme/useTheme';
import { Fonts } from '@/src/theme/typography';
import { Colors } from '@/src/theme/colors';
import { useLanguage } from '@/src/contexts/LanguageContext';
import { getErrorMessage } from '@/src/api/customFetch';

export default function RegisterScreen() {
  const insets = useSafeAreaInsets();
  const { signup } = useAuth();
  const { colors } = useTheme();
  const { language, t } = useLanguage();
  const router = useRouter();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [ageInput, setAgeInput] = useState('');
  const [gender, setGender] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [isAgeConfirmed, setIsAgeConfirmed] = useState(false);
  const [isTermsAccepted, setIsTermsAccepted] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const genderOptions = [
    { key: 'female', label: t.auth.female, icon: 'female-outline' as const },
    { key: 'male', label: t.auth.male, icon: 'male-outline' as const },
  ];

  const handleRegister = async () => {
    if (!name?.trim() || !email?.trim() || !password) {
      setError(language === 'en' ? 'Please fill in all fields' : 'Lütfen ad, e-posta ve şifre girin');
      return;
    }
    if (!gender) {
      setError(language === 'en' ? 'Please select your gender' : 'Lütfen cinsiyetinizi seçin');
      return;
    }
    if (password.length < 6) {
      setError(language === 'en' ? 'Password must be at least 6 characters' : 'Şifre en az 6 karakter olmalı');
      return;
    }

    let birthYearNum: number | undefined = undefined;
    if (ageInput.trim()) {
      const val = parseInt(ageInput.trim(), 10);
      const currentYear = new Date().getFullYear();
      if (val >= 13 && val <= 100) {
        birthYearNum = currentYear - val;
      } else if (val >= 1940 && val <= currentYear - 13) {
        birthYearNum = val;
      } else {
        setError(language === 'en' ? 'Please enter a valid age (18-99)' : 'Lütfen geçerli bir yaş girin (18-99)');
        return;
      }
    }

    if (!isAgeConfirmed) {
      setError(
        language === 'en'
          ? 'You must confirm that you are at least 18 years old'
          : 'Uygulamayı kullanmak için 18 yaşından büyük olduğunuzu onaylamalısınız',
      );
      return;
    }
    if (!isTermsAccepted) {
      setError(
        language === 'en'
          ? 'Please accept the Terms of Service & Privacy Policy'
          : "Lütfen Kullanım Koşulları ve Gizlilik Politikası'nı onaylayın",
      );
      return;
    }

    setIsLoading(true);
    setError('');
    try {
      await signup(email.trim(), password, name.trim(), undefined, {
        gender,
        language,
        birthYear: birthYearNum,
      });
      router.replace('/');
    } catch (e) {
      setError(getErrorMessage(e, language === 'en' ? 'Sign up failed' : 'Kayıt başarısız'));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: colors.background }]}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { paddingTop: Math.max(insets.top + 20, 40), paddingBottom: Math.max(insets.bottom + 28, 36) },
        ]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <BrandLogo size={54} />
          <Text style={[styles.title, { color: colors.text }]}>
            {language === 'en' ? 'Create your account' : 'Hesap Oluştur'}
          </Text>
          <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
            {language === 'en'
              ? 'Personalize your cycle and health space.'
              : 'Kişisel döngü ve sağlık alanını birkaç adımda hazırla.'}
          </Text>
        </View>

        {error ? (
          <View style={[styles.errorBox, { backgroundColor: Colors.danger + '12', borderColor: Colors.danger + '2E' }]}>
            <Ionicons name="alert-circle-outline" size={18} color={Colors.danger} />
            <Text style={styles.errorText}>{error}</Text>
          </View>
        ) : null}

        <View style={styles.form}>
          <View style={styles.fieldGroup}>
            <Text style={[styles.label, { color: colors.textSecondary }]}>
              {language === 'en' ? 'Name' : 'Adınız'}
            </Text>
            <View style={[styles.inputContainer, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <Ionicons name="person-outline" size={18} color={colors.textMuted} style={styles.inputIcon} />
              <TextInput
                style={[styles.input, { color: colors.text }]}
                placeholder={language === 'en' ? 'Your name' : 'Adınız'}
                placeholderTextColor={colors.textMuted}
                value={name}
                onChangeText={(val) => {
                  setName(val);
                  setError('');
                }}
              />
            </View>
          </View>

          <View style={styles.fieldGroup}>
            <Text style={[styles.label, { color: colors.textSecondary }]}>{t.auth.email}</Text>
            <View style={[styles.inputContainer, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <Ionicons name="mail-outline" size={18} color={colors.textMuted} style={styles.inputIcon} />
              <TextInput
                style={[styles.input, { color: colors.text }]}
                placeholder="ornek@eposta.com"
                placeholderTextColor={colors.textMuted}
                value={email}
                onChangeText={(val) => {
                  setEmail(val);
                  setError('');
                }}
                keyboardType="email-address"
                autoCapitalize="none"
              />
            </View>
          </View>

          <View style={styles.fieldGroup}>
            <Text style={[styles.label, { color: colors.textSecondary }]}>{t.auth.password}</Text>
            <View style={[styles.inputContainer, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <Ionicons name="lock-closed-outline" size={18} color={colors.textMuted} style={styles.inputIcon} />
              <TextInput
                style={[styles.input, { color: colors.text }]}
                placeholder={language === 'en' ? 'At least 6 characters' : 'En az 6 karakter'}
                placeholderTextColor={colors.textMuted}
                value={password}
                onChangeText={(val) => {
                  setPassword(val);
                  setError('');
                }}
                secureTextEntry={!showPassword}
              />
              <Pressable onPress={() => setShowPassword(!showPassword)} hitSlop={8}>
                <Ionicons name={showPassword ? 'eye-off-outline' : 'eye-outline'} size={18} color={colors.textMuted} />
              </Pressable>
            </View>
          </View>

          <View style={styles.fieldGroup}>
            <Text style={[styles.label, { color: colors.textSecondary }]}>
              {language === 'en' ? 'Age (optional)' : 'Yaşınız (isteğe bağlı)'}
            </Text>
            <View style={[styles.inputContainer, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <Ionicons name="calendar-outline" size={18} color={colors.textMuted} style={styles.inputIcon} />
              <TextInput
                style={[styles.input, { color: colors.text }]}
                placeholder={language === 'en' ? 'e.g. 26' : 'Örn. 26'}
                placeholderTextColor={colors.textMuted}
                value={ageInput}
                onChangeText={(val) => {
                  setAgeInput(val.replace(/[^0-9]/g, ''));
                  setError('');
                }}
                keyboardType="numeric"
                maxLength={4}
              />
            </View>
            <Text style={[styles.hint, { color: colors.textMuted }]}>
              {language === 'en'
                ? 'Helps tailor cycle and wellness insights to your age group.'
                : 'Döngü ve sağlık özetlerini yaş grubunuza göre uyarlamak için kullanılır.'}
            </Text>
          </View>

          <View style={styles.fieldGroup}>
            <Text style={[styles.label, { color: colors.textSecondary }]}>{t.auth.gender}</Text>
            <View style={styles.optionRow}>
              {genderOptions.map((g) => {
                const active = gender === g.key;
                return (
                  <Pressable
                    key={g.key}
                    onPress={() => {
                      setGender(g.key);
                      setError('');
                    }}
                    style={[
                      styles.genderChip,
                      {
                        borderColor: active ? colors.primary : colors.border,
                        backgroundColor: active ? colors.primary + '12' : colors.card,
                      },
                    ]}
                  >
                    <Ionicons name={g.icon} size={17} color={active ? colors.primary : colors.textMuted} />
                    <Text
                      style={[
                        styles.genderText,
                        { color: active ? colors.primary : colors.text },
                      ]}
                    >
                      {g.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <View style={styles.consentSection}>
            <Pressable
              style={styles.checkboxRow}
              onPress={() => setIsAgeConfirmed(!isAgeConfirmed)}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: isAgeConfirmed }}
            >
              <View
                style={[
                  styles.checkboxBox,
                  {
                    borderColor: isAgeConfirmed ? colors.primary : colors.border,
                    backgroundColor: isAgeConfirmed ? colors.primary : colors.card,
                  },
                ]}
              >
                {isAgeConfirmed ? <Ionicons name="checkmark" size={13} color="#FFFFFF" /> : null}
              </View>
              <Text style={[styles.checkboxLabel, { color: colors.textSecondary }]}>
                {language === 'en'
                  ? 'I confirm that I am at least 18 years old.'
                  : '18 yaşından büyük olduğumu ve uygulamayı kişisel sağlık takibim için kullandığımı onaylıyorum.'}
              </Text>
            </Pressable>

            <Pressable
              style={styles.checkboxRow}
              onPress={() => setIsTermsAccepted(!isTermsAccepted)}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: isTermsAccepted }}
            >
              <View
                style={[
                  styles.checkboxBox,
                  {
                    borderColor: isTermsAccepted ? colors.primary : colors.border,
                    backgroundColor: isTermsAccepted ? colors.primary : colors.card,
                  },
                ]}
              >
                {isTermsAccepted ? <Ionicons name="checkmark" size={13} color="#FFFFFF" /> : null}
              </View>
              <Text style={[styles.checkboxLabel, { color: colors.textSecondary }]}>
                {language === 'en' ? (
                  <>
                    I accept the{' '}
                    <Text
                      style={[styles.inlineLink, { color: colors.text }]}
                      onPress={() => Linking.openURL('https://pusena-api-live.onrender.com/privacy')}
                    >
                      Terms of Service & Privacy Policy
                    </Text>
                    .
                  </>
                ) : (
                  <>
                    <Text
                      style={[styles.inlineLink, { color: colors.text }]}
                      onPress={() => Linking.openURL('https://pusena-api-live.onrender.com/privacy')}
                    >
                      Kullanım Koşulları
                    </Text>{' '}
                    ve{' '}
                    <Text
                      style={[styles.inlineLink, { color: colors.text }]}
                      onPress={() => Linking.openURL('https://pusena-api-live.onrender.com/privacy')}
                    >
                      Gizlilik Politikası
                    </Text>
                    ’nı okudum, kabul ediyorum.
                  </>
                )}
              </Text>
            </Pressable>
          </View>

          <Pressable
            style={({ pressed }) => [
              styles.button,
              { backgroundColor: colors.primary, opacity: pressed || isLoading ? 0.88 : 1 },
            ]}
            onPress={handleRegister}
            disabled={isLoading}
          >
            {isLoading ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.buttonText}>{t.auth.register}</Text>
            )}
          </Pressable>
        </View>

        <View style={styles.footer}>
          <Text style={[styles.footerText, { color: colors.textSecondary }]}>{t.auth.hasAccount} </Text>
          <Link href="/auth/login" asChild>
            <Pressable hitSlop={8}>
              <Text style={[styles.footerLink, { color: colors.primary }]}>{t.auth.login}</Text>
            </Pressable>
          </Link>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scrollContent: { flexGrow: 1, justifyContent: 'center', paddingHorizontal: 24 },
  header: { alignItems: 'center', marginBottom: 24 },
  title: {
    fontFamily: Fonts.serifSemiBold,
    fontSize: 27,
    letterSpacing: -0.2,
    marginTop: 12,
  },
  subtitle: {
    fontFamily: Fonts.sansRegular,
    fontSize: 13.5,
    textAlign: 'center',
    marginTop: 6,
    lineHeight: 20,
    maxWidth: 280,
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 14,
    borderWidth: 1,
    marginBottom: 16,
  },
  errorText: {
    fontFamily: Fonts.sansMedium,
    color: Colors.danger,
    fontSize: 13,
    flex: 1,
    lineHeight: 18,
  },
  form: { gap: 15 },
  fieldGroup: { gap: 7 },
  label: { fontFamily: Fonts.sansMedium, fontSize: 13 },
  hint: { fontFamily: Fonts.sansRegular, fontSize: 12, lineHeight: 17 },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 14,
    height: 52,
  },
  inputIcon: { marginRight: 10 },
  input: { flex: 1, fontFamily: Fonts.sansRegular, fontSize: 15 },
  optionRow: { flexDirection: 'row', gap: 10 },
  genderChip: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    height: 48,
    borderRadius: 14,
    borderWidth: 1.2,
  },
  genderText: { fontFamily: Fonts.sansSemiBold, fontSize: 14 },
  consentSection: { gap: 12, marginTop: 4 },
  checkboxRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  checkboxBox: {
    width: 20,
    height: 20,
    borderRadius: 6,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  checkboxLabel: {
    flex: 1,
    fontFamily: Fonts.sansRegular,
    fontSize: 12.5,
    lineHeight: 18,
  },
  inlineLink: {
    fontFamily: Fonts.sansSemiBold,
    textDecorationLine: 'underline',
  },
  button: {
    height: 54,
    borderRadius: 15,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 6,
  },
  buttonText: { fontFamily: Fonts.sansSemiBold, color: '#FFFFFF', fontSize: 15.5 },
  footer: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', marginTop: 24 },
  footerText: { fontFamily: Fonts.sansRegular, fontSize: 14 },
  footerLink: { fontFamily: Fonts.sansSemiBold, fontSize: 14 },
});
