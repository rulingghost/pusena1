import React, { useEffect, useRef } from 'react';
import { Animated, Easing, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, {
  Circle,
  Defs,
  Ellipse,
  G,
  Line,
  LinearGradient as SvgGradient,
  Path,
  Stop,
  Text as SvgText,
} from 'react-native-svg';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/src/theme/useTheme';
import { Fonts } from '@/src/theme/typography';
import { triggerHaptic } from '@/src/components/MotionKit';

interface PelvicFloorAnatomyVisualProps {
  /** 'squeeze' lifts & tightens the hammock; 'relax' lowers & softens; 'idle' stays calm */
  phase: 'squeeze' | 'relax' | 'idle';
  isActive: boolean;
  onTogglePreview?: () => void;
  previewActive?: boolean;
}

/**
 * Respectful, crystal-clear sagittal medical illustration of the pelvic floor hammock
 * showing exactly WHICH muscle group lifts during a Kegel contraction (and where it sits
 * relative to the pubic bone, coccyx, bladder, uterus, and rectum).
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

  const isLifted = phase === 'squeeze';

  useEffect(() => {
    Animated.parallel([
      Animated.timing(liftAnim, {
        toValue: isLifted ? 1 : 0,
        duration: isLifted ? 700 : 850,
        easing: Easing.inOut(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(glowAnim, {
        toValue: isLifted ? 1 : 0,
        duration: 500,
        easing: Easing.inOut(Easing.sin),
        useNativeDriver: true,
      }),
    ]).start();
  }, [glowAnim, isLifted, liftAnim]);

  const hammockTranslateY = liftAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -13],
  });
  const hammockScaleY = liftAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 0.72],
  });
  const arrowOpacity = glowAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.18, 0.96],
  });
  const arrowTranslateY = liftAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [6, -6],
  });

  const boneColor = isDark ? '#D7CFC9' : '#DFD5CC';
  const boneStroke = isDark ? '#9E938C' : '#B9ABA0';
  const organBladder = isDark ? 'rgba(116, 179, 206, 0.34)' : 'rgba(92, 162, 196, 0.25)';
  const organUterus = isDark ? 'rgba(218, 128, 152, 0.36)' : 'rgba(205, 108, 134, 0.24)';
  const organBowel = isDark ? 'rgba(167, 151, 136, 0.32)' : 'rgba(155, 136, 120, 0.22)';
  const labelColor = isDark ? '#E8E0DA' : '#4C3D42';
  const lineColor = isDark ? 'rgba(255,255,255,0.28)' : 'rgba(90,70,78,0.34)';

  const muscleColor = isLifted ? colors.primary : colors.floTeal;

  return (
    <View
      style={[
        styles.container,
        { backgroundColor: colors.cardElevated, borderColor: colors.border },
      ]}
    >
      <View style={styles.headerRow}>
        <View style={{ flex: 1 }}>
          <Text style={[styles.kicker, { color: muscleColor }]}>
            ANATOMİK KAS HARİTASI (YAN KESİT)
          </Text>
          <Text style={[styles.title, { color: colors.text }]}>
            {isLifted
              ? 'Pelvik taban yukarı ve içeri toplanıyor'
              : phase === 'relax'
                ? 'Pelvik taban aşağı doğru tamamen gevşiyor'
                : 'Çalışan kas: Pelvik taban hamak kası'}
          </Text>
        </View>
        {!isActive && onTogglePreview && (
          <Pressable
            onPress={() => {
              triggerHaptic('selection');
              onTogglePreview();
            }}
            style={[
              styles.previewBtn,
              {
                backgroundColor: previewActive ? colors.primary : colors.accentLight,
                borderColor: previewActive ? colors.primaryDark : colors.border,
              },
            ]}
          >
            <Ionicons
              name={previewActive ? 'stop-outline' : 'play-outline'}
              size={14}
              color={previewActive ? '#FFFFFF' : colors.primary}
            />
            <Text
              style={[
                styles.previewBtnText,
                { color: previewActive ? '#FFFFFF' : colors.primary },
              ]}
            >
              {previewActive ? 'Durdur' : 'Önizle'}
            </Text>
          </Pressable>
        )}
      </View>

      {/* Interactive Anatomical Stage */}
      <View
        style={[
          styles.stage,
          { backgroundColor: isDark ? 'rgba(255,255,255,0.03)' : 'rgba(247,241,238,0.85)' },
        ]}
      >
        <Svg width="100%" height={206} viewBox="0 0 340 206">
          <Defs>
            <SvgGradient id="pelvicBg" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0%" stopColor={muscleColor} stopOpacity="0.06" />
              <Stop offset="100%" stopColor={muscleColor} stopOpacity="0.16" />
            </SvgGradient>
          </Defs>

          {/* Soft pelvic cavity silhouette */}
          <Path
            d="M 62 46 Q 170 28 278 46 L 266 156 Q 170 184 74 156 Z"
            fill="url(#pelvicBg)"
          />

          {/* Bladder (Mesane - Front) */}
          <Ellipse
            cx="116"
            cy="108"
            rx="24"
            ry="20"
            fill={organBladder}
            stroke={isDark ? '#89C5DF' : '#5897B8'}
            strokeWidth={1.5}
          />
          <Line x1="102" y1="90" x2="72" y2="50" stroke={lineColor} strokeWidth={1} strokeDasharray="3 3" />
          <SvgText x="26" y="46" fontSize="10.5" fontWeight="600" fill={labelColor}>
            Mesane
          </SvgText>

          {/* Uterus (Rahim - Center) */}
          <Path
            d="M 164 68 C 146 68 142 94 154 114 C 158 122 162 128 164 134 C 166 128 170 122 174 114 C 186 94 182 68 164 68 Z"
            fill={organUterus}
            stroke={isDark ? '#E89EB2' : '#C86D86'}
            strokeWidth={1.6}
          />
          <Line x1="164" y1="68" x2="164" y2="34" stroke={lineColor} strokeWidth={1} strokeDasharray="3 3" />
          <SvgText x="148" y="26" fontSize="10.5" fontWeight="600" fill={labelColor}>
            Rahim
          </SvgText>

          {/* Rectum (Bağırsak - Rear) */}
          <Path
            d="M 206 72 Q 222 104 212 146"
            stroke={isDark ? '#C3B1A1' : '#9B8675'}
            strokeWidth={18}
            strokeLinecap="round"
            fill="none"
            opacity={0.45}
          />
          <Path
            d="M 206 72 Q 222 104 212 146"
            stroke={organBowel}
            strokeWidth={14}
            strokeLinecap="round"
            fill="none"
          />
          <Line x1="216" y1="86" x2="254" y2="52" stroke={lineColor} strokeWidth={1} strokeDasharray="3 3" />
          <SvgText x="256" y="48" fontSize="10.5" fontWeight="600" fill={labelColor}>
            Bağırsak
          </SvgText>

          {/* Pubic Bone (Kasık kemiği - Front anchor) */}
          <G>
            <Path
              d="M 62 128 Q 74 124 80 140 Q 74 156 60 150 Q 52 142 62 128 Z"
              fill={boneColor}
              stroke={boneStroke}
              strokeWidth={1.6}
            />
            <SvgText x="14" y="168" fontSize="9.5" fontWeight="600" fill={labelColor}>
              Kasık kemiği
            </SvgText>
            <Line x1="48" y1="158" x2="64" y2="146" stroke={lineColor} strokeWidth={1} />
          </G>

          {/* Coccyx / Tailbone (Kuyruk sokumu - Back anchor) */}
          <G>
            <Path
              d="M 264 126 Q 278 134 270 150 Q 258 154 254 142 Q 254 130 264 126 Z"
              fill={boneColor}
              stroke={boneStroke}
              strokeWidth={1.6}
            />
            <SvgText x="242" y="168" fontSize="9.5" fontWeight="600" fill={labelColor}>
              Kuyruk sokumu
            </SvgText>
            <Line x1="274" y1="158" x2="266" y2="148" stroke={lineColor} strokeWidth={1} />
          </G>

          {/* Bottom Muscle Label */}
          <SvgText
            x="170"
            y="196"
            fontSize="11"
            fontWeight="700"
            textAnchor="middle"
            fill={muscleColor}
          >
            {isLifted
              ? '▲ Pelvik taban kası: Sıkılı ve yukarıda'
              : '▼ Pelvik taban kası (hamak): Gevşek ve rahat'}
          </SvgText>
        </Svg>

        {/* Animated Living Pelvic Floor Hammock Sling overlay */}
        <Animated.View
          pointerEvents="none"
          style={[
            styles.hammockOverlay,
            {
              transform: [{ translateY: hammockTranslateY }, { scaleY: hammockScaleY }],
            },
          ]}
        >
          <Svg width="100%" height={206} viewBox="0 0 340 206">
            {/* Soft muscle glow */}
            <Path
              d="M 74 146 Q 170 184 260 146"
              stroke={muscleColor}
              strokeWidth={isLifted ? 16 : 12}
              strokeOpacity={isLifted ? 0.34 : 0.20}
              strokeLinecap="round"
              fill="none"
            />
            {/* Main active hammock sling band */}
            <Path
              d="M 74 146 Q 170 184 260 146"
              stroke={muscleColor}
              strokeWidth={7.5}
              strokeLinecap="round"
              fill="none"
            />
            {/* Muscle fiber texture dashes */}
            <Path
              d="M 88 151 Q 170 181 246 151"
              stroke="#FFFFFF"
              strokeWidth={1.6}
              strokeDasharray="6 6"
              strokeOpacity={0.75}
              strokeLinecap="round"
              fill="none"
            />
            <Circle cx="76" cy="146" r="4" fill={muscleColor} />
            <Circle cx="258" cy="146" r="4" fill={muscleColor} />
          </Svg>
        </Animated.View>

        {/* Animated upward lift force arrows */}
        <Animated.View
          pointerEvents="none"
          style={[
            styles.hammockOverlay,
            {
              opacity: arrowOpacity,
              transform: [{ translateY: arrowTranslateY }],
            },
          ]}
        >
          <Svg width="100%" height={206} viewBox="0 0 340 206">
            {[128, 170, 212].map((x) => (
              <G key={x}>
                <Line
                  x1={x}
                  y1={164}
                  x2={x}
                  y2={140}
                  stroke={muscleColor}
                  strokeWidth={2.2}
                  strokeLinecap="round"
                />
                <Path
                  d={`M ${x - 5} 146 L ${x} 139 L ${x + 5} 146`}
                  stroke={muscleColor}
                  strokeWidth={2.2}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  fill="none"
                />
              </G>
            ))}
          </Svg>
        </Animated.View>
      </View>

      {/* Clear visual legend: WHICH muscles to squeeze vs keep relaxed */}
      <View style={styles.checkRow}>
        <View style={[styles.checkPill, { backgroundColor: colors.floTealLight }]}>
          <Ionicons name="checkmark-circle" size={16} color={colors.floTeal} />
          <Text style={[styles.checkText, { color: colors.text }]}>
            <Text style={{ fontFamily: Fonts.sansBold }}>Çalışan: </Text>
            Kasık kemiği ile kuyruk sokumu arası iç hamak kası
          </Text>
        </View>
        <View style={[styles.checkPill, { backgroundColor: colors.danger + '14' }]}>
          <Ionicons name="close-circle" size={16} color={colors.danger} />
          <Text style={[styles.checkText, { color: colors.text }]}>
            <Text style={{ fontFamily: Fonts.sansBold }}>Sıkma: </Text>
            Karın, kalça, uyluk ve nefesini kesinlikle sıkma
          </Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderRadius: 24,
    borderWidth: 1,
    padding: 16,
    marginBottom: 16,
    gap: 12,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  kicker: {
    fontFamily: Fonts.sansBold,
    fontSize: 10,
    letterSpacing: 0.9,
    marginBottom: 2,
  },
  title: {
    fontFamily: Fonts.serifSemiBold,
    fontSize: 16.5,
    lineHeight: 21,
  },
  previewBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 12,
    borderWidth: 1,
  },
  previewBtnText: {
    fontFamily: Fonts.sansBold,
    fontSize: 12,
  },
  stage: {
    borderRadius: 18,
    overflow: 'hidden',
    position: 'relative',
    height: 206,
  },
  hammockOverlay: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
  },
  checkRow: {
    gap: 8,
  },
  checkPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 13,
  },
  checkText: {
    flex: 1,
    fontFamily: Fonts.sansRegular,
    fontSize: 12.2,
    lineHeight: 17.5,
  },
});
