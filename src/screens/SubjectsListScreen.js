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
  SafeAreaView,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AppContext } from '../context/AppContext';
import { COLORS, SPACING, SIZES } from '../theme/theme';

export default function SubjectsListScreen({ navigation }) {
  const { isDarkMode, subjects, addSubject, updateSubject, deleteSubject } = useContext(AppContext);
  const [modalVisible, setModalVisible] = useState(false);
  const [editingSubjectId, setEditingSubjectId] = useState(null);
  const [newSubjectName, setNewSubjectName] = useState('');
  const [newTeacherName, setNewTeacherName] = useState('');

  // Dynamic Theme Colors
  const bgStyle = isDarkMode ? '#0F172A' : COLORS.background;
  const cardStyle = isDarkMode ? '#1E293B' : COLORS.cardBg;
  const textPrimaryStyle = isDarkMode ? '#F8FAFC' : COLORS.textPrimary;
  const textSecondaryStyle = isDarkMode ? '#94A3B8' : COLORS.textSecondary;
  const borderStyle = isDarkMode ? '#334155' : COLORS.divider;

  const handleOpenAddModal = () => {
    setEditingSubjectId(null);
    setNewSubjectName('');
    setNewTeacherName('');
    setModalVisible(true);
  };

  const handleOpenEditModal = (subject) => {
    setEditingSubjectId(subject.id);
    setNewSubjectName(subject.name);
    setNewTeacherName(subject.teacherName || '');
    setModalVisible(true);
  };

  const handleSaveSubject = async () => {
    if (!newSubjectName.trim()) {
      Alert.alert('Validation Error', 'Subject Name is required.');
      return;
    }

    try {
      if (editingSubjectId) {
        // Edit mode
        await updateSubject(editingSubjectId, {
          name: newSubjectName.trim(),
          teacherName: newTeacherName.trim(),
        });
        Alert.alert('Success', 'Subject updated successfully.');
      } else {
        // Add mode
        await addSubject(newSubjectName.trim(), 0, 0, 75, false, 'Theory', newTeacherName.trim());
        Alert.alert('Success', 'Subject added successfully.');
      }
      setNewSubjectName('');
      setNewTeacherName('');
      setEditingSubjectId(null);
      setModalVisible(false);
    } catch (e) {
      Alert.alert('Error', 'Failed to save subject.');
    }
  };

  const handleDeleteSubject = (id, name) => {
    const title = "Delete Subject";
    const message = `Are you sure you want to delete "${name}"? This will permanently erase its attendance and data.`;

    if (Platform.OS === 'web') {
      const confirmDelete = window.confirm(`${title}\n\n${message}`);
      if (confirmDelete) {
        deleteSubject(id);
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
            onPress: () => deleteSubject(id),
          },
        ]
      );
    }
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: bgStyle }]}>
      {/* Custom Header */}
      <View style={[styles.header, { backgroundColor: cardStyle, borderBottomColor: borderStyle }]}>
        <TouchableOpacity
          style={[styles.headerBtn, { backgroundColor: isDarkMode ? '#334155' : '#EFF6FF' }]}
          onPress={() => navigation.goBack()}
          activeOpacity={0.7}
        >
          <Ionicons name="chevron-back" size={24} color={textPrimaryStyle} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: textPrimaryStyle }]}>My Subjects</Text>
        <TouchableOpacity
          style={[styles.headerBtn, { backgroundColor: isDarkMode ? '#334155' : '#EFF6FF' }]}
          onPress={handleOpenAddModal}
          activeOpacity={0.7}
        >
          <Ionicons name="add" size={24} color={textPrimaryStyle} />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {subjects.length === 0 ? (
          <View style={[styles.emptyCard, { backgroundColor: cardStyle, borderColor: borderStyle }]}>
            <Ionicons name="book-outline" size={48} color={textSecondaryStyle} />
            <Text style={[styles.emptyText, { color: textSecondaryStyle }]}>No subjects added yet.</Text>
            <Text style={[styles.emptySubText, { color: textSecondaryStyle }]}>
              Tap the '+' button in the top right to start adding subjects!
            </Text>
          </View>
        ) : (
          subjects.map((subject) => (
            <View key={subject.id} style={[styles.cardWrapper, { backgroundColor: cardStyle, borderColor: borderStyle }]}>
              {/* Left Side: Clickable area for detailed navigation */}
              <TouchableOpacity
                style={styles.cardClickable}
                onPress={() => navigation.navigate('SubjectDetail', {
                  subjectId: subject.id,
                  subjectName: subject.name,
                })}
                activeOpacity={0.7}
              >
                <View style={styles.iconCircle}>
                  <Ionicons name="journal-outline" size={20} color={COLORS.white} />
                </View>
                <View style={styles.cardInfo}>
                  <Text style={[styles.subjectName, { color: textPrimaryStyle }]} numberOfLines={1}>
                    {subject.name}
                  </Text>
                  <Text style={[styles.teacherNameText, { color: textSecondaryStyle }]} numberOfLines={1}>
                    Teacher: {subject.teacherName || '—'}
                  </Text>
                  <Text style={[styles.subjectCategory, { color: textSecondaryStyle }]}>
                    {subject.category} • {subject.requiredPercentage}% Required
                  </Text>
                </View>
              </TouchableOpacity>

              {/* Right Side: Edit / Delete buttons */}
              <View style={styles.cardActions}>
                <TouchableOpacity
                  style={[styles.actionBtn, styles.editBtn]}
                  onPress={() => handleOpenEditModal(subject)}
                  activeOpacity={0.7}
                >
                  <Ionicons name="pencil" size={15} color={COLORS.white} />
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.actionBtn, styles.deleteBtn]}
                  onPress={() => handleDeleteSubject(subject.id, subject.name)}
                  activeOpacity={0.7}
                >
                  <Ionicons name="trash-outline" size={15} color={COLORS.error} />
                </TouchableOpacity>
              </View>
            </View>
          ))
        )}
      </ScrollView>

      {/* Floating Action Button */}
      <TouchableOpacity
        style={styles.fab}
        onPress={handleOpenAddModal}
        activeOpacity={0.8}
      >
        <Ionicons name="add" size={28} color={COLORS.white} />
      </TouchableOpacity>

      {/* Add / Edit Subject Modal */}
      <Modal visible={modalVisible} transparent animationType="slide" onRequestClose={() => setModalVisible(false)}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, { backgroundColor: cardStyle, borderColor: borderStyle }]}>
            <Text style={[styles.modalTitle, { color: textPrimaryStyle }]}>
              {editingSubjectId ? 'Edit Subject Details' : 'Add New Subject'}
            </Text>
            
            {/* Subject Name Input */}
            <Text style={[styles.inputLabel, { color: textSecondaryStyle }]}>Subject Name *</Text>
            <TextInput
              style={[styles.textInput, { color: textPrimaryStyle, borderColor: borderStyle, backgroundColor: bgStyle }]}
              value={newSubjectName}
              onChangeText={setNewSubjectName}
              placeholder="e.g. Machine Learning"
              placeholderTextColor={textSecondaryStyle}
            />

            {/* Teacher Name Input */}
            <Text style={[styles.inputLabel, { color: textSecondaryStyle }]}>Teacher Name</Text>
            <TextInput
              style={[styles.textInput, { color: textPrimaryStyle, borderColor: borderStyle, backgroundColor: bgStyle }]}
              value={newTeacherName}
              onChangeText={setNewTeacherName}
              placeholder="e.g. Prof. Amit Sharma"
              placeholderTextColor={textSecondaryStyle}
            />

            {/* Modal actions */}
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
                onPress={handleSaveSubject}
                activeOpacity={0.7}
              >
                <Text style={styles.btnSaveText}>
                  {editingSubjectId ? 'Update' : 'Add'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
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
  scrollContent: {
    padding: SPACING.md,
    paddingBottom: 100,
  },
  emptyCard: {
    borderRadius: SIZES.radiusMd,
    borderWidth: 1,
    padding: SPACING.xl,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: SPACING.xl,
  },
  emptyText: {
    fontSize: 15,
    fontWeight: 'bold',
    marginTop: SPACING.sm,
  },
  emptySubText: {
    fontSize: 12,
    marginTop: 4,
    textAlign: 'center',
  },
  cardWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: SPACING.md,
    borderRadius: SIZES.radiusMd,
    borderWidth: 1,
    marginBottom: SPACING.md,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.02,
    shadowRadius: 4,
    elevation: 1,
  },
  cardClickable: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    paddingRight: SPACING.xs,
  },
  iconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: SPACING.md,
  },
  cardInfo: {
    flex: 1,
  },
  subjectName: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  teacherNameText: {
    fontSize: 12,
    marginTop: 1,
    fontWeight: '500',
  },
  subjectCategory: {
    fontSize: 11,
    marginTop: 3,
  },
  cardActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  actionBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 6,
  },
  editBtn: {
    backgroundColor: COLORS.primary,
  },
  deleteBtn: {
    backgroundColor: '#FEE2E2',
    borderWidth: 1,
    borderColor: '#FCA5A5',
  },
  fab: {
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
    marginTop: 8,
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
    marginTop: SPACING.md,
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
});
