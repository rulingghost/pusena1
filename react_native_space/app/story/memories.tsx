import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { useTheme } from '@/src/theme/useTheme';
import { Fonts } from '@/src/theme/typography';
import { AppImages } from '@/src/theme/images';
import { useCreateMemory, useDeleteMemory, useMemories } from '@/src/api/bloomClient';
import { getErrorMessage } from '@/src/api/customFetch';
import { localDateKey } from '@/src/utils/dateOnly';
import { resolveMediaUrl } from '@/src/utils/mediaUrl';
import {
  EditorialEmptyState,
  EditorialScreen,
  IllustratedBanner,
} from '@/src/components/ScreenShell';
import { RevealView, SpringButton, triggerHaptic } from '@/src/components/MotionKit';

const MAX_IMAGES = 2;
const CATEGORIES = ['Özel an', 'İlkler', 'Özel günler', 'Bebek', 'Tatil', 'Sürpriz'];
const ICONS: Array<{ key: string; icon: keyof typeof Ionicons.glyphMap }> = [
  { key: 'heart', icon: 'heart-outline' },
  { key: 'camera', icon: 'camera-outline' },
  { key: 'cafe', icon: 'cafe-outline' },
  { key: 'airplane', icon: 'airplane-outline' },
  { key: 'gift', icon: 'gift-outline' },
  { key: 'sunny', icon: 'sunny-outline' },
];

function formatDate(iso: string) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' });
}

function resolveMemoryIcon(val?: string | null): keyof typeof Ionicons.glyphMap {
  const hit = ICONS.find((x) => x.key === val);
  if (hit) return hit.icon;
  return 'bookmark-outline';
}

