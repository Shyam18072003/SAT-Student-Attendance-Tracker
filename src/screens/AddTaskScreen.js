import React, { useState, useContext } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TextInput,
  TouchableOpacity,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Alert,
  Modal,
  SafeAreaView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AppContext } from '../context/AppContext';
import { COLORS, SPACING, SIZES } from '../theme/theme';

// Conditional require for native date time picker to avoid breaking Expo Web
let DateTimePicker;
if (Platform.OS !== 'web') {
  DateTimePicker = require('@react-native-community/datetimepicker').default;
}

export default function AddTaskScreen({ navigation }) {
  const { isDarkMode, addTask } = useContext(AppContext);

  const [plan, setPlan] = useState('');
  const [description, setDescription] = useState('');

  const [date, setDate] = useState(new Date());
  const [time, setTime] = useState(new Date());

  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showTimePicker, setShowTimePicker] = useState(false);

  // Web fallback states
  const [webDateText, setWebDateText] = useState(
    new Date().toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })
  );
  const [webTimeText, setWebTimeText] = useState(
    new Date().toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit', hour12: true })
  );
  const [webDateModalVisible, setWebDateModalVisible] = useState(false);
  const [webTimeModalVisible, setWebTimeModalVisible] = useState(false);

  // Dynamic Theme Colors
  const bgStyle = isDarkMode ? '#0F172A' : COLORS.background;
  const cardStyle = isDarkMode ? '#1E293B' : COLORS.cardBg;
  const textPrimaryStyle = isDarkMode ? '#F8FAFC' : COLORS.textPrimary;
  const textSecondaryStyle = isDarkMode ? '#94A3B8' : COLORS.textSecondary;
  const borderStyle = isDarkMode ? '#334155' : COLORS.divider;

  const formatDate = (d) => {
    return d.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });
  };

  const formatTime = (t) => {
    return t.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit', hour12: true });
  };

  const handleOpenDatePicker = () => {
    if (Platform.OS === 'web') {
      setWebDateModalVisible(true);
    } else {
      setShowDatePicker(true);
    }
  };

  const handleOpenTimePicker = () => {
    if (Platform.OS === 'web') {
      setWebTimeModalVisible(true);
    } else {
      setShowTimePicker(true);
    }
  };

  const handleAddTask = async () => {
    if (!plan.trim()) {
      Alert.alert('Validation Error', 'The plan name is required.');
      return;
    }

    const dateString = Platform.OS === 'web' ? webDateText : formatDate(date);
    const timeString = Platform.OS === 'web' ? webTimeText : formatTime(time);

    try {
      await addTask(plan.trim(), description.trim(), dateString, timeString);
      navigation.goBack();
    } catch (e) {
      Alert.alert('Error', 'Failed to save task.');
    }
  };

  return (
    <SafeAreaView style={[styles.safeContainer, { backgroundColor: bgStyle }]}>
      {/* Custom Header */}
      <View style={[styles.header, { backgroundColor: cardStyle, borderBottomColor: borderStyle }]}>
        <TouchableOpacity
          style={[styles.headerBtn, { backgroundColor: isDarkMode ? '#334155' : '#EFF6FF' }]}
          onPress={() => navigation.goBack()}
          activeOpacity={0.7}
        >
          <Ionicons name="chevron-back" size={24} color={textPrimaryStyle} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: textPrimaryStyle }]}>Add Task</Text>
        <View style={{ width: 40 }} />
      </View>

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardView}
      >
        <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">

          {/* Top Instruction Banner */}
          <View style={[styles.bannerContainer, { borderColor: borderStyle, backgroundColor: cardStyle }]}>
            <Text style={[styles.bannerText, { color: textPrimaryStyle }]}>
              • Swipe the card left &lt;- right to Delete
            </Text>
          </View>

          {/* Form Fields */}
          <View style={styles.formContainer}>

            {/* Plan Title */}
            <View style={styles.inputGroup}>
              <Text style={[styles.inputLabel, { color: textSecondaryStyle }]}>What's your plan?</Text>
              <View style={[styles.inputWrapper, { borderColor: borderStyle, backgroundColor: cardStyle }]}>
                <Ionicons name="checkmark-done-outline" size={20} color={textSecondaryStyle} style={styles.inputIcon} />
                <TextInput
                  style={[styles.textInput, { color: textPrimaryStyle }]}
                  value={plan}
                  onChangeText={setPlan}
                  placeholder="Plan"
                  placeholderTextColor={textSecondaryStyle}
                />
              </View>
            </View>

            {/* Brief Description */}
            <View style={styles.inputGroup}>
              <Text style={[styles.inputLabel, { color: textSecondaryStyle }]}>Provide a brief description</Text>
              <View style={[styles.inputWrapper, { borderColor: borderStyle, backgroundColor: cardStyle }]}>
                <Ionicons name="bookmark-outline" size={20} color={textSecondaryStyle} style={styles.inputIcon} />
                <TextInput
                  style={[styles.textInput, { color: textPrimaryStyle }]}
                  value={description}
                  onChangeText={setDescription}
                  placeholder="Add note"
                  placeholderTextColor={textSecondaryStyle}
                />
              </View>
            </View>

            {/* Set Time Row */}
            <View style={styles.inputGroup}>
              <Text style={[styles.inputLabel, { color: textSecondaryStyle }]}>Set time for the task</Text>
              <View style={styles.pickerSelectorRow}>
                <View style={styles.selectionDisplay}>
                  <Ionicons name="time-outline" size={20} color="#10B981" style={{ marginRight: 8 }} />
                  <Text style={[styles.selectionValueText, { color: textPrimaryStyle }]}>
                    {Platform.OS === 'web' ? webTimeText : formatTime(time)}
                  </Text>
                </View>
                <TouchableOpacity
                  style={[styles.pickerBtn, { backgroundColor: isDarkMode ? '#334155' : '#E5E7EB' }]}
                  onPress={handleOpenTimePicker}
                  activeOpacity={0.7}
                >
                  <Text style={[styles.pickerBtnText, { color: textPrimaryStyle }]}>Time</Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* Set Date Row */}
            <View style={styles.inputGroup}>
              <Text style={[styles.inputLabel, { color: textSecondaryStyle }]}>Set date for the task</Text>
              <View style={styles.pickerSelectorRow}>
                <View style={styles.selectionDisplay}>
                  <Ionicons name="calendar-outline" size={20} color={COLORS.primary} style={{ marginRight: 8 }} />
                  <Text style={[styles.selectionValueText, { color: textPrimaryStyle }]}>
                    {Platform.OS === 'web' ? webDateText : formatDate(date)}
                  </Text>
                </View>
                <TouchableOpacity
                  style={[styles.pickerBtn, { backgroundColor: isDarkMode ? '#334155' : '#E5E7EB' }]}
                  onPress={handleOpenDatePicker}
                  activeOpacity={0.7}
                >
                  <Text style={[styles.pickerBtnText, { color: textPrimaryStyle }]}>Date</Text>
                </TouchableOpacity>
              </View>
            </View>

          </View>
        </ScrollView>

        {/* Action Button at the bottom */}
        <View style={[styles.bottomContainer, { borderTopColor: borderStyle, backgroundColor: bgStyle }]}>
          <TouchableOpacity
            style={styles.addBtn}
            onPress={handleAddTask}
            activeOpacity={0.8}
          >
            <Text style={styles.addBtnText}>Add</Text>
          </TouchableOpacity>
        </View>

        {/* Native DateTimePicker mounts */}
        {showDatePicker && Platform.OS !== 'web' && (
          <DateTimePicker
            value={date}
            mode="date"
            display={Platform.OS === 'ios' ? 'spinner' : 'default'}
            onChange={(event, selectedDate) => {
              setShowDatePicker(false);
              if (selectedDate) {
                setDate(selectedDate);
              }
            }}
          />
        )}

        {showTimePicker && Platform.OS !== 'web' && (
          <DateTimePicker
            value={time}
            mode="time"
            is24Hour={false}
            display={Platform.OS === 'ios' ? 'spinner' : 'default'}
            onChange={(event, selectedTime) => {
              setShowTimePicker(false);
              if (selectedTime) {
                setTime(selectedTime);
              }
            }}
          />
        )}

        {/* Web Date Edit Modal Fallback */}
        <Modal visible={webDateModalVisible} transparent animationType="fade">
          <View style={styles.webModalOverlay}>
            <View style={[styles.webModalCard, { backgroundColor: cardStyle, borderColor: borderStyle }]}>
              <Text style={[styles.webModalTitle, { color: textPrimaryStyle }]}>Edit Task Date</Text>
              <TextInput
                style={[styles.webModalInput, { color: textPrimaryStyle, borderColor: borderStyle, backgroundColor: bgStyle }]}
                value={webDateText}
                onChangeText={setWebDateText}
                placeholder="e.g. Thu, Jul 9, 2026"
                placeholderTextColor={textSecondaryStyle}
              />
              <TouchableOpacity
                style={styles.webModalCloseBtn}
                onPress={() => setWebDateModalVisible(false)}
              >
                <Text style={styles.webModalCloseBtnText}>Done</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>

        {/* Web Time Edit Modal Fallback */}
        <Modal visible={webTimeModalVisible} transparent animationType="fade">
          <View style={styles.webModalOverlay}>
            <View style={[styles.webModalCard, { backgroundColor: cardStyle, borderColor: borderStyle }]}>
              <Text style={[styles.webModalTitle, { color: textPrimaryStyle }]}>Edit Task Time</Text>
              <TextInput
                style={[styles.webModalInput, { color: textPrimaryStyle, borderColor: borderStyle, backgroundColor: bgStyle }]}
                value={webTimeText}
                onChangeText={setWebTimeText}
                placeholder="e.g. 3:43 PM"
                placeholderTextColor={textSecondaryStyle}
              />
              <TouchableOpacity
                style={styles.webModalCloseBtn}
                onPress={() => setWebTimeModalVisible(false)}
              >
                <Text style={styles.webModalCloseBtnText}>Done</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>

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
    paddingBottom: 120, // space for bottom container
  },
  bannerContainer: {
    borderWidth: 1,
    borderRadius: SIZES.radiusMd,
    padding: SPACING.md,
    borderStyle: 'dashed',
    marginBottom: SPACING.lg,
  },
  bannerText: {
    fontSize: 13,
    fontWeight: '600',
  },
  formContainer: {
    width: '100%',
  },
  inputGroup: {
    marginBottom: SPACING.lg,
  },
  inputLabel: {
    fontSize: 12,
    fontWeight: 'bold',
    marginBottom: SPACING.sm,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: SIZES.radiusMd,
    paddingHorizontal: SPACING.md,
    height: 50,
  },
  inputIcon: {
    marginRight: SPACING.md,
  },
  textInput: {
    flex: 1,
    fontSize: 15,
    height: '100%',
  },
  pickerSelectorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  selectionDisplay: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  selectionValueText: {
    fontSize: 15,
    fontWeight: '600',
  },
  pickerBtn: {
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 8,
    elevation: 1,
  },
  pickerBtnText: {
    fontSize: 14,
    fontWeight: 'bold',
  },
  bottomContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.md,
    borderTopWidth: 1,
  },
  addBtn: {
    backgroundColor: COLORS.primary,
    height: 50,
    borderRadius: 25,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 6,
    elevation: 3,
  },
  addBtnText: {
    color: COLORS.white,
    fontWeight: 'bold',
    fontSize: 16,
  },
  // Web modal fallback styles
  webModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: SPACING.lg,
  },
  webModalCard: {
    width: '100%',
    maxWidth: 320,
    borderRadius: 12,
    borderWidth: 1,
    padding: SPACING.lg,
    alignItems: 'center',
  },
  webModalTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: SPACING.md,
  },
  webModalInput: {
    width: '100%',
    height: 46,
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: SPACING.md,
    marginBottom: SPACING.lg,
    fontSize: 14,
  },
  webModalCloseBtn: {
    backgroundColor: COLORS.primary,
    paddingVertical: 10,
    paddingHorizontal: 30,
    borderRadius: 20,
  },
  webModalCloseBtnText: {
    color: COLORS.white,
    fontWeight: 'bold',
  },
});
