import React, { useEffect, useMemo, useRef } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';
import Svg, {
  Circle,
  Defs,
  Line,
  LinearGradient as SvgGradient,
  Path,
  RadialGradient,
  Stop,
} from 'react-native-svg';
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
  conceptionPercent?: number;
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
  const span = Math.max(0.5, Math.min(359.5, endAngle - startAngle));
  const start = polarToCartesian(cx, cy, r, startAngle + span);
  const end = polarToCartesian(cx, cy, r, startAngle);
  const largeArcFlag = span <= 180 ? '0' : '1';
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
  conceptionPercent,
  size = 264,
}: CycleDialProps) {
  const { colors, isDark } = useTheme();
  const safeLength = Math.max(21, Math.min(45, cycleLength || 28));
  const safePeriod = Math.max(2, Math.min(10, periodLength || 5));
  const safeDay = Math.max(1, Math.min(safeLength, currentCycleDay || 1));

  const breath = useRef(new Animated.Value(0)).current;
  const enterScale = useRef(new Animated.Value(0.93)).current;
  const enterOpacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(enterOpacity, {
        toValue: 1,
        duration: 440,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.spring(enterScale, {
        toValue: 1,
        tension: 62,
        friction: 10,
        useNativeDriver: true,
      }),
    ]).start();

    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(breath, {
          toValue: 1,
          duration: 3000,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(breath, {
          toValue: 0,
          duration: 3000,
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
  const strokeWidth = 14;
  const r = (size - strokeWidth * 2 - 34) / 2;
  const tickInner = r + strokeWidth / 2 + 5;
  const tickOuter = r + strokeWidth / 2 + 10;

  const dayToAngle = (day: number) => ((day - 1) / safeLength) * 360;

  const periodStartAngle = 2;
  const periodEndAngle = Math.max(26, (safePeriod / safeLength) * 360 - 2);

  const ovulationDay = Math.max(safePeriod + 2, safeLength - 14);
  const fertileStartDay = Math.max(safePeriod + 1, ovulationDay - 5);
  const fertileEndDay = Math.min(safeLength - 2, ovulationDay + 1);
  const fertileStartAngle = dayToAngle(fertileStartDay) + 2;
  const fertileEndAngle = dayToAngle(fertileEndDay + 1) - 2;

  const lutealStartAngle = fertileEndAngle + 6;
  const lutealEndAngle = 356;

  const currentAngle = dayToAngle(safeDay) + (360 / safeLength) * 0.5;
  const markerPos = polarToCartesian(cx, cy, r, currentAngle);
  const ovulationPos = polarToCartesian(
    cx,
    cy,
    r,
    dayToAngle(ovulationDay) + (360 / safeLength) * 0.5,
  );

  const trackColor = isDark ? 'rgba(255,255,255,0.08)' : 'rgba(130,110,118,0.12)';
  const periodColor = colors.primary;
  const fertileColor = colors.floTeal;
  const lutealColor = colors.accent;

  const inFertile = !isPeriodActive && safeDay >= fertileStartDay && safeDay <= fertileEndDay;
  const inLuteal = !isPeriodActive && safeDay > fertileEndDay;
  const activeColor = isPeriodActive
    ? periodColor
    : inFertile
      ? fertileColor
      : inLuteal
        ? lutealColor
        : colors.primary;

  const ticks = useMemo(() => {
    return Array.from({ length: safeLength }, (_, i) => {
      const day = i + 1;
      const angle = dayToAngle(day) + (360 / safeLength) * 0.5;
      const isSpecial = day === 1 || day === ovulationDay || day === safeDay;
      const p1 = polarToCartesian(cx, cy, tickInner, angle);
      const p2 = polarToCartesian(cx, cy, isSpecial ? tickOuter + 2.5 : tickOuter, angle);
      const tickColor =
        day === safeDay
          ? activeColor
          : day <= safePeriod
            ? periodColor
            : day >= fertileStartDay && day <= fertileEndDay
              ? fertileColor
              : colors.border;
      return {
        day,
        x1: p1.x,
        y1: p1.y,
        x2: p2.x,
        y2: p2.y,
        strokeWidth: isSpecial ? 2.2 : 1.15,
        stroke: tickColor,
        opacity: day === safeDay ? 1 : isSpecial ? 0.82 : 0.45,
      };
    });
  }, [
    safeLength,
    ovulationDay,
    safeDay,
    safePeriod,
    fertileStartDay,
    fertileEndDay,
    cx,
    cy,
    tickInner,
    tickOuter,
    activeColor,
    periodColor,
    fertileColor,
    colors.border,
  ]);

  const auraScale = breath.interpolate({ inputRange: [0, 1], outputRange: [0.96, 1.045] });
  const auraOpacity = breath.interpolate({ inputRange: [0, 1], outputRange: [0.3, 0.65] });
  const pulseScale = breath.interpolate({ inputRange: [0, 1], outputRange: [1, 1.65] });
  const pulseOpacity = breath.interpolate({ inputRange: [0, 1], outputRange: [0.48, 0] });

  const innerDiscSize = (r - strokeWidth / 2 - 11) * 2;

  const outerBezelSize = size + 16;

  return (
    <Animated.View
      style={[
        styles.wrap,
        {
          width: outerBezelSize,
          height: outerBezelSize,
          opacity: enterOpacity,
          transform: [{ scale: enterScale }],
        },
      ]}
    >
      {/* 3D Embossed outer watchface bezel slab */}
      <View
        pointerEvents="none"
        style={[
          styles.outerBezel,
          {
            width: outerBezelSize,
            height: outerBezelSize,
            borderRadius: outerBezelSize / 2,
            backgroundColor: colors.cardElevated,
            borderTopColor: isDark ? 'rgba(255,255,255,0.18)' : '#FFFFFF',
            borderLeftColor: isDark ? 'rgba(255,255,255,0.09)' : colors.inputBg,
            borderRightColor: isDark ? 'rgba(0,0,0,0.32)' : colors.border,
            borderBottomColor: isDark ? colors.background : colors.border,
            shadowColor: isDark ? '#000000' : colors.primaryDark,
          },
        ]}
      />

      {/* Ambient breathing halo */}
      <Animated.View
        pointerEvents="none"
        style={[
          styles.breathingAura,
          {
            width: size * 0.78,
            height: size * 0.78,
            borderRadius: size * 0.39,
            backgroundColor: isDark ? activeColor + '22' : activeColor + '14',
            opacity: auraOpacity,
            transform: [{ scale: auraScale }],
          },
        ]}
      />

      <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
        <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
          <Defs>
            <SvgGradient id="periodGrad" x1="0" y1="0" x2="1" y2="1">
              <Stop offset="0%" stopColor={colors.primaryLight} />
              <Stop offset="100%" stopColor={periodColor} />
            </SvgGradient>
            <SvgGradient id="fertileGrad" x1="0" y1="0" x2="1" y2="1">
              <Stop offset="0%" stopColor={fertileColor} stopOpacity="0.72" />
              <Stop offset="100%" stopColor={fertileColor} stopOpacity="1" />
            </SvgGradient>
            <SvgGradient id="lutealGrad" x1="0" y1="0" x2="1" y2="1">
              <Stop offset="0%" stopColor={lutealColor} stopOpacity="0.32" />
              <Stop offset="100%" stopColor={lutealColor} stopOpacity="0.58" />
            </SvgGradient>
            <RadialGradient id="centerGlow" cx="50%" cy="42%" r="55%">
              <Stop offset="0%" stopColor={activeColor} stopOpacity={isDark ? '0.20' : '0.10'} />
              <Stop offset="100%" stopColor={colors.card} stopOpacity="0" />
            </RadialGradient>
          </Defs>

          {/* Subtle inner radial luminance */}
          <Circle cx={cx} cy={cy} r={r - strokeWidth / 2 - 6} fill="url(#centerGlow)" />

          {/* Outer precision day ticks */}
          {ticks.map((t) => (
            <Line
              key={t.day}
              x1={t.x1}
              y1={t.y1}
              x2={t.x2}
              y2={t.y2}
              stroke={t.stroke}
              strokeWidth={t.strokeWidth}
              strokeLinecap="round"
              opacity={t.opacity}
            />
          ))}

          {/* Recessed base orbital groove */}
          <Circle cx={cx} cy={cy} r={r} stroke={trackColor} strokeWidth={strokeWidth + 3} fill="none" />
          <Circle
            cx={cx}
            cy={cy}
            r={r}
            stroke={isDark ? 'rgba(0,0,0,0.35)' : colors.border}
            strokeWidth={strokeWidth}
            strokeOpacity={isDark ? 1 : 0.45}
            fill="none"
          />

          {/* Luteal gentle arc */}
          {lutealEndAngle > lutealStartAngle + 12 && (
            <Path
              d={describeArc(cx, cy, r, lutealStartAngle, lutealEndAngle)}
              stroke="url(#lutealGrad)"
              strokeWidth={strokeWidth - 4}
              strokeLinecap="round"
              fill="none"
            />
          )}

          {/* Menstrual arc */}
          <Path
            d={describeArc(cx, cy, r, periodStartAngle, periodEndAngle)}
            stroke="url(#periodGrad)"
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            fill="none"
            opacity={isPeriodActive ? 1 : 0.84}
          />

          {/* Fertile window arc */}
          {fertileEndAngle > fertileStartAngle + 4 && (
            <Path
              d={describeArc(cx, cy, r, fertileStartAngle, fertileEndAngle)}
              stroke="url(#fertileGrad)"
              strokeWidth={strokeWidth}
              strokeLinecap="round"
              fill="none"
              opacity={0.95}
            />
          )}

          {/* Ovulation day luminous star node */}
          <Circle
            cx={ovulationPos.x}
            cy={ovulationPos.y}
            r={5.6}
            fill={colors.card}
            stroke={fertileColor}
            strokeWidth={2.2}
          />
          <Circle cx={ovulationPos.x} cy={ovulationPos.y} r={2.5} fill={fertileColor} />

          {/* Current / previewed cycle day precision indicator */}
          <Circle
            cx={markerPos.x}
            cy={markerPos.y}
            r={11.5}
            fill="#FFFFFF"
            stroke={activeColor}
            strokeWidth={3.8}
          />
          <Circle cx={markerPos.x} cy={markerPos.y} r={4.2} fill={activeColor} />
        </Svg>

        {/* Pulsing live beacon on active day */}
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

        {/* Raised 3D Embossed inner medallion */}
        <View
          pointerEvents="none"
          style={[
            styles.innerDisc,
            {
              width: innerDiscSize,
              height: innerDiscSize,
              borderRadius: innerDiscSize / 2,
              backgroundColor: colors.card,
              borderTopColor: isDark ? 'rgba(255,255,255,0.18)' : '#FFFFFF',
              borderBottomColor: isDark ? colors.background : colors.border,
              borderLeftColor: isDark ? 'rgba(255,255,255,0.08)' : colors.inputBg,
              borderRightColor: isDark ? 'rgba(0,0,0,0.32)' : colors.border,
              shadowColor: isDark ? '#000000' : colors.primaryDark,
            },
          ]}
        >
          <View style={[styles.kickerPill, { backgroundColor: activeColor + '1A' }]}>
            <Text
              style={[styles.kicker, { color: activeColor }]}
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.8}
            >
              {kicker}
            </Text>
          </View>
          <Text
            style={[styles.headline, { color: colors.text }]}
            numberOfLines={2}
            adjustsFontSizeToFit
            minimumFontScale={0.78}
          >
            {headline}
          </Text>
          <Text
            style={[styles.subline, { color: colors.textSecondary }]}
            numberOfLines={2}
            adjustsFontSizeToFit
            minimumFontScale={0.82}
          >
            {subline}
          </Text>
          {typeof conceptionPercent === 'number' && (
            <View
              style={[
                styles.chanceMiniPill,
                {
                  backgroundColor: colors.inputBg,
                  borderTopColor: isDark ? colors.background : colors.border,
                  borderBottomColor: isDark ? 'rgba(255,255,255,0.12)' : '#FFFFFF',
                },
              ]}
            >
              <View style={[styles.chanceMiniDot, { backgroundColor: activeColor }]} />
              <Text style={[styles.chanceMiniText, { color: colors.textSecondary }]}>
                Olasılık ~%{conceptionPercent}
              </Text>
            </View>
          )}
        </View>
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
  outerBezel: {
    position: 'absolute',
    borderTopWidth: 2,
    borderLeftWidth: 1.5,
    borderRightWidth: 1.5,
    borderBottomWidth: 5,
    shadowOpacity: 0.16,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 6,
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
  innerDisc: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 18,
    borderTopWidth: 1.8,
    borderLeftWidth: 1.2,
    borderRightWidth: 1.2,
    borderBottomWidth: 4.5,
    shadowOpacity: 0.16,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 5,
  },
  kickerPill: {
    paddingHorizontal: 10,
    paddingVertical: 3.5,
    borderRadius: 999,
    marginBottom: 6,
    maxWidth: '94%',
  },
  kicker: {
    fontFamily: Fonts.sansBold,
    fontSize: 9.5,
    letterSpacing: 0.7,
    textTransform: 'uppercase',
    includeFontPadding: false,
  },
  headline: {
    fontFamily: Fonts.serifSemiBold,
    fontSize: 23,
    lineHeight: 28,
    textAlign: 'center',
    letterSpacing: -0.3,
    width: '100%',
    includeFontPadding: false,
  },
  subline: {
    fontFamily: Fonts.sansMedium,
    fontSize: 11.5,
    marginTop: 4,
    textAlign: 'center',
    includeFontPadding: false,
  },
  chanceMiniPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    marginTop: 7,
    borderTopWidth: 1.5,
    borderBottomWidth: 1,
  },
  chanceMiniDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  chanceMiniText: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 10.5,
    includeFontPadding: false,
  },
});
