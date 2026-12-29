import React, { useEffect, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/src/theme/useTheme';
import { Fonts } from '@/src/theme/typography';
import { customFetch, getErrorMessage } from '@/src/api/customFetch';
import { BrandLogo } from '@/src/components/BrandLogo';
import { EditorialScreen } from '@/src/components/ScreenShell';
import { RevealView, SpringButton, triggerHaptic } from '@/src/components/MotionKit';

export default function ForgotPasswordScreen() {
  const { colors } = useTheme();
  const [step, setStep] = useState<'request' | 'verify'>('request');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [resendCooldown, setResendCooldown] = useState(0);

  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (resendCooldown > 0) {
      timer = setTimeout(() => setResendCooldown(resendCooldown - 1), 1000);
    }
    return () => clearTimeout(timer);
  }, [resendCooldown]);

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

      <RevealView delay={60}>
        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.desc, { color: colors.textSecondary }]}>
            {step === 'request'
              ? 'Pusena hesabınıza kayıtlı e-posta adresinizi girin. Size şifrenizi yenilemeniz için 6 haneli doğrulama kodu göndereceğiz.'
              : `${email} adresine gönderilen 6 haneli kodu ve yeni şifrenizi girin.`}
          </Text>

          {error ? (
            <View style={styles.errorBox}>
              <Ionicons name="alert-circle-outline" size={18} color="#B93B3B" />
              <Text style={styles.errorText}>{error}</Text>
            </View>
          ) : null}

          {step === 'request' ? (
            <View style={styles.form}>
              <Text style={[styles.label, { color: colors.text }]}>E-posta adresi</Text>
              <View style={[styles.inputContainer, { backgroundColor: colors.inputBg, borderColor: colors.border }]}>
                <Ionicons name="mail-outline" size={19} color={colors.textMuted} style={styles.inputIcon} />
                <TextInput
                  style={[styles.input, { color: colors.text }]}
                  placeholder="ornek@gmail.com"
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
                onPress={handleSendCode}
                loading={isLoading}
                disabled={isLoading}
              />

              <View style={[styles.infoBox, { backgroundColor: colors.accentLight }]}>
                <Ionicons name="shield-checkmark-outline" size={18} color={colors.primary} />
                <Text style={[styles.infoText, { color: colors.textSecondary }]}>
                  Kod e-posta kutunuza iletilir. Göremiyorsanız spam klasörünü kontrol edin.
                </Text>
              </View>
            </View>
          ) : (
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
                onPress={handleResetPassword}
                loading={isLoading}
                disabled={isLoading}
              />

              <Pressable
                style={[styles.resendBtn, { opacity: resendCooldown > 0 ? 0.6 : 1 }]}
                onPress={resendCooldown > 0 ? undefined : handleSendCode}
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
                  Farklı bir e-posta adresi dene
                </Text>
              </Pressable>
            </View>
          )}
        </View>
      </RevealView>
    </EditorialScreen>
  );
}

const styles = StyleSheet.create({
  logoWrap: { alignItems: 'center', marginTop: 8, marginBottom: 18 },
  card: {
    borderRadius: 24,
    padding: 20,
    borderWidth: 1,
  },
  desc: {
    fontFamily: Fonts.sansRegular,
    fontSize: 13.5,
    lineHeight: 20,
    marginBottom: 18,
    textAlign: 'center',
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    borderRadius: 12,
    marginBottom: 14,
    backgroundColor: 'rgba(185,59,59,0.1)',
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
  infoBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    padding: 13,
    borderRadius: 14,
    marginTop: 6,
  },
  infoText: { flex: 1, fontFamily: Fonts.sansRegular, fontSize: 12.5, lineHeight: 18 },
  resendBtn: { marginTop: 8, padding: 8, alignItems: 'center' },
  resendText: { fontFamily: Fonts.sansSemiBold, fontSize: 13.5 },
  changeEmailBtn: { padding: 6, alignItems: 'center' },
  changeEmailText: { fontFamily: Fonts.sansMedium, fontSize: 13 },
});
