import React, { useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { BrandLogo } from '@/src/components/BrandLogo';
import { useAuth } from '@/src/contexts/AuthContext';
import { useTheme } from '@/src/theme/useTheme';
import { Fonts } from '@/src/theme/typography';
import { useLanguage } from '@/src/contexts/LanguageContext';
import { customFetch, getErrorMessage } from '@/src/api/customFetch';
import { getPostAuthRoute } from '@/src/utils/routing';
import { EditorialScreen } from '@/src/components/ScreenShell';
import { RevealView, SpringButton, triggerHaptic } from '@/src/components/MotionKit';

export default function SetPasswordScreen() {
  const { user, refreshUser, updateUser, logout } = useAuth();
  const { colors } = useTheme();
  const { language } = useLanguage();
  const router = useRouter();
  const { mode } = useLocalSearchParams<{ mode?: string }>();
  const isResetMode = mode === 'reset';

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const isEn = language === 'en';

  const handleSetPassword = async () => {
    if (!password || !confirmPassword) {
      setError(isEn ? 'Please fill in both password fields' : 'Lütfen her iki şifre alanını da doldurun');
      return;
    }

    if (password.length < 6) {
      setError(isEn ? 'Password must be at least 6 characters' : 'Şifreniz en az 6 karakter olmalıdır');
      return;
    }

    if (password !== confirmPassword) {
      setError(isEn ? 'Passwords do not match' : 'Girdiğiniz şifreler birbiriyle eşleşmiyor');
      return;
    }

    setIsLoading(true);
    setError('');

    try {
      await customFetch('/api/auth/set-password', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });

      triggerHaptic('success');
      updateUser({ hasPassword: true });
      await refreshUser().catch(() => {});

      const updatedUser = { ...(user || {}), hasPassword: true } as any;
      if (isResetMode) {
        Alert.alert(
          isEn ? 'Password updated' : 'Yeni şifren kaydedildi',
          isEn
            ? 'Your account password has been updated successfully.'
            : 'Google doğrulaması ile yeni şifren kaydedildi. Hesabına güvenle devam edebilirsin.',
          [{ text: isEn ? 'Continue' : 'Devam et', onPress: () => router.replace(getPostAuthRoute(updatedUser)) }],
        );
      } else {
        router.replace(getPostAuthRoute(updatedUser));
      }
    } catch (e: any) {
      setError(getErrorMessage(e, isEn ? 'Failed to set password' : 'Şifre kaydedilemedi. Lütfen tekrar deneyin.'));
    } finally {
      setIsLoading(false);
    }
  };

  const handleLogout = async () => {
    Alert.alert(
      isEn ? 'Log out' : 'Çıkış yap',
      isEn ? 'Are you sure you want to log out and switch account?' : 'Farklı bir hesapla giriş yapmak için çıkış yapmak istiyor musunuz?',
      [
        { text: isEn ? 'Cancel' : 'Vazgeç', style: 'cancel' },
        {
          text: isEn ? 'Log out' : 'Çıkış yap',
          style: 'destructive',
          onPress: async () => {
            await logout();
            router.replace('/auth/login');
          },
        },
      ],
    );
  };

  return (
    <EditorialScreen
      kicker={isResetMode ? (isEn ? 'Google verified' : 'Google ile doğrulandı') : isEn ? 'Account security' : 'Hesap güvenliği'}
      title={isResetMode ? (isEn ? 'Set a new password' : 'Yeni şifreni belirle') : isEn ? 'Create your password' : 'Hesap şifrenizi belirleyin'}
      hideBack={!isResetMode}
      keyboardAware
    >
      <RevealView delay={25} style={styles.logoWrap}>
        <BrandLogo size="md" />
        {isResetMode && (
          <View style={[styles.verifiedPill, { backgroundColor: colors.floTeal + '1A', borderColor: colors.floTeal + '44' }]}>
            <Ionicons name="checkmark-circle" size={16} color={colors.floTeal} />
            <Text style={[styles.verifiedPillText, { color: colors.floTeal }]}>
              {user?.email ? `${user.email} doğrulandı` : 'Google hesabın doğrulandı'}
            </Text>
          </View>
        )}
        <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
          {isResetMode
            ? isEn
              ? 'Your Google identity is verified. Choose your new password below.'
              : 'Kimliğin Google ile doğrulandı. Aşağıdan en az 6 karakterli yeni şifreni hemen belirleyebilirsin.'
            : isEn
              ? 'To safely sign in to Pusena from any device, set a password with at least 6 characters.'
              : 'Pusena hesabınıza tüm cihazlardan güvenle giriş yapabilmek için en az 6 karakterli bir şifre belirleyin.'}
        </Text>
      </RevealView>

      <RevealView delay={60}>
        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
          {error ? (
            <View style={styles.errorContainer}>
              <Ionicons name="alert-circle-outline" size={18} color="#B93B3B" />
              <Text style={styles.errorText}>{error}</Text>
            </View>
          ) : null}

          <View style={styles.form}>
            <View>
              <Text style={[styles.label, { color: colors.text }]}>
                {isEn ? 'New password' : 'Yeni şifreniz'}
              </Text>
              <View style={[styles.inputContainer, { backgroundColor: colors.inputBg, borderColor: colors.border }]}>
                <Ionicons name="lock-closed-outline" size={19} color={colors.textMuted} style={styles.inputIcon} />
                <TextInput
                  style={[styles.input, { color: colors.text }]}
                  placeholder={isEn ? 'At least 6 characters' : 'En az 6 karakter'}
                  placeholderTextColor={colors.textMuted}
                  value={password}
                  onChangeText={setPassword}
                  secureTextEntry={!showPassword}
                  autoCapitalize="none"
                />
                <Pressable onPress={() => setShowPassword(!showPassword)} hitSlop={10}>
                  <Ionicons name={showPassword ? 'eye-off-outline' : 'eye-outline'} size={19} color={colors.textMuted} />
                </Pressable>
              </View>
            </View>

            <View>
              <Text style={[styles.label, { color: colors.text }]}>
                {isEn ? 'Confirm password' : 'Şifrenizi doğrulayın'}
              </Text>
              <View style={[styles.inputContainer, { backgroundColor: colors.inputBg, borderColor: colors.border }]}>
                <Ionicons name="lock-closed-outline" size={19} color={colors.textMuted} style={styles.inputIcon} />
                <TextInput
                  style={[styles.input, { color: colors.text }]}
                  placeholder={isEn ? 'Re-enter your password' : 'Şifrenizi tekrar girin'}
                  placeholderTextColor={colors.textMuted}
                  value={confirmPassword}
                  onChangeText={setConfirmPassword}
                  secureTextEntry={!showConfirmPassword}
                  autoCapitalize="none"
                />
                <Pressable onPress={() => setShowConfirmPassword(!showConfirmPassword)} hitSlop={10}>
                  <Ionicons name={showConfirmPassword ? 'eye-off-outline' : 'eye-outline'} size={19} color={colors.textMuted} />
                </Pressable>
              </View>
            </View>

            <SpringButton
              title={isEn ? 'Save password' : 'Şifremi kaydet ve devam et'}
              icon="checkmark-circle-outline"
              onPress={handleSetPassword}
              loading={isLoading}
              disabled={isLoading}
            />

            <Pressable style={styles.logoutBtn} onPress={handleLogout}>
              <Ionicons name="log-out-outline" size={16} color={colors.textMuted} />
              <Text style={[styles.logoutText, { color: colors.textMuted }]}>
                {isEn ? 'Log in with a different account' : 'Farklı bir hesapla giriş yap'}
              </Text>
            </Pressable>
          </View>
        </View>
      </RevealView>
    </EditorialScreen>
  );
}

const styles = StyleSheet.create({
  logoWrap: { alignItems: 'center', marginVertical: 14, gap: 12 },
  verifiedPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
  },
  verifiedPillText: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 12.5,
  },
  subtitle: {
    fontFamily: Fonts.sansRegular,
    fontSize: 13.5,
    lineHeight: 20,
    textAlign: 'center',
    paddingHorizontal: 10,
  },
  card: {
    borderRadius: 24,
    padding: 20,
    borderWidth: 1,
  },
  errorContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 11,
    marginBottom: 14,
    backgroundColor: 'rgba(185,59,59,0.1)',
  },
  errorText: { fontFamily: Fonts.sansMedium, color: '#B93B3B', fontSize: 13, flex: 1 },
  form: { gap: 14 },
  label: { fontFamily: Fonts.sansSemiBold, fontSize: 13, marginBottom: 6 },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 15,
    paddingHorizontal: 14,
    height: 50,
  },
  inputIcon: { marginRight: 10 },
  input: { flex: 1, fontFamily: Fonts.sansRegular, fontSize: 14.5 },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    marginTop: 4,
  },
  logoutText: { fontFamily: Fonts.sansMedium, fontSize: 13.5 },
});
