import React, { useContext, useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  ScrollView,
  SafeAreaView,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AppContext } from '../context/AppContext';
import { COLORS, SPACING, SIZES } from '../theme/theme';

export default function SubjectCalendarScreen({ route, navigation }) {
  const { subjectId } = route.params;
  const { subjects, cycleDateStatus } = useContext(AppContext);

  // Find the current subject from the persistent context
  const subject = subjects.find((s) => s.id === subjectId);

  // Local state for calendar navigation
  const [currentDate, setCurrentDate] = useState(new Date());

  if (!subject) {
    return (
      <SafeAreaView style={styles.safeContainer}>
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>Subject not found.</Text>
          <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
            <Text style={styles.backBtnText}>Go Back</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  const logs = subject.calendarLogs || {};

  // Calculate off-days from calendar logs
  const offDaysCount = Object.values(logs).filter((status) => status === 'Off-day').length;

  // Recalculate stats row values
  const totalClasses = subject.attended + subject.missed;
  const attendancePercentage = totalClasses > 0 ? Math.round((subject.attended / totalClasses) * 100) : 100;

  // Month navigation logic
  const handlePrevMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1));
  };

  const handleNextMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1));
  };

  const monthYearString = currentDate.toLocaleString('default', {
    month: 'long',
    year: 'numeric',
  });

  // Native JS Date calculations for calendar grid creation
  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  const firstDayIndex = new Date(year, month, 1).getDay(); // Weekday index for the 1st of this month (0-6)
  const daysInMonth = new Date(year, month + 1, 0).getDate(); // Total days in this month
  const prevDaysInMonth = new Date(year, month, 0).getDate(); // Total days in the previous month

  const calendarDays = [];

  // 1. Pad days from previous month
  for (let i = firstDayIndex - 1; i >= 0; i--) {
    calendarDays.push({
      day: prevDaysInMonth - i,
      isCurrentMonth: false,
      dateObj: new Date(year, month - 1, prevDaysInMonth - i),
    });
  }

  // 2. Days of current month
  for (let i = 1; i <= daysInMonth; i++) {
    calendarDays.push({
      day: i,
      isCurrentMonth: true,
      dateObj: new Date(year, month, i),
    });
  }

  // 3. Pad days from next month to complete 6 weeks (42 cells)
  const remainingCells = 42 - calendarDays.length;
  for (let i = 1; i <= remainingCells; i++) {
    calendarDays.push({
      day: i,
      isCurrentMonth: false,
      dateObj: new Date(year, month + 1, i),
    });
  }

  const handleDayPress = async (dayItem) => {
    if (!dayItem.isCurrentMonth) return; // Do not cycle other months' padding cells

    const d = dayItem.dateObj;
    // Format date string as YYYY-MM-DD
    const dateString = `${d.getFullYear()}-${(d.getMonth() + 1)
      .toString()
      .padStart(2, '0')}-${d.getDate().toString().padStart(2, '0')}`;

    await cycleDateStatus(subject.id, dateString);
  };

  const getCellColorStyles = (status) => {
    switch (status) {
      case 'Present':
        return { bg: COLORS.success, border: COLORS.success, text: COLORS.white };
      case 'Absent':
        return { bg: COLORS.error, border: COLORS.error, text: COLORS.white };
      case 'Mixed':
        return { bg: COLORS.warning, border: COLORS.warning, text: COLORS.white };
      case 'Off-day':
        return { bg: '#9CA3AF', border: '#9CA3AF', text: COLORS.white };
      default:
        return { bg: 'transparent', border: 'transparent', text: COLORS.textPrimary };
    }
  };

  return (
    <SafeAreaView style={styles.safeContainer}>
      {/* Custom Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.headerBtn} onPress={() => navigation.goBack()} activeOpacity={0.7}>
          <Ionicons name="chevron-back" size={24} color={COLORS.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{subject.name}</Text>
        <View style={{ width: 40 }} /> {/* Spacer to align title */}
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Stats Row Section */}
        <View style={styles.statsRow}>
          <View style={styles.statCard}>
            <Text style={styles.statValue}>{totalClasses}</Text>
            <Text style={styles.statLabel}>Total</Text>
          </View>
          <View style={[styles.statCard, { borderColor: 'rgba(16, 185, 129, 0.2)' }]}>
            <Text style={[styles.statValue, { color: COLORS.success }]}>{subject.attended}</Text>
            <Text style={styles.statLabel}>Attended</Text>
          </View>
          <View style={[styles.statCard, { borderColor: 'rgba(239, 68, 68, 0.2)' }]}>
            <Text style={[styles.statValue, { color: COLORS.error }]}>{subject.missed}</Text>
            <Text style={styles.statLabel}>Missed</Text>
          </View>
          <View style={[styles.statCard, { borderColor: 'rgba(156, 163, 175, 0.2)' }]}>
            <Text style={[styles.statValue, { color: '#9CA3AF' }]}>{offDaysCount}</Text>
            <Text style={styles.statLabel}>Off</Text>
          </View>
          <View style={[styles.statCard, { borderColor: 'rgba(59, 130, 246, 0.2)' }]}>
            <Text style={[styles.statValue, { color: COLORS.primary }]}>{attendancePercentage}%</Text>
            <Text style={styles.statLabel}>Current</Text>
          </View>
        </View>

        {/* Legend Row Indicator Section */}
        <View style={styles.legendContainer}>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: COLORS.success }]} />
            <Text style={styles.legendText}>Present</Text>
          </View>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: COLORS.error }]} />
            <Text style={styles.legendText}>Absent</Text>
          </View>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: COLORS.warning }]} />
            <Text style={styles.legendText}>Mixed</Text>
          </View>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: '#9CA3AF' }]} />
            <Text style={styles.legendText}>Off-day</Text>
          </View>
        </View>

        {/* Main Calendar Card */}
        <View style={styles.calendarCard}>
          {/* Calendar Month Navigation Header */}
          <View style={styles.monthHeader}>
            <TouchableOpacity onPress={handlePrevMonth} style={styles.navArrow} activeOpacity={0.7}>
              <Ionicons name="chevron-back" size={20} color={COLORS.textPrimary} />
            </TouchableOpacity>
            <Text style={styles.monthYearText}>{monthYearString}</Text>
            <TouchableOpacity onPress={handleNextMonth} style={styles.navArrow} activeOpacity={0.7}>
              <Ionicons name="chevron-forward" size={20} color={COLORS.textPrimary} />
            </TouchableOpacity>
          </View>

          {/* Weekday Labels Headers */}
          <View style={styles.weekdayRow}>
            {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((day, idx) => (
              <Text key={idx} style={styles.weekdayLabel}>
                {day}
              </Text>
            ))}
          </View>

          {/* Days Calendar Grid */}
          <View style={styles.gridContainer}>
            {calendarDays.map((dayItem, idx) => {
              const d = dayItem.dateObj;
              const dateString = `${d.getFullYear()}-${(d.getMonth() + 1)
                .toString()
                .padStart(2, '0')}-${d.getDate().toString().padStart(2, '0')}`;

              const status = dayItem.isCurrentMonth ? logs[dateString] : null;
              const stylesObj = getCellColorStyles(status);

              return (
                <TouchableOpacity
                  key={idx}
                  style={styles.cellWrapper}
                  onPress={() => handleDayPress(dayItem)}
                  disabled={!dayItem.isCurrentMonth}
                  activeOpacity={0.7}
                >
                  <View
                    style={[
                      styles.cellCircle,
                      {
                        backgroundColor: stylesObj.bg,
                        borderColor: stylesObj.border,
                        borderWidth: status ? 1 : 0,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.cellText,
                        { color: dayItem.isCurrentMonth ? stylesObj.text : '#D1D5DB' },
                        !dayItem.isCurrentMonth && styles.paddedCellText,
                      ]}
                    >
                      {dayItem.day}
                    </Text>
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* Calendar Toggles Guide Instruction Footer */}
        <View style={styles.footerGuide}>
          <Ionicons name="information-circle-outline" size={16} color={COLORS.textSecondary} style={{ marginRight: 6 }} />
          <Text style={styles.guideText}>Tap on date to cycle: Present → Absent → Mixed → Off-day → Clear</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeContainer: {
    flex: 1,
    backgroundColor: COLORS.background,
    paddingTop: Platform.OS === 'android' ? 30 : 0,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.md,
    height: 56,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.divider,
    backgroundColor: COLORS.cardBg,
  },
  headerBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: COLORS.textPrimary,
  },
  scrollContent: {
    padding: SPACING.md,
    paddingBottom: SPACING.xl,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: SPACING.md,
  },
  statCard: {
    flex: 1,
    marginHorizontal: 3,
    backgroundColor: COLORS.cardBg,
    borderRadius: SIZES.radiusMd,
    borderWidth: 1,
    borderColor: COLORS.divider,
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.02,
    shadowRadius: 4,
    elevation: 1,
  },
  statValue: {
    fontSize: 16,
    fontWeight: 'bold',
    color: COLORS.textPrimary,
  },
  statLabel: {
    fontSize: 10,
    color: COLORS.textSecondary,
    marginTop: 4,
    fontWeight: '600',
    textTransform: 'uppercase',
  },
  legendContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    backgroundColor: COLORS.cardBg,
    paddingVertical: 10,
    borderRadius: SIZES.radiusMd,
    borderWidth: 1,
    borderColor: COLORS.divider,
    marginBottom: SPACING.md,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  legendDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginRight: 6,
  },
  legendText: {
    fontSize: 12,
    color: COLORS.textSecondary,
    fontWeight: '600',
  },
  calendarCard: {
    backgroundColor: COLORS.cardBg,
    borderRadius: SIZES.radiusLg,
    borderWidth: 1,
    borderColor: COLORS.divider,
    padding: SPACING.md,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.03,
    shadowRadius: 10,
    elevation: 2,
    marginBottom: SPACING.md,
  },
  monthHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  navArrow: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: COLORS.background,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: COLORS.divider,
  },
  monthYearText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: COLORS.textPrimary,
  },
  weekdayRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: SPACING.sm,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.divider,
    paddingBottom: 6,
  },
  weekdayLabel: {
    width: `${100 / 7}%`,
    textAlign: 'center',
    fontSize: 12,
    fontWeight: 'bold',
    color: COLORS.textSecondary,
  },
  gridContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'flex-start',
  },
  cellWrapper: {
    width: `${100 / 7}%`,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 2,
  },
  cellCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cellText: {
    fontSize: 14,
    fontWeight: 'bold',
  },
  paddedCellText: {
    fontWeight: 'regular',
  },
  footerGuide: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F3F4F6',
    borderRadius: SIZES.radiusMd,
    paddingVertical: 10,
    paddingHorizontal: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.divider,
  },
  guideText: {
    fontSize: 12,
    color: COLORS.textSecondary,
    fontWeight: '500',
    textAlign: 'center',
  },
  errorContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  errorText: {
    fontSize: 16,
    color: COLORS.error,
    marginBottom: SPACING.md,
  },
  backBtn: {
    backgroundColor: COLORS.primary,
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: SIZES.radiusMd,
  },
  backBtnText: {
    color: COLORS.white,
    fontWeight: 'bold',
  },
});
