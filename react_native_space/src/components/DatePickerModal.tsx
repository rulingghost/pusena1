import React, { useEffect, useMemo, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAppTheme } from '@/src/contexts/ThemeContext';
import { Fonts } from '@/src/theme/typography';
import { triggerHaptic } from '@/src/components/MotionKit';

const DAYS_TR = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'];
const MONTHS_TR = [
  'Ocak',
  'Şubat',
  'Mart',
  'Nisan',
  'Mayıs',
  'Haziran',
  'Temmuz',
  'Ağustos',
  'Eylül',
  'Ekim',
  'Kasım',
  'Aralık',
];

const toValidDate = (val: unknown): Date => {
  if (!val) return new Date();
  if (val instanceof Date) return isNaN(val.getTime()) ? new Date() : val;
  const parsed = new Date(String(val));
  return isNaN(parsed.getTime()) ? new Date() : parsed;
};

interface DatePickerModalProps {
  visible: boolean;
  onClose: () => void;
  onSelect: (date: Date) => void;
  selectedDate?: Date | string | null;
  currentDate?: Date | string | null;
  value?: Date | string | null;
  maxDate?: Date | string | null;
  minDate?: Date | string | null;
  accentColor?: string;
}

type ViewMode = 'calendar' | 'year' | 'month';

