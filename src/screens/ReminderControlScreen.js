import React, { useState, useContext } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Alert,
  KeyboardAvoidingView,
  Platform,
  SafeAreaView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AppContext } from '../context/AppContext';
import { COLORS, SPACING, SIZES } from '../theme/theme';

export default function ReminderControlScreen({ navigation }) {
  const {
    isDarkMode,
    weekdayRoutine,
    addScheduleClass,
    deleteScheduleClass,
    updateScheduleClass,
  } = useContext(AppContext);

  const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const [selectedDay, setSelectedDay] = useState('Monday');

  // Form states
  const [selectedClassId, setSelectedClassId] = useState(null);
  const [subject, setSubject] = useState('');
  const [teacher, setTeacher] = useState('');
  const [time, setTime] = useState('');

  // Get active day classes
  const classesForDay = weekdayRoutine[selectedDay] || [];

  // Dynamic Theme Colors
  const bgStyle = isDarkMode ? '#0F172A' : COLORS.background;
  const cardStyle = isDarkMode ? '#1E293B' : COLORS.cardBg;
  const textPrimaryStyle = isDarkMode ? '#F8FAFC' : COLORS.textPrimary;
  const textSecondaryStyle = isDarkMode ? '#94A3B8' : COLORS.textSecondary;
  const borderStyle = isDarkMode ? '#334155' : COLORS.divider;

  const handleSelectClass = (cls) => {
    setSelectedClassId(cls.id);
    setSubject(cls.subject);
    setTeacher(cls.teacher || '');
    setTime(cls.time);
  };

  const handleClearForm = () => {
    setSelectedClassId(null);
    setSubject('');
    setTeacher('');
    setTime('');
  };

  const handleSave = async () => {
    if (!subject.trim() || !time.trim()) {
      Alert.alert('Validation Error', 'Subject Name and Time are required.');
      return;
    }

    try {
      if (selectedClassId) {
        // Edit existing
        await updateScheduleClass(selectedDay, selectedClassId, {
          subject: subject.trim(),
          teacher: teacher.trim(),
          time: time.trim(),
        });
        Alert.alert('Success', 'Class updated successfully and reminders rescheduled.');
      } else {
        // Add new
        await addScheduleClass(selectedDay, subject.trim(), teacher.trim(), time.trim());
        Alert.alert('Success', 'New class added successfully and reminders rescheduled.');
      }
      handleClearForm();
    } catch (e) {
      Alert.alert('Error', 'Failed to save class schedule.');
    }
  };

  const handleDelete = async () => {
    if (!selectedClassId) return;
    Alert.alert(
      'Delete Class',
      'Are you sure you want to remove this class from your schedule?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteScheduleClass(selectedDay, selectedClassId);
              Alert.alert('Deleted', 'Class removed and reminders updated.');
              handleClearForm();
            } catch (e) {
              Alert.alert('Error', 'Failed to delete class.');
            }
          },
        },
      ]
    );
  };

  return (
    <SafeAreaView style={[styles.safeContainer, { backgroundColor: bgStyle }]}>
      {/* Header */}
      <View style={[styles.header, { backgroundColor: cardStyle, borderBottomColor: borderStyle }]}>
        <TouchableOpacity
          style={[styles.headerBtn, { backgroundColor: isDarkMode ? '#334155' : '#EFF6FF' }]}
          onPress={() => navigation.goBack()}
          activeOpacity={0.7}
        >
          <Ionicons name="chevron-back" size={24} color={textPrimaryStyle} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: textPrimaryStyle }]}>Reminder Control</Text>
        <View style={{ width: 40 }} />
      </View>

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardView}
      >
        <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
          
          {/* Info Card banner */}
          <View style={[styles.infoBanner, { backgroundColor: isDarkMode ? '#1E293B' : '#EFF6FF', borderColor: isDarkMode ? '#334155' : '#BFDBFE' }]}>
            <Ionicons name="information-circle-outline" size={22} color="#3B82F6" style={{ marginRight: SPACING.md }} />
            <Text style={[styles.infoText, { color: isDarkMode ? '#94A3B8' : '#1E3A8A' }]}>
              Schedule dynamic local class alerts. The app schedules a local push notification daily at 6:00 AM containing your day's routines.
            </Text>
          </View>

          {/* Horizontal Day Chips Selector */}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.daysScroll}>
            {days.map((day) => {
              const isActive = selectedDay === day;
              const shortDay = day.substring(0, 3);
              return (
                <TouchableOpacity
                  key={day}
                  style={[
                    styles.dayChip,
                    isActive ? styles.activeDayChip : { backgroundColor: cardStyle, borderColor: borderStyle },
                  ]}
                  onPress={() => {
                    setSelectedDay(day);
                    handleClearForm(); // Clear selection when changing days
                  }}
                  activeOpacity={0.7}
                >
                  <Text style={[styles.dayChipText, isActive ? styles.activeDayChipText : { color: textPrimaryStyle }]}>
                    {shortDay}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          {/* Class List */}
          <Text style={[styles.sectionTitle, { color: textSecondaryStyle }]}>
            CLASSES ON {selectedDay.toUpperCase()}
          </Text>
          
          {classesForDay.length === 0 ? (
            <View style={[styles.emptyCard, { backgroundColor: cardStyle, borderColor: borderStyle }]}>
              <Ionicons name="happy-outline" size={28} color={textSecondaryStyle} />
              <Text style={[styles.emptyText, { color: textSecondaryStyle }]}>No classes scheduled for {selectedDay}.</Text>
            </View>
          ) : (
            classesForDay.map((cls) => {
              const isSelected = selectedClassId === cls.id;
              return (
                <TouchableOpacity
                  key={cls.id}
                  style={[
                    styles.classCard,
                    { backgroundColor: cardStyle, borderColor: isSelected ? COLORS.primary : borderStyle },
                  ]}
                  onPress={() => handleSelectClass(cls)}
                  activeOpacity={0.8}
                >
                  <View style={styles.classInfo}>
                    <Text style={[styles.classSubject, { color: textPrimaryStyle }]}>{cls.subject}</Text>
                    {cls.teacher ? (
                      <Text style={[styles.classTeacher, { color: textSecondaryStyle }]}>
                        Teacher: {cls.teacher}
                      </Text>
                    ) : null}
                  </View>
                  <View style={styles.classRight}>
                    <Text style={[styles.classTime, { color: COLORS.primary }]}>{cls.time}</Text>
                    <Ionicons name="pencil" size={14} color={COLORS.primary} style={{ marginLeft: 6 }} />
                  </View>
                </TouchableOpacity>
              );
            })
          )}

          {/* Add / Edit Form */}
          <View style={[styles.formContainer, { backgroundColor: cardStyle, borderColor: borderStyle }]}>
            <View style={styles.formHeader}>
              <Text style={[styles.formTitle, { color: textPrimaryStyle }]}>
                {selectedClassId ? 'Edit Scheduled Class' : 'Add Class to Schedule'}
              </Text>
              {selectedClassId ? (
                <TouchableOpacity onPress={handleClearForm}>
                  <Text style={styles.clearBtnText}>Add New instead</Text>
                </TouchableOpacity>
              ) : null}
            </View>

            <Text style={[styles.inputLabel, { color: textSecondaryStyle }]}>Subject Name *</Text>
            <TextInput
              style={[styles.textInput, { color: textPrimaryStyle, borderColor: borderStyle, backgroundColor: bgStyle }]}
              value={subject}
              onChangeText={setSubject}
              placeholder="e.g. Python, DBMS"
              placeholderTextColor={textSecondaryStyle}
            />

            <Text style={[styles.inputLabel, { color: textSecondaryStyle }]}>Teacher Name</Text>
            <TextInput
              style={[styles.textInput, { color: textPrimaryStyle, borderColor: borderStyle, backgroundColor: bgStyle }]}
              value={teacher}
              onChangeText={setTeacher}
              placeholder="e.g. Dr. Rajesh Patel"
              placeholderTextColor={textSecondaryStyle}
            />

            <Text style={[styles.inputLabel, { color: textSecondaryStyle }]}>Class Time *</Text>
            <TextInput
              style={[styles.textInput, { color: textPrimaryStyle, borderColor: borderStyle, backgroundColor: bgStyle }]}
              value={time}
              onChangeText={setTime}
              placeholder="e.g. 09:00 AM, 10:15 AM"
              placeholderTextColor={textSecondaryStyle}
            />

            {/* Action Buttons */}
            <View style={styles.formActions}>
              {selectedClassId ? (
                <TouchableOpacity
                  style={[styles.formBtn, styles.btnDelete, { marginRight: SPACING.sm }]}
                  onPress={handleDelete}
                  activeOpacity={0.8}
                >
                  <Ionicons name="trash-outline" size={18} color={COLORS.white} style={{ marginRight: 6 }} />
                  <Text style={styles.btnText}>Delete</Text>
                </TouchableOpacity>
              ) : null}

              <TouchableOpacity
                style={[styles.formBtn, styles.btnSave, { flex: selectedClassId ? 1.5 : 1 }]}
                onPress={handleSave}
                activeOpacity={0.8}
              >
                <Ionicons name="save-outline" size={18} color={COLORS.white} style={{ marginRight: 6 }} />
                <Text style={styles.btnText}>{selectedClassId ? 'Save Edits' : 'Add Class'}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeContainer: {
    flex: 1,
    paddingTop: Platform.OS === 'android' ? 30 : 0,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.md,
    height: 56,
    borderBottomWidth: 1,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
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
  },
  keyboardView: {
    flex: 1,
  },
  scrollContent: {
    padding: SPACING.md,
    paddingBottom: SPACING.xxl,
  },
  infoBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: SIZES.radiusMd,
    borderWidth: 1,
    padding: SPACING.md,
    marginBottom: SPACING.md,
  },
  infoText: {
    flex: 1,
    fontSize: 12,
    lineHeight: 18,
    fontWeight: '500',
  },
  daysScroll: {
    marginBottom: SPACING.md,
  },
  dayChip: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 20,
    borderWidth: 1,
    marginRight: SPACING.sm,
    justifyContent: 'center',
    alignItems: 'center',
  },
  activeDayChip: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  dayChipText: {
    fontSize: 14,
    fontWeight: 'bold',
  },
  activeDayChipText: {
    color: COLORS.white,
  },
  sectionTitle: {
    fontSize: 11,
    fontWeight: 'bold',
    marginBottom: SPACING.sm,
    letterSpacing: 0.5,
  },
  emptyCard: {
    borderRadius: SIZES.radiusMd,
    borderWidth: 1,
    padding: SPACING.lg,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.lg,
  },
  emptyText: {
    fontSize: 13,
    marginTop: 6,
    fontWeight: '500',
  },
  classCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderRadius: SIZES.radiusMd,
    borderWidth: 1,
    padding: SPACING.md,
    marginBottom: SPACING.sm,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.02,
    shadowRadius: 4,
    elevation: 1,
  },
  classInfo: {
    flex: 1,
  },
  classSubject: {
    fontSize: 15,
    fontWeight: 'bold',
  },
  classTeacher: {
    fontSize: 12,
    marginTop: 2,
  },
  classRight: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  classTime: {
    fontSize: 14,
    fontWeight: 'bold',
  },
  formContainer: {
    borderRadius: SIZES.radiusMd,
    borderWidth: 1,
    padding: SPACING.md,
    marginTop: SPACING.lg,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  formHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.divider,
    paddingBottom: 6,
  },
  formTitle: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  clearBtnText: {
    fontSize: 12,
    color: COLORS.primary,
    fontWeight: 'bold',
  },
  inputLabel: {
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 4,
    marginTop: SPACING.sm,
  },
  textInput: {
    height: 44,
    borderWidth: 1,
    borderRadius: SIZES.radiusMd,
    paddingHorizontal: SPACING.md,
    fontSize: 14,
  },
  formActions: {
    flexDirection: 'row',
    marginTop: SPACING.lg,
  },
  formBtn: {
    height: 46,
    borderRadius: 23,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnDelete: {
    backgroundColor: COLORS.error,
    flex: 1,
  },
  btnSave: {
    backgroundColor: COLORS.primary,
  },
  btnText: {
    color: COLORS.white,
    fontWeight: 'bold',
    fontSize: 14,
  },
});
