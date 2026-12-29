import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Linking,
  Platform,
  Pressable,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Location from 'expo-location';
import { useTheme } from '@/src/theme/useTheme';
import { Fonts } from '@/src/theme/typography';
import { getErrorMessage } from '@/src/api/customFetch';
import { useCoupleLocation, useUpsertCoupleLocation } from '@/src/api/bloomClient';
import { HintNote } from '@/src/components/HintNote';
import { setLocationSharingFlag } from '@/src/location/PartnerLocationSync';
import {
  publishPartnerLocationOnce,
  startPartnerLocationShare,
  stopPartnerLocationShare,
  type ShareMode,
} from '@/src/location/backgroundShare';
import { EditorialEmptyState, EditorialScreen } from '@/src/components/ScreenShell';
import { RevealView, SmoothModalSheet, SpringButton, triggerHaptic } from '@/src/components/MotionKit';

function ago(iso?: string | null) {
  if (!iso) return 'henüz yok';
  const mins = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 60000));
  if (mins < 1) return 'az önce';
  if (mins < 60) return `${mins} dk önce`;
  const h = Math.floor(mins / 60);
  if (h < 24) return `${h} sa önce`;
  return `${Math.floor(h / 24)} gün önce`;
}

function mapsUrl(lat: number, lng: number, label = 'Partner') {
  const q = `${lat},${lng}`;
  return Platform.select({
    ios: `http://maps.apple.com/?ll=${q}&q=${encodeURIComponent(label)}`,
    android: `geo:${q}?q=${q}(${encodeURIComponent(label)})`,
    default: `https://www.google.com/maps?q=${q}`,
  }) as string;
}

function freshnessLabel(kind?: string) {
  if (kind === 'live') return 'Canlı';
  if (kind === 'recent') return 'Güncel';
  if (kind === 'stale') return 'Eski';
  return 'Kapalı';
}

