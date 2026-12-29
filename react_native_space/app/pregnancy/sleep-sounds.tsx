import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/src/theme/useTheme';
import { Fonts } from '@/src/theme/typography';
import { AppImages } from '@/src/theme/images';
import { ambientAudio, type AmbientSoundKey } from '@/src/utils/ambientAudio';
import { EditorialScreen, IllustratedBanner } from '@/src/components/ScreenShell';
import { AudioWaveVisual } from '@/src/components/AnimatedVisuals';
import { RevealView, triggerHaptic } from '@/src/components/MotionKit';

interface SoundItem {
  id: AmbientSoundKey;
  name: string;
  category: string;
  icon: keyof typeof Ionicons.glyphMap;
  description: string;
}

const SOUNDS: SoundItem[] = [
  {
    id: 'womb',
    name: 'Anne karnı ritmi',
    category: 'Rahim içi',
    icon: 'heart-outline',
    description: 'Yavaş kalp atışı ve yumuşak kan akışı frekansıyla güven veren sakinlik.',
  },
  {
    id: 'pink',
    name: 'Pembe gürültü',
    category: 'Dengeli ses',
    icon: 'radio-outline',
    description: 'Keskin ev seslerini yumuşatan, uykuya geçişi kolaylaştıran sıcak uğultu.',
  },
  {
    id: 'brown',
    name: 'Derin rüzgâr',
    category: 'Kahverengi gürültü',
    icon: 'leaf-outline',
    description: 'Alçak frekanslı sürekli ses perdesi; zihni susturmak için idealdir.',
  },
  {
    id: 'rain',
    name: 'Gece yağmuru',
    category: 'Doğa',
    icon: 'rainy-outline',
    description: 'Cama vuran hafif ve düzenli yağmur damlalarının dingin ritmi.',
  },
  {
    id: 'ocean',
    name: 'Kıyı dalgaları',
    category: 'Doğa',
    icon: 'water-outline',
    description: 'Nefes alıp vermeyi andıran ağır ve ritmik deniz dalgaları.',
  },
  {
    id: 'lullaby',
    name: 'Müzik kutusu ninnisi',
    category: 'Ninni',
    icon: 'musical-notes-outline',
    description: 'Yumuşak pentatonik ezgiyle dinlendirici bir uyku başlangıcı.',
  },
];

