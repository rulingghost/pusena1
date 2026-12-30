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
import * as WebBrowser from 'expo-web-browser';
import * as AuthSession from 'expo-auth-session';
import * as AppleAuthentication from 'expo-apple-authentication';
import { useAuth } from '@/src/contexts/AuthContext';
import { useTheme } from '@/src/theme/useTheme';
import { Fonts } from '@/src/theme/typography';
import { AppImages } from '@/src/theme/images';
import { getErrorMessage, customFetch } from '@/src/api/customFetch';
import { getApiBase } from '@/src/api/apiBase';
import { Colors } from '@/src/theme/colors';
import { getPostAuthRoute } from '@/src/utils/routing';
import type { UserResponseDto, AuthResponseDto } from '@/src/api/generated/schemas';
import { BrandLogo } from '@/src/components/BrandLogo';
import { LivingThemeBackdrop } from '@/src/components/LivingThemeBackdrop';
import { SeamlessClayVisual } from '@/src/components/SeamlessClayVisual';
import {
  CLAY_PORCELAIN_BG,
  getEmbossedSlab,
  getRaisedMedallion,
  getRecessedWell,
} from '@/src/theme/embossed';
import { RevealView, SpringButton, triggerHaptic } from '@/src/components/MotionKit';

export default function LoginScreen() {
  const insets = useSafeAreaInsets();
  const { login, setAuthFromCallback } = useAuth();
  const { colors, isDark } = useTheme();
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [focusedField, setFocusedField] = useState<'email' | 'password' | null>(null);
  const [isTermsAccepted, setIsTermsAccepted] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const handleLogin = async () => {
    if (!email?.trim() || !password?.trim()) {
      setError('Lütfen tüm alanları doldurun');
      return;
    }
    if (!isTermsAccepted) {
      setError("Lütfen devam etmeden önce Kullanım Koşulları ve Gizlilik Politikası'nı onaylayın");
      return;
    }
    setIsLoading(true);
    setError('');
    try {
      await login(email.trim(), password);
      triggerHaptic('success');
      router.replace('/');
    } catch (e) {
      setError(getErrorMessage(e, 'Giriş başarısız'));
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    if (!isTermsAccepted) {
      setError("Lütfen Google ile devam etmeden önce Kullanım Koşulları ve Gizlilik Politikası'nı onaylayın");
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
              triggerHaptic('success');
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
            triggerHaptic('success');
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
      setError("Lütfen Apple ile devam etmeden önce Kullanım Koşulları ve Gizlilik Politikası'nı onaylayın");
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
          triggerHaptic('success');
          router.replace(getPostAuthRoute(res.user));
        }
      } else {
        setError('Apple ile Giriş yalnızca iOS cihazlarda desteklenmektedir.');
      }
    } catch (e: any) {
      if (e?.code === 'ERR_REQUEST_CANCELED') return;
      setError(getErrorMessage(e, 'Apple ile giriş başarısız'));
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
            { paddingTop: Math.max(insets.top + 16, 32), paddingBottom: Math.max(insets.bottom + 28, 36) },
          ]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Main Embossed 3D Clay Slab with Seamless Emerging Mascot */}
          <RevealView
            delay={40}
            style={[
              styles.formCard,
              getEmbossedSlab(colors, isDark, 34),
              { backgroundColor: cardSurface },
            ]}
          >
            <View style={styles.mascotStage}>
              <SeamlessClayVisual
                source={AppImages.clayWelcomeMascot}
                size={162}
                surfaceColor={CLAY_PORCELAIN_BG}
                borderRadius={81}
                motion="float"
                duration={3400}
                showContactShadow
                isDark={isDark}
                innerScale={1.12}
              />
              <View style={[styles.brandChip, getRaisedMedallion(colors, isDark, 38)]}>
                <BrandLogo size={26} />
              </View>
            </View>

            <View style={styles.welcomeHeader}>
              <Text style={[styles.welcomeTitle, { color: colors.text }]}>Tekrar Hoş Geldin</Text>
              <Text style={[styles.welcomeSubtitle, { color: colors.textSecondary }]}>
                Sana özel sakin döngü ve özbakım alanına giriş yap
              </Text>
            </View>

            {error ? (
              <View
                style={[
                  styles.errorBox,
                  { backgroundColor: Colors.danger + '14', borderColor: Colors.danger + '38' },
                ]}
              >
                <Ionicons name="alert-circle" size={18} color={Colors.danger} />
                <Text style={styles.errorText}>{error}</Text>
              </View>
            ) : null}

            <View style={styles.fieldGroup}>
              <Text style={[styles.label, { color: colors.textSecondary }]}>E-posta veya kullanıcı adı</Text>
              <View
                style={[
                  styles.inputWell,
                  getRecessedWell(colors, isDark, focusedField === 'email', 999),
                ]}
              >
                <View style={getRaisedMedallion(colors, isDark, 38)}>
                  <Ionicons
                    name="mail-outline"
                    size={17}
                    color={focusedField === 'email' ? colors.primary : colors.textSecondary}
                  />
                </View>
                <TextInput
                  style={[styles.input, { color: colors.text }]}
                  placeholder="ornek@eposta.com"
                  placeholderTextColor={colors.textMuted}
                  value={email}
                  onFocus={() => setFocusedField('email')}
                  onBlur={() => setFocusedField(null)}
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
              <View
                style={[
                  styles.inputWell,
                  getRecessedWell(colors, isDark, focusedField === 'password', 999),
                ]}
              >
                <View style={getRaisedMedallion(colors, isDark, 38)}>
                  <Ionicons
                    name="lock-closed-outline"
                    size={17}
                    color={focusedField === 'password' ? colors.primary : colors.textSecondary}
                  />
                </View>
                <TextInput
                  style={[styles.input, { color: colors.text }]}
                  placeholder="Şifrenizi girin"
                  placeholderTextColor={colors.textMuted}
                  value={password}
                  onFocus={() => setFocusedField('password')}
                  onBlur={() => setFocusedField(null)}
                  onChangeText={(val) => {
                    setPassword(val);
                    setError('');
                  }}
                  secureTextEntry={!showPassword}
                />
                <Pressable onPress={() => setShowPassword(!showPassword)} hitSlop={10} style={{ paddingRight: 4 }}>
                  <Ionicons name={showPassword ? 'eye-off-outline' : 'eye-outline'} size={18} color={colors.textMuted} />
                </Pressable>
              </View>
            </View>

            <Pressable
              style={styles.checkboxRow}
              onPress={() => {
                triggerHaptic('selection');
                setIsTermsAccepted(!isTermsAccepted);
              }}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: isTermsAccepted }}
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
                {isTermsAccepted ? <Ionicons name="checkmark" size={14} color="#FFFFFF" /> : null}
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
                ’nı okudum, kabul ediyorum.
              </Text>
            </Pressable>

            <SpringButton
              title="Giriş Yap"
              icon="arrow-forward"
              onPress={handleLogin}
              loading={isLoading}
              disabled={isLoading}
              haptic="medium"
            />

            <View style={styles.divider}>
              <View style={[styles.dividerLine, { backgroundColor: colors.border }]} />
              <Text style={[styles.dividerText, { color: colors.textMuted }]}>veya</Text>
              <View style={[styles.dividerLine, { backgroundColor: colors.border }]} />
            </View>

            {Platform.OS === 'ios' && (
              <SpringButton
                variant="secondary"
                color={isDark ? '#FFFFFF' : '#181415'}
                lipColor={isDark ? '#CFCFCF' : '#000000'}
                onPress={handleAppleLogin}
                disabled={isLoading}
              >
                <View style={styles.socialInner}>
                  <Ionicons name="logo-apple" size={19} color={isDark ? '#181415' : '#FFFFFF'} />
                  <Text style={[styles.socialText, { color: isDark ? '#181415' : '#FFFFFF' }]}>
                    Apple ile Devam Et
                  </Text>
                </View>
              </SpringButton>
            )}

            <SpringButton
              variant="secondary"
              onPress={handleGoogleLogin}
              disabled={isLoading}
            >
              <View style={styles.socialInner}>
                <Ionicons name="logo-google" size={18} color={colors.primary} />
                <Text style={[styles.socialText, { color: colors.text }]}>Google ile Devam Et</Text>
              </View>
            </SpringButton>
          </RevealView>

          <RevealView delay={190} style={styles.footer}>
            <Text style={[styles.footerText, { color: colors.textSecondary }]}>Hesabın yok mu? </Text>
            <Link href="/auth/register" asChild>
              <Pressable hitSlop={8}>
                <Text style={[styles.footerLink, { color: colors.primary }]}>Kayıt Ol</Text>
              </Pressable>
            </Link>
          </RevealView>

          <Pressable
            style={styles.privacyBtn}
            onPress={() => Linking.openURL('https://pusena-api.vercel.app/privacy')}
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
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  heroBanner: {
    height: 178,
    borderRadius: 28,
    borderWidth: 1,
    overflow: 'hidden',
    marginBottom: 18,
    shadowColor: '#2B161C',
    shadowOpacity: 0.12,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
    elevation: 6,
  },
  heroImg: {
    width: '100%',
    height: '100%',
  },
  heroOverlay: {
    ...StyleSheet.absoluteFillObject,
  },
  heroContent: {
    position: 'absolute',
    left: 16,
    right: 16,
    bottom: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  logoHalo: {
    width: 52,
    height: 52,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.92)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroTitle: {
    fontFamily: Fonts.serifSemiBold,
    fontSize: 22,
    color: '#FFFFFF',
    letterSpacing: -0.2,
  },
  heroSubtitle: {
    fontFamily: Fonts.sansMedium,
    fontSize: 12.5,
    color: 'rgba(255,255,255,0.92)',
    marginTop: 2,
  },
  mascotStage: {
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: -6,
    marginBottom: 2,
    position: 'relative',
  },
  brandChip: {
    position: 'absolute',
    bottom: 6,
    right: '24%',
  },
  welcomeHeader: {
    alignItems: 'center',
    marginBottom: 4,
    gap: 4,
  },
  welcomeTitle: {
    fontFamily: Fonts.serifSemiBold,
    fontSize: 26,
    letterSpacing: -0.3,
    textAlign: 'center',
  },
  welcomeSubtitle: {
    fontFamily: Fonts.sansMedium,
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 18,
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 18,
    borderWidth: 1,
    marginBottom: 6,
  },
  errorText: {
    fontFamily: Fonts.sansMedium,
    color: Colors.danger,
    fontSize: 13,
    flex: 1,
    lineHeight: 18,
  },
  formCard: {
    padding: 22,
    gap: 15,
  },
  fieldGroup: { gap: 7 },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  label: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 12.5,
    paddingLeft: 4,
  },
  forgotText: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 12.5,
  },
  inputWell: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: 8,
    paddingRight: 14,
    height: 56,
    gap: 10,
  },
  input: {
    flex: 1,
    fontFamily: Fonts.sansMedium,
    fontSize: 14.8,
  },
  checkboxRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    marginTop: 2,
  },
  checkboxBox: {
    width: 22,
    height: 22,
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
  socialInner: {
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
    marginTop: 22,
  },
  footerText: {
    fontFamily: Fonts.sansRegular,
    fontSize: 14,
  },
  footerLink: {
    fontFamily: Fonts.sansBold,
    fontSize: 14,
  },
  privacyBtn: {
    alignItems: 'center',
    marginTop: 12,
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
    marginTop: 16,
  },
  serverLinkText: {
    fontFamily: Fonts.sansRegular,
    fontSize: 12,
  },
});
