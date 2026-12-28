import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient as SvgGradient, Path, Stop } from 'react-native-svg';
import { Fonts } from '@/src/theme/typography';
import { useTheme } from '@/src/theme/useTheme';

interface CycleDialProps {
  currentCycleDay: number;
  cycleLength?: number;
  periodLength?: number;
  isPeriodActive: boolean;
  kicker: string;
  headline: string;
  subline: string;
  size?: number;
}

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180.0;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

function describeArc(cx: number, cy: number, r: number, startAngle: number, endAngle: number) {
  const start = polarToCartesian(cx, cy, r, endAngle);
  const end = polarToCartesian(cx, cy, r, startAngle);
  const largeArcFlag = endAngle - startAngle <= 180 ? '0' : '1';
  return `M ${start.x} ${start.y} A ${r} ${r} 0 ${largeArcFlag} 0 ${end.x} ${end.y}`;
}

export function CycleDial({
  currentCycleDay,
  cycleLength = 28,
  periodLength = 5,
  isPeriodActive,
  kicker,
  headline,
  subline,
  size = 248,
}: CycleDialProps) {
  const { colors, isDark } = useTheme();
  const safeLength = Math.max(21, Math.min(45, cycleLength || 28));
  const safePeriod = Math.max(2, Math.min(10, periodLength || 5));
  const safeDay = Math.max(1, Math.min(safeLength, currentCycleDay || 1));

  const breath = useRef(new Animated.Value(0)).current;
  const enterScale = useRef(new Animated.Value(0.92)).current;
  const enterOpacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(enterOpacity, {
        toValue: 1,
        duration: 460,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.spring(enterScale, {
        toValue: 1,
        tension: 58,
        friction: 9,
        useNativeDriver: true,
      }),
    ]).start();

    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(breath, {
          toValue: 1,
          duration: 2800,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(breath, {
          toValue: 0,
          duration: 2800,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [breath, enterOpacity, enterScale]);

  const cx = size / 2;
  const cy = size / 2;
  const strokeWidth = 15;
  const r = (size - strokeWidth * 2 - 22) / 2;

  const dayToAngle = (day: number) => ((day - 1) / safeLength) * 360;

  const periodStartAngle = 0;
  const periodEndAngle = Math.max(24, (safePeriod / safeLength) * 360);

  const ovulationDay = Math.max(safePeriod + 3, safeLength - 14);
  const fertileStartDay = Math.max(safePeriod + 1, ovulationDay - 4);
  const fertileEndDay = Math.min(safeLength - 2, ovulationDay + 1);
  const fertileStartAngle = dayToAngle(fertileStartDay);
  const fertileEndAngle = dayToAngle(fertileEndDay + 1);

  const currentAngle = dayToAngle(safeDay) + (360 / safeLength) * 0.5;
  const markerPos = polarToCartesian(cx, cy, r, currentAngle);
  const ovulationPos = polarToCartesian(cx, cy, r, dayToAngle(ovulationDay) + (360 / safeLength) * 0.5);

  const trackColor = isDark ? 'rgba(255,255,255,0.09)' : 'rgba(180,150,155,0.16)';
  const periodColor = colors.primary;
  const fertileColor = colors.floTeal;
  const activeColor = isPeriodActive
    ? periodColor
    : safeDay >= fertileStartDay && safeDay <= fertileEndDay
      ? fertileColor
      : colors.primary;

  const auraScale = breath.interpolate({ inputRange: [0, 1], outputRange: [0.97, 1.055] });
  const auraOpacity = breath.interpolate({ inputRange: [0, 1], outputRange: [0.35, 0.72] });
  const pulseScale = breath.interpolate({ inputRange: [0, 1], outputRange: [1, 1.55] });
  const pulseOpacity = breath.interpolate({ inputRange: [0, 1], outputRange: [0.45, 0] });

  return (
    <Animated.View
      style={[
        styles.wrap,
        {
          width: size,
          height: size,
          opacity: enterOpacity,
          transform: [{ scale: enterScale }],
        },
      ]}
    >
      {/* Living breathing aura behind center */}
      <Animated.View
        pointerEvents="none"
        style={[
          styles.breathingAura,
          {
            width: size * 0.74,
            height: size * 0.74,
            borderRadius: size * 0.37,
            backgroundColor: isDark ? activeColor + '22' : activeColor + '16',
            opacity: auraOpacity,
            transform: [{ scale: auraScale }],
          },
        ]}
      />

      <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <Defs>
          <SvgGradient id="periodGrad" x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0%" stopColor={colors.primaryLight} />
            <Stop offset="100%" stopColor={periodColor} />
          </SvgGradient>
          <SvgGradient id="fertileGrad" x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0%" stopColor={fertileColor} stopOpacity="0.82" />
            <Stop offset="100%" stopColor={fertileColor} stopOpacity="1" />
          </SvgGradient>
        </Defs>

        {/* Soft decorative dashed orbit */}
        <Circle
          cx={cx}
          cy={cy}
          r={r + strokeWidth / 2 + 8}
          stroke={colors.border}
          strokeWidth={1.2}
          strokeDasharray="3 6"
          fill="none"
          opacity={0.75}
        />

        {/* Base smooth cycle ring */}
        <Circle cx={cx} cy={cy} r={r} stroke={trackColor} strokeWidth={strokeWidth} fill="none" />

        {/* Menstrual arc */}
        <Path
          d={describeArc(cx, cy, r, periodStartAngle, periodEndAngle)}
          stroke="url(#periodGrad)"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          fill="none"
          opacity={isPeriodActive ? 1 : 0.78}
        />

        {/* Fertile window arc */}
        {fertileEndAngle > fertileStartAngle && (
          <Path
            d={describeArc(cx, cy, r, fertileStartAngle, fertileEndAngle)}
            stroke="url(#fertileGrad)"
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            fill="none"
            opacity={0.9}
          />
        )}

        {/* Ovulation day sparkle dot */}
        <Circle cx={ovulationPos.x} cy={ovulationPos.y} r={3.6} fill="#FFFFFF" opacity={0.95} />

        {/* Current cycle day knob */}
        <Circle
          cx={markerPos.x}
          cy={markerPos.y}
          r={10}
          fill={colors.card}
          stroke={activeColor}
          strokeWidth={3.8}
        />
        <Circle cx={markerPos.x} cy={markerPos.y} r={3.5} fill={activeColor} />
      </Svg>

      {/* Pulsing beacon ring over current day */}
      <Animated.View
        pointerEvents="none"
        style={[
          styles.pulseBeacon,
          {
            left: markerPos.x - 13,
            top: markerPos.y - 13,
            borderColor: activeColor,
            opacity: pulseOpacity,
            transform: [{ scale: pulseScale }],
          },
        ]}
      />

      <View style={styles.centerContent} pointerEvents="none">
        <View style={[styles.kickerPill, { backgroundColor: activeColor + '1A' }]}>
          <Text style={[styles.kicker, { color: activeColor }]} numberOfLines={1}>
            {kicker}
          </Text>
        </View>
        <Text style={[styles.headline, { color: colors.text }]} numberOfLines={2}>
          {headline}
        </Text>
        <Text style={[styles.subline, { color: colors.textSecondary }]} numberOfLines={1}>
          {subline}
        </Text>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
  },
  breathingAura: {
    position: 'absolute',
  },
  pulseBeacon: {
    position: 'absolute',
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 2,
  },
  centerContent: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
  },
  kickerPill: {
    paddingHorizontal: 10,
    paddingVertical: 3.5,
    borderRadius: 999,
    marginBottom: 6,
  },
  kicker: {
    fontFamily: Fonts.sansBold,
    fontSize: 10,
    letterSpacing: 0.9,
    textTransform: 'uppercase',
  },
  headline: {
    fontFamily: Fonts.serifSemiBold,
    fontSize: 25,
    lineHeight: 31,
    textAlign: 'center',
    letterSpacing: -0.3,
  },
  subline: {
    fontFamily: Fonts.sansMedium,
    fontSize: 12.5,
    marginTop: 5,
    textAlign: 'center',
  },
});