export default function MemoriesScreen() {
  const { colors } = useTheme();
  const { data, isLoading } = useMemories();
  const createMemory = useCreateMemory();
  const deleteMemory = useDeleteMemory();

  const [showAdd, setShowAdd] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newDate, setNewDate] = useState(localDateKey());
  const [newNotes, setNewNotes] = useState('');
  const [newCategory, setNewCategory] = useState(CATEGORIES[0]);
  const [newIconKey, setNewIconKey] = useState(ICONS[0].key);
  const [images, setImages] = useState<string[]>([]);
  const [picking, setPicking] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);

  const memories = data?.items ?? [];

  const pickImage = async () => {
    if (images.length >= MAX_IMAGES) {
      Alert.alert('Sınıra ulaşıldı', `Bir anıya en fazla ${MAX_IMAGES} fotoğraf ekleyebilirsiniz.`);
      return;
    }
    try {
      setPicking(true);
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        Alert.alert('İzin gerekli', 'Fotoğraf seçebilmek için galeri izni vermeniz gerekiyor.');
        return;
      }
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.4,
        base64: true,
      });
      if (!result.canceled && result.assets?.[0]) {
        const asset = result.assets[0];
        const uri = asset.base64 ? `data:image/jpeg;base64,${asset.base64}` : asset.uri;
        setImages((prev) => [...prev, uri].slice(0, MAX_IMAGES));
      }
    } catch {
      Alert.alert('Hata', 'Fotoğraf seçilirken bir sorun oluştu.');
    } finally {
      setPicking(false);
    }
  };

  const resetForm = () => {
    setNewTitle('');
    setNewDate(localDateKey());
    setNewNotes('');
    setNewCategory(CATEGORIES[0]);
    setNewIconKey(ICONS[0].key);
    setImages([]);
  };

  const handleAddMemory = () => {
    if (!newTitle.trim()) {
      Alert.alert('Eksik bilgi', 'Lütfen anıya bir başlık verin.');
      return;
    }
    createMemory.mutate(
      {
        title: newTitle.trim(),
        date: newDate,
        category: newCategory,
        emoji: newIconKey,
        notes: newNotes.trim() || null,
        imageUrls: images,
      },
      {
        onSuccess: () => {
          triggerHaptic('success');
          Alert.alert('Kaydedildi', `"${newTitle.trim()}" anı defterinize eklendi.`);
          resetForm();
          setShowAdd(false);
        },
        onError: (e) => Alert.alert('Hata', getErrorMessage(e, 'Anı kaydedilemedi.')),
      },
    );
  };

  const handleDelete = (id: string, title: string) => {
    Alert.alert('Anıyı sil', `"${title}" anısı silinsin mi?`, [
      { text: 'Vazgeç', style: 'cancel' },
      {
        text: 'Sil',
        style: 'destructive',
        onPress: () =>
          deleteMemory.mutate(id, {
            onError: () => Alert.alert('Hata', 'Anı silinemedi.'),
          }),
      },
    ]);
  };

  return (
    <EditorialScreen
      kicker="Zaman tüneli"
      title="Anı defteri"
      subtitle={memories.length > 0 ? `${memories.length} kayıtlı anı` : 'Birlikte biriktirdiğiniz anlar'}
      keyboardAware
      rightAction={
        <Pressable
          style={[styles.addTopBtn, { backgroundColor: colors.primary }]}
          onPress={() => {
            triggerHaptic('selection');
            setShowAdd((v) => !v);
          }}
        >
          <Ionicons name={showAdd ? 'close' : 'add'} size={20} color="#FFFFFF" />
        </Pressable>
      }
    >
      <IllustratedBanner
        image={AppImages.artMemoriesAlbum}
        height={156}
        kicker="Özel arşiv"
        title="Fotoğraflar ve küçük notlar"
        subtitle="İkinizin zaman tüneli güvenle saklanır"
      />

      {showAdd && (
        <RevealView delay={15}>
          <View style={[styles.addCard, { backgroundColor: colors.card, borderColor: colors.primary + '55' }]}>
            <Text style={[styles.addTitle, { color: colors.text }]}>Yeni anı ekle</Text>
            <TextInput
              style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.inputBg }]}
              placeholder="Başlık (örn. İlk tatilimiz)"
              placeholderTextColor={colors.textMuted}
              value={newTitle}
              onChangeText={setNewTitle}
            />
            <TextInput
              style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.inputBg }]}
              placeholder="Tarih (YYYY-AA-GG)"
              placeholderTextColor={colors.textMuted}
              value={newDate}
              onChangeText={setNewDate}
            />

            <Text style={[styles.fieldLabel, { color: colors.textMuted }]}>Kategori</Text>
            <View style={styles.chipWrap}>
              {CATEGORIES.map((c) => {
                const active = newCategory === c;
                return (
                  <Pressable
                    key={c}
                    onPress={() => setNewCategory(c)}
                    style={[
                      styles.chip,
                      {
                        borderColor: active ? colors.primary : colors.border,
                        backgroundColor: active ? colors.accentLight : colors.inputBg,
                      },
                    ]}
                  >
                    <Text style={[styles.chipText, { color: active ? colors.primary : colors.textSecondary }]}>
                      {c}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <Text style={[styles.fieldLabel, { color: colors.textMuted }]}>Simge</Text>
            <View style={styles.chipWrap}>
              {ICONS.map((ic) => {
                const active = newIconKey === ic.key;
                return (
                  <Pressable
                    key={ic.key}
                    onPress={() => setNewIconKey(ic.key)}
                    style={[
                      styles.iconChip,
                      {
                        borderColor: active ? colors.primary : colors.border,
                        backgroundColor: active ? colors.accentLight : colors.inputBg,
                      },
                    ]}
                  >
                    <Ionicons name={ic.icon} size={18} color={active ? colors.primary : colors.textSecondary} />
                  </Pressable>
                );
              })}
            </View>

            <TextInput
              style={[
                styles.input,
                {
                  minHeight: 74,
                  color: colors.text,
                  borderColor: colors.border,
                  backgroundColor: colors.inputBg,
                  textAlignVertical: 'top',
                },
              ]}
              placeholder="O günle ilgili aklınızda kalan bir not"
              placeholderTextColor={colors.textMuted}
              multiline
              value={newNotes}
              onChangeText={setNewNotes}
            />

            <Text style={[styles.fieldLabel, { color: colors.textMuted }]}>
              Fotoğraflar ({images.length}/{MAX_IMAGES})
            </Text>
            <View style={styles.photoRow}>
              {images.map((uri, idx) => (
                <View key={idx} style={styles.photoThumbWrap}>
                  <Pressable onPress={() => setPreview(uri)}>
                    <Image source={{ uri }} style={styles.photoThumb} />
                  </Pressable>
                  <Pressable
                    style={styles.photoRemove}
                    onPress={() => setImages((prev) => prev.filter((_, i) => i !== idx))}
                    hitSlop={6}
                  >
                    <Ionicons name="close" size={13} color="#FFFFFF" />
                  </Pressable>
                </View>
              ))}
              {images.length < MAX_IMAGES && (
                <Pressable
                  style={[styles.photoAddBtn, { borderColor: colors.border, backgroundColor: colors.inputBg }]}
                  onPress={pickImage}
                  disabled={picking}
                >
                  {picking ? (
                    <ActivityIndicator size="small" color={colors.primary} />
                  ) : (
                    <>
                      <Ionicons name="camera-outline" size={21} color={colors.primary} />
                      <Text style={[styles.photoAddText, { color: colors.primary }]}>Ekle</Text>
                    </>
                  )}
                </Pressable>
              )}
            </View>

            <View style={{ marginTop: 12 }}>
              <SpringButton
                title="Anıyı kaydet"
                icon="checkmark-circle-outline"
                onPress={handleAddMemory}
                loading={createMemory.isPending}
                disabled={createMemory.isPending}
              />
            </View>
          </View>
        </RevealView>
      )}

      {isLoading ? (
        <ActivityIndicator style={{ marginTop: 40 }} color={colors.primary} />
      ) : memories.length === 0 ? (
        <EditorialEmptyState
          icon="images-outline"
          title="Henüz anı eklenmedi"
          message="İlk anınızı ekleyin; fotoğraflarıyla birlikte zaman tüneli olarak burada saklansın."
          actionLabel="Anı ekle"
          onAction={() => setShowAdd(true)}
        />
      ) : (
        <View style={styles.timeline}>
          {memories.map((mem, idx) => (
            <View key={mem.id} style={styles.timelineItem}>
              <View style={styles.tlLeft}>
                <View style={[styles.tlIconBox, { backgroundColor: colors.accentLight }]}>
                  <Ionicons name={resolveMemoryIcon(mem.emoji)} size={19} color={colors.primary} />
                </View>
                {idx < memories.length - 1 && (
                  <View style={[styles.tlLine, { backgroundColor: colors.border }]} />
                )}
              </View>

              <View style={[styles.memCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
                <View style={styles.memCardTop}>
                  <Text style={[styles.memDate, { color: colors.primary }]}>{formatDate(mem.date)}</Text>
                  <View style={styles.memTopRight}>
                    <View style={[styles.memCatPill, { backgroundColor: colors.inputBg }]}>
                      <Text style={[styles.memCatText, { color: colors.textSecondary }]}>{mem.category}</Text>
                    </View>
                    <Pressable onPress={() => handleDelete(mem.id, mem.title)} hitSlop={8}>
                      <Ionicons name="trash-outline" size={15} color={colors.textMuted} />
                    </Pressable>
                  </View>
                </View>
                <Text style={[styles.memTitle, { color: colors.text }]}>{mem.title}</Text>
                {!!mem.notes && (
                  <Text style={[styles.memNotes, { color: colors.textSecondary }]}>{mem.notes}</Text>
                )}
                {mem.imageUrls?.length > 0 && (
                  <View style={styles.memPhotoRow}>
                    {mem.imageUrls.map((uri, i) => (
                      <Pressable
                        key={i}
                        style={styles.memPhotoWrap}
                        onPress={() => setPreview(resolveMediaUrl(uri) ?? uri)}
                      >
                        <Image
                          source={{ uri: resolveMediaUrl(uri) }}
                          style={styles.memPhoto}
                          resizeMode="cover"
                        />
                      </Pressable>
                    ))}
                  </View>
                )}
              </View>
            </View>
          ))}
        </View>
      )}

      <Modal visible={!!preview} transparent animationType="fade" onRequestClose={() => setPreview(null)}>
        <Pressable style={styles.previewBackdrop} onPress={() => setPreview(null)}>
          {preview && <Image source={{ uri: preview }} style={styles.previewImg} resizeMode="contain" />}
          <View style={styles.previewClose}>
            <Ionicons name="close-circle" size={34} color="#FFFFFF" />
          </View>
        </Pressable>
      </Modal>
    </EditorialScreen>
  );
}

const styles = StyleSheet.create({
  addTopBtn: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
  addCard: { padding: 16, borderRadius: 22, borderWidth: 1.4, marginBottom: 16 },
  addTitle: { fontFamily: Fonts.serifSemiBold, fontSize: 18, marginBottom: 12 },
  input: {
    minHeight: 46,
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 13,
    paddingVertical: 10,
    fontFamily: Fonts.sansRegular,
    fontSize: 14,
    marginBottom: 9,
  },
  fieldLabel: { fontFamily: Fonts.sansSemiBold, fontSize: 12, marginTop: 6, marginBottom: 6 },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 7, marginBottom: 6 },
  chip: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 12, borderWidth: 1 },
  chipText: { fontFamily: Fonts.sansSemiBold, fontSize: 12 },
  iconChip: { width: 38, height: 38, borderRadius: 12, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  photoRow: { flexDirection: 'row', gap: 10 },
  photoThumbWrap: { position: 'relative' },
  photoThumb: { width: 84, height: 84, borderRadius: 14 },
  photoRemove: {
    position: 'absolute',
    top: -5,
    right: -5,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#B94A48',
    alignItems: 'center',
    justifyContent: 'center',
  },
  photoAddBtn: {
    width: 84,
    height: 84,
    borderRadius: 14,
    borderWidth: 1.4,
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  photoAddText: { fontFamily: Fonts.sansBold, fontSize: 11.5 },
  timeline: { marginTop: 6 },
  timelineItem: { flexDirection: 'row', gap: 12, marginBottom: 14 },
  tlLeft: { alignItems: 'center', width: 42 },
  tlIconBox: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center' },
  tlLine: { width: 1.5, flex: 1, marginVertical: 4 },
  memCard: { flex: 1, padding: 15, borderRadius: 20, borderWidth: 1 },
  memCardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 5, gap: 6 },
  memTopRight: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  memDate: { fontFamily: Fonts.sansBold, fontSize: 11.5, flexShrink: 1 },
  memCatPill: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 7 },
  memCatText: { fontFamily: Fonts.sansSemiBold, fontSize: 10.5 },
  memTitle: { fontFamily: Fonts.serifSemiBold, fontSize: 17, marginBottom: 4 },
  memNotes: { fontFamily: Fonts.sansRegular, fontSize: 13.5, lineHeight: 19 },
  memPhotoRow: { flexDirection: 'row', gap: 8, marginTop: 10 },
  memPhotoWrap: { flex: 1, borderRadius: 13, overflow: 'hidden' },
  memPhoto: { width: '100%', height: 108 },
  previewBackdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.92)', alignItems: 'center', justifyContent: 'center' },
  previewImg: { width: '92%', height: '75%' },
  previewClose: { position: 'absolute', top: 56, right: 22 },
});
