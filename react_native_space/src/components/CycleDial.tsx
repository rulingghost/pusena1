import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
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
  size = 236,
}: CycleDialProps) {
  const { colors, isDark } = useTheme();
  const safeLength = Math.max(21, Math.min(45, cycleLength || 28));
  const safePeriod = Math.max(2, Math.min(10, periodLength || 5));
  const safeDay = Math.max(1, Math.min(safeLength, currentCycleDay || 1));

  const cx = size / 2;
  const cy = size / 2;
  const strokeWidth = 13;
  const r = (size - strokeWidth * 2 - 14) / 2;

  const dayToAngle = (day: number) => ((day - 1) / safeLength) * 360;

  // Menstrual window: Day 1 .. safePeriod
  const periodStartAngle = 0;
  const periodEndAngle = Math.max(22, (safePeriod / safeLength) * 360);

  // Fertile window: ovulation (safeLength - 14) - 4 .. ovulation + 1
  const ovulationDay = Math.max(safePeriod + 3, safeLength - 14);
  const fertileStartDay = Math.max(safePeriod + 1, ovulationDay - 4);
  const fertileEndDay = Math.min(safeLength - 2, ovulationDay + 1);
  const fertileStartAngle = dayToAngle(fertileStartDay);
  const fertileEndAngle = dayToAngle(fertileEndDay + 1);

  const currentAngle = dayToAngle(safeDay) + (360 / safeLength) * 0.5;
  const markerPos = polarToCartesian(cx, cy, r, currentAngle);
  const ovulationPos = polarToCartesian(cx, cy, r, dayToAngle(ovulationDay) + (360 / safeLength) * 0.5);

  const trackColor = isDark ? '#2D2427' : '#EFE7DF';
  const periodColor = colors.primary; // #C25569
  const fertileColor = colors.floTeal; // #4A8B7A
  const activeColor = isPeriodActive
    ? periodColor
    : safeDay >= fertileStartDay && safeDay <= fertileEndDay
      ? fertileColor
      : colors.primary;

  return (
    <View style={[styles.wrap, { width: size, height: size }]}>
      <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        {/* Subtle outer hairline */}
        <Circle
          cx={cx}
          cy={cy}
          r={r + strokeWidth / 2 + 6}
          stroke={colors.border}
          strokeWidth={1}
          fill="none"
          opacity={0.7}
        />

        {/* Base full cycle track */}
        <Circle
          cx={cx}
          cy={cy}
          r={r}
          stroke={trackColor}
          strokeWidth={strokeWidth}
          fill="none"
        />

        {/* Menstrual arc */}
        <Path
          d={describeArc(cx, cy, r, periodStartAngle, periodEndAngle)}
          stroke={periodColor}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          fill="none"
          opacity={isPeriodActive ? 1 : 0.72}
        />

        {/* Fertile window arc */}
        {fertileEndAngle > fertileStartAngle && (
          <Path
            d={describeArc(cx, cy, r, fertileStartAngle, fertileEndAngle)}
            stroke={fertileColor}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            fill="none"
            opacity={0.82}
          />
        )}

        {/* Ovulation day inner dot */}
        <Circle
          cx={ovulationPos.x}
          cy={ovulationPos.y}
          r={3.2}
          fill="#FFFFFF"
          opacity={0.9}
        />

        {/* Current cycle day knob */}
        <Circle
          cx={markerPos.x}
          cy={markerPos.y}
          r={9}
          fill={colors.card}
          stroke={activeColor}
          strokeWidth={3.5}
        />
      </Svg>

      <View style={styles.centerContent} pointerEvents="none">
        <Text style={[styles.kicker, { color: activeColor }]} numberOfLines={1}>
          {kicker}
        </Text>
        <Text style={[styles.headline, { color: colors.text }]} numberOfLines={2}>
          {headline}
        </Text>
        <Text style={[styles.subline, { color: colors.textSecondary }]} numberOfLines={1}>
          {subline}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
  },
  centerContent: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 30,
  },
  kicker: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 10.5,
    letterSpacing: 1.2,
    textTransform: 'uppercase',
    marginBottom: 4,
  },
  headline: {
    fontFamily: Fonts.serifSemiBold,
    fontSize: 25,
    lineHeight: 31,
    textAlign: 'center',
    letterSpacing: -0.3,
  },
  subline: {
    fontFamily: Fonts.sansRegular,
    fontSize: 12.5,
    marginTop: 5,
    textAlign: 'center',
  },
});
