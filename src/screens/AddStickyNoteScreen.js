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
  SafeAreaView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AppContext } from '../context/AppContext';
import { COLORS, SPACING, SIZES } from '../theme/theme';

export default function AddStickyNoteScreen({ navigation }) {
  const { isDarkMode, addStickyNote } = useContext(AppContext);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');

  // Dynamic Theme Colors
  const bgStyle = isDarkMode ? '#0F172A' : COLORS.background;
  const cardStyle = isDarkMode ? '#1E293B' : COLORS.cardBg;
  const textPrimaryStyle = isDarkMode ? '#F8FAFC' : COLORS.textPrimary;
  const textSecondaryStyle = isDarkMode ? '#94A3B8' : COLORS.textSecondary;
  const borderStyle = isDarkMode ? '#334155' : COLORS.divider;

  const handleAddNote = async () => {
    if (!title.trim() || !description.trim()) {
      Alert.alert('Validation Error', 'Both Title and Description are required.');
      return;
    }

    try {
      await addStickyNote(title.trim(), description.trim());
      navigation.goBack();
    } catch (error) {
      Alert.alert('Error', 'Failed to save sticky note.');
    }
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
        <Text style={[styles.headerTitle, { color: textPrimaryStyle }]}>Add Sticky Note</Text>
        <View style={{ width: 40 }} />
      </View>

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardView}
      >
        <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
          {/* Title Section */}
          <View style={styles.inputGroup}>
            <Text style={[styles.inputLabel, { color: textSecondaryStyle }]}>Enter title</Text>
            <View style={[styles.inputWrapper, { borderColor: borderStyle, backgroundColor: cardStyle }]}>
              <Ionicons name="text" size={20} color={textSecondaryStyle} style={styles.inputIcon} />
              <TextInput
                style={[styles.textInput, { color: textPrimaryStyle }]}
                value={title}
                onChangeText={setTitle}
                placeholder="Title"
                placeholderTextColor={textSecondaryStyle}
              />
            </View>
          </View>

          {/* Description Section */}
          <View style={styles.inputGroup}>
            <Text style={[styles.inputLabel, { color: textSecondaryStyle }]}>Enter description</Text>
            <View style={[styles.inputWrapper, styles.multilineWrapper, { borderColor: borderStyle, backgroundColor: cardStyle }]}>
              <Ionicons name="bookmark-outline" size={20} color={textSecondaryStyle} style={[styles.inputIcon, styles.multilineIcon]} />
              <TextInput
                style={[styles.textInput, styles.multilineInput, { color: textPrimaryStyle }]}
                value={description}
                onChangeText={setDescription}
                placeholder="Description"
                placeholderTextColor={textSecondaryStyle}
                multiline
                numberOfLines={10}
                textAlignVertical="top"
              />
            </View>
          </View>
        </ScrollView>

        {/* Large Add Button at the bottom */}
        <View style={[styles.bottomContainer, { borderTopColor: borderStyle, backgroundColor: bgStyle }]}>
          <TouchableOpacity
            style={styles.addBtn}
            onPress={handleAddNote}
            activeOpacity={0.8}
          >
            <Ionicons name="list-outline" size={20} color={COLORS.white} style={{ marginRight: 8 }} />
            <Text style={styles.addBtnText}>Add</Text>
          </TouchableOpacity>
        </View>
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
    paddingBottom: 120, // Space for bottom button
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
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.01,
    shadowRadius: 4,
    elevation: 1,
  },
  multilineWrapper: {
    height: 220,
    alignItems: 'flex-start',
    paddingVertical: SPACING.md,
  },
  inputIcon: {
    marginRight: SPACING.md,
  },
  multilineIcon: {
    marginTop: 2,
  },
  textInput: {
    flex: 1,
    fontSize: 15,
    height: '100%',
  },
  multilineInput: {
    height: '100%',
    textAlignVertical: 'top',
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
    flexDirection: 'row',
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
});
