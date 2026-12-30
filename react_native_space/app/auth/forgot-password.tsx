import React, { useEffect, useState } from 'react';
import { Alert, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as WebBrowser from 'expo-web-browser';
import * as AuthSession from 'expo-auth-session';
import { useTheme } from '@/src/theme/useTheme';
import { Fonts } from '@/src/theme/typography';
import { customFetch, getErrorMessage } from '@/src/api/customFetch';
import { getApiBase } from '@/src/api/apiBase';
import { useAuth } from '@/src/contexts/AuthContext';
import type { AuthResponseDto, UserResponseDto } from '@/src/api/generated/schemas';
import { BrandLogo } from '@/src/components/BrandLogo';
import { EditorialScreen } from '@/src/components/ScreenShell';
import { RevealView, SpringButton, triggerHaptic } from '@/src/components/MotionKit';

export default function ForgotPasswordScreen() {
  const { colors } = useTheme();
  const { setAuthFromCallback } = useAuth();
  const [step, setStep] = useState<'request' | 'verify'>('request');
  const [showEmailCode, setShowEmailCode] = useState(false);
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [error, setError] = useState('');
  const [resendCooldown, setResendCooldown] = useState(0);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    if (resendCooldown > 0) {
      timer = setTimeout(() => setResendCooldown(resendCooldown - 1), 1000);
    }
    return () => clearTimeout(timer);
  }, [resendCooldown]);

  const handleGoogleVerifyReset = async () => {
    setError('');
    setIsGoogleLoading(true);
    try {
      const baseUrl = getApiBase();
      const redirectUri =
        Platform.OS === 'web'
          ? `${window.location.origin}/auth/callback`
          : AuthSession.makeRedirectUri({ scheme: 'pusenaapp', path: 'auth/callback' });

      const authUrl = new URL('/api/auth/google', baseUrl);
      authUrl.searchParams.set('redirect_uri', redirectUri);
      authUrl.searchParams.set('mode', 'reset');

      if (Platform.OS === 'web') {
        window.location.href = authUrl.toString();
        return;
      }

      const result = await WebBrowser.openAuthSessionAsync(authUrl.toString(), redirectUri);
      if (result.type === 'success' && result.url) {
        const url = new URL(result.url);
        const errorParam = url.searchParams.get('error') || url.searchParams.get('message');
        if (errorParam) {
          setError(decodeURIComponent(errorParam));
          return;
        }
        const authCode = url.searchParams.get('code');
        if (authCode) {
          const res = await customFetch<AuthResponseDto>('/api/auth/exchange-code', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ code: authCode }),
          });
          if (res?.token && res?.refreshToken && res?.user) {
            await setAuthFromCallback(res.token, res.refreshToken, res.user);
            triggerHaptic('success');
            router.replace({ pathname: '/auth/set-password', params: { mode: 'reset' } });
            return;
          }
        }

        const token = url.searchParams.get('token');
        const refreshToken = url.searchParams.get('refreshToken');
        const userStr = url.searchParams.get('user');
        if (token && refreshToken && userStr) {
          const userData = JSON.parse(decodeURIComponent(userStr)) as UserResponseDto;
          await setAuthFromCallback(token, refreshToken, userData);
          triggerHaptic('success');
          router.replace({ pathname: '/auth/set-password', params: { mode: 'reset' } });
          return;
        }

        setError('Google doğrulaması tamamlanamadı. Lütfen tekrar deneyin.');
      }
    } catch (e) {
      setError(getErrorMessage(e, 'Google ile doğrulama başlatılamadı. Lütfen tekrar deneyin.'));
    } finally {
      setIsGoogleLoading(false);
    }
  };

  const handleSendCode = async () => {
    setError('');
    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setError('Lütfen kayıtlı e-posta adresinizi girin.');
      return;
    }
    if (!trimmedEmail.includes('@') || !trimmedEmail.includes('.')) {
      setError('Lütfen geçerli bir e-posta adresi yazın.');
      return;
    }

    setIsLoading(true);
    try {
      await customFetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: trimmedEmail }),
      });

      triggerHaptic('success');
      setResendCooldown(60);
      setStep('verify');
    } catch (e) {
      setError(getErrorMessage(e, 'Kod gönderilemedi. Lütfen e-posta adresinizi kontrol edin.'));
    } finally {
      setIsLoading(false);
    }
  };

  const handleResetPassword = async () => {
    setError('');
    const trimmedCode = code.trim();
    const trimmedEmail = email.trim();

    if (!trimmedEmail) {
      setError('Lütfen e-posta adresinizi kontrol edin.');
      return;
    }
    if (!trimmedCode || trimmedCode.length < 6) {
      setError('Lütfen e-postanıza gelen 6 haneli doğrulama kodunu eksiksiz girin.');
      return;
    }
    if (newPassword.length < 6) {
      setError('Yeni şifreniz en az 6 karakter olmalıdır.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Girdiğiniz yeni şifreler birbiriyle eşleşmiyor.');
      return;
    }

    setIsLoading(true);
    try {
      await customFetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: trimmedEmail,
          code: trimmedCode,
          newPassword,
        }),
      });

      triggerHaptic('success');
      Alert.alert(
        'Şifreniz güncellendi',
        'Hesap şifreniz yenilendi. Yeni şifrenizle giriş yapabilirsiniz.',
        [{ text: 'Giriş yap', onPress: () => router.replace('/auth/login') }],
      );
    } catch (e) {
      setError(getErrorMessage(e, 'Şifre sıfırlanamadı. Kodu veya e-posta adresinizi kontrol edin.'));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <EditorialScreen
      kicker="Hesap erişimi"
      title={step === 'request' ? 'Şifremi unuttum' : 'Yeni şifre belirleyin'}
      onBack={() => (step === 'verify' ? setStep('request') : router.back())}
      keyboardAware
    >
      <RevealView delay={30} style={styles.logoWrap}>
        <BrandLogo size="md" />
      </RevealView>

      {error ? (
        <RevealView delay={40}>
          <View style={styles.errorBox}>
            <Ionicons name="alert-circle-outline" size={18} color="#B93B3B" />
            <Text style={styles.errorText}>{error}</Text>
          </View>
        </RevealView>
      ) : null}

      {step === 'request' ? (
        <>
          {/* Primary Free Instant Flow: Google Verification (No code needed) */}
          <RevealView delay={55}>
            <View
              style={[
                styles.card,
                { backgroundColor: colors.cardElevated, borderColor: colors.primary + '44' },
              ]}
            >
              <View style={styles.googleBadgeRow}>
                <View style={[styles.googleBadgeIcon, { backgroundColor: colors.primary + '18' }]}>
                  <Ionicons name="logo-google" size={22} color={colors.primary} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.cardTitle, { color: colors.text }]}>
                    Google ile doğrula ve yenile
                  </Text>
                  <Text style={[styles.cardSubtitle, { color: colors.textMuted }]}>
                    Kod beklemeden, tek dokunuşla ücretsiz şifre sıfırlama
                  </Text>
                </View>
              </View>

              <Text style={[styles.descLeft, { color: colors.textSecondary }]}>
                Hesap güvenliğin için şifreler veritabanında şifreli saklanır. Kayıtlı Google hesabınla kimliğini doğrulayıp doğrulama kodu beklemeden hemen yeni şifreni belirleyebilirsin.
              </Text>

              <SpringButton
                title={isGoogleLoading ? 'Google doğrulaması açılıyor...' : 'Google ile Doğrula ve Şifre Sıfırla'}
                icon="logo-google"
                onPress={() => void handleGoogleVerifyReset()}
                loading={isGoogleLoading}
                disabled={isGoogleLoading || isLoading}
              />
            </View>
          </RevealView>

          {/* Secondary Fallback: 6-digit email code */}
          <RevealView delay={95}>
            <Pressable
              onPress={() => {
                triggerHaptic('selection');
                setShowEmailCode((v) => !v);
              }}
              style={[
                styles.secondaryToggle,
                { backgroundColor: colors.card, borderColor: colors.border },
              ]}
            >
              <Ionicons name="mail-outline" size={18} color={colors.textSecondary} />
              <Text style={[styles.secondaryToggleText, { color: colors.textSecondary }]}>
                Google dışı e-posta ile kod iste
              </Text>
              <Ionicons
                name={showEmailCode ? 'chevron-up' : 'chevron-down'}
                size={18}
                color={colors.textMuted}
              />
            </Pressable>

            {showEmailCode && (
              <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border, marginTop: 10 }]}>
                <View style={styles.form}>
                  <Text style={[styles.label, { color: colors.text }]}>E-posta adresi</Text>
                  <View style={[styles.inputContainer, { backgroundColor: colors.inputBg, borderColor: colors.border }]}>
                    <Ionicons name="mail-outline" size={19} color={colors.textMuted} style={styles.inputIcon} />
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
                      autoCorrect={false}
                    />
                  </View>

                  <SpringButton
                    title="Doğrulama kodu gönder"
                    icon="paper-plane-outline"
                    variant="secondary"
                    onPress={() => void handleSendCode()}
                    loading={isLoading}
                    disabled={isLoading || isGoogleLoading}
                  />
                </View>
              </View>
            )}
          </RevealView>
        </>
      ) : (
        <RevealView delay={60}>
          <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Text style={[styles.desc, { color: colors.textSecondary }]}>
              {`${email} adresine gönderilen 6 haneli kodu ve yeni şifrenizi girin.`}
            </Text>

            <View style={styles.form}>
              <Text style={[styles.label, { color: colors.text }]}>6 haneli doğrulama kodu</Text>
              <View style={[styles.inputContainer, { backgroundColor: colors.inputBg, borderColor: colors.border }]}>
                <Ionicons name="key-outline" size={19} color={colors.textMuted} style={styles.inputIcon} />
                <TextInput
                  style={[styles.input, styles.codeInput, { color: colors.text }]}
                  placeholder="123456"
                  placeholderTextColor={colors.textMuted}
                  value={code}
                  onChangeText={(val) => {
                    setCode(val.replace(/[^0-9]/g, ''));
                    setError('');
                  }}
                  keyboardType="number-pad"
                  maxLength={6}
                />
              </View>

              <Text style={[styles.label, { color: colors.text }]}>Yeni şifre</Text>
              <View style={[styles.inputContainer, { backgroundColor: colors.inputBg, borderColor: colors.border }]}>
                <Ionicons name="lock-closed-outline" size={19} color={colors.textMuted} style={styles.inputIcon} />
                <TextInput
                  style={[styles.input, { color: colors.text }]}
                  placeholder="En az 6 karakter"
                  placeholderTextColor={colors.textMuted}
                  secureTextEntry={!showPassword}
                  value={newPassword}
                  onChangeText={(val) => {
                    setNewPassword(val);
                    setError('');
                  }}
                />
                <Pressable onPress={() => setShowPassword(!showPassword)} hitSlop={8}>
                  <Ionicons name={showPassword ? 'eye-off-outline' : 'eye-outline'} size={18} color={colors.textMuted} />
                </Pressable>
              </View>

              <Text style={[styles.label, { color: colors.text }]}>Yeni şifre (tekrar)</Text>
              <View style={[styles.inputContainer, { backgroundColor: colors.inputBg, borderColor: colors.border }]}>
                <Ionicons name="lock-closed-outline" size={19} color={colors.textMuted} style={styles.inputIcon} />
                <TextInput
                  style={[styles.input, { color: colors.text }]}
                  placeholder="Şifrenizi tekrar yazın"
                  placeholderTextColor={colors.textMuted}
                  secureTextEntry={!showConfirmPassword}
                  value={confirmPassword}
                  onChangeText={(val) => {
                    setConfirmPassword(val);
                    setError('');
                  }}
                />
                <Pressable onPress={() => setShowConfirmPassword(!showConfirmPassword)} hitSlop={8}>
                  <Ionicons name={showConfirmPassword ? 'eye-off-outline' : 'eye-outline'} size={18} color={colors.textMuted} />
                </Pressable>
              </View>

              <SpringButton
                title="Şifreyi güncelle"
                icon="checkmark-circle-outline"
                onPress={() => void handleResetPassword()}
                loading={isLoading}
                disabled={isLoading}
              />

              <Pressable
                style={[styles.resendBtn, { opacity: resendCooldown > 0 ? 0.6 : 1 }]}
                onPress={resendCooldown > 0 ? undefined : () => void handleSendCode()}
                disabled={resendCooldown > 0 || isLoading}
              >
                <Text style={[styles.resendText, { color: colors.primary }]}>
                  {resendCooldown > 0
                    ? `Kodu tekrar gönder (${resendCooldown} sn)`
                    : 'Kod gelmedi mi? Tekrar gönder'}
                </Text>
              </Pressable>

              <Pressable style={styles.changeEmailBtn} onPress={() => setStep('request')}>
                <Text style={[styles.changeEmailText, { color: colors.textMuted }]}>
                  Geri dön
                </Text>
              </Pressable>
            </View>
          </View>
        </RevealView>
      )}
    </EditorialScreen>
  );
}