export default function CoupleLocationScreen() {
  const { colors } = useTheme();
  const { data, isLoading, error, refetch } = useCoupleLocation();
  const upsert = useUpsertCoupleLocation();
  const [busy, setBusy] = useState(false);
  const [mode, setMode] = useState<ShareMode | null>(null);
  const [myPlace, setMyPlace] = useState<string | null>(null);
  const [partnerPlace, setPartnerPlace] = useState<string | null>(null);
  const [showDisclosure, setShowDisclosure] = useState(false);

  const sharing = data?.mine.sharingEnabled ?? false;
  const partner = data?.partner;
  const distanceKm = data?.distanceKm;

  const reverse = async (lat: number, lng: number) => {
    try {
      const rows = await Location.reverseGeocodeAsync({ latitude: lat, longitude: lng });
      const r = rows[0];
      if (!r) return null;
      return [r.district, r.city || r.subregion, r.country].filter(Boolean).join(', ');
    } catch {
      return null;
    }
  };

  useEffect(() => {
    if (data?.mine.latitude != null && data?.mine.longitude != null) {
      reverse(data.mine.latitude, data.mine.longitude).then(setMyPlace);
    } else {
      setMyPlace(null);
    }
    if (partner?.latitude != null && partner?.longitude != null) {
      reverse(partner.latitude, partner.longitude).then(setPartnerPlace);
    } else {
      setPartnerPlace(null);
    }
  }, [data?.mine.latitude, data?.mine.longitude, partner?.latitude, partner?.longitude]);

  useEffect(() => {
    if (!sharing) return;
    const t = setInterval(() => {
      publishPartnerLocationOnce()
        .then(() => refetch())
        .catch(() => {});
    }, 60_000);
    return () => clearInterval(t);
  }, [sharing, refetch]);

  const onToggleSwitch = (enabled: boolean) => {
    triggerHaptic('selection');
    if (!enabled) void executePublish(false);
    else setShowDisclosure(true);
  };

  const executePublish = async (enabled: boolean) => {
    setBusy(true);
    try {
      if (!enabled) {
        await stopPartnerLocationShare();
        await upsert.mutateAsync({ sharingEnabled: false });
        await setLocationSharingFlag(false);
        setMode(null);
        refetch();
        return;
      }

      const perm = await Location.requestForegroundPermissionsAsync();
      if (perm.status !== 'granted') {
        Alert.alert(
          'Konum izni verilmedi',
          'Konum paylaşımı kapalı kaldı. Diğer tüm özellikleri kesintisiz kullanmaya devam edebilirsiniz.',
          [
            { text: 'Tamam', style: 'cancel' },
            { text: 'Ayarları aç', onPress: () => Linking.openSettings() },
          ],
        );
        return;
      }

      const pos = await publishPartnerLocationOnce();
      await upsert.mutateAsync({
        sharingEnabled: true,
        latitude: pos.coords.latitude,
        longitude: pos.coords.longitude,
        accuracy: pos.coords.accuracy ?? undefined,
      });
      await setLocationSharingFlag(true);
      refetch();

      const started = await startPartnerLocationShare().catch(() => 'foreground' as const);
      setMode(started);
      if (started === 'foreground') {
        Alert.alert(
          'Ön plan modunda açıldı',
          'Konumunuz uygulama açıkken partnerinize iletilir. Kapalıyken de güncellemek için konum iznini "Her zaman" yapabilirsiniz.',
          [
            { text: 'Şimdilik yeter', style: 'cancel' },
            { text: 'Ayarları aç', onPress: () => Linking.openSettings() },
          ],
        );
      }
    } catch (err) {
      Alert.alert('Konum kaydedilemedi', getErrorMessage(err, 'Konum alınamadı.'));
    } finally {
      setBusy(false);
    }
  };

  const freshnessTone = (kind?: string) => {
    if (kind === 'live') return '#2E8555';
    if (kind === 'recent') return colors.floTeal;
    if (kind === 'stale') return '#A86A22';
    return colors.textMuted;
  };

  const openMaps = (lat?: number | null, lng?: number | null, label?: string) => {
    if (lat == null || lng == null) return;
    Linking.openURL(mapsUrl(lat, lng, label));
  };

  return (
    <EditorialScreen
      kicker="Gizli ve isteğe bağlı"
      title="Konum paylaşımı"
      subtitle="Yalnızca eşleşmiş partner görür · varsayılan kapalı"
    >
      {error ? (
        <EditorialEmptyState
          icon="link-outline"
          title="Partner bağlantısı gerekli"
          message="Konum paylaşımı yalnızca eşleşmiş çiftler için aktiftir."
        />
      ) : isLoading && !data ? (
        <ActivityIndicator color={colors.primary} style={{ marginTop: 40 }} />
      ) : (
        <View style={{ gap: 12 }}>
          <HintNote text="Açıkken konum arka planda da güncellenir. Kapattığınız anda paylaşım durur." />

          {distanceKm != null && (
            <RevealView delay={25}>
              <View style={[styles.distanceCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
                <View style={[styles.pinCircle, { backgroundColor: colors.accentLight }]}>
                  <Ionicons name="location-outline" size={24} color={colors.primary} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.cardTitle, { color: colors.text }]}>Aranızdaki mesafe</Text>
                  <Text style={[styles.distanceValue, { color: colors.primary }]}>
                    {distanceKm < 1 ? `${Math.round(distanceKm * 1000)} m` : `${distanceKm} km`}
                  </Text>
                </View>
              </View>
            </RevealView>
          )}

          <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <View style={styles.row}>
              <View style={{ flex: 1 }}>
                <Text style={[styles.cardTitle, { color: colors.text }]}>Konumumu paylaş</Text>
                <Text style={[styles.cardSub, { color: colors.textSecondary }]}>
                  {sharing
                    ? `${freshnessLabel(data?.mine.freshness)} · ${ago(data?.mine.updatedAt)}${myPlace ? ` · ${myPlace}` : ''}`
                    : 'Kapalıyken partneriniz sizi göremez'}
                </Text>
              </View>
              <Switch
                value={sharing}
                disabled={busy || isLoading}
                onValueChange={onToggleSwitch}
                trackColor={{ true: colors.primary, false: colors.border }}
                thumbColor="#FFFFFF"
              />
            </View>

            {sharing && (
              <View style={{ marginTop: 12, gap: 8 }}>
                {data?.mine.accuracy != null && (
                  <Text style={[styles.meta, { color: colors.textMuted }]}>
                    Doğruluk ±{Math.round(data.mine.accuracy)} m
                  </Text>
                )}
                <View style={[styles.statusPill, { backgroundColor: colors.primary }]}>
                  <Ionicons name="radio-outline" size={16} color="#FFFFFF" />
                  <Text style={styles.statusText}>
                    {busy
                      ? 'Açılıyor...'
                      : mode === 'foreground'
                        ? 'Uygulama açıkken güncellenir'
                        : 'Arka planda güncellenir'}
                  </Text>
                </View>
                <Pressable
                  onPress={() => {
                    setBusy(true);
                    publishPartnerLocationOnce()
                      .then(() => refetch())
                      .catch((err) => Alert.alert('Güncellenemedi', getErrorMessage(err, 'Konum alınamadı.')))
                      .finally(() => setBusy(false));
                  }}
                  disabled={busy}
                  style={[styles.secondary, { borderColor: colors.border, backgroundColor: colors.inputBg }]}
                >
                  <Ionicons name="refresh-outline" size={16} color={colors.text} />
                  <Text style={[styles.secondaryText, { color: colors.text }]}>Şimdi güncelle</Text>
                </Pressable>
                {data?.mine.latitude != null && (
                  <Pressable
                    onPress={() => openMaps(data.mine.latitude, data.mine.longitude, 'Ben')}
                    style={[styles.secondary, { borderColor: colors.border, backgroundColor: colors.inputBg }]}
                  >
                    <Ionicons name="map-outline" size={16} color={colors.text} />
                    <Text style={[styles.secondaryText, { color: colors.text }]}>Haritada aç</Text>
                  </Pressable>
                )}
              </View>
            )}
          </View>

          <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <View style={styles.partnerHead}>
              <Text style={[styles.cardTitle, { color: colors.text, flex: 1 }]}>
                {partner?.name || 'Partner'} konumu
              </Text>
              <View style={[styles.dot, { backgroundColor: freshnessTone(partner?.freshness) }]} />
              <Text style={[styles.fresh, { color: freshnessTone(partner?.freshness) }]}>
                {freshnessLabel(partner?.freshness)}
              </Text>
            </View>
            {!partner?.sharingEnabled || partner.latitude == null || partner.longitude == null ? (
              <Text style={[styles.cardSub, { color: colors.textMuted, marginTop: 8 }]}>
                Partneriniz henüz konum paylaşmıyor.
              </Text>
            ) : (
              <View style={{ marginTop: 8, gap: 6 }}>
                {partnerPlace ? (
                  <Text style={[styles.place, { color: colors.text }]}>{partnerPlace}</Text>
                ) : null}
                <Text style={[styles.coords, { color: colors.textSecondary }]}>
                  {partner.latitude.toFixed(5)}, {partner.longitude.toFixed(5)}
                </Text>
                <Text style={[styles.cardSub, { color: colors.textMuted }]}>
                  Güncellendi {ago(partner.updatedAt)}
                </Text>
                <Pressable
                  onPress={() => openMaps(partner.latitude, partner.longitude, partner.name)}
                  style={[styles.statusPill, { backgroundColor: colors.floTeal, marginTop: 6 }]}
                >
                  <Ionicons name="navigate-outline" size={16} color="#FFFFFF" />
                  <Text style={styles.statusText}>Haritada aç ve yol tarifi al</Text>
                </Pressable>
              </View>
            )}
          </View>
        </View>
      )}

      <SmoothModalSheet
        visible={showDisclosure}
        onClose={() => setShowDisclosure(false)}
        title="Konum paylaşımı"
        subtitle="İzin ve gizlilik özeti"
      >
        <View style={{ gap: 12, marginBottom: 16 }}>
          {[
            {
              icon: 'heart-outline' as const,
              title: 'Yalnızca eşleşmiş partner',
              desc: 'Konumunuz yalnızca partner koduyla bağlandığınız kişiye gösterilir.',
            },
            {
              icon: 'time-outline' as const,
              title: 'Arka planda güncelleme',
              desc: 'Paylaşım açıkken uygulama kapalı olsa da konum güncellenebilir.',
            },
            {
              icon: 'shield-checkmark-outline' as const,
              title: 'Üçüncü taraflarla paylaşılmaz',
              desc: 'Konum verileriniz reklam veya analiz şirketlerine iletilmez.',
            },
            {
              icon: 'power-outline' as const,
              title: 'İstediğiniz an kapatın',
              desc: 'İzin vermeseniz bile Pusena’nın tüm diğer özellikleri çalışmaya devam eder.',
            },
          ].map((row) => (
            <View key={row.title} style={styles.disclosureRow}>
              <View style={[styles.disclosureIcon, { backgroundColor: colors.accentLight }]}>
                <Ionicons name={row.icon} size={18} color={colors.primary} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.dTitle, { color: colors.text }]}>{row.title}</Text>
                <Text style={[styles.dDesc, { color: colors.textSecondary }]}>{row.desc}</Text>
              </View>
            </View>
          ))}
        </View>

        <View style={{ gap: 8 }}>
          <SpringButton
            title="Kabul et ve izni aç"
            onPress={() => {
              setShowDisclosure(false);
              void executePublish(true);
            }}
          />
          <Pressable
            style={[styles.secondary, { borderColor: colors.border }]}
            onPress={() => setShowDisclosure(false)}
          >
            <Text style={[styles.secondaryText, { color: colors.textMuted }]}>Şimdi değil</Text>
          </Pressable>
        </View>
      </SmoothModalSheet>
    </EditorialScreen>
  );
}

