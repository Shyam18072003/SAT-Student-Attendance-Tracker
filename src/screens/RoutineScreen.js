import React, { useContext, useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Modal,
  Alert,
  Platform,
  Dimensions,
  SafeAreaView,
  Image,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import ImageViewer from 'react-native-image-zoom-viewer';
import { AppContext } from '../context/AppContext';
import { COLORS, SPACING, SIZES } from '../theme/theme';

const { width } = Dimensions.get('window');

const DAYS_OF_WEEK = [
  { key: 'Monday', label: 'Mon' },
  { key: 'Tuesday', label: 'Tue' },
  { key: 'Wednesday', label: 'Wed' },
  { key: 'Thursday', label: 'Thu' },
  { key: 'Friday', label: 'Fri' },
  { key: 'Saturday', label: 'Sat' },
  { key: 'Sunday', label: 'Sun' },
];

export default function RoutineScreen() {
  const {
    isDarkMode,
    routineImage,
    setRoutineImage,
    isWeekDayView,
    setIsWeekDayView,
    weekdayRoutine,
    addScheduleClass,
    deleteScheduleClass,
    updateScheduleClass,
  } = useContext(AppContext);

  // Default active tab: Tuesday
  const [selectedDay, setSelectedDay] = useState('Tuesday');

  // Timetable image zoom state
  const [isTimetableZoomVisible, setIsTimetableZoomVisible] = useState(false);

  // Modal State
  const [modalVisible, setModalVisible] = useState(false);
  const [editingClassId, setEditingClassId] = useState(null);
  const [subjectName, setSubjectName] = useState('');
  const [teacherName, setTeacherName] = useState('');
  const [classTime, setClassTime] = useState('');

  // Dynamic Theme Colors
  const bgStyle = isDarkMode ? '#0F172A' : COLORS.background;
  const cardStyle = isDarkMode ? '#1E293B' : COLORS.cardBg;
  const textPrimaryStyle = isDarkMode ? '#F8FAFC' : COLORS.textPrimary;
  const textSecondaryStyle = isDarkMode ? '#94A3B8' : COLORS.textSecondary;
  const borderStyle = isDarkMode ? '#334155' : COLORS.divider;

  const handleAddImage = async () => {
    if (Platform.OS !== 'web') {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert(
          'Permission Denied',
          'Gallery access is required to upload your class timetable screenshot.',
          [{ text: 'OK' }]
        );
        return;
      }
    }

    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        quality: 1,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        setRoutineImage(result.assets[0].uri);
      }
    } catch (error) {
      console.error('Timetable image picking error:', error);
      Alert.alert('Error', 'Failed to pick image.');
    }
  };

  const handleRemoveImage = () => {
    const title = "Remove Image";
    const message = "Are you sure you want to clear your current routine image?";

    if (Platform.OS === 'web') {
      const confirmRemove = window.confirm(`${title}\n\n${message}`);
      if (confirmRemove) setRoutineImage(null);
    } else {
      Alert.alert(
        title,
        message,
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Clear', style: 'destructive', onPress: () => setRoutineImage(null) },
        ]
      );
    }
  };

  const handleOpenAddModal = () => {
    setEditingClassId(null);
    setSubjectName('');
    setTeacherName('');
    setClassTime('');
    setModalVisible(true);
  };

  const handleOpenEditModal = (classItem) => {
    setEditingClassId(classItem.id);
    setSubjectName(classItem.subject);
    setTeacherName(classItem.teacher || '');
    setClassTime(classItem.time);
    setModalVisible(true);
  };

  const handleSaveClass = async () => {
    if (!subjectName.trim() || !classTime.trim()) {
      Alert.alert('Validation Error', 'Subject Name and Class Time are required.');
      return;
    }

    try {
      if (editingClassId) {
        // Edit mode
        await updateScheduleClass(selectedDay, editingClassId, {
          subject: subjectName.trim(),
          teacher: teacherName.trim(),
          time: classTime.trim(),
        });
        Alert.alert('Success', 'Class details updated successfully.');
      } else {
        // Add mode
        await addScheduleClass(
          selectedDay,
          subjectName.trim(),
          teacherName.trim(),
          classTime.trim()
        );
        Alert.alert('Success', 'Class added to routine.');
      }
      setModalVisible(false);
      setSubjectName('');
      setTeacherName('');
      setClassTime('');
      setEditingClassId(null);
    } catch (e) {
      Alert.alert('Error', 'Failed to save class details.');
    }
  };

  const handleDeleteClass = (classId, className) => {
    const title = "Delete Class";
    const message = `Are you sure you want to delete "${className}" from the schedule?`;

    if (Platform.OS === 'web') {
      const confirmDelete = window.confirm(`${title}\n\n${message}`);
      if (confirmDelete) {
        deleteScheduleClass(selectedDay, classId);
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
            onPress: () => deleteScheduleClass(selectedDay, classId),
          },
        ]
      );
    }
  };

  const currentClasses = weekdayRoutine[selectedDay] || [];

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: bgStyle }]}>
      {isWeekDayView ? (
        /* EDITABLE DAY-WISE TIMETABLE TIMELINE */
        <View style={styles.viewContainer}>
          
          {/* 7-Day chips selector */}
          <View style={styles.daySelectorContainer}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.dayTabsScroll}>
              {DAYS_OF_WEEK.map((day) => (
                <TouchableOpacity
                  key={day.key}
                  style={[
                    styles.dayTab,
                    { backgroundColor: cardStyle, borderColor: borderStyle },
                    selectedDay === day.key && styles.activeDayTab,
                  ]}
                  onPress={() => setSelectedDay(day.key)}
                  activeOpacity={0.7}
                >
                  <Text style={[styles.dayTabText, { color: textSecondaryStyle }, selectedDay === day.key && styles.activeDayTabText]}>
                    {day.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>

          {/* Classes scrollable timetable timeline */}
          <ScrollView style={styles.timelineScroll} showsVerticalScrollIndicator={false}>
            <Text style={[styles.weekdayTitle, { color: textPrimaryStyle }]}>{selectedDay} Schedule</Text>
            
            {currentClasses.length > 0 ? (
              currentClasses.map((item) => (
                <View key={item.id} style={[styles.classCard, { backgroundColor: cardStyle, borderColor: borderStyle }]}>
                  <View style={styles.classInfo}>
                    <Text style={[styles.classSubject, { color: textPrimaryStyle }]}>{item.subject}</Text>
                    <View style={styles.metaRow}>
                      <Ionicons name="time-outline" size={14} color="#10B981" style={{ marginRight: 4 }} />
                      <Text style={[styles.metaText, { color: textSecondaryStyle }]}>{item.time}</Text>
                    </View>
                    {item.teacher ? (
                      <View style={styles.metaRow}>
                        <Ionicons name="person-outline" size={14} color={COLORS.primary} style={{ marginRight: 4 }} />
                        <Text style={[styles.metaText, { color: textSecondaryStyle }]}>{item.teacher}</Text>
                      </View>
                    ) : null}
                  </View>
                  
                  {/* Actions buttons */}
                  <View style={styles.cardActions}>
                    <TouchableOpacity
                      style={[styles.cardBtn, styles.editCardBtn]}
                      onPress={() => handleOpenEditModal(item)}
                      activeOpacity={0.7}
                    >
                      <Ionicons name="pencil" size={15} color={COLORS.white} />
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.cardBtn, styles.deleteCardBtn]}
                      onPress={() => handleDeleteClass(item.id, item.subject)}
                      activeOpacity={0.7}
                    >
                      <Ionicons name="trash-outline" size={15} color={COLORS.error} />
                    </TouchableOpacity>
                  </View>
                </View>
              ))
            ) : (
              <View style={styles.emptyState}>
                <Ionicons name="calendar-outline" size={56} color={textSecondaryStyle} />
                <Text style={[styles.emptyText, { color: textSecondaryStyle }]}>No classes scheduled for today.</Text>
                <TouchableOpacity
                  style={styles.addInitialBtn}
                  onPress={handleOpenAddModal}
                  activeOpacity={0.8}
                >
                  <Text style={styles.addInitialBtnText}>Add Class</Text>
                </TouchableOpacity>
              </View>
            )}
          </ScrollView>

          {/* Floating Action Button (FAB) */}
          <TouchableOpacity
            style={styles.fabBtn}
            onPress={handleOpenAddModal}
            activeOpacity={0.8}
          >
            <Ionicons name="add" size={28} color={COLORS.white} />
          </TouchableOpacity>
        </View>
      ) : (
        /* TIMETABLE IMAGE VIEW */
        <View style={styles.viewContainer}>
          {routineImage ? (
            <View style={[styles.imageContainer, { backgroundColor: cardStyle, borderColor: borderStyle }]}>
              <TouchableOpacity
                style={styles.timetableImageTouchable}
                onPress={() => setIsTimetableZoomVisible(true)}
                activeOpacity={0.9}
              >
                <Image source={{ uri: routineImage }} style={styles.routineImage} resizeMode="contain" />
                <View style={styles.zoomIndicator}>
                  <Ionicons name="scan-outline" size={18} color={COLORS.white} />
                  <Text style={styles.zoomIndicatorText}>Tap to Zoom</Text>
                </View>
              </TouchableOpacity>
              
              <TouchableOpacity style={styles.removeImageBtn} onPress={handleRemoveImage} activeOpacity={0.7}>
                <Ionicons name="trash-outline" size={16} color={COLORS.error} />
                <Text style={styles.removeImageText}>Remove Image</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <View style={styles.placeholderContainer}>
              <View style={[styles.dashedBox, { backgroundColor: cardStyle, borderColor: borderStyle }]}>
                <Ionicons name="image-outline" size={48} color={textSecondaryStyle} style={{ marginBottom: SPACING.md }} />
                <Text style={[styles.placeholderText, { color: textSecondaryStyle }]}>Class Routine Image</Text>
              </View>
            </View>
          )}
        </View>
      )}

      {/* Bottom Switch View Controls */}
      <View style={[styles.bottomButtonsRow, { backgroundColor: bgStyle, borderTopColor: borderStyle }]}>
        <TouchableOpacity
          style={[styles.bottomBtn, styles.btnBlue]}
          onPress={handleAddImage}
          activeOpacity={0.8}
        >
          <Ionicons name="image-outline" size={18} color={COLORS.white} style={{ marginRight: 6 }} />
          <Text style={styles.btnText}>Add Image</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.bottomBtn, styles.btnPurple]}
          onPress={() => setIsWeekDayView(!isWeekDayView)}
          activeOpacity={0.8}
        >
          <Ionicons
            name={isWeekDayView ? 'image-outline' : 'calendar-outline'}
            size={18}
            color={COLORS.white}
            style={{ marginRight: 6 }}
          />
          <Text style={styles.btnText}>
            {isWeekDayView ? 'View Full Timetable' : 'Switch to WeekDay'}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Add/Edit Routine Modal */}
      <Modal
        visible={modalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, { backgroundColor: cardStyle, borderColor: borderStyle }]}>
            <Text style={[styles.modalTitle, { color: textPrimaryStyle }]}>Schedule Class</Text>

            <Text style={[styles.inputLabel, { color: textSecondaryStyle }]}>Subject Name *</Text>
            <TextInput
              style={[styles.textInput, { color: textPrimaryStyle, borderColor: borderStyle, backgroundColor: bgStyle }]}
              value={subjectName}
              onChangeText={setSubjectName}
              placeholder="e.g. Artificial Intelligence"
              placeholderTextColor={textSecondaryStyle}
            />

            <Text style={[styles.inputLabel, { color: textSecondaryStyle }]}>Teacher Name</Text>
            <TextInput
              style={[styles.textInput, { color: textPrimaryStyle, borderColor: borderStyle, backgroundColor: bgStyle }]}
              value={teacherName}
              onChangeText={setTeacherName}
              placeholder="e.g. Dr. Shyam Mishra"
              placeholderTextColor={textSecondaryStyle}
            />

            <Text style={[styles.inputLabel, { color: textSecondaryStyle }]}>Class Time *</Text>
            <TextInput
              style={[styles.textInput, { color: textPrimaryStyle, borderColor: borderStyle, backgroundColor: bgStyle }]}
              value={classTime}
              onChangeText={setClassTime}
              placeholder="e.g. 09:00 AM - 10:00 AM"
              placeholderTextColor={textSecondaryStyle}
            />

            {/* Modal Buttons */}
            <View style={styles.modalActions}>
              <TouchableOpacity
                style={[styles.modalBtn, styles.cancelBtn]}
                onPress={() => setModalVisible(false)}
                activeOpacity={0.7}
              >
                <Text style={styles.btnCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalBtn, styles.saveBtn]}
                onPress={handleSaveClass}
                activeOpacity={0.7}
              >
                <Text style={styles.btnSaveText}>Save</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Full-screen Timetable Zoom Modal */}
      {routineImage && (
        <Modal
          visible={isTimetableZoomVisible}
          transparent={true}
          onRequestClose={() => setIsTimetableZoomVisible(false)}
          animationType="fade"
        >
          <View style={styles.zoomModalContainer}>
            <ImageViewer
              imageUrls={[{ url: routineImage }]}
              onCancel={() => setIsTimetableZoomVisible(false)}
              enableSwipeDown={true}
              saveToLocalByLongPress={false}
              renderHeader={() => (
                <SafeAreaView style={styles.zoomHeader}>
                  <TouchableOpacity
                    style={styles.closeZoomBtn}
                    onPress={() => setIsTimetableZoomVisible(false)}
                    activeOpacity={0.7}
                  >
                    <Ionicons name="close" size={32} color={COLORS.white} />
                  </TouchableOpacity>
                </SafeAreaView>
              )}
            />
          </View>
        </Modal>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  viewContainer: {
    flex: 1,
    padding: SPACING.md,
  },
  placeholderContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  dashedBox: {
    width: '90%',
    height: 250,
    borderRadius: SIZES.radiusLg,
    borderWidth: 2,
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
  },
  placeholderText: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  imageContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: SIZES.radiusLg,
    borderWidth: 1,
    padding: SPACING.md,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.03,
    shadowRadius: 10,
    elevation: 2,
  },
  timetableImageTouchable: {
    width: '100%',
    height: '85%',
    borderRadius: SIZES.radiusMd,
    overflow: 'hidden',
    position: 'relative',
    justifyContent: 'center',
    alignItems: 'center',
  },
  routineImage: {
    width: '100%',
    height: '100%',
    borderRadius: SIZES.radiusMd,
  },
  zoomIndicator: {
    position: 'absolute',
    bottom: 12,
    right: 12,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    borderRadius: 16,
    paddingVertical: 4,
    paddingHorizontal: 10,
    flexDirection: 'row',
    alignItems: 'center',
  },
  zoomIndicatorText: {
    color: COLORS.white,
    fontSize: 10,
    fontWeight: 'bold',
    marginLeft: 4,
  },
  removeImageBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: SPACING.sm,
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 20,
    backgroundColor: '#FEE2E2',
  },
  removeImageText: {
    fontSize: 13,
    color: COLORS.error,
    fontWeight: 'bold',
    marginLeft: 6,
  },
  // Day Selector Row
  daySelectorContainer: {
    height: 50,
    marginBottom: SPACING.md,
  },
  dayTabsScroll: {
    paddingHorizontal: SPACING.xs,
  },
  dayTab: {
    paddingHorizontal: 22,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: SPACING.sm,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.02,
    shadowRadius: 4,
    elevation: 1,
  },
  activeDayTab: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  dayTabText: {
    fontSize: 14,
    fontWeight: 'bold',
  },
  activeDayTabText: {
    color: COLORS.white,
  },
  timelineScroll: {
    flex: 1,
  },
  weekdayTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: SPACING.md,
  },
  // Class card layout
  classCard: {
    borderRadius: SIZES.radiusMd,
    padding: SPACING.md,
    marginBottom: SPACING.sm,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.02,
    shadowRadius: 4,
    elevation: 1,
  },
  classInfo: {
    flex: 1,
    paddingRight: SPACING.sm,
  },
  classSubject: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 6,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 3,
  },
  metaText: {
    fontSize: 12,
    fontWeight: '500',
  },
  cardActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  cardBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: SPACING.xs,
  },
  editCardBtn: {
    backgroundColor: COLORS.primary,
  },
  deleteCardBtn: {
    backgroundColor: '#FEE2E2',
    borderWidth: 1,
    borderColor: '#FCA5A5',
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: SPACING.xxl,
  },
  emptyText: {
    fontSize: 14,
    marginTop: SPACING.sm,
    fontWeight: '500',
    marginBottom: SPACING.md,
  },
  addInitialBtn: {
    backgroundColor: COLORS.primary,
    paddingVertical: 10,
    paddingHorizontal: 24,
    borderRadius: 20,
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 6,
    elevation: 2,
  },
  addInitialBtnText: {
    color: COLORS.white,
    fontWeight: 'bold',
    fontSize: 14,
  },
  fabBtn: {
    position: 'absolute',
    bottom: 24,
    right: 24,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  // Bottom Buttons Row
  bottomButtonsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderTopWidth: 1,
    paddingBottom: Platform.OS === 'ios' ? 108 : 88,
  },
  bottomBtn: {
    height: 48,
    borderRadius: 24,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
    elevation: 3,
  },
  btnBlue: {
    backgroundColor: COLORS.primary,
    width: '45%',
    shadowColor: COLORS.primary,
  },
  btnPurple: {
    backgroundColor: COLORS.secondary,
    width: '50%',
    shadowColor: COLORS.secondary,
  },
  btnText: {
    color: COLORS.white,
    fontWeight: 'bold',
    fontSize: 14,
  },
  // Modal dialog layout
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: SPACING.lg,
  },
  modalCard: {
    width: '100%',
    maxWidth: 340,
    borderRadius: SIZES.radiusLg,
    borderWidth: 1,
    padding: SPACING.lg,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.1,
    shadowRadius: 20,
    elevation: 10,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: SPACING.md,
    textAlign: 'center',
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
    marginBottom: SPACING.sm,
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: SPACING.lg,
  },
  modalBtn: {
    flex: 1,
    height: 46,
    borderRadius: 23,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelBtn: {
    backgroundColor: '#E5E7EB',
    marginRight: SPACING.sm,
  },
  saveBtn: {
    backgroundColor: COLORS.primary,
    marginLeft: SPACING.sm,
  },
  btnCancelText: {
    color: '#374151',
    fontWeight: 'bold',
  },
  btnSaveText: {
    color: COLORS.white,
    fontWeight: 'bold',
  },
  // Zoom Viewer styles
  zoomModalContainer: {
    flex: 1,
    backgroundColor: '#000',
  },
  zoomHeader: {
    position: 'absolute',
    top: Platform.OS === 'android' ? 24 : 45,
    right: 20,
    zIndex: 9999,
  },
  closeZoomBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.4)',
  },
});