const styles = StyleSheet.create({
  logoWrap: { alignItems: 'center', marginTop: 6, marginBottom: 16 },
  card: {
    borderRadius: 24,
    padding: 20,
    borderWidth: 1,
    marginBottom: 14,
  },
  googleBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 12,
  },
  googleBadgeIcon: {
    width: 44,
    height: 44,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardTitle: {
    fontFamily: Fonts.serifSemiBold,
    fontSize: 17.5,
  },
  cardSubtitle: {
    fontFamily: Fonts.sansMedium,
    fontSize: 12,
    marginTop: 2,
  },
  descLeft: {
    fontFamily: Fonts.sansRegular,
    fontSize: 13.5,
    lineHeight: 20,
    marginBottom: 16,
  },
  desc: {
    fontFamily: Fonts.sansRegular,
    fontSize: 13.5,
    lineHeight: 20,
    marginBottom: 18,
    textAlign: 'center',
  },
  secondaryToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderRadius: 16,
    borderWidth: 1,
  },
  secondaryToggleText: {
    flex: 1,
    fontFamily: Fonts.sansSemiBold,
    fontSize: 13.5,
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    borderRadius: 14,
    marginBottom: 14,
    backgroundColor: 'rgba(185,59,59,0.12)',
  },
  errorText: { fontFamily: Fonts.sansMedium, color: '#B93B3B', fontSize: 13, flex: 1 },
  form: { gap: 10 },
  label: { fontFamily: Fonts.sansSemiBold, fontSize: 13, marginLeft: 2 },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 15,
    paddingHorizontal: 14,
    height: 50,
    marginBottom: 4,
  },
  inputIcon: { marginRight: 10 },
  input: { flex: 1, fontFamily: Fonts.sansRegular, fontSize: 14.5 },
  codeInput: { letterSpacing: 7, fontSize: 20, fontFamily: Fonts.sansBold, textAlign: 'center' },
  resendBtn: { marginTop: 8, padding: 8, alignItems: 'center' },
  resendText: { fontFamily: Fonts.sansSemiBold, fontSize: 13.5 },
  changeEmailBtn: { padding: 6, alignItems: 'center' },
  changeEmailText: { fontFamily: Fonts.sansMedium, fontSize: 13 },
});
