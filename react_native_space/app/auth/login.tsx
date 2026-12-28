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
import * as WebBrowser from 'expo-web-browser';
import * as AuthSession from 'expo-auth-session';
import * as AppleAuthentication from 'expo-apple-authentication';
import { useAuth } from '@/src/contexts/AuthContext';
import { useTheme } from '@/src/theme/useTheme';
import { Fonts } from '@/src/theme/typography';
import { getErrorMessage, customFetch } from '@/src/api/customFetch';
import { getApiBase } from '@/src/api/apiBase';
import { Colors } from '@/src/theme/colors';
import { getPostAuthRoute } from '@/src/utils/routing';
import type { UserResponseDto, AuthResponseDto } from '@/src/api/generated/schemas';
import { BrandLogo } from '@/src/components/BrandLogo';

export default function LoginScreen() {
  const insets = useSafeAreaInsets();
  const { login, setAuthFromCallback } = useAuth();
  const { colors, isDark } = useTheme();
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isTermsAccepted, setIsTermsAccepted] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const handleLogin = async () => {
    if (!email?.trim() || !password?.trim()) {
      setError('Lütfen tüm alanları doldurun');
      return;
    }
    if (!isTermsAccepted) {
      setError('Lütfen devam etmeden önce Kullanım Koşulları ve Gizlilik Politikası\'nı onaylayın');
      return;
    }
    setIsLoading(true);
    setError('');
    try {
      await login(email.trim(), password);
      router.replace('/');
    } catch (e) {
      setError(getErrorMessage(e, 'Giriş başarısız'));
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    if (!isTermsAccepted) {
      setError('Lütfen Google ile devam etmeden önce Kullanım Koşulları ve Gizlilik Politikası\'nı onaylayın');
      return;
    }
    try {
      setError('');
      setIsLoading(true);
      const baseUrl = getApiBase();
      let redirectUri: string;
      if (Platform.OS === 'web') {
        redirectUri = `${window.location.origin}/auth/callback`;
      } else {
        redirectUri = AuthSession.makeRedirectUri({ scheme: 'pusenaapp', path: 'auth/callback' });
      }
      const authUrl = new URL('/api/auth/google', baseUrl);
      authUrl.searchParams.set('redirect_uri', redirectUri);

      if (Platform.OS === 'web') {
        window.location.href = authUrl.toString();
      } else {
        const result = await WebBrowser.openAuthSessionAsync(authUrl.toString(), redirectUri);
        if (result.type === 'success' && result.url) {
          const url = new URL(result.url);
          const errorParam = url.searchParams.get('error') || url.searchParams.get('message');
          if (errorParam) {
            setError(decodeURIComponent(errorParam));
            return;
          }
          const code = url.searchParams.get('code');
          if (code) {
            const res = await customFetch<AuthResponseDto>('/api/auth/exchange-code', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ code }),
            });
            if (res?.token && res?.refreshToken && res?.user) {
              await setAuthFromCallback(res.token, res.refreshToken, res.user);
              router.replace(getPostAuthRoute(res.user));
              return;
            }
          }

          const token = url.searchParams.get('token');
          const refreshToken = url.searchParams.get('refreshToken');
          const userStr = url.searchParams.get('user');
          if (token && refreshToken && userStr) {
            const userData = JSON.parse(decodeURIComponent(userStr)) as UserResponseDto;
            await setAuthFromCallback(token, refreshToken, userData);
            router.replace(getPostAuthRoute(userData));
          }
        }
      }
    } catch {
      setError('Google ile giriş şu anda aktif değildir. Lütfen e-posta ve şifrenizle giriş yapınız.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleAppleLogin = async () => {
    if (!isTermsAccepted) {
      setError('Lütfen Apple ile devam etmeden önce Kullanım Koşulları ve Gizlilik Politikası\'nı onaylayın');
      return;
    }
    try {
      if (Platform.OS === 'ios') {
        const isAvail = await AppleAuthentication.isAvailableAsync().catch(() => false);
        if (!isAvail) {
          setError('Bu cihazda Apple ile Giriş desteklenmiyor.');
          return;
        }

        const credential = await AppleAuthentication.signInAsync({
          requestedScopes: [
            AppleAuthentication.AppleAuthenticationScope.FULL_NAME,
            AppleAuthentication.AppleAuthenticationScope.EMAIL,
          ],
        });

        if (!credential.identityToken) {
          setError('Apple kimlik doğrulaması tamamlanamadı.');
          return;
        }

        setIsLoading(true);
        setError('');
        const res = await customFetch<AuthResponseDto>('/api/auth/apple', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            identityToken: credential.identityToken,
            email: credential.email ?? undefined,
            fullName: credential.fullName
              ? {
                  givenName: credential.fullName.givenName ?? undefined,
                  familyName: credential.fullName.familyName ?? undefined,
                }
              : undefined,
          }),
        });

        if (res?.token && res?.refreshToken && res?.user) {
          await setAuthFromCallback(res.token, res.refreshToken, res.user);
          router.replace(getPostAuthRoute(res.user));
        }
      } else {
        setError('Apple ile Giriş yalnızca iOS cihazlarda desteklenmektedir.');
      }
    } catch (e: any) {
      if (e?.code === 'ERR_REQUEST_CANCELED') {
        return;
      }
      setError(getErrorMessage(e, 'Apple ile giriş başarısız'));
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
          { paddingTop: Math.max(insets.top + 24, 44), paddingBottom: Math.max(insets.bottom + 24, 32) },
        ]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <BrandLogo size={68} />
          <Text style={[styles.brandTitle, { color: colors.text }]}>Pusena</Text>
          <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
            Döngü ve sağlık takibine kaldığın yerden devam et.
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
            <Text style={[styles.label, { color: colors.textSecondary }]}>E-posta veya kullanıcı adı</Text>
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
                autoCapitalize="none"
                autoCorrect={false}
              />
            </View>
          </View>

          <View style={styles.fieldGroup}>
            <View style={styles.labelRow}>
              <Text style={[styles.label, { color: colors.textSecondary }]}>Şifre</Text>
              <Link href="/auth/forgot-password" asChild>
                <Pressable hitSlop={8}>
                  <Text style={[styles.forgotText, { color: colors.primary }]}>Şifremi unuttum</Text>
                </Pressable>
              </Link>
            </View>
            <View style={[styles.inputContainer, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <Ionicons name="lock-closed-outline" size={18} color={colors.textMuted} style={styles.inputIcon} />
              <TextInput
                style={[styles.input, { color: colors.text }]}
                placeholder="Şifrenizi girin"
                placeholderTextColor={colors.textMuted}
                value={password}
                onChangeText={(val) => {
                  setPassword(val);
                  setError('');
                }}
                secureTextEntry={!showPassword}
              />
              <Pressable onPress={() => setShowPassword(!showPassword)} hitSlop={10}>
                <Ionicons name={showPassword ? 'eye-off-outline' : 'eye-outline'} size={18} color={colors.textMuted} />
              </Pressable>
            </View>
          </View>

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
            </Text>
          </Pressable>

          <Pressable
            style={({ pressed }) => [
              styles.primaryButton,
              { backgroundColor: colors.primary, opacity: pressed || isLoading ? 0.88 : 1 },
            ]}
            onPress={handleLogin}
            disabled={isLoading}
          >
            {isLoading ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.primaryButtonText}>Giriş Yap</Text>
            )}
          </Pressable>

          <View style={styles.divider}>
            <View style={[styles.dividerLine, { backgroundColor: colors.border }]} />
            <Text style={[styles.dividerText, { color: colors.textMuted }]}>veya</Text>
            <View style={[styles.dividerLine, { backgroundColor: colors.border }]} />
          </View>

          {Platform.OS === 'ios' && (
            <Pressable
              style={[styles.socialButton, { backgroundColor: isDark ? '#FFFFFF' : '#181415', borderColor: 'transparent' }]}
              onPress={handleAppleLogin}
              disabled={isLoading}
            >
              <Ionicons name="logo-apple" size={19} color={isDark ? '#181415' : '#FFFFFF'} />
              <Text style={[styles.socialText, { color: isDark ? '#181415' : '#FFFFFF' }]}>Apple ile Devam Et</Text>
            </Pressable>
          )}

          <Pressable
            style={({ pressed }) => [
              styles.socialButton,
              {
                borderColor: colors.border,
                backgroundColor: colors.card,
                opacity: pressed ? 0.85 : 1,
              },
            ]}
            onPress={handleGoogleLogin}
          >
            <Ionicons name="logo-google" size={17} color={isDark ? '#F5EFEF' : '#231A1D'} />
            <Text style={[styles.socialText, { color: colors.text }]}>Google ile Devam Et</Text>
          </Pressable>
        </View>

        <View style={styles.footer}>
          <Text style={[styles.footerText, { color: colors.textSecondary }]}>Hesabın yok mu? </Text>
          <Link href="/auth/register" asChild>
            <Pressable hitSlop={8}>
              <Text style={[styles.footerLink, { color: colors.primary }]}>Kayıt Ol</Text>
            </Pressable>
          </Link>
        </View>

        <Pressable
          style={styles.privacyBtn}
          onPress={() => Linking.openURL('https://pusena-api-live.onrender.com/privacy')}
        >
          <Text style={[styles.privacyText, { color: colors.textMuted }]}>
            Gizlilik Politikası ve Kullanım Koşulları
          </Text>
        </Pressable>

        {__DEV__ && (
          <Link href="/auth/server" asChild>
            <Pressable style={styles.serverLink}>
              <Ionicons name="settings-outline" size={14} color={colors.textMuted} />
              <Text style={[styles.serverLinkText, { color: colors.textMuted }]}>Sunucu adresi</Text>
            </Pressable>
          </Link>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  header: {
    alignItems: 'center',
    marginBottom: 28,
  },
  brandTitle: {
    fontFamily: Fonts.serifSemiBold,
    fontSize: 30,
    letterSpacing: -0.2,
    marginTop: 14,
  },
  subtitle: {
    fontFamily: Fonts.sansRegular,
    fontSize: 14,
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
  form: { gap: 16 },
  fieldGroup: { gap: 7 },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  label: {
    fontFamily: Fonts.sansMedium,
    fontSize: 13,
  },
  forgotText: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 12.5,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 14,
    height: 52,
  },
  inputIcon: { marginRight: 10 },
  input: {
    flex: 1,
    fontFamily: Fonts.sansRegular,
    fontSize: 15,
  },
  checkboxRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    marginTop: 2,
  },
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
  primaryButton: {
    height: 54,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
  },
  primaryButtonText: {
    fontFamily: Fonts.sansSemiBold,
    color: '#FFFFFF',
    fontSize: 15.5,
  },
  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginVertical: 2,
  },
  dividerLine: { flex: 1, height: 1 },
  dividerText: {
    fontFamily: Fonts.sansMedium,
    fontSize: 12.5,
  },
  socialButton: {
    height: 52,
    borderRadius: 15,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  socialText: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 14.5,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 28,
  },
  footerText: {
    fontFamily: Fonts.sansRegular,
    fontSize: 14,
  },
  footerLink: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 14,
  },
  privacyBtn: {
    alignItems: 'center',
    marginTop: 14,
  },
  privacyText: {
    fontFamily: Fonts.sansRegular,
    fontSize: 12,
    textDecorationLine: 'underline',
  },
  serverLink: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 18,
  },
  serverLinkText: {
    fontFamily: Fonts.sansRegular,
    fontSize: 12,
  },
});
