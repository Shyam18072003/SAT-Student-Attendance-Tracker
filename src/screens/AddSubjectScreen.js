import React, { useState, useContext } from 'react';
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
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AppContext } from '../context/AppContext';
import { COLORS, SPACING, SIZES } from '../theme/theme';

export default function AddSubjectScreen({ navigation }) {
  const { addSubject } = useContext(AppContext);
  const [subjectName, setSubjectName] = useState('');
  const [attended, setAttended] = useState(0);
  const [missed, setMissed] = useState(0);
  const [requiredPercentage, setRequiredPercentage] = useState(75);
  const [notificationsEnabled, setNotificationsEnabled] = useState(false);

  const handleSave = async () => {
    if (!subjectName.trim()) {
      Alert.alert('Validation Error', 'Please enter a subject name.');
      return;
    }

    try {
      await addSubject(
        subjectName.trim(),
        attended,
        missed,
        requiredPercentage,
        notificationsEnabled
      );
      navigation.goBack();
    } catch (error) {
      Alert.alert('Error', 'Failed to save subject.');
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
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.keyboardView}
    >
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        {/* Info Alert Banner */}
        <View style={styles.infoBanner}>
          <Ionicons name="information-circle-outline" size={20} color="#2F80ED" style={styles.infoIcon} />
          <Text style={styles.infoText}>Manage subject attendance and requirements</Text>
        </View>

        {/* Enter Subject Name */}
        <View style={styles.inputGroup}>
          <Text style={styles.sectionHeader}>ENTER SUBJECT</Text>
          <TextInput
            style={styles.textInput}
            value={subjectName}
            onChangeText={setSubjectName}
            placeholder="e.g., Python"
            placeholderTextColor={COLORS.textSecondary}
          />
        </View>

        {/* Attended & Missed Row */}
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

        {/* Push Notification Switch */}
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

        {/* Save Button */}
        <TouchableOpacity style={styles.saveBtn} onPress={handleSave} activeOpacity={0.8}>
          <Text style={styles.saveBtnText}>Save</Text>
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  keyboardView: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  container: {
    padding: SPACING.md,
    paddingBottom: SPACING.xl,
  },
  infoBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#EFF6FF',
    borderRadius: SIZES.radiusMd,
    padding: SPACING.md,
    marginBottom: SPACING.lg,
    borderWidth: 1,
    borderColor: '#BFDBFE',
  },
  infoIcon: {
    marginRight: SPACING.sm,
  },
  infoText: {
    fontSize: 14,
    color: '#1E40AF',
    fontWeight: '500',
    flex: 1,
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
    marginBottom: SPACING.xl,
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
  saveBtn: {
    backgroundColor: COLORS.primary,
    height: 54,
    borderRadius: 27,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 10,
    elevation: 4,
  },
  saveBtnText: {
    color: COLORS.white,
    fontSize: 16,
    fontWeight: 'bold',
  },
});
