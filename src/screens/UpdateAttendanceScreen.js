import React, { useState, useContext, useEffect } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Switch,
  Alert,
  KeyboardAvoidingView,
  Platform,
  SafeAreaView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AppContext } from '../context/AppContext';
import { COLORS, SPACING, SIZES } from '../theme/theme';

export default function UpdateAttendanceScreen({ route, navigation }) {
  // 1. Correctly extract the current subject's id from route.params
  const { subjectId } = route.params;

  // 2. Extract deleteSubject and updateSubject from context
  const { subjects, updateSubject, deleteSubject } = useContext(AppContext);

  // Find the subject from the context using the extracted subjectId
  const subject = subjects.find((s) => s.id === subjectId);

  // Local form states
  const [subjectName, setSubjectName] = useState('');
  const [category, setCategory] = useState('Theory');
  const [attended, setAttended] = useState(0);
  const [missed, setMissed] = useState(0);
  const [requiredPercentage, setRequiredPercentage] = useState(75);
  const [notificationsEnabled, setNotificationsEnabled] = useState(false);

  useEffect(() => {
    if (subject) {
      setSubjectName(subject.name);
      setCategory(subject.category || 'Theory');
      setAttended(subject.attended);
      setMissed(subject.missed);
      setRequiredPercentage(subject.requiredPercentage);
      setNotificationsEnabled(subject.notificationsEnabled || false);
    }
  }, [subject]);

  if (!subject) {
    return (
      <SafeAreaView style={styles.safeContainer}>
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>Subject not found.</Text>
          <TouchableOpacity style={styles.errorBtn} onPress={() => navigation.goBack()}>
            <Text style={styles.errorBtnText}>Go Back</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  const handleUpdate = async () => {
    if (!subjectName.trim()) {
      Alert.alert('Validation Error', 'Please enter a subject name.');
      return;
    }

    try {
      await updateSubject(subjectId, {
        name: subjectName.trim(),
        category,
        attended: parseInt(attended) || 0,
        missed: parseInt(missed) || 0,
        requiredPercentage: parseInt(requiredPercentage) || 75,
        notificationsEnabled,
      });
      navigation.goBack();
    } catch (error) {
      Alert.alert('Error', 'Failed to update subject attendance.');
    }
  };

  // 3. Fully functional delete handler with support for Web, iOS, and Android
  const handleDelete = () => {
    const title = "Delete Subject";
    const message = "Are you sure you want to delete this subject? This action cannot be undone.";

    if (Platform.OS === 'web') {
      const confirmDelete = window.confirm(`${title}\n\n${message}`);
      if (confirmDelete) {
        deleteSubject(subjectId);
        navigation.goBack();
      }
    } else {
      Alert.alert(
        title,
        message,
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Delete',
            style: 'destructive',
            onPress: async () => {
              await deleteSubject(subjectId);
              navigation.goBack(); // Navigate back to the list
            },
          },
        ]
      );
    }
  };

  const adjustStepper = (field, operation) => {
    if (field === 'attended') {
      setAttended((prev) => (operation === '+' ? prev + 1 : Math.max(0, prev - 1)));
    } else if (field === 'missed') {
      setMissed((prev) => (operation === '+' ? prev + 1 : Math.max(0, prev - 1)));
    } else if (field === 'required') {
      setRequiredPercentage((prev) => {
        const adjustment = operation === '+' ? 5 : -5;
        const newValue = prev + adjustment;
        return Math.max(0, Math.min(100, newValue));
      });
    }
  };

  return (
    <SafeAreaView style={styles.safeContainer}>
      {/* Custom Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.headerBtn} onPress={() => navigation.goBack()} activeOpacity={0.7}>
          <Ionicons name="chevron-back" size={24} color={COLORS.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Update Attendance</Text>
        <View style={{ width: 40 }} /> {/* Spacer */}
      </View>

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardView}
      >
        <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">

          {/* Category Toggle Row */}
          <View style={styles.inputGroup}>
            <Text style={styles.sectionHeader}>CATEGORY</Text>
            <View style={styles.categoryRow}>
              <TouchableOpacity
                style={[
                  styles.categoryTab,
                  category === 'Theory' ? styles.activeCategoryTab : styles.inactiveCategoryTab,
                ]}
                onPress={() => setCategory('Theory')}
                activeOpacity={0.7}
              >
                <Text
                  style={[
                    styles.categoryTabText,
                    category === 'Theory' ? styles.activeCategoryTabText : styles.inactiveCategoryTabText,
                  ]}
                >
                  Theory
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.categoryTab,
                  category === 'Lab' ? styles.activeCategoryTab : styles.inactiveCategoryTab,
                ]}
                onPress={() => setCategory('Lab')}
                activeOpacity={0.7}
              >
                <Text
                  style={[
                    styles.categoryTabText,
                    category === 'Lab' ? styles.activeCategoryTabText : styles.inactiveCategoryTabText,
                  ]}
                >
                  Lab
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Subject Name Input */}
          <View style={styles.inputGroup}>
            <Text style={styles.sectionHeader}>ENTER SUBJECT</Text>
            <TextInput
              style={styles.textInput}
              value={subjectName}
              onChangeText={setSubjectName}
              placeholder="e.g. Python"
              placeholderTextColor={COLORS.textSecondary}
            />
          </View>

          {/* Steppers Row */}
          <View style={styles.row}>
            <View style={styles.col}>
              <Text style={styles.stepperLabel}>Attended</Text>
              <View style={styles.stepperContainer}>
                <TouchableOpacity
                  style={[styles.stepperBtn, { borderColor: COLORS.success }]}
                  onPress={() => adjustStepper('attended', '-')}
                  activeOpacity={0.7}
                >
                  <Ionicons name="remove" size={20} color={COLORS.success} />
                </TouchableOpacity>
                <Text style={styles.stepperValue}>{attended}</Text>
                <TouchableOpacity
                  style={[styles.stepperBtn, styles.btnFillSuccess]}
                  onPress={() => adjustStepper('attended', '+')}
                  activeOpacity={0.7}
                >
                  <Ionicons name="add" size={20} color={COLORS.white} />
                </TouchableOpacity>
              </View>
            </View>

            <View style={styles.col}>
              <Text style={styles.stepperLabel}>Missed</Text>
              <View style={styles.stepperContainer}>
                <TouchableOpacity
                  style={[styles.stepperBtn, { borderColor: COLORS.error }]}
                  onPress={() => adjustStepper('missed', '-')}
                  activeOpacity={0.7}
                >
                  <Ionicons name="remove" size={20} color={COLORS.error} />
                </TouchableOpacity>
                <Text style={styles.stepperValue}>{missed}</Text>
                <TouchableOpacity
                  style={[styles.stepperBtn, styles.btnFillError]}
                  onPress={() => adjustStepper('missed', '+')}
                  activeOpacity={0.7}
                >
                  <Ionicons name="add" size={20} color={COLORS.white} />
                </TouchableOpacity>
              </View>
            </View>
          </View>

          {/* Required Percentage Section */}
          <View style={styles.inputGroup}>
            <Text style={styles.sectionHeader}>% OF CLASSES REQUIRED</Text>
            <Text style={styles.stepperLabel}>Required %</Text>
            <View style={[styles.stepperContainer, styles.fullWidthStepper]}>
              <TouchableOpacity
                style={[styles.stepperBtn, { borderColor: COLORS.stepperBlue }]}
                onPress={() => adjustStepper('required', '-')}
                activeOpacity={0.7}
              >
                <Ionicons name="remove" size={20} color={COLORS.stepperBlue} />
              </TouchableOpacity>
              <Text style={[styles.stepperValue, styles.boldValue]}>{requiredPercentage}</Text>
              <TouchableOpacity
                style={[styles.stepperBtn, styles.btnFillBlue]}
                onPress={() => adjustStepper('required', '+')}
                activeOpacity={0.7}
              >
                <Ionicons name="add" size={20} color={COLORS.white} />
              </TouchableOpacity>
            </View>
          </View>

          {/* Notifications Card */}
          <View style={styles.notificationCard}>
            <Ionicons name="notifications-outline" size={22} color={COLORS.primary} style={styles.bellIcon} />
            <Text style={styles.notificationText}>
              Set weekly schedules for push notifications (1 hour before class)
            </Text>
            <Switch
              value={notificationsEnabled}
              onValueChange={setNotificationsEnabled}
              trackColor={{ false: COLORS.divider, true: '#93C5FD' }}
              thumbColor={notificationsEnabled ? COLORS.primary : '#F3F4F6'}
            />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Bottom Side-by-Side Action Buttons */}
      <View style={styles.bottomButtonsRow}>
        <TouchableOpacity
          style={[styles.bottomBtn, styles.btnDelete]}
          onPress={handleDelete}
          activeOpacity={0.8}
        >
          <Ionicons name="trash-outline" size={18} color={COLORS.white} style={{ marginRight: 6 }} />
          <Text style={styles.btnText}>Delete</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.bottomBtn, styles.btnUpdate]}
          onPress={handleUpdate}
          activeOpacity={0.8}
        >
          <Ionicons name="checkmark-outline" size={18} color={COLORS.white} style={{ marginRight: 6 }} />
          <Text style={styles.btnText}>Update</Text>
        </TouchableOpacity>
      </View>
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
  keyboardView: {
    flex: 1,
  },
  scrollContent: {
    padding: SPACING.md,
    paddingBottom: SPACING.xxl,
  },
  inputGroup: {
    marginBottom: SPACING.lg,
  },
  sectionHeader: {
    fontSize: 12,
    fontWeight: 'bold',
    color: COLORS.textSecondary,
    marginBottom: SPACING.sm,
    letterSpacing: 0.5,
  },
  categoryRow: {
    flexDirection: 'row',
  },
  categoryTab: {
    height: 40,
    paddingHorizontal: 24,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: SPACING.sm,
  },
  activeCategoryTab: {
    backgroundColor: COLORS.primary,
  },
  inactiveCategoryTab: {
    backgroundColor: COLORS.cardBg,
    borderWidth: 1,
    borderColor: COLORS.divider,
  },
  categoryTabText: {
    fontSize: 14,
    fontWeight: 'bold',
  },
  activeCategoryTabText: {
    color: COLORS.white,
  },
  inactiveCategoryTabText: {
    color: COLORS.textSecondary,
  },
  textInput: {
    backgroundColor: COLORS.cardBg,
    borderWidth: 1,
    borderColor: COLORS.divider,
    borderRadius: SIZES.radiusMd,
    padding: SPACING.md,
    fontSize: 16,
    color: COLORS.textPrimary,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.02,
    shadowRadius: 4,
    elevation: 1,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: SPACING.lg,
  },
  col: {
    flex: 1,
    marginHorizontal: SPACING.xs,
  },
  stepperLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textSecondary,
    marginBottom: SPACING.sm,
  },
  stepperContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.cardBg,
    borderRadius: 30,
    borderWidth: 1,
    borderColor: COLORS.divider,
    padding: 6,
    height: 48,
  },
  fullWidthStepper: {
    width: '100%',
    paddingHorizontal: SPACING.md,
  },
  stepperBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.white,
  },
  stepperValue: {
    fontSize: 16,
    fontWeight: 'bold',
    color: COLORS.textPrimary,
    minWidth: 20,
    textAlign: 'center',
  },
  boldValue: {
    fontSize: 18,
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
  notificationCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.cardBg,
    borderWidth: 1,
    borderColor: COLORS.divider,
    borderRadius: SIZES.radiusMd,
    padding: SPACING.md,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.02,
    shadowRadius: 4,
    elevation: 1,
  },
  bellIcon: {
    marginRight: SPACING.md,
  },
  notificationText: {
    flex: 1,
    fontSize: 13,
    color: COLORS.textSecondary,
    lineHeight: 18,
    fontWeight: '500',
  },
  // Bottom Buttons Row
  bottomButtonsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.md,
    backgroundColor: COLORS.background,
    borderTopWidth: 1,
    borderTopColor: COLORS.divider,
  },
  bottomBtn: {
    height: 50,
    borderRadius: 25,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 3,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  btnDelete: {
    backgroundColor: COLORS.error,
    width: '45%',
    shadowColor: COLORS.error,
  },
  btnUpdate: {
    backgroundColor: COLORS.primary,
    width: '50%',
    shadowColor: COLORS.primary,
  },
  btnText: {
    color: COLORS.white,
    fontWeight: 'bold',
    fontSize: 15,
  },
  errorContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: SPACING.lg,
  },
  errorText: {
    fontSize: 16,
    color: COLORS.error,
    marginBottom: SPACING.md,
  },
  errorBtn: {
    backgroundColor: COLORS.primary,
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: SIZES.radiusMd,
  },
  errorBtnText: {
    color: COLORS.white,
    fontWeight: 'bold',
  },
});
