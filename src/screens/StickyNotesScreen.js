import React, { useContext } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  ScrollView,
  FlatList,
  Alert,
  Platform,
  SafeAreaView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AppContext } from '../context/AppContext';
import { COLORS, SPACING, SIZES } from '../theme/theme';

export default function StickyNotesScreen({ navigation }) {
  const { isDarkMode, stickyNotes, deleteStickyNote, setIsMenuOpen } = useContext(AppContext);

  // Dynamic Theme Colors
  const bgStyle = isDarkMode ? '#0F172A' : COLORS.background;
  const cardStyle = isDarkMode ? '#1E293B' : COLORS.cardBg;
  const textPrimaryStyle = isDarkMode ? '#F8FAFC' : COLORS.textPrimary;
  const textSecondaryStyle = isDarkMode ? '#94A3B8' : COLORS.textSecondary;
  const borderStyle = isDarkMode ? '#334155' : COLORS.divider;

  const handleDeleteNote = (id) => {
    const title = "Delete Note";
    const message = "Are you sure you want to delete this sticky note?";

    if (Platform.OS === 'web') {
      const confirmDelete = window.confirm(`${title}\n\n${message}`);
      if (confirmDelete) {
        deleteStickyNote(id);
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
            onPress: () => deleteStickyNote(id),
          },
        ]
      );
    }
  };

  const renderNoteItem = ({ item }) => {
    // Determine card background color (if dark mode is on, darken the colors slightly for readability)
    const cardBgColor = isDarkMode ? '#1E293B' : item.color;
    const noteTextColor = isDarkMode ? '#F8FAFC' : '#1F2937';
    const noteDescColor = isDarkMode ? '#94A3B8' : '#4B5563';

    return (
      <View style={[styles.noteCard, { backgroundColor: cardBgColor, borderColor: isDarkMode ? borderStyle : 'rgba(0,0,0,0.05)' }]}>
        <View style={styles.noteHeader}>
          <Text style={[styles.noteTitle, { color: noteTextColor }]} numberOfLines={2}>
            {item.title}
          </Text>
          <TouchableOpacity onPress={() => handleDeleteNote(item.id)} activeOpacity={0.7}>
            <Ionicons name="trash-outline" size={16} color={isDarkMode ? COLORS.error : '#EF4444'} />
          </TouchableOpacity>
        </View>
        <Text style={[styles.noteDesc, { color: noteDescColor }]} numberOfLines={6}>
          {item.description}
        </Text>
        <Text style={[styles.noteDate, { color: textSecondaryStyle }]}>{item.date}</Text>
      </View>
    );
  };

  return (
    <SafeAreaView style={[styles.safeContainer, { backgroundColor: bgStyle }]}>
      {/* Custom Tab Header */}
      <View style={[styles.headerContainer, { backgroundColor: cardStyle, borderBottomColor: borderStyle }]}>
        <TouchableOpacity
          style={[styles.headerButton, { backgroundColor: isDarkMode ? '#334155' : COLORS.cardBg, borderColor: borderStyle }]}
          onPress={() => setIsMenuOpen(true)}
          activeOpacity={0.7}
        >
          <Ionicons name="menu" size={24} color={textPrimaryStyle} />
        </TouchableOpacity>
        
        <Text style={[styles.headerTitle, { color: textPrimaryStyle }]}>Sticky Notes</Text>
        
        <TouchableOpacity
          style={[styles.headerButton, { backgroundColor: isDarkMode ? '#334155' : COLORS.cardBg, borderColor: borderStyle }]}
          onPress={() => navigation.navigate('AddStickyNote')}
          activeOpacity={0.7}
        >
          <Ionicons name="add" size={24} color={textPrimaryStyle} />
        </TouchableOpacity>
      </View>

      {/* Main Content Area */}
      {stickyNotes.length === 0 ? (
        // Empty State UI
        <View style={styles.emptyContainer}>
          {/* Overlapping Sticky Notes Premium Graphics */}
          <View style={styles.graphicsContainer}>
            <View style={[styles.stickNoteGraphic, { backgroundColor: '#FBCFE8', transform: [{ rotate: '-12deg' }] }]} />
            <View style={[styles.stickNoteGraphic, { backgroundColor: '#BBF7D0', transform: [{ rotate: '8deg' }] }]} />
            <View style={[styles.stickNoteGraphic, { backgroundColor: '#FEF08A', transform: [{ rotate: '-2deg' }] }]}>
              <Ionicons name="create-outline" size={32} color="#D97706" />
            </View>
          </View>

          <Text style={[styles.emptySubtitle, { color: textSecondaryStyle }]}>
            Capture your thoughts before they fly away!
          </Text>

          <TouchableOpacity
            style={styles.getStartedBtn}
            onPress={() => navigation.navigate('AddStickyNote')}
            activeOpacity={0.8}
          >
            <Text style={styles.getStartedText}>Get started</Text>
          </TouchableOpacity>
        </View>
      ) : (
        // Populated Grid State UI
        <FlatList
          data={stickyNotes}
          renderItem={renderNoteItem}
          keyExtractor={(item) => item.id}
          numColumns={2}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeContainer: {
    flex: 1,
    paddingTop: Platform.OS === 'android' ? 30 : 0,
  },
  headerContainer: {
    height: 56,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.md,
    borderBottomWidth: 1,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
  },
  headerButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
    borderWidth: 1,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: SPACING.xl,
  },
  graphicsContainer: {
    width: 140,
    height: 140,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: SPACING.xl,
  },
  stickNoteGraphic: {
    position: 'absolute',
    width: 76,
    height: 76,
    borderRadius: SIZES.radiusSm,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptySubtitle: {
    fontSize: 15,
    fontWeight: '500',
    textAlign: 'center',
    marginBottom: SPACING.xl,
    lineHeight: 22,
  },
  getStartedBtn: {
    backgroundColor: COLORS.primary,
    paddingVertical: 12,
    paddingHorizontal: 36,
    borderRadius: 25,
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
  getStartedText: {
    color: COLORS.white,
    fontWeight: 'bold',
    fontSize: 15,
  },
  // Grid layout styles
  listContent: {
    padding: SPACING.sm,
    paddingBottom: 100, // Safe padding for bottom navigation
  },
  noteCard: {
    flex: 1,
    margin: SPACING.xs,
    padding: SPACING.md,
    borderRadius: 12,
    minHeight: 140,
    borderWidth: 1,
    justifyContent: 'space-between',
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
  },
  noteHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 6,
  },
  noteTitle: {
    fontSize: 15,
    fontWeight: 'bold',
    flex: 1,
    marginRight: 6,
    lineHeight: 18,
  },
  noteDesc: {
    fontSize: 12,
    lineHeight: 16,
    flex: 1,
    marginBottom: SPACING.sm,
  },
  noteDate: {
    fontSize: 9,
    fontStyle: 'italic',
    textAlign: 'right',
  },
});
