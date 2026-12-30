import React, { useState } from 'react';
import {
  Image,
  KeyboardAvoidingView,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Link, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { BrandLogo } from '@/src/components/BrandLogo';
import { useAuth } from '@/src/contexts/AuthContext';
import { useTheme } from '@/src/theme/useTheme';
import { Fonts } from '@/src/theme/typography';
import { AppImages } from '@/src/theme/images';
import { Colors } from '@/src/theme/colors';
import { useLanguage } from '@/src/contexts/LanguageContext';
import { getErrorMessage } from '@/src/api/customFetch';
import { LivingThemeBackdrop } from '@/src/components/LivingThemeBackdrop';
import { SeamlessClayVisual } from '@/src/components/SeamlessClayVisual';
import {
  CLAY_PORCELAIN_BG,
  getEmbossedSlab,
  getRaisedMedallion,
  getRecessedWell,
} from '@/src/theme/embossed';
import { RevealView, SpringButton, triggerHaptic } from '@/src/components/MotionKit';

export default function RegisterScreen() {
  const insets = useSafeAreaInsets();
  const { signup } = useAuth();
  const { colors, isDark } = useTheme();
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
      triggerHaptic('success');
      router.replace('/');
    } catch (e) {
      setError(getErrorMessage(e, language === 'en' ? 'Sign up failed' : 'Kayıt başarısız'));
    } finally {
      setIsLoading(false);
    }
  };

  const cardSurface = isDark ? colors.card : CLAY_PORCELAIN_BG;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <LivingThemeBackdrop subtle />
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          contentContainerStyle={[
            styles.scrollContent,
            { paddingTop: Math.max(insets.top + 14, 30), paddingBottom: Math.max(insets.bottom + 32, 40) },
          ]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <RevealView
            delay={40}
            style={[
              styles.formCard,
              getEmbossedSlab(colors, isDark, 34),
              { backgroundColor: cardSurface },
            ]}
          >
            <View style={{ alignItems: 'center', marginTop: -4 }}>
              <SeamlessClayVisual
                source={AppImages.clayWelcomeMascot}
                size={132}
                surfaceColor={CLAY_PORCELAIN_BG}
                borderRadius={66}
                motion="float"
                duration={3600}
                showContactShadow
                isDark={isDark}
                innerScale={1.12}
              />
              <Text style={[styles.regTitle, { color: colors.text }]}>
                {language === 'en' ? 'Create your account' : 'Hesap Oluştur'}
              </Text>
              <Text style={[styles.regSub, { color: colors.textSecondary }]}>
                {language === 'en'
                  ? 'Your calm personal wellness space.'
                  : 'Kişisel döngü ve özbakım alanını hazırla.'}
              </Text>
            </View>

            {error ? (
              <View style={[styles.errorBox, { backgroundColor: Colors.danger + '14', borderColor: Colors.danger + '38' }]}>
                <Ionicons name="alert-circle" size={18} color={Colors.danger} />
                <Text style={styles.errorText}>{error}</Text>
              </View>
            ) : null}

            <View style={styles.fieldGroup}>
              <Text style={[styles.label, { color: colors.textSecondary }]}>
                {language === 'en' ? 'Name' : 'Adınız'}
              </Text>
              <View style={[styles.inputContainer, getRecessedWell(colors, isDark, false, 999)]}>
                <View style={getRaisedMedallion(colors, isDark, 36)}>
                  <Ionicons name="person-outline" size={16} color={colors.textSecondary} />
                </View>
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
              <View style={[styles.inputContainer, getRecessedWell(colors, isDark, false, 999)]}>
                <View style={getRaisedMedallion(colors, isDark, 36)}>
                  <Ionicons name="mail-outline" size={16} color={colors.textSecondary} />
                </View>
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
              <View style={[styles.inputContainer, getRecessedWell(colors, isDark, false, 999)]}>
                <View style={getRaisedMedallion(colors, isDark, 36)}>
                  <Ionicons name="lock-closed-outline" size={16} color={colors.textSecondary} />
                </View>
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
                <Pressable onPress={() => setShowPassword(!showPassword)} hitSlop={8} style={{ paddingRight: 4 }}>
                  <Ionicons name={showPassword ? 'eye-off-outline' : 'eye-outline'} size={18} color={colors.textMuted} />
                </Pressable>
              </View>
            </View>

            <View style={styles.fieldGroup}>
              <Text style={[styles.label, { color: colors.textSecondary }]}>
                {language === 'en' ? 'Age (optional)' : 'Yaşınız (isteğe bağlı)'}
              </Text>
              <View style={[styles.inputContainer, getRecessedWell(colors, isDark, false, 999)]}>
                <View style={getRaisedMedallion(colors, isDark, 36)}>
                  <Ionicons name="calendar-outline" size={16} color={colors.textSecondary} />
                </View>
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
                        triggerHaptic('selection');
                        setGender(g.key);
                        setError('');
                      }}
                      style={[
                        styles.genderChip,
                        {
                          borderColor: active ? colors.primary : colors.border,
                          borderWidth: active ? 1.8 : 1,
                          backgroundColor: active ? colors.primary + '16' : colors.inputBg,
                        },
                      ]}
                    >
                      <Ionicons name={g.icon} size={17} color={active ? colors.primary : colors.textMuted} />
                      <Text
                        style={[
                          styles.genderText,
                          {
                            color: active ? colors.primary : colors.textSecondary,
                            fontFamily: active ? Fonts.sansBold : Fonts.sansMedium,
                          },
                        ]}
                      >
                        {g.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            <Pressable
              style={styles.checkboxRow}
              onPress={() => {
                triggerHaptic('selection');
                setIsAgeConfirmed(!isAgeConfirmed);
              }}
            >
              <View
                style={[
                  styles.checkboxBox,
                  {
                    borderColor: isAgeConfirmed ? colors.primary : colors.border,
                    backgroundColor: isAgeConfirmed ? colors.primary : colors.inputBg,
                  },
                ]}
              >
                {isAgeConfirmed ? <Ionicons name="checkmark" size={13} color="#FFFFFF" /> : null}
              </View>
              <Text style={[styles.checkboxLabel, { color: colors.textSecondary }]}>
                {language === 'en' ? 'I confirm that I am at least 18 years old.' : '18 yaşından büyük olduğumu onaylıyorum.'}
              </Text>
            </Pressable>

            <Pressable
              style={styles.checkboxRow}
              onPress={() => {
                triggerHaptic('selection');
                setIsTermsAccepted(!isTermsAccepted);
              }}
            >
              <View
                style={[
                  styles.checkboxBox,
                  {
                    borderColor: isTermsAccepted ? colors.primary : colors.border,
                    backgroundColor: isTermsAccepted ? colors.primary : colors.inputBg,
                  },
                ]}
              >
                {isTermsAccepted ? <Ionicons name="checkmark" size={13} color="#FFFFFF" /> : null}
              </View>
              <Text style={[styles.checkboxLabel, { color: colors.textSecondary }]}>
                <Text
                  style={[styles.inlineLink, { color: colors.text }]}
                  onPress={() => Linking.openURL('https://pusena-api.vercel.app/privacy')}
                >
                  Kullanım Koşulları
                </Text>{' '}
                ve{' '}
                <Text
                  style={[styles.inlineLink, { color: colors.text }]}
                  onPress={() => Linking.openURL('https://pusena-api.vercel.app/privacy')}
                >
                  Gizlilik Politikası
                </Text>
                ’nı kabul ediyorum.
              </Text>
            </Pressable>

            <SpringButton
              title={language === 'en' ? 'Sign Up' : 'Kayıt Ol'}
              icon="arrow-forward"
              onPress={handleRegister}
              loading={isLoading}
              disabled={isLoading}
              haptic="medium"
            />
          </RevealView>

          <View style={styles.footer}>
            <Text style={[styles.footerText, { color: colors.textSecondary }]}>
              {language === 'en' ? 'Already have an account? ' : 'Zaten hesabın var mı? '}
            </Text>
            <Link href="/auth/login" asChild>
              <Pressable hitSlop={8}>
                <Text style={[styles.footerLink, { color: colors.primary }]}>
                  {language === 'en' ? 'Sign In' : 'Giriş Yap'}
                </Text>
              </Pressable>
            </Link>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 20,
  },
  heroBanner: {
    height: 140,
    borderRadius: 26,
    borderWidth: 1,
    overflow: 'hidden',
    marginBottom: 16,
  },
  heroImg: {
    width: '100%',
    height: '100%',
  },
  heroInner: {
    position: 'absolute',
    left: 16,
    right: 16,
    bottom: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  logoHalo: {
    width: 48,
    height: 48,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.92)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroTitle: {
    fontFamily: Fonts.serifSemiBold,
    fontSize: 21,
    color: '#FFFFFF',
  },
  heroSub: {
    fontFamily: Fonts.sansMedium,
    fontSize: 12.5,
    color: 'rgba(255,255,255,0.9)',
    marginTop: 2,
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 14,
  },
  errorText: {
    fontFamily: Fonts.sansMedium,
    color: Colors.danger,
    fontSize: 13,
    flex: 1,
  },
  regTitle: {
    fontFamily: Fonts.serifSemiBold,
    fontSize: 24,
    marginTop: 6,
    letterSpacing: -0.2,
  },
  regSub: {
    fontFamily: Fonts.sansMedium,
    fontSize: 12.8,
    marginTop: 2,
    textAlign: 'center',
  },
  formCard: {
    padding: 20,
    gap: 14,
  },
  fieldGroup: { gap: 6 },
  label: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 12.5,
    paddingLeft: 4,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: 8,
    paddingRight: 14,
    height: 54,
    gap: 10,
  },
  inputIcon: { marginRight: 10 },
  input: {
    flex: 1,
    fontFamily: Fonts.sansMedium,
    fontSize: 14.5,
  },
  optionRow: {
    flexDirection: 'row',
    gap: 10,
  },
  genderChip: {
    flex: 1,
    height: 48,
    borderRadius: 15,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  genderText: {
    fontSize: 14,
  },
  checkboxRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  checkboxBox: {
    width: 21,
    height: 21,
    borderRadius: 7,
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
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 20,
  },
  footerText: {
    fontFamily: Fonts.sansRegular,
    fontSize: 14,
  },
  footerLink: {
    fontFamily: Fonts.sansBold,
    fontSize: 14,
  },
});
