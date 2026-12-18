import React, { useState, useContext } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Modal,
  Alert,
  Linking,
  Platform,
  SafeAreaView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AppContext } from '../context/AppContext';
import { COLORS, SPACING, SIZES } from '../theme/theme';

export default function TeacherContactsScreen({ navigation }) {
  const {
    isDarkMode,
    teacherContacts,
    addTeacherContact,
    updateTeacherContact,
    deleteTeacherContact,
  } = useContext(AppContext);

  // Modal & Edit States
  const [modalVisible, setModalVisible] = useState(false);
  const [selectedTeacherId, setSelectedTeacherId] = useState(null);
  const [name, setName] = useState('');
  const [position, setPosition] = useState('');
  const [phone, setPhone] = useState('');

  // Dynamic Theme Colors
  const bgStyle = isDarkMode ? '#0F172A' : COLORS.background;
  const cardStyle = isDarkMode ? '#1E293B' : COLORS.cardBg;
  const textPrimaryStyle = isDarkMode ? '#F8FAFC' : COLORS.textPrimary;
  const textSecondaryStyle = isDarkMode ? '#94A3B8' : COLORS.textSecondary;
  const borderStyle = isDarkMode ? '#334155' : COLORS.divider;

  const handleCall = (phoneNumber) => {
    if (!phoneNumber) {
      Alert.alert('Error', 'No phone number provided for this contact.');
      return;
    }
    const cleanNumber = phoneNumber.replace(/\s+/g, '');
    const url = `tel:${cleanNumber}`;

    Linking.canOpenURL(url)
      .then((supported) => {
        if (!supported) {
          Alert.alert('Not Supported', 'Direct dial call action is not supported on this device.');
        } else {
          return Linking.openURL(url);
        }
      })
      .catch((err) => {
        console.error('An error occurred opening phone dialer:', err);
        Alert.alert('Error', 'Could not open native phone dialer.');
      });
  };

  const handleOpenAddModal = () => {
    setSelectedTeacherId(null);
    setName('');
    setPosition('');
    setPhone('');
    setModalVisible(true);
  };

  const handleOpenEditModal = (teacher) => {
    setSelectedTeacherId(teacher.id);
    setName(teacher.name);
    setPosition(teacher.position || '');
    setPhone(teacher.phone);
    setModalVisible(true);
  };

  const handleSaveContact = async () => {
    if (!name.trim() || !phone.trim()) {
      Alert.alert('Validation Error', 'Teacher Name and Contact Number are required.');
      return;
    }

    try {
      if (selectedTeacherId) {
        // Edit contact mode
        await updateTeacherContact(selectedTeacherId, name.trim(), position.trim(), phone.trim());
        Alert.alert('Success', 'Contact updated successfully.');
      } else {
        // Add new contact mode
        await addTeacherContact(name.trim(), position.trim(), phone.trim());
        Alert.alert('Success', 'Contact added successfully.');
      }
      setName('');
      setPosition('');
      setPhone('');
      setSelectedTeacherId(null);
      setModalVisible(false);
    } catch (e) {
      Alert.alert('Error', 'Failed to save contact.');
    }
  };

  // Corrected Delete Handler to use targetId with React Native Alert and Web Confirm Fallbacks
  const handleDeleteContact = (targetId) => {
    const title = "Delete Contact";
    const message = "Are you sure you want to delete this teacher's contact?";

    if (Platform.OS === 'web') {
      const confirmDelete = window.confirm(`${title}\n\n${message}`);
      if (confirmDelete) {
        deleteTeacherContact(targetId);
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
              try {
                await deleteTeacherContact(targetId);
              } catch (e) {
                Alert.alert('Error', 'Failed to delete contact.');
              }
            },
          },
        ]
      );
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

        <Text style={[styles.headerTitle, { color: textPrimaryStyle }]}>Teacher Contacts</Text>

        <TouchableOpacity
          style={[styles.headerBtn, { backgroundColor: isDarkMode ? '#334155' : '#EFF6FF' }]}
          onPress={handleOpenAddModal}
          activeOpacity={0.7}
        >
          <Ionicons name="add" size={24} color={textPrimaryStyle} />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {teacherContacts.length === 0 ? (
          <View style={[styles.emptyCard, { backgroundColor: cardStyle, borderColor: borderStyle }]}>
            <Ionicons name="people-outline" size={48} color={textSecondaryStyle} />
            <Text style={[styles.emptyText, { color: textSecondaryStyle }]}>No contacts added yet.</Text>
            <Text style={[styles.emptySubText, { color: textSecondaryStyle }]}>Click the '+' icon in the top header to add one!</Text>
          </View>
        ) : (
          teacherContacts.map((teacher) => (
            <View key={teacher.id} style={[styles.contactCard, { backgroundColor: cardStyle, borderColor: borderStyle }]}>
              <View style={styles.cardLeft}>
                <Text style={[styles.nameText, { color: textPrimaryStyle }]}>{teacher.name}</Text>
                {teacher.position ? (
                  <Text style={[styles.positionText, { color: textSecondaryStyle }]}>{teacher.position}</Text>
                ) : null}
                <Text style={[styles.phoneText, { color: COLORS.primary }]}>{teacher.phone}</Text>
              </View>

              <View style={styles.cardRight}>
                {/* Direct Call Button */}
                <TouchableOpacity
                  style={[styles.actionBtn, styles.callBtn]}
                  onPress={() => handleCall(teacher.phone)}
                  activeOpacity={0.7}
                >
                  <Ionicons name="call" size={16} color={COLORS.white} />
                </TouchableOpacity>

                {/* Edit Button */}
                <TouchableOpacity
                  style={[styles.actionBtn, styles.editBtn]}
                  onPress={() => handleOpenEditModal(teacher)}
                  activeOpacity={0.7}
                >
                  <Ionicons name="pencil" size={16} color={COLORS.white} />
                </TouchableOpacity>

                {/* Delete Button */}
                <TouchableOpacity
                  style={[styles.actionBtn, styles.deleteBtn]}
                  onPress={() => handleDeleteContact(teacher.id)}
                  activeOpacity={0.7}
                >
                  <Ionicons name="trash-outline" size={16} color={COLORS.error} />
                </TouchableOpacity>
              </View>
            </View>
          ))
        )}
      </ScrollView>

      {/* Floating Action Button (FAB) as alternative access */}
      <TouchableOpacity
        style={styles.fabBtn}
        onPress={handleOpenAddModal}
        activeOpacity={0.8}
      >
        <Ionicons name="add" size={28} color={COLORS.white} />
      </TouchableOpacity>

      {/* Add/Edit Teacher Modal */}
      <Modal visible={modalVisible} transparent animationType="slide" onRequestClose={() => setModalVisible(false)}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, { backgroundColor: cardStyle, borderColor: borderStyle }]}>
            <Text style={[styles.modalTitle, { color: textPrimaryStyle }]}>
              {selectedTeacherId ? 'Edit Teacher Contact' : 'New Teacher Contact'}
            </Text>

            <Text style={[styles.inputLabel, { color: textSecondaryStyle }]}>Teacher Name *</Text>
            <TextInput
              style={[styles.textInput, { color: textPrimaryStyle, borderColor: borderStyle, backgroundColor: bgStyle }]}
              value={name}
              onChangeText={setName}
              placeholder="e.g. Er. Shyam Kumar Mishra"
              placeholderTextColor={textSecondaryStyle}
            />

            <Text style={[styles.inputLabel, { color: textSecondaryStyle }]}>Academic Position</Text>
            <TextInput
              style={[styles.textInput, { color: textPrimaryStyle, borderColor: borderStyle, backgroundColor: bgStyle }]}
              value={position}
              onChangeText={setPosition}
              placeholder="e.g. Data Scientist, AI & ML Engineer"
              placeholderTextColor={textSecondaryStyle}
            />

            <Text style={[styles.inputLabel, { color: textSecondaryStyle }]}>Contact Number *</Text>
            <TextInput
              style={[styles.textInput, { color: textPrimaryStyle, borderColor: borderStyle, backgroundColor: bgStyle }]}
              value={phone}
              onChangeText={setPhone}
              placeholder="e.g. +91 9661199744"
              placeholderTextColor={textSecondaryStyle}
              keyboardType="phone-pad"
            />

            {/* Actions */}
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
                onPress={handleSaveContact}
                activeOpacity={0.7}
              >
                <Text style={styles.btnSaveText}>
                  {selectedTeacherId ? 'Update' : 'Save'}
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
  scrollContent: {
    padding: SPACING.md,
    paddingBottom: 100, // Safe buffer for FAB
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
  contactCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: SIZES.radiusMd,
    borderWidth: 1,
    padding: SPACING.md,
    marginBottom: SPACING.md,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.02,
    shadowRadius: 4,
    elevation: 1,
  },
  cardLeft: {
    flex: 1,
    paddingRight: SPACING.md,
  },
  nameText: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  positionText: {
    fontSize: 12,
    marginTop: 2,
  },
  phoneText: {
    fontSize: 13,
    fontWeight: '600',
    marginTop: 6,
  },
  cardRight: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  actionBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 6,
  },
  callBtn: {
    backgroundColor: COLORS.success,
  },
  editBtn: {
    backgroundColor: COLORS.primary,
  },
  deleteBtn: {
    backgroundColor: '#FEE2E2',
    borderWidth: 1,
    borderColor: '#FCA5A5',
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
  // Modal styles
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
});