export function DatePickerModal({
  visible,
  onClose,
  onSelect,
  selectedDate,
  currentDate,
  value,
  maxDate,
  minDate,
  accentColor,
}: DatePickerModalProps) {
  const { colors } = useAppTheme();
  const accent = accentColor ?? colors.primary;

  const targetDate = useMemo(
    () => toValidDate(selectedDate ?? currentDate ?? value),
    [selectedDate, currentDate, value],
  );
  const max = useMemo(() => (maxDate ? toValidDate(maxDate) : undefined), [maxDate]);
  const min = useMemo(() => (minDate ? toValidDate(minDate) : undefined), [minDate]);

  const [viewDate, setViewDate] = useState<Date>(targetDate);
  const [viewMode, setViewMode] = useState<ViewMode>('calendar');

  useEffect(() => {
    if (visible) {
      setViewDate(targetDate);
      setViewMode('calendar');
    }
  }, [visible, targetDate]);

  const year = isNaN(viewDate.getFullYear()) ? new Date().getFullYear() : viewDate.getFullYear();
  const month = isNaN(viewDate.getMonth()) ? new Date().getMonth() : viewDate.getMonth();

  const currentYear = new Date().getFullYear();
  const minYear = min ? min.getFullYear() : currentYear - 60;
  const maxYear = max ? max.getFullYear() : currentYear + 10;

  const years = useMemo(() => {
    const arr: number[] = [];
    for (let y = maxYear; y >= minYear; y--) arr.push(y);
    return arr;
  }, [minYear, maxYear]);

  const calendarDays = useMemo(() => {
    const firstDay = new Date(year, month, 1);
    let startDay = firstDay.getDay() - 1;
    if (startDay < 0) startDay = 6;
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const days: (number | null)[] = [];
    for (let i = 0; i < startDay; i++) days.push(null);
    for (let i = 1; i <= daysInMonth; i++) days.push(i);
    return days;
  }, [year, month]);

  const prevYear = () => {
    const d = new Date(year - 1, month, 1);
    if (min && d < new Date(min.getFullYear(), min.getMonth(), 1)) return;
    setViewDate(d);
  };

  const nextYear = () => {
    const d = new Date(year + 1, month, 1);
    if (max && d > new Date(max.getFullYear(), max.getMonth() + 1, 0)) return;
    setViewDate(d);
  };

  const prevMonth = () => {
    const d = new Date(year, month - 1, 1);
    if (min && d < new Date(min.getFullYear(), min.getMonth(), 1)) return;
    setViewDate(d);
  };

  const nextMonth = () => {
    const d = new Date(year, month + 1, 1);
    if (max && d > new Date(max.getFullYear(), max.getMonth() + 1, 0)) return;
    setViewDate(d);
  };

  const isSelected = (day: number) =>
    targetDate.getDate() === day && targetDate.getMonth() === month && targetDate.getFullYear() === year;

  const isDisabled = (day: number) => {
    const d = new Date(year, month, day);
    if (max && d > max) return true;
    if (min && d < min) return true;
    return false;
  };

  const isToday = (day: number) => {
    const now = new Date();
    return now.getDate() === day && now.getMonth() === month && now.getFullYear() === year;
  };

  const handleSelect = (day: number) => {
    if (isDisabled(day)) return;
    triggerHaptic('light');
    const d = new Date(year, month, day, 12, 0, 0);
    onSelect(d);
    onClose();
  };

  const handleMonthSelect = (m: number) => {
    setViewDate(new Date(year, m, 1));
    setViewMode('calendar');
  };

  const handleYearSelect = (y: number) => {
    setViewDate(new Date(y, month, 1));
    setViewMode('calendar');
  };

  const isMonthDisabled = (m: number) => {
    if (min && year === min.getFullYear() && m < min.getMonth()) return true;
    if (max && year === max.getFullYear() && m > max.getMonth()) return true;
    return false;
  };

  const displayMonth = MONTHS_TR[month] || 'Ocak';
  const displayYear = String(year);

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.overlay} onPress={onClose}>
        <Pressable
          style={[styles.modal, { backgroundColor: colors.cardElevated, borderColor: colors.border }]}
          onPress={() => {}}
        >
          {viewMode === 'calendar' ? (
            <>
              <View style={styles.calHeader}>
                <View style={styles.navGroup}>
                  <Pressable onPress={prevYear} style={styles.navBtn} hitSlop={6} accessibilityLabel="Önceki yıl">
                    <Ionicons name="play-back" size={15} color={accent} />
                  </Pressable>
                  <Pressable onPress={prevMonth} style={styles.navBtn} hitSlop={6} accessibilityLabel="Önceki ay">
                    <Ionicons name="chevron-back" size={20} color={accent} />
                  </Pressable>
                </View>

                <View style={styles.centerSelectors}>
                  <Pressable
                    onPress={() => setViewMode('month')}
                    style={[styles.monthYearBtn, { backgroundColor: colors.background, borderColor: colors.border }]}
                  >
                    <Text style={[styles.calMonthText, { color: colors.text }]}>{displayMonth}</Text>
                    <Ionicons name="chevron-down" size={14} color={accent} style={{ marginLeft: 3 }} />
                  </Pressable>
                  <Pressable
                    onPress={() => setViewMode('year')}
                    style={[styles.monthYearBtn, { backgroundColor: colors.background, borderColor: colors.border }]}
                  >
                    <Text style={[styles.calYearText, { color: accent }]}>{displayYear}</Text>
                    <Ionicons name="chevron-down" size={14} color={accent} style={{ marginLeft: 3 }} />
                  </Pressable>
                </View>

                <View style={styles.navGroup}>
                  <Pressable onPress={nextMonth} style={styles.navBtn} hitSlop={6} accessibilityLabel="Sonraki ay">
                    <Ionicons name="chevron-forward" size={20} color={accent} />
                  </Pressable>
                  <Pressable onPress={nextYear} style={styles.navBtn} hitSlop={6} accessibilityLabel="Sonraki yıl">
                    <Ionicons name="play-forward" size={15} color={accent} />
                  </Pressable>
                </View>
              </View>

              <View style={styles.dayHeaders}>
                {DAYS_TR.map((d) => (
                  <Text key={d} style={[styles.dayHeader, { color: colors.textMuted }]}>
                    {d}
                  </Text>
                ))}
              </View>

              <View style={styles.grid}>
                {calendarDays.map((day, idx) => (
                  <View key={idx} style={styles.dayCell}>
                    {day !== null ? (
                      <Pressable
                        style={[
                          styles.dayBtn,
                          isSelected(day) && { backgroundColor: accent },
                          isToday(day) && !isSelected(day) && { borderWidth: 1.5, borderColor: accent },
                        ]}
                        onPress={() => handleSelect(day)}
                        disabled={isDisabled(day)}
                      >
                        <Text
                          style={[
                            styles.dayText,
                            { color: colors.text },
                            isSelected(day) && { color: '#FFFFFF', fontFamily: Fonts.sansBold },
                            isDisabled(day) && { color: colors.textMuted, opacity: 0.3 },
                            isToday(day) && !isSelected(day) && { color: accent, fontFamily: Fonts.sansBold },
                          ]}
                        >
                          {day}
                        </Text>
                      </Pressable>
                    ) : null}
                  </View>
                ))}
              </View>

              <View style={styles.footer}>
                <Pressable
                  style={[styles.todayBtn, { borderColor: accent }]}
                  onPress={() => {
                    const today = new Date();
                    setViewDate(today);
                    if (!max || today <= max) {
                      onSelect(today);
                      onClose();
                    }
                  }}
                >
                  <Text style={[styles.todayText, { color: accent }]}>Bugün</Text>
                </Pressable>
                <Pressable style={[styles.closeBtn, { backgroundColor: accent }]} onPress={onClose}>
                  <Text style={styles.closeBtnText}>Kapat</Text>
                </Pressable>
              </View>
            </>
          ) : viewMode === 'year' ? (
            <>
              <View style={styles.pickerHeader}>
                <Pressable onPress={() => setViewMode('calendar')} style={styles.navBtn}>
                  <Ionicons name="arrow-back" size={22} color={accent} />
                </Pressable>
                <Text style={[styles.pickerTitle, { color: colors.text }]}>Yıl seçin</Text>
                <View style={{ width: 34 }} />
              </View>

              <ScrollView style={styles.yearGridScroll} contentContainerStyle={styles.yearGrid}>
                {years.map((y) => (
                  <Pressable
                    key={y}
                    style={[
                      styles.yearCell,
                      { backgroundColor: colors.background, borderColor: colors.border },
                      year === y && { backgroundColor: accent, borderColor: accent },
                    ]}
                    onPress={() => handleYearSelect(y)}
                  >
                    <Text
                      style={[
                        styles.yearCellText,
                        { color: colors.text },
                        year === y && { color: '#FFFFFF', fontFamily: Fonts.sansBold },
                      ]}
                    >
                      {y}
                    </Text>
                  </Pressable>
                ))}
              </ScrollView>
            </>
          ) : (
            <>
              <View style={styles.pickerHeader}>
                <Pressable onPress={() => setViewMode('calendar')} style={styles.navBtn}>
                  <Ionicons name="arrow-back" size={22} color={accent} />
                </Pressable>
                <Text style={[styles.pickerTitle, { color: colors.text }]}>{displayYear} · ay seçin</Text>
                <View style={{ width: 34 }} />
              </View>

              <View style={styles.monthGrid}>
                {MONTHS_TR.map((m, idx) => (
                  <Pressable
                    key={m}
                    style={[
                      styles.monthChip,
                      { backgroundColor: colors.background, borderColor: colors.border },
                      month === idx && { backgroundColor: accent, borderColor: accent },
                      isMonthDisabled(idx) && { opacity: 0.3 },
                    ]}
                    onPress={() => handleMonthSelect(idx)}
                    disabled={isMonthDisabled(idx)}
                  >
                    <Text
                      style={[
                        styles.monthChipText,
                        { color: colors.text },
                        month === idx && { color: '#FFFFFF', fontFamily: Fonts.sansBold },
                      ]}
                    >
                      {m}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </>
          )}
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(22, 16, 18, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modal: {
    borderRadius: 24,
    borderWidth: 1,
    padding: 20,
    width: '100%',
    maxWidth: 360,
  },
  calHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  navGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  navBtn: {
    padding: 6,
    borderRadius: 8,
  },
  centerSelectors: {
    flexDirection: 'row',
    gap: 6,
  },
  monthYearBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    borderWidth: 1,
  },
  calMonthText: {
    fontSize: 14,
    fontFamily: Fonts.sansSemiBold,
  },
  calYearText: {
    fontSize: 14,
    fontFamily: Fonts.sansBold,
  },
  dayHeaders: {
    flexDirection: 'row',
    marginBottom: 8,
  },
  dayHeader: {
    flex: 1,
    textAlign: 'center',
    fontSize: 11.5,
    fontFamily: Fonts.sansSemiBold,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  dayCell: {
    width: '14.28%',
    aspectRatio: 1,
    padding: 2,
  },
  dayBtn: {
    flex: 1,
    borderRadius: 100,
    justifyContent: 'center',
    alignItems: 'center',
  },
  dayText: {
    fontSize: 13.5,
    fontFamily: Fonts.sansMedium,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 16,
    gap: 10,
  },
  todayBtn: {
    flex: 1,
    borderWidth: 1.5,
    borderRadius: 13,
    height: 44,
    justifyContent: 'center',
    alignItems: 'center',
  },
  todayText: {
    fontSize: 14,
    fontFamily: Fonts.sansBold,
  },
  closeBtn: {
    flex: 1,
    borderRadius: 13,
    height: 44,
    justifyContent: 'center',
    alignItems: 'center',
  },
  closeBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontFamily: Fonts.sansBold,
  },
  pickerHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  pickerTitle: {
    fontSize: 18,
    fontFamily: Fonts.serifSemiBold,
  },
  yearGridScroll: {
    maxHeight: 260,
  },
  yearGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    paddingBottom: 10,
  },
  yearCell: {
    width: '22.5%',
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  yearCellText: {
    fontSize: 14.5,
    fontFamily: Fonts.sansMedium,
  },
  monthGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    paddingBottom: 10,
  },
  monthChip: {
    width: '30.5%',
    paddingVertical: 13,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
  },
  monthChipText: {
    fontSize: 13.5,
    fontFamily: Fonts.sansMedium,
  },
});
