import React, { useEffect, useRef } from 'react';
import { Animated, Easing, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/src/theme/useTheme';
import { Fonts } from '@/src/theme/typography';
import { AppImages } from '@/src/theme/images';
import {
  CLAY_PORCELAIN_BG,
  getEmbossedPillButton,
  getEmbossedSlab,
  getRaisedMedallion,
  getRecessedWell,
} from '@/src/theme/embossed';
import { SeamlessClayVisual } from '@/src/components/SeamlessClayVisual';
import { triggerHaptic } from '@/src/components/MotionKit';

interface PelvicFloorAnatomyVisualProps {
  /** 'squeeze' lifts & tightens the hammock; 'relax' lowers & softens; 'idle' stays calm */
  phase: 'squeeze' | 'relax' | 'idle';
  isActive: boolean;
  onTogglePreview?: () => void;
  previewActive?: boolean;
}

/**
 * Tactile 3D matte-clay anatomical cutaway of the pelvic floor hammock sling.
 * Smoothly cross-fades between two sculpted 3D clay states (relaxed <-> lifted)
 * blended seamlessly onto a porcelain card surface with live upward lift motion,
 * glowing halo, and embossed anatomical callout badges.
 */
export function PelvicFloorAnatomyVisual({
  phase,
  isActive,
  onTogglePreview,
  previewActive = false,
}: PelvicFloorAnatomyVisualProps) {
  const { colors, isDark } = useTheme();
  const liftAnim = useRef(new Animated.Value(0)).current;
  const glowAnim = useRef(new Animated.Value(0)).current;
  const arrowLoop = useRef(new Animated.Value(0)).current;

  const isLifted = phase === 'squeeze';

  useEffect(() => {
    Animated.parallel([
      Animated.spring(liftAnim, {
        toValue: isLifted ? 1 : 0,
        tension: 48,
        friction: 9,
        useNativeDriver: true,
      }),
      Animated.timing(glowAnim, {
        toValue: isLifted ? 1 : 0,
        duration: 520,
        easing: Easing.inOut(Easing.sin),
        useNativeDriver: true,
      }),
    ]).start();
  }, [glowAnim, isLifted, liftAnim]);

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(arrowLoop, {
          toValue: 1,
          duration: 1100,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(arrowLoop, {
          toValue: 0,
          duration: 1100,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [arrowLoop]);

  const muscleColor = isLifted ? colors.primary : colors.floTeal;
  const badgeFloatY = arrowLoop.interpolate({
    inputRange: [0, 1],
    outputRange: isLifted ? [2, -5] : [-2, 3],
  });
  const haloScale = glowAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.92, 1.08],
  });
  const haloOpacity = glowAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.12, 0.38],
  });

  return (
    <View style={[styles.container, getEmbossedSlab(colors, isDark, 28)]}>
      {/* Header Row */}
      <View style={styles.headerRow}>
        <View
          style={getRaisedMedallion(
            colors,
            isDark,
            40,
            isLifted ? colors.primary : colors.floTeal,
          )}
        >
          <Ionicons
            name={isLifted ? 'arrow-up' : 'body-outline'}
            size={18}
            color="#FFFFFF"
          />
        </View>

        <View style={{ flex: 1 }}>
          <Text style={[styles.kicker, { color: muscleColor }]}>
            3D ANATOMİK KAS MODELİ (YAN KESİT)
          </Text>
          <Text style={[styles.title, { color: colors.text }]}>
            {isLifted
              ? 'Hamak kası yukarı ve içeri toplanıyor'
              : phase === 'relax'
                ? 'Kas tamamen aşağı doğru gevşiyor'
                : 'Pelvik taban hamak kasını keşfet'}
          </Text>
        </View>
      </View>

      {/* Seamless 3D Clay Stage */}
      <View
        style={[
          styles.stageFrame,
          getRecessedWell(colors, isDark, isLifted, 24),
        ]}
      >
        {/* Warm breathing aura beneath the lifted sling */}
        <Animated.View
          pointerEvents="none"
          style={[
            styles.auraGlow,
            {
              backgroundColor: isLifted ? colors.primary : colors.floTeal,
              opacity: haloOpacity,
              transform: [{ scale: haloScale }],
            },
          ]}
        />

        {/* Dual-frame cross-fading 3D clay sculpture */}
        <SeamlessClayVisual
          source={AppImages.clayPelvicRelaxed}
          activeSource={AppImages.clayPelvicLifted}
          isActiveState={isLifted}
          width={296}
          height={232}
          surfaceColor="transparent"
          borderRadius={22}
          motion="lift"
          animate={isActive || previewActive}
          duration={2400}
          showContactShadow
          isDark={isDark}
          innerScale={1.16}
        />

        {/* Floating Embossed Anatomical Badges */}
        <View
          style={[
            styles.calloutBadge,
            styles.badgeFront,
            {
              backgroundColor: isDark ? colors.cardElevated : 'rgba(255,255,255,0.92)',
              borderTopColor: isDark ? 'rgba(255,255,255,0.18)' : '#FFFFFF',
              borderBottomColor: colors.border,
            },
          ]}
        >
          <View style={[styles.dot, { backgroundColor: '#5897B8' }]} />
          <Text style={[styles.badgeText, { color: colors.text }]}>Mesane & Kasık</Text>
        </View>

        <View
          style={[
            styles.calloutBadge,
            styles.badgeCenter,
            {
              backgroundColor: isDark ? colors.cardElevated : 'rgba(255,255,255,0.92)',
              borderTopColor: isDark ? 'rgba(255,255,255,0.18)' : '#FFFFFF',
              borderBottomColor: colors.border,
            },
          ]}
        >
          <View style={[styles.dot, { backgroundColor: '#C86D86' }]} />
          <Text style={[styles.badgeText, { color: colors.text }]}>Rahim</Text>
        </View>

        <View
          style={[
            styles.calloutBadge,
            styles.badgeBack,
            {
              backgroundColor: isDark ? colors.cardElevated : 'rgba(255,255,255,0.92)',
              borderTopColor: isDark ? 'rgba(255,255,255,0.18)' : '#FFFFFF',
              borderBottomColor: colors.border,
            },
          ]}
        >
          <View style={[styles.dot, { backgroundColor: '#9B8675' }]} />
          <Text style={[styles.badgeText, { color: colors.text }]}>Bağırsak & Kuyruk</Text>
        </View>

        {/* Live Muscle Direction Indicator Pill */}
        <Animated.View
          style={[
            styles.directionPill,
            {
              backgroundColor: isLifted ? colors.primary : colors.floTeal,
              transform: [{ translateY: badgeFloatY }],
            },
          ]}
        >
          <Ionicons
            name={isLifted ? 'chevron-up-circle' : 'chevron-down-circle'}
            size={15}
            color="#FFFFFF"
          />
          <Text style={styles.directionText}>
            {isLifted
              ? 'Pelvik taban kası: Sıkılı · Yukarıda'
              : 'Pelvik taban kası: Gevşek · Rahat'}
          </Text>
        </Animated.View>
      </View>

      {/* Interactive Live Preview 3D Pill Button */}
      {!isActive && onTogglePreview && (
        <Pressable
          onPress={() => {
            triggerHaptic('selection');
            onTogglePreview();
          }}
          style={({ pressed }) => [
            styles.previewPill,
            getEmbossedPillButton(
              previewActive ? colors.primary : colors.cardElevated,
              previewActive ? colors.primaryDark : colors.border,
              isDark,
            ),
            pressed && { transform: [{ translateY: 2 }, { scale: 0.985 }] },
          ]}
        >
          <Ionicons
            name={previewActive ? 'stop-circle-outline' : 'play-circle-outline'}
            size={18}
            color={previewActive ? '#FFFFFF' : colors.primary}
          />
          <Text
            style={[
              styles.previewText,
              { color: previewActive ? '#FFFFFF' : colors.text },
            ]}
          >
            {previewActive ? 'Canlı hareketi durdur' : 'Sıkma / gevşetme hareketini canlı izle'}
          </Text>
        </Pressable>
      )}

      {/* Embossed Guidance Wells: What to squeeze vs relax */}
      <View style={styles.checkRow}>
        <View style={[styles.checkWell, getRecessedWell(colors, isDark, false, 18)]}>
          <View style={getRaisedMedallion(colors, isDark, 28, colors.floTeal)}>
            <Ionicons name="checkmark" size={15} color="#FFFFFF" />
          </View>
          <Text style={[styles.checkText, { color: colors.text }]}>
            <Text style={{ fontFamily: Fonts.sansBold }}>Çalışan kas: </Text>
            Kasık kemiği ile kuyruk sokumu arasındaki iç hamak kası (idrara çıkarken durdurmaya benzer yumuşak çekiş).
          </Text>
        </View>

        <View style={[styles.checkWell, getRecessedWell(colors, isDark, false, 18)]}>
          <View style={getRaisedMedallion(colors, isDark, 28, colors.danger)}>
            <Ionicons name="close" size={15} color="#FFFFFF" />
          </View>
          <Text style={[styles.checkText, { color: colors.text }]}>
            <Text style={{ fontFamily: Fonts.sansBold }}>Sıkma: </Text>
            Karın, kalça, iç uyluk ve nefesini kesinlikle kasma; sakin nefesle eşleştir.
          </Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 18,
    marginBottom: 18,
    gap: 14,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  kicker: {
    fontFamily: Fonts.sansBold,
    fontSize: 10,
    letterSpacing: 0.9,
    marginBottom: 2,
  },
  title: {
    fontFamily: Fonts.serifSemiBold,
    fontSize: 17,
    lineHeight: 22,
  },
  stageFrame: {
    height: 266,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    position: 'relative',
  },
  auraGlow: {
    position: 'absolute',
    width: 190,
    height: 110,
    borderRadius: 60,
    bottom: 48,
  },
  calloutBadge: {
    position: 'absolute',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 4.5,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.92)',
    borderTopWidth: 1,
    borderBottomWidth: 2,
    borderTopColor: '#FFFFFF',
    borderBottomColor: '#E2D4C8',
    shadowColor: '#8C7062',
    shadowOpacity: 0.14,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 3,
  },
  badgeFront: { top: 14, left: 10 },
  badgeCenter: { top: 10, alignSelf: 'center' },
  badgeBack: { top: 14, right: 10 },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
  },
  badgeText: {
    fontFamily: Fonts.sansBold,
    fontSize: 9.8,
    color: '#3A2C30',
  },
  directionPill: {
    position: 'absolute',
    bottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 13,
    paddingVertical: 6.5,
    borderRadius: 999,
    borderTopWidth: 1,
    borderBottomWidth: 2.5,
    borderTopColor: 'rgba(255,255,255,0.35)',
    borderBottomColor: 'rgba(0,0,0,0.18)',
    shadowColor: '#2B161C',
    shadowOpacity: 0.18,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 4,
  },
  directionText: {
    fontFamily: Fonts.sansBold,
    fontSize: 11.2,
    color: '#FFFFFF',
  },
  previewPill: {
    height: 46,
    borderRadius: 999,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 16,
  },
  previewText: {
    fontFamily: Fonts.sansBold,
    fontSize: 12.8,
  },
  checkRow: {
    gap: 9,
  },
  checkWell: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  checkText: {
    flex: 1,
    fontFamily: Fonts.sansRegular,
    fontSize: 12.2,
    lineHeight: 17.5,
  },
});
