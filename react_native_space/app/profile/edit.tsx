import React, { useState } from 'react';
import { ActivityIndicator, Alert, Image, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useQueryClient } from '@tanstack/react-query';
import * as ImagePicker from 'expo-image-picker';
import { useTheme } from '@/src/theme/useTheme';
import { Fonts } from '@/src/theme/typography';
import { useAuth } from '@/src/contexts/AuthContext';
import { useUsersControllerUpdateProfile } from '@/src/api/generated/api';
import { resolveMediaUrl } from '@/src/utils/mediaUrl';
import { userGender } from '@/src/utils/gender';
import { EditorialScreen } from '@/src/components/ScreenShell';
import { RevealView, SpringButton, triggerHaptic } from '@/src/components/MotionKit';

const GENDER_OPTIONS = [
  { key: 'female', label: 'Kadın', icon: 'female-outline' as const },
  { key: 'male', label: 'Erkek', icon: 'male-outline' as const },
];

export default function EditProfileScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { user, refreshUser, updateUser } = useAuth();
  const updateMutation = useUsersControllerUpdateProfile();

  const ug = userGender(user);
  const initialGender = ug === 'male' || ug === 'female' ? ug : null;

  const [name, setName] = useState(user?.name ?? '');
  const [nickname, setNickname] = useState(user?.nickname ?? '');
  const [biography, setBiography] = useState(user?.biography ?? '');
  const [avatarUrl, setAvatarUrl] = useState<string | null>(user?.avatarUrl ?? null);
  const [gender, setGender] = useState<string | null>(initialGender);
  const [birthYear, setBirthYear] = useState<string>(
    (user as { birthYear?: number } | null)?.birthYear
      ? String((user as { birthYear?: number }).birthYear)
      : '',
  );
  const [pickingImage, setPickingImage] = useState(false);

  const handlePickImage = async () => {
    try {
      setPickingImage(true);
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        Alert.alert('İzin gerekli', 'Fotoğraf seçebilmek için galeri izni vermeniz gerekir.');
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.45,
        base64: true,
      });

      if (!result.canceled && result.assets?.[0]) {
        const asset = result.assets[0];
        const dataUri = asset.base64 ? `data:image/jpeg;base64,${asset.base64}` : asset.uri;
        setAvatarUrl(dataUri);
      }
    } catch {
      Alert.alert('Hata', 'Fotoğraf seçilemedi.');
    } finally {
      setPickingImage(false);
    }
  };

  const handleRemovePhoto = () => {
    Alert.alert('Fotoğrafı kaldır', 'Profil fotoğrafınızı kaldırmak istediğinize emin misiniz?', [
      { text: 'Vazgeç', style: 'cancel' },
      { text: 'Kaldır', style: 'destructive', onPress: () => setAvatarUrl(null) },
    ]);
  };

  const handleSave = () => {
    if (!name.trim()) {
      Alert.alert('Uyarı', 'Ad alanı boş olamaz.');
      return;
    }
    const parsedYear = parseInt(birthYear, 10);
    const validYear = !Number.isNaN(parsedYear) && parsedYear >= 1940 && parsedYear <= new Date().getFullYear();
    if (birthYear.trim() && !validYear) {
      Alert.alert('Uyarı', 'Geçerli bir doğum yılı girin.');
      return;
    }

    const finalGender = initialGender ?? gender;
    if (!finalGender) {
      Alert.alert('Cinsiyet gerekli', 'Çift eşleşmesi ve içerik kişiselleştirmesi için cinsiyetinizi seçin.');
      return;
    }
    const payload: Record<string, unknown> = {
      name: name.trim(),
      nickname: nickname.trim() || undefined,
      biography: biography.trim() || undefined,
      gender: finalGender,
      ...(validYear ? { birthYear: parsedYear } : {}),
    };
    if (avatarUrl === null) payload.avatarUrl = null;
    else if (avatarUrl?.startsWith('data:')) payload.avatarUrl = avatarUrl;

    updateMutation.mutate(
      { data: payload as any },
      {
        onSuccess: (saved) => {
          triggerHaptic('success');
          const nextAvatar = (saved as { avatarUrl?: string | null } | undefined)?.avatarUrl ?? avatarUrl;
          updateUser({
            name: name.trim(),
            nickname: nickname.trim() || undefined,
            biography: biography.trim() || undefined,
            avatarUrl: nextAvatar ?? undefined,
            gender: finalGender,
          } as any);
          refreshUser();
          void queryClient.invalidateQueries({ queryKey: ['/api/auth/me'] });
          void queryClient.invalidateQueries({ queryKey: ['/api/dashboard'] });
          Alert.alert('Kaydedildi', 'Profil bilgileriniz güncellendi.');
          router.back();
        },
        onError: () =>
          Alert.alert('Fotoğraf kaydedilemedi', 'Görsel 2,5 MB altında JPEG veya PNG olmalı. Tekrar deneyin.'),
      },
    );
  };

  return (
    <EditorialScreen
      keyboardAware
      kicker="Hesap bilgileri"
      title="Profili düzenle"
      subtitle="Fotoğraf, rumuz ve kişisel bilgileriniz"
    >
      <RevealView delay={25}>
        <View style={[styles.avatarCard, { backgroundColor: colors.cardElevated, borderColor: colors.border }]}>
          <View style={styles.avatarWrapper}>
            {avatarUrl ? (
              <Image
                source={{ uri: resolveMediaUrl(avatarUrl) }}
                style={[styles.avatarImage, { borderColor: colors.primary + '40' }]}
              />
            ) : (
              <View style={[styles.avatarLg, { backgroundColor: colors.primary + '1A' }]}>
                <Text style={[styles.avatarInitial, { color: colors.primary }]}>
                  {(name ?? '?')[0]?.toLocaleUpperCase('tr-TR')}
                </Text>
              </View>
            )}
            <Pressable
              style={[styles.cameraBtn, { backgroundColor: colors.primary, borderColor: colors.cardElevated }]}
              onPress={() => void handlePickImage()}
              disabled={pickingImage}
            >
              {pickingImage ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Ionicons name="camera-outline" size={16} color="#FFFFFF" />
              )}
            </Pressable>
          </View>

          <View style={styles.avatarActions}>
            <Pressable
              style={[
                styles.photoActionBtn,
                { backgroundColor: colors.primary + '14', borderColor: colors.primary + '30' },
              ]}
              onPress={() => void handlePickImage()}
            >
              <Ionicons name="image-outline" size={16} color={colors.primary} />
              <Text style={[styles.photoActionText, { color: colors.primary }]}>
                {avatarUrl ? 'Fotoğrafı değiştir' : 'Fotoğraf yükle'}
              </Text>
            </Pressable>
            {avatarUrl ? (
              <Pressable
                style={[
                  styles.photoActionBtn,
                  { backgroundColor: colors.danger + '12', borderColor: colors.danger + '2E' },
                ]}
                onPress={handleRemovePhoto}
              >
                <Ionicons name="trash-outline" size={16} color={colors.danger} />
                <Text style={[styles.photoActionText, { color: colors.danger }]}>Kaldır</Text>
              </Pressable>
            ) : null}
          </View>
        </View>
      </RevealView>

      <RevealView delay={70}>
        <View style={[styles.formCard, { backgroundColor: colors.cardElevated, borderColor: colors.border }]}>
          <Text style={[styles.label, { color: colors.textSecondary }]}>Ad soyad</Text>
          <View style={[styles.inputBox, { backgroundColor: colors.background, borderColor: colors.border }]}>
            <Ionicons name="person-outline" size={18} color={colors.primary} style={styles.inputIcon} />
            <TextInput
              style={[styles.input, { color: colors.text }]}
              value={name}
              onChangeText={setName}
              placeholder="Adınız"
              placeholderTextColor={colors.textMuted}
            />
          </View>

          <Text style={[styles.label, { color: colors.textSecondary }]}>Topluluk takma ismi (rumuz)</Text>
          <View style={[styles.inputBox, { backgroundColor: colors.background, borderColor: colors.border }]}>
            <Ionicons name="at-outline" size={18} color={colors.primary} style={styles.inputIcon} />
            <TextInput
              style={[styles.input, { color: colors.text }]}
              value={nickname}
              onChangeText={setNickname}
              placeholder="İsteğe bağlı rumuz"
              placeholderTextColor={colors.textMuted}
              maxLength={30}
            />
          </View>
          <Text style={[styles.helperText, { color: colors.textMuted }]}>
            Topluluk gönderilerinde ve yorumlarda bu isim görünür.
          </Text>

          <Text style={[styles.label, { color: colors.textSecondary }]}>Hakkımda</Text>
          <TextInput
            style={[
              styles.textArea,
              { backgroundColor: colors.background, color: colors.text, borderColor: colors.border },
            ]}
            value={biography}
            onChangeText={setBiography}
            placeholder="Kendiniz hakkında kısa bir not..."
            placeholderTextColor={colors.textMuted}
            multiline
            numberOfLines={4}
            maxLength={300}
            textAlignVertical="top"
          />
          <Text style={[styles.charCount, { color: colors.textMuted }]}>{biography?.length ?? 0}/300</Text>

          <Text style={[styles.label, { color: colors.textSecondary }]}>Cinsiyet</Text>
          {initialGender ? (
            <View
              style={[
                styles.lockedGenderCard,
                { backgroundColor: colors.background, borderColor: colors.border },
              ]}
            >
              <View style={[styles.lockedIconWrap, { backgroundColor: colors.primary + '16' }]}>
                <Ionicons
                  name={initialGender === 'male' ? 'male-outline' : 'female-outline'}
                  size={18}
                  color={colors.primary}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.lockedGenderVal, { color: colors.text }]}>
                  {initialGender === 'male' ? 'Erkek' : 'Kadın'}
                </Text>
                <Text style={[styles.lockedGenderNote, { color: colors.textMuted }]}>
                  Takip modüllerinin ve sağlık kayıtlarının tutarlılığı için cinsiyet seçimi kilitlidir; sonradan değiştirilemez.
                </Text>
              </View>
              <Ionicons name="lock-closed-outline" size={17} color={colors.textMuted} />
            </View>
          ) : (
            <>
              <View style={styles.genderRow}>
                {GENDER_OPTIONS.map((g) => {
                  const active = gender === g.key;
                  return (
                    <Pressable
                      key={g.key}
                      onPress={() => {
                        triggerHaptic('light');
                        setGender(g.key);
                      }}
                      style={[
                        styles.genderChip,
                        {
                          borderColor: active ? colors.primary : colors.border,
                          backgroundColor: active ? colors.primary + '14' : colors.background,
                        },
                      ]}
                    >
                      <Ionicons name={g.icon} size={17} color={active ? colors.primary : colors.textMuted} />
                      <Text style={[styles.genderText, { color: active ? colors.primary : colors.text }]}>
                        {g.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
              <Text style={[styles.helperText, { color: colors.textMuted }]}>
                Cinsiyet seçimi kaydedildikten sonra hesap güvenliği için kilitlenir.
              </Text>
            </>
          )}

          <Text style={[styles.label, { color: colors.textSecondary }]}>Doğum yılı</Text>
          <View style={[styles.inputBox, { backgroundColor: colors.background, borderColor: colors.border }]}>
            <Ionicons name="calendar-outline" size={18} color={colors.primary} style={styles.inputIcon} />
            <TextInput
              style={[styles.input, { color: colors.text }]}
              value={birthYear}
              onChangeText={(v) => setBirthYear(v.replace(/[^0-9]/g, '').slice(0, 4))}
              placeholder="Örn. 1995"
              placeholderTextColor={colors.textMuted}
              keyboardType="number-pad"
              maxLength={4}
            />
          </View>

          <Text style={[styles.label, { color: colors.textSecondary }]}>E-posta (değiştirilemez)</Text>
          <View style={[styles.inputBox, { backgroundColor: colors.background, borderColor: colors.border }]}>
            <Ionicons name="mail-outline" size={18} color={colors.textMuted} style={styles.inputIcon} />
            <Text style={[styles.readonlyText, { color: colors.textMuted }]}>{user?.email ?? ''}</Text>
          </View>

          <SpringButton
            title={updateMutation.isPending ? 'Kaydediliyor...' : 'Değişiklikleri kaydet'}
            icon="checkmark-outline"
            onPress={handleSave}
            disabled={updateMutation.isPending}
            loading={updateMutation.isPending}
            style={styles.saveBtn}
          />
        </View>
      </RevealView>
    </EditorialScreen>
  );
}

const styles = StyleSheet.create({
  avatarCard: {
    borderRadius: 22,
    padding: 20,
    alignItems: 'center',
    marginBottom: 14,
    borderWidth: 1,
  },
  avatarWrapper: {
    position: 'relative',
    width: 92,
    height: 92,
    marginBottom: 14,
  },
  avatarImage: {
    width: 92,
    height: 92,
    borderRadius: 46,
    borderWidth: 2,
  },
  avatarLg: {
    width: 92,
    height: 92,
    borderRadius: 46,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInitial: {
    fontSize: 34,
    fontFamily: Fonts.serifBold,
  },
  cameraBtn: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
  },
  avatarActions: {
    flexDirection: 'row',
    gap: 10,
  },
  photoActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 13,
    borderWidth: 1,
  },
  photoActionText: {
    fontSize: 12.5,
    fontFamily: Fonts.sansSemiBold,
  },
  formCard: {
    borderRadius: 22,
    padding: 18,
    borderWidth: 1,
  },
  label: {
    fontSize: 12.5,
    fontFamily: Fonts.sansSemiBold,
    marginBottom: 6,
    marginTop: 10,
    marginLeft: 2,
  },
  inputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 13,
    height: 48,
    marginBottom: 4,
  },
  inputIcon: {
    marginRight: 10,
  },
  input: {
    flex: 1,
    fontSize: 14.5,
    fontFamily: Fonts.sansRegular,
  },
  readonlyText: {
    fontSize: 14,
    fontFamily: Fonts.sansRegular,
  },
  textArea: {
    borderWidth: 1,
    borderRadius: 14,
    padding: 13,
    fontSize: 14,
    fontFamily: Fonts.sansRegular,
    minHeight: 88,
    marginBottom: 4,
  },
  helperText: {
    fontSize: 11.5,
    fontFamily: Fonts.sansRegular,
    marginBottom: 4,
    marginTop: 2,
    marginLeft: 2,
  },
  charCount: {
    fontSize: 11,
    fontFamily: Fonts.sansMedium,
    textAlign: 'right',
    marginBottom: 4,
  },
  genderRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  genderChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 13,
    borderWidth: 1,
  },
  genderText: {
    fontSize: 13,
    fontFamily: Fonts.sansSemiBold,
  },
  saveBtn: {
    marginTop: 18,
  },
  lockedGenderCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 13,
    borderRadius: 15,
    borderWidth: 1,
    marginBottom: 6,
  },
  lockedIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  lockedGenderVal: {
    fontSize: 14.5,
    fontFamily: Fonts.sansBold,
  },
  lockedGenderNote: {
    fontSize: 11.5,
    fontFamily: Fonts.sansRegular,
    lineHeight: 16,
    marginTop: 2,
  },
});