export default function SleepSoundsScreen() {
  const { colors } = useTheme();
  const [activeSoundId, setActiveSoundId] = useState<AmbientSoundKey | null>(null);
  const [timerMinutes, setTimerMinutes] = useState<number>(30);
  const [remainingSeconds, setRemainingSeconds] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  // Stop & unload audio cleanly when leaving screen
  useEffect(() => {
    return () => {
      void ambientAudio.stop();
    };
  }, []);

  // Real MM:SS countdown timer
  useEffect(() => {
    if (!isPlaying || remainingSeconds <= 0) return;
    const interval = setInterval(() => {
      setRemainingSeconds((prev) => {
        if (prev <= 1) {
          void ambientAudio.stop();
          setIsPlaying(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [isPlaying, remainingSeconds]);

  const startSound = async (key: AmbientSoundKey) => {
    setIsLoading(true);
    setActiveSoundId(key);
    const ok = await ambientAudio.play(key);
    setIsLoading(false);
    setIsPlaying(ok);
    if (ok && remainingSeconds <= 0) {
      setRemainingSeconds(timerMinutes * 60);
    }
  };

  const toggleSound = async (key: AmbientSoundKey) => {
    triggerHaptic('selection');
    if (activeSoundId === key && isPlaying) {
      await ambientAudio.pause();
      setIsPlaying(false);
    } else if (activeSoundId === key && !isPlaying) {
      await startSound(key);
    } else {
      setRemainingSeconds(timerMinutes * 60);
      await startSound(key);
    }
  };

  const handleSelectTimer = (minutes: number) => {
    triggerHaptic('selection');
    setTimerMinutes(minutes);
    setRemainingSeconds(minutes * 60);
  };

  const handleStop = async () => {
    triggerHaptic('light');
    await ambientAudio.stop();
    setIsPlaying(false);
    setRemainingSeconds(0);
    setActiveSoundId(null);
  };

  const formatCountdown = (total: number) => {
    const mins = Math.floor(total / 60);
    const secs = total % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  const activeSound = SOUNDS.find((s) => s.id === activeSoundId);

  return (
    <EditorialScreen
      kicker="Gece rutini"
      title="Uyku sesleri ve ninniler"
      subtitle="Cihazda üretilen kesintisiz rahatlatıcı ortam sesleri"
    >
      <IllustratedBanner
        image={AppImages.artMindfulCalm}
        kicker="Huzurlu gece"
        title="Derin ve kesintisiz dinlenme"
        subtitle="İnternetsiz çalışan doğal gürültü ve ninni koleksiyonu"
        height={146}
      />

      {activeSound && (
        <RevealView delay={25}>
          <View
            style={[
              styles.playerCard,
              { backgroundColor: colors.cardElevated, borderColor: colors.primary + '55' },
            ]}
          >
            <View style={[styles.playerIconCircle, { backgroundColor: colors.accentLight }]}>
              <Ionicons name={activeSound.icon} size={28} color={colors.primary} />
            </View>
            <Text style={[styles.playerName, { color: colors.text }]}>{activeSound.name}</Text>
            <Text style={[styles.playerSub, { color: colors.textSecondary }]}>
              {isLoading
                ? 'Ses hazırlanıyor...'
                : isPlaying
                  ? `Çalıyor · ${formatCountdown(remainingSeconds)}`
                  : 'Duraklatıldı'}
            </Text>

            <AudioWaveVisual playing={isPlaying} color={colors.primary} />

            <View style={styles.timerRow}>
              {[15, 30, 45, 60].map((m) => {
                const active = timerMinutes === m;
                return (
                  <Pressable
                    key={m}
                    onPress={() => handleSelectTimer(m)}
                    style={[
                      styles.timerChip,
                      {
                        backgroundColor: active ? colors.primary : colors.inputBg,
                        borderColor: active ? colors.primaryDark : colors.border,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.timerChipText,
                        { color: active ? '#FFFFFF' : colors.textSecondary },
                      ]}
                    >
                      {m} dk
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <View style={styles.controlsRow}>
              <Pressable
                style={[styles.playControlBtn, { backgroundColor: colors.primary }]}
                onPress={() => toggleSound(activeSound.id)}
              >
                <Ionicons name={isPlaying ? 'pause' : 'play'} size={20} color="#FFFFFF" />
                <Text style={styles.playControlText}>
                  {isPlaying ? 'Duraklat' : 'Devam et'}
                </Text>
              </Pressable>

              <Pressable
                style={[
                  styles.stopBtn,
                  { backgroundColor: colors.inputBg, borderColor: colors.border },
                ]}
                onPress={handleStop}
              >
                <Ionicons name="stop-outline" size={20} color={colors.text} />
              </Pressable>
            </View>
          </View>
        </RevealView>
      )}

      <Text style={[styles.gridTitle, { color: colors.text }]}>Ses kütüphanesi</Text>
      <View style={styles.grid}>
        {SOUNDS.map((sound, idx) => {
          const isSel = activeSoundId === sound.id;
          return (
            <RevealView key={sound.id} delay={Math.min(40 + idx * 30, 220)}>
              <Pressable
                style={[
                  styles.soundCard,
                  {
                    backgroundColor: colors.card,
                    borderColor: isSel ? colors.primary : colors.border,
                    borderWidth: isSel ? 1.6 : 1,
                  },
                ]}
                onPress={() => toggleSound(sound.id)}
              >
                <View style={styles.soundTop}>
                  <View style={[styles.soundIconBox, { backgroundColor: colors.accentLight }]}>
                    <Ionicons name={sound.icon} size={22} color={colors.primary} />
                  </View>
                  <View
                    style={[
                      styles.playPill,
                      { backgroundColor: isSel && isPlaying ? colors.primary : colors.accentLight },
                    ]}
                  >
                    <Ionicons
                      name={isSel && isPlaying ? 'pause' : 'play'}
                      size={13}
                      color={isSel && isPlaying ? '#FFFFFF' : colors.primary}
                    />
                    <Text
                      style={[
                        styles.playPillText,
                        { color: isSel && isPlaying ? '#FFFFFF' : colors.primary },
                      ]}
                    >
                      {isSel && isPlaying ? 'Çalıyor' : 'Dinle'}
                    </Text>
                  </View>
                </View>

                <Text style={[styles.soundTitle, { color: colors.text }]}>{sound.name}</Text>
                <Text style={[styles.soundCategory, { color: colors.floTeal }]}>{sound.category}</Text>
                <Text style={[styles.soundDesc, { color: colors.textSecondary }]}>
                  {sound.description}
                </Text>
              </Pressable>
            </RevealView>
          );
        })}
      </View>
    </EditorialScreen>
  );
}

const styles = StyleSheet.create({
  playerCard: {
    padding: 20,
    borderRadius: 24,
    borderWidth: 1,
    alignItems: 'center',
    marginBottom: 18,
  },
  playerIconCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  playerName: { fontFamily: Fonts.serifSemiBold, fontSize: 21 },
  playerSub: { fontFamily: Fonts.sansMedium, fontSize: 13, marginTop: 3 },
  timerRow: { flexDirection: 'row', gap: 8, marginTop: 8, marginBottom: 16 },
  timerChip: {
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: 12,
    borderWidth: 1,
  },
  timerChipText: { fontFamily: Fonts.sansBold, fontSize: 12 },
  controlsRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  playControlBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 26,
    paddingVertical: 12,
    borderRadius: 16,
  },
  playControlText: { fontFamily: Fonts.sansBold, color: '#FFFFFF', fontSize: 14 },
  stopBtn: {
    width: 46,
    height: 46,
    borderRadius: 15,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  gridTitle: { fontFamily: Fonts.serifSemiBold, fontSize: 19, marginBottom: 10 },
  grid: { gap: 10 },
  soundCard: { padding: 16, borderRadius: 20 },
  soundTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  soundIconBox: {
    width: 44,
    height: 44,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  soundTitle: { fontFamily: Fonts.serifSemiBold, fontSize: 17 },
  soundCategory: { fontFamily: Fonts.sansBold, fontSize: 11, letterSpacing: 0.5, marginTop: 2, marginBottom: 5 },
  soundDesc: { fontFamily: Fonts.sansRegular, fontSize: 13, lineHeight: 19 },
  playPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
  },
  playPillText: { fontFamily: Fonts.sansBold, fontSize: 12 },
});