const styles = StyleSheet.create({
  distanceCard: { flexDirection: 'row', alignItems: 'center', gap: 13, borderWidth: 1, borderRadius: 20, padding: 15 },
  pinCircle: { width: 46, height: 46, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  distanceValue: { fontFamily: Fonts.serifSemiBold, fontSize: 24, marginTop: 1 },
  card: { borderWidth: 1, borderRadius: 20, padding: 16 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  cardTitle: { fontFamily: Fonts.serifSemiBold, fontSize: 17 },
  cardSub: { fontFamily: Fonts.sansRegular, fontSize: 13, marginTop: 3, lineHeight: 18 },
  meta: { fontFamily: Fonts.sansMedium, fontSize: 12 },
  place: { fontFamily: Fonts.sansBold, fontSize: 15 },
  coords: { fontFamily: Fonts.sansMedium, fontSize: 13.5 },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    height: 44,
    borderRadius: 14,
  },
  statusText: { fontFamily: Fonts.sansBold, color: '#FFFFFF', fontSize: 13.5 },
  secondary: {
    height: 42,
    borderRadius: 13,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  secondaryText: { fontFamily: Fonts.sansSemiBold, fontSize: 13.5 },
  partnerHead: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  fresh: { fontFamily: Fonts.sansBold, fontSize: 12 },
  disclosureRow: { flexDirection: 'row', gap: 11, alignItems: 'flex-start' },
  disclosureIcon: { width: 34, height: 34, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  dTitle: { fontFamily: Fonts.sansBold, fontSize: 13.5 },
  dDesc: { fontFamily: Fonts.sansRegular, fontSize: 12.5, lineHeight: 17, marginTop: 1 },
});
