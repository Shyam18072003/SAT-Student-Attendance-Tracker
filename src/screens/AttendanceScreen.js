import React, { useContext } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AppContext } from '../context/AppContext';
import { COLORS, SPACING, SIZES } from '../theme/theme';

export default function AttendanceScreen({ navigation }) {
  const { subjects, updateAttendance, isDarkMode } = useContext(AppContext);

  // Formula for calculating required attendance states
  const getAttendanceStatus = (attended, missed, required) => {
    const total = attended + missed;
    const currentPct = total > 0 ? Math.round((attended / total) * 100) : 0;

    if (attended === 0 && missed === 0) {
      return {
        pct: 0,
        text: "Can't miss any class",
        color: '#D97706', // Orange
        bgColor: '#FEF3C7',
        borderColor: '#FDE68A',
      };
    }

    if (currentPct >= required) {
      let canMiss = 0;
      if (required > 0) {
        canMiss = Math.floor((attended * 100) / required) - attended - missed;
      }
      return {
        pct: currentPct,
        text: canMiss > 0
          ? `You can miss next ${canMiss} class${canMiss > 1 ? 'es' : ''}`
          : "You can't miss the next class",
        color: '#10B981', // Green
        bgColor: '#ECFDF5',
        borderColor: '#A7F3D0',
      };
    } else {
      let needToAttend = 0;
      if (required < 100) {
        needToAttend = Math.ceil((required * missed - (100 - required) * attended) / (100 - required));
      } else {
        needToAttend = 999; // Infinite
      }
      needToAttend = Math.max(0, needToAttend);

      return {
        pct: currentPct,
        text: needToAttend === 999
          ? 'Cannot reach 100% attendance'
          : `Attend next ${needToAttend} class${needToAttend > 1 ? 'es' : ''} to reach ${required}%`,
        color: '#EF4444', // Red
        bgColor: '#FEE2E2',
        borderColor: '#FCA5A5',
      };
    }
  };

  const handleEditPress = (subject) => {
    navigation.navigate('UpdateAttendance', { subjectId: subject.id });
  };

  const handleCalendarPress = (subject) => {
    navigation.navigate('SubjectCalendar', { subjectId: subject.id });
  };

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {subjects.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Ionicons
              name="book-outline"
              size={64}
              color={isDarkMode ? "#475569" : COLORS.textSecondary}
              style={{ marginBottom: 12 }}
            />
            <Text style={[styles.emptyTitle, { color: isDarkMode ? "#F8FAFC" : COLORS.textPrimary }]}>
              No subjects added yet
            </Text>
            <Text style={[styles.emptyDesc, { color: isDarkMode ? "#94A3B8" : COLORS.textSecondary }]}>
              Tap the '+' button at the top right to create your first subject and start tracking attendance.
            </Text>
          </View>
        ) : (
          subjects.map((subject) => {
            const status = getAttendanceStatus(subject.attended, subject.missed, subject.requiredPercentage);

            return (
              <View key={subject.id} style={styles.card}>
                {/* Header of Card */}
                <View style={styles.cardHeader}>
                  <Text style={styles.subjectTitle}>{subject.name}</Text>
                  <View style={styles.headerIcons}>
                    <TouchableOpacity
                      style={styles.headerIcon}
                      onPress={() => handleCalendarPress(subject)}
                      activeOpacity={0.7}
                    >
                      <Ionicons name="calendar-outline" size={18} color="#2F80ED" />
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.headerIcon}
                      onPress={() => handleEditPress(subject)}
                      activeOpacity={0.7}
                    >
                      <Ionicons name="create-outline" size={18} color="#2F80ED" />
                    </TouchableOpacity>
                  </View>
                </View>

                {/* Subtitle Stats */}
                <Text style={styles.statsText}>
                  Attended: {subject.attended} · Missed: {subject.missed} · Req.: {subject.requiredPercentage}%
                </Text>

                {/* Dynamic Status Bar */}
                <View style={[styles.statusBar, { backgroundColor: status.bgColor, borderColor: status.borderColor }]}>
                  <Text style={[styles.statusBarText, { color: status.color }]}>
                    {status.text}
                  </Text>
                  <Text style={[styles.statusBarPct, { color: status.color }]}>
                    {status.pct}%
                  </Text>
                </View>

                {/* Last Updated Timestamp */}
                <Text style={styles.timestampText}>
                  Last updated: {subject.lastUpdated}
                </Text>

                {/* Interactive Steppers */}
                <View style={styles.steppersContainer}>
                  {/* Attended Stepper */}
                  <View style={styles.stepperItem}>
                    <Text style={styles.stepperLabel}>Attended</Text>
                    <View style={styles.stepperControl}>
                      <TouchableOpacity
                        style={[styles.stepperBtn, { borderColor: COLORS.success }]}
                        onPress={() => updateAttendance(subject.id, 'attended', '-')}
                        activeOpacity={0.7}
                      >
                        <Ionicons name="remove" size={16} color={COLORS.success} />
                      </TouchableOpacity>
                      <Text style={styles.stepperValue}>{subject.attended}</Text>
                      <TouchableOpacity
                        style={[styles.stepperBtn, styles.btnFillSuccess]}
                        onPress={() => updateAttendance(subject.id, 'attended', '+')}
                        activeOpacity={0.7}
                      >
                        <Ionicons name="add" size={16} color={COLORS.white} />
                      </TouchableOpacity>
                    </View>
                  </View>

                  {/* Missed Stepper */}
                  <View style={styles.stepperItem}>
                    <Text style={styles.stepperLabel}>Missed</Text>
                    <View style={styles.stepperControl}>
                      <TouchableOpacity
                        style={[styles.stepperBtn, { borderColor: COLORS.error }]}
                        onPress={() => updateAttendance(subject.id, 'missed', '-')}
                        activeOpacity={0.7}
                      >
                        <Ionicons name="remove" size={16} color={COLORS.error} />
                      </TouchableOpacity>
                      <Text style={styles.stepperValue}>{subject.missed}</Text>
                      <TouchableOpacity
                        style={[styles.stepperBtn, styles.btnFillError]}
                        onPress={() => updateAttendance(subject.id, 'missed', '+')}
                        activeOpacity={0.7}
                      >
                        <Ionicons name="add" size={16} color={COLORS.white} />
                      </TouchableOpacity>
                    </View>
                  </View>

                  {/* Required Stepper */}
                  <View style={styles.stepperItem}>
                    <Text style={styles.stepperLabel}>Req %</Text>
                    <View style={styles.stepperControl}>
                      <TouchableOpacity
                        style={[styles.stepperBtn, { borderColor: COLORS.stepperBlue }]}
                        onPress={() => updateAttendance(subject.id, 'requiredPercentage', '-')}
                        activeOpacity={0.7}
                      >
                        <Ionicons name="remove" size={16} color={COLORS.stepperBlue} />
                      </TouchableOpacity>
                      <Text style={styles.stepperValue}>{subject.requiredPercentage}</Text>
                      <TouchableOpacity
                        style={[styles.stepperBtn, styles.btnFillBlue]}
                        onPress={() => updateAttendance(subject.id, 'requiredPercentage', '+')}
                        activeOpacity={0.7}
                      >
                        <Ionicons name="add" size={16} color={COLORS.white} />
                      </TouchableOpacity>
                    </View>
                  </View>
                </View>
              </View>
            );
          })
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  scrollContent: {
    padding: SPACING.md,
    paddingBottom: 100, // Safe space for absolute bottom tab navigator
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: SPACING.xxl,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: COLORS.textPrimary,
    marginTop: SPACING.md,
  },
  emptyDesc: {
    fontSize: 14,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginHorizontal: SPACING.lg,
    marginTop: SPACING.sm,
    lineHeight: 20,
  },
  addButton: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    borderRadius: SIZES.radiusMd,
    marginTop: SPACING.lg,
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
  addButtonText: {
    color: COLORS.white,
    fontWeight: 'bold',
    fontSize: 15,
  },
  card: {
    backgroundColor: COLORS.cardBg,
    borderRadius: SIZES.radiusMd,
    padding: SPACING.md,
    marginBottom: SPACING.md,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.04,
    shadowRadius: 10,
    elevation: 3,
    borderWidth: 1,
    borderColor: COLORS.divider,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  subjectTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: COLORS.textPrimary,
  },
  headerIcons: {
    flexDirection: 'row',
  },
  headerIcon: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#EFF6FF',
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: SPACING.sm,
  },
  statsText: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginVertical: SPACING.sm,
    fontWeight: '500',
  },
  statusBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: 30,
    borderWidth: 1,
    marginVertical: SPACING.xs,
  },
  statusBarText: {
    fontSize: 13,
    fontWeight: 'bold',
  },
  statusBarPct: {
    fontSize: 13,
    fontWeight: 'bold',
  },
  timestampText: {
    fontSize: 11,
    color: COLORS.textSecondary,
    marginTop: SPACING.sm,
    marginBottom: SPACING.md,
    fontStyle: 'italic',
  },
  steppersContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: SPACING.sm,
    borderTopWidth: 1,
    borderTopColor: COLORS.divider,
  },
  stepperItem: {
    alignItems: 'center',
    flex: 1,
  },
  stepperLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.textSecondary,
    marginBottom: SPACING.sm,
  },
  stepperControl: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  stepperBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.white,
  },
  stepperValue: {
    fontSize: 14,
    fontWeight: 'bold',
    color: COLORS.textPrimary,
    marginHorizontal: SPACING.sm,
    minWidth: 16,
    textAlign: 'center',
  },
  btnFillSuccess: {
    backgroundColor: COLORS.success,
    borderColor: COLORS.success,
  },
  btnFillError: {
    backgroundColor: COLORS.error,
    borderColor: COLORS.error,
  },
  btnFillBlue: {
    backgroundColor: COLORS.stepperBlue,
    borderColor: COLORS.stepperBlue,
  },
});
