import React, { useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/src/theme/useTheme';
import { Fonts } from '@/src/theme/typography';
import { useAuthControllerChangePassword } from '@/src/api/generated/api';
import { useAuth } from '@/src/contexts/AuthContext';
import { customFetch } from '@/src/api/customFetch';
import { EditorialScreen, EditorialSectionHeader } from '@/src/components/ScreenShell';
import { RevealView, SmoothModalSheet, SpringButton, triggerHaptic } from '@/src/components/MotionKit';

const DELETE_REASONS = [
  'Artık ihtiyacım yok',
  'Başka bir uygulama kullanıyorum',
  'Gizlilik ve güvenlik endişeleri',
  'Teknik sorunlar yaşıyorum',
  'Geçici olarak ara veriyorum',
  'Diğer bir neden',
];

export default function AccountSettingsScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const { logout } = useAuth();
  const changePwMutation = useAuthControllerChangePassword();

  const [currentPw, setCurrentPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [confirmPw, setConfirmPw] = useState('');

  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [selectedReason, setSelectedReason] = useState(DELETE_REASONS[0]);
  const [deleteNote, setDeleteNote] = useState('');
  const [deletePw, setDeletePw] = useState('');
  const [isDeletingAccount, setIsDeletingAccount] = useState(false);

  const handleChangePassword = () => {
    if (!currentPw || !newPw) {
      Alert.alert('Eksik alan', 'Lütfen tüm şifre alanlarını doldurun.');
      return;
    }
    if (newPw !== confirmPw) {
      Alert.alert('Uyuşmuyor', 'Yeni şifre alanları birbiriyle eşleşmiyor.');
      return;
    }
    if (newPw.length < 6) {
      Alert.alert('Kısa şifre', 'Yeni şifre en az 6 karakter olmalı.');
      return;
    }
    changePwMutation.mutate(
      { data: { currentPassword: currentPw, newPassword: newPw } },
      {
        onSuccess: () => {
          triggerHaptic('success');
          Alert.alert('Güncellendi', 'Şifreniz başarıyla değiştirildi.');
          setCurrentPw('');
          setNewPw('');
          setConfirmPw('');
        },
        onError: () => Alert.alert('Hata', 'Şifre güncellenemedi. Mevcut şifrenizi kontrol edin.'),
      },
    );
  };

  const handleConfirmDelete = async () => {
    try {
      setIsDeletingAccount(true);
      await customFetch('/api/auth/account', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          password: deletePw.trim() || undefined,
          reason: selectedReason,
          note: deleteNote.trim() || undefined,
        }),
      });
      setShowDeleteModal(false);
      Alert.alert(
        'Hesabınız silindi',
        'Hesabınız ve bağlı kayıtlarınız kalıcı olarak kaldırıldı. İstediğiniz zaman yeniden katılabilirsiniz.',
      );
      await logout();
      router.replace('/auth/login');
    } catch (err: any) {
      if (err?.status === 400 && (err?.body?.message?.includes('şifre') || err?.message?.includes('şifre'))) {
        Alert.alert(
          'Şifre gerekli',
          'Hesabınız e-posta ve şifre ile oluşturulduğu için lütfen mevcut şifrenizi girin.',
        );
      } else if (err?.status === 401) {
        Alert.alert('Hata', 'Girdiğiniz şifre hatalı. Lütfen kontrol edip tekrar deneyin.');
      } else {
        const errorMsg =
          err?.body?.message ||
          err?.message ||
          'Hesap silinemedi. İnternet bağlantınızı kontrol edip tekrar deneyin.';
        Alert.alert('Hata', errorMsg);
      }
    } finally {
      setIsDeletingAccount(false);
    }
  };

  return (
    <EditorialScreen
      keyboardAware
      kicker="Güvenlik"
      title="Hesap ayarları"
      subtitle="Şifre güncelleme ve hesap yönetimi"
    >
      <RevealView delay={25}>
        <View style={[styles.card, { backgroundColor: colors.cardElevated, borderColor: colors.border }]}>
          <EditorialSectionHeader title="Şifre değiştir" />

          <Text style={[styles.label, { color: colors.textSecondary }]}>Mevcut şifre</Text>
          <TextInput
            style={[
              styles.input,
              { backgroundColor: colors.background, color: colors.text, borderColor: colors.border },
            ]}
            placeholder="Mevcut şifreniz"
            placeholderTextColor={colors.textMuted}
            secureTextEntry
            value={currentPw}
            onChangeText={setCurrentPw}
          />

          <Text style={[styles.label, { color: colors.textSecondary }]}>Yeni şifre</Text>
          <TextInput
            style={[
              styles.input,
              { backgroundColor: colors.background, color: colors.text, borderColor: colors.border },
            ]}
            placeholder="En az 6 karakter"
            placeholderTextColor={colors.textMuted}
            secureTextEntry
            value={newPw}
            onChangeText={setNewPw}
          />

          <Text style={[styles.label, { color: colors.textSecondary }]}>Yeni şifre (tekrar)</Text>
          <TextInput
            style={[
              styles.input,
              { backgroundColor: colors.background, color: colors.text, borderColor: colors.border },
            ]}
            placeholder="Yeni şifrenizi doğrulayın"
            placeholderTextColor={colors.textMuted}
            secureTextEntry
            value={confirmPw}
            onChangeText={setConfirmPw}
          />

          <SpringButton
            title={changePwMutation.isPending ? 'Güncelleniyor...' : 'Şifreyi güncelle'}
            icon="key-outline"
            onPress={handleChangePassword}
            disabled={changePwMutation.isPending}
            loading={changePwMutation.isPending}
            style={styles.saveBtn}
          />

          <Pressable
            onPress={() => {
              triggerHaptic('selection');
              router.push('/auth/forgot-password');
            }}
            style={styles.googleResetLink}
          >
            <Ionicons name="logo-google" size={15} color={colors.primary} />
            <Text style={[styles.googleResetLinkText, { color: colors.primary }]}>
              Mevcut şifreni unuttun mu? Google ile doğrula ve yenile
            </Text>
          </Pressable>
        </View>
      </RevealView>

      <RevealView delay={70}>
        <View
          style={[
            styles.dangerCard,
            { backgroundColor: colors.danger + '10', borderColor: colors.danger + '32' },
          ]}
        >
          <View style={styles.dangerHeader}>
            <Ionicons name="warning-outline" size={21} color={colors.danger} />
            <Text style={[styles.dangerTitle, { color: colors.danger }]}>Hesabı kalıcı olarak sil</Text>
          </View>
          <Text style={[styles.dangerText, { color: colors.textSecondary }]}>
            Hesabınızı sildiğinizde gebelik, regl, ilişki kayıtlarınız ve tüm özel tarihleriniz kalıcı olarak kaldırılır.
          </Text>

          <SpringButton
            variant="secondary"
            color={colors.danger + '14'}
            lipColor={colors.danger + '35'}
            onPress={() => setShowDeleteModal(true)}
          >
            <View style={styles.dangerBtnInner}>
              <Ionicons name="trash-outline" size={17} color={colors.danger} />
              <Text style={[styles.dangerBtnText, { color: colors.danger }]}>Hesabımı sil</Text>
            </View>
          </SpringButton>
        </View>
      </RevealView>

      <SmoothModalSheet
        visible={showDeleteModal}
        onClose={() => setShowDeleteModal(false)}
        title="Hesabı kalıcı olarak sil"
        subtitle="Ayrılmadan önce nedeninizi paylaşmak ister misiniz?"
      >
        <Text style={[styles.label, { color: colors.textSecondary, marginTop: 2 }]}>Ayrılma nedeni</Text>
        <View style={styles.reasonList}>
          {DELETE_REASONS.map((reason) => {
            const isSelected = selectedReason === reason;
            return (
              <Pressable
                key={reason}
                style={[
                  styles.reasonChip,
                  {
                    backgroundColor: isSelected ? colors.danger + '14' : colors.background,
                    borderColor: isSelected ? colors.danger : colors.border,
                  },
                ]}
                onPress={() => {
                  triggerHaptic('light');
                  setSelectedReason(reason);
                }}
              >
                <Ionicons
                  name={isSelected ? 'radio-button-on' : 'radio-button-off'}
                  size={18}
                  color={isSelected ? colors.danger : colors.textMuted}
                />
                <Text style={[styles.reasonText, { color: isSelected ? colors.danger : colors.text }]}>
                  {reason}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <Text style={[styles.label, { color: colors.textSecondary, marginTop: 12 }]}>
          Eklemek istediğiniz not (isteğe bağlı)
        </Text>
        <TextInput
          style={[
            styles.textArea,
            { backgroundColor: colors.background, color: colors.text, borderColor: colors.border },
          ]}
          placeholder="Geliştirmemiz için öneriniz..."
          placeholderTextColor={colors.textMuted}
          value={deleteNote}
          onChangeText={setDeleteNote}
          multiline
          numberOfLines={3}
        />

        <Text style={[styles.label, { color: colors.textSecondary, marginTop: 12 }]}>
          Hesap şifreniz (Google veya Apple girişlerinde boş bırakabilirsiniz)
        </Text>
        <TextInput
          style={[
            styles.input,
            { backgroundColor: colors.background, color: colors.text, borderColor: colors.danger + '55' },
          ]}
          placeholder="Mevcut şifreniz"
          placeholderTextColor={colors.textMuted}
          secureTextEntry
          value={deletePw}
          onChangeText={setDeletePw}
        />

        <SpringButton
          title={isDeletingAccount ? 'Hesap siliniyor...' : 'Onaylıyorum, hesabımı sil'}
          icon="trash-outline"
          color={colors.danger}
          lipColor={colors.danger}
          onPress={() => void handleConfirmDelete()}
          disabled={isDeletingAccount}
          loading={isDeletingAccount}
          style={styles.finalDeleteBtn}
        />
      </SmoothModalSheet>
    </EditorialScreen>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 22,
    padding: 18,
    borderWidth: 1,
    marginBottom: 16,
  },
  label: {
    fontSize: 12.5,
    fontFamily: Fonts.sansSemiBold,
    marginBottom: 6,
    marginTop: 10,
    marginLeft: 2,
  },
  input: {
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 13,
    height: 48,
    fontSize: 14.5,
    fontFamily: Fonts.sansRegular,
    marginBottom: 4,
  },
  textArea: {
    borderWidth: 1,
    borderRadius: 14,
    padding: 13,
    fontSize: 14,
    fontFamily: Fonts.sansRegular,
    minHeight: 74,
    textAlignVertical: 'top',
  },
  saveBtn: {
    marginTop: 16,
  },
  googleResetLink: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    marginTop: 14,
    paddingVertical: 6,
  },
  googleResetLinkText: {
    fontSize: 12.5,
    fontFamily: Fonts.sansSemiBold,
    textAlign: 'center',
    flexShrink: 1,
  },
  dangerCard: {
    borderRadius: 22,
    padding: 18,
    borderWidth: 1,
  },
  dangerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  dangerTitle: {
    fontSize: 15.5,
    fontFamily: Fonts.sansBold,
  },
  dangerText: {
    fontSize: 13,
    fontFamily: Fonts.sansRegular,
    lineHeight: 19,
    marginBottom: 14,
  },
  dangerBtnInner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  dangerBtnText: {
    fontSize: 14.5,
    fontFamily: Fonts.sansBold,
  },
  reasonList: {
    gap: 6,
  },
  reasonChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
    borderRadius: 13,
    borderWidth: 1,
  },
  reasonText: {
    fontSize: 13.5,
    fontFamily: Fonts.sansMedium,
    flex: 1,
  },
  finalDeleteBtn: {
    marginTop: 16,
  },
});
