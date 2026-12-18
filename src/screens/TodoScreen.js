import React, { useContext, useRef } from 'react';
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
  Animated,
  PanResponder,
  Dimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AppContext } from '../context/AppContext';
import { COLORS, SPACING, SIZES } from '../theme/theme';

const { width } = Dimensions.get('window');
const SWIPE_THRESHOLD = width * 0.35;

// High-fidelity Swipeable Task Card Component using PanResponder
function SwipeableTaskCard({ item, isDarkMode, borderStyle, cardStyle, textPrimaryStyle, textSecondaryStyle, onToggle, onDelete }) {
  const translateX = useRef(new Animated.Value(0)).current;
  const opacity = useRef(new Animated.Value(1)).current;

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: (evt, gestureState) => {
        // Only respond to horizontal gestures
        return Math.abs(gestureState.dx) > 5 && Math.abs(gestureState.dy) < 10;
      },
      onPanResponderMove: (evt, gestureState) => {
        translateX.setValue(gestureState.dx);
      },
      onPanResponderRelease: (evt, gestureState) => {
        if (Math.abs(gestureState.dx) > SWIPE_THRESHOLD) {
          // Swipe complete: Animate off-screen, then delete
          const direction = gestureState.dx > 0 ? 1 : -1;
          Animated.parallel([
            Animated.timing(translateX, {
              toValue: direction * width,
              duration: 200,
              useNativeDriver: false,
            }),
            Animated.timing(opacity, {
              toValue: 0,
              duration: 200,
              useNativeDriver: false,
            })
          ]).start(() => {
            onDelete(item.id);
          });
        } else {
          // Snap back to center
          Animated.spring(translateX, {
            toValue: 0,
            friction: 5,
            useNativeDriver: false,
          }).start();
        }
      },
    })
  ).current;

  const cardBgColor = isDarkMode ? '#1E293B' : COLORS.cardBg;
  const planTextColor = item.completed 
    ? (isDarkMode ? '#64748B' : '#9CA3AF') 
    : textPrimaryStyle;

  return (
    <View style={styles.cardContainer}>
      {/* Background Red Delete Indicator */}
      <View style={styles.swipeBackground}>
        <Ionicons name="trash" size={24} color={COLORS.white} style={styles.swipeIconLeft} />
        <Ionicons name="trash" size={24} color={COLORS.white} style={styles.swipeIconRight} />
      </View>

      {/* Foreground Task Card */}
      <Animated.View
        style={[
          styles.taskCard,
          {
            transform: [{ translateX }],
            opacity,
            backgroundColor: cardBgColor,
            borderColor: borderStyle,
          },
        ]}
        {...panResponder.panHandlers}
      >
        <View style={styles.cardLeft}>
          <TouchableOpacity
            style={[
              styles.checkbox,
              { borderColor: borderStyle },
              item.completed && styles.checkboxChecked,
            ]}
            onPress={() => onToggle(item.id)}
            activeOpacity={0.7}
          >
            {item.completed && <Ionicons name="checkmark" size={14} color={COLORS.white} />}
          </TouchableOpacity>

          <View style={styles.textContainer}>
            <Text
              style={[
                styles.planText,
                { color: planTextColor },
                item.completed && styles.textLineThrough,
              ]}
              numberOfLines={1}
            >
              {item.plan}
            </Text>
            {item.description ? (
              <Text
                style={[
                  styles.descText,
                  { color: textSecondaryStyle },
                  item.completed && styles.textLineThrough,
                ]}
                numberOfLines={2}
              >
                {item.description}
              </Text>
            ) : null}

            {/* Badges for Date and Time */}
            <View style={styles.badgeRow}>
              <View style={[styles.badge, { backgroundColor: isDarkMode ? '#334155' : '#F3F4F6' }]}>
                <Ionicons name="calendar-outline" size={12} color={COLORS.primary} style={{ marginRight: 4 }} />
                <Text style={[styles.badgeText, { color: textSecondaryStyle }]}>{item.date}</Text>
              </View>
              <View style={[styles.badge, { backgroundColor: isDarkMode ? '#334155' : '#F3F4F6' }]}>
                <Ionicons name="time-outline" size={12} color="#10B981" style={{ marginRight: 4 }} />
                <Text style={[styles.badgeText, { color: textSecondaryStyle }]}>{item.time}</Text>
              </View>
            </View>
          </View>
        </View>

        {/* Fallback Action Button for web or quick deletion */}
        <TouchableOpacity 
          style={styles.cardDeleteBtn} 
          onPress={() => {
            Alert.alert(
              'Delete Task',
              'Are you sure you want to delete this task?',
              [
                { text: 'Cancel', style: 'cancel' },
                { text: 'Delete', style: 'destructive', onPress: () => onDelete(item.id) }
              ]
            );
          }}
          activeOpacity={0.7}
        >
          <Ionicons name="trash-outline" size={18} color="#EF4444" />
        </TouchableOpacity>
      </Animated.View>
    </View>
  );
}

export default function ToDoScreen({ navigation }) {
  const { isDarkMode, tasks, deleteTask, toggleTaskCompleted, setIsMenuOpen } = useContext(AppContext);

  // Dynamic Theme Colors
  const bgStyle = isDarkMode ? '#0F172A' : COLORS.background;
  const cardStyle = isDarkMode ? '#1E293B' : COLORS.cardBg;
  const textPrimaryStyle = isDarkMode ? '#F8FAFC' : COLORS.textPrimary;
  const textSecondaryStyle = isDarkMode ? '#94A3B8' : COLORS.textSecondary;
  const borderStyle = isDarkMode ? '#334155' : COLORS.divider;

  const handleDeleteTask = (id) => {
    deleteTask(id);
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
          <Ionicons name="grid-outline" size={20} color={textPrimaryStyle} />
        </TouchableOpacity>
        
        <Text style={[styles.headerTitle, { color: textPrimaryStyle }]}>My Tasks</Text>
        
        <TouchableOpacity
          style={[styles.headerButton, { backgroundColor: isDarkMode ? '#334155' : COLORS.cardBg, borderColor: borderStyle }]}
          onPress={() => navigation.navigate('AddTask')}
          activeOpacity={0.7}
        >
          <Ionicons name="add" size={24} color={textPrimaryStyle} />
        </TouchableOpacity>
      </View>

      {/* Banner Hint */}
      {tasks.length > 0 && (
        <View style={[styles.hintBanner, { backgroundColor: isDarkMode ? '#1E293B' : '#EFF6FF', borderColor: borderStyle }]}>
          <Ionicons name="information-circle-outline" size={16} color={COLORS.primary} style={{ marginRight: 6 }} />
          <Text style={[styles.hintText, { color: isDarkMode ? '#94A3B8' : '#2563EB' }]}>
            Swipe left or right on any task card to delete it
          </Text>
        </View>
      )}

      {/* Main Task List */}
      {tasks.length === 0 ? (
        // Empty State UI
        <View style={styles.emptyContainer}>
          <View style={styles.emptyIconContainer}>
            <View style={styles.clipboardGraphic}>
              <Ionicons name="clipboard-outline" size={64} color={COLORS.primary} />
              <View style={styles.pencilOverlay}>
                <Ionicons name="pencil" size={24} color="#10B981" />
              </View>
            </View>
          </View>
          <Text style={[styles.emptySubtitle, { color: textSecondaryStyle }]}>
            Plan your work, And work your plan!
          </Text>
          <TouchableOpacity
            style={styles.getStartedBtn}
            onPress={() => navigation.navigate('AddTask')}
            activeOpacity={0.8}
          >
            <Text style={styles.getStartedText}>Get started</Text>
          </TouchableOpacity>
        </View>
      ) : (
        // Populated List State UI
        <FlatList
          data={tasks}
          renderItem={({ item }) => (
            <SwipeableTaskCard
              item={item}
              isDarkMode={isDarkMode}
              borderStyle={borderStyle}
              cardStyle={cardStyle}
              textPrimaryStyle={textPrimaryStyle}
              textSecondaryStyle={textSecondaryStyle}
              onToggle={toggleTaskCompleted}
              onDelete={handleDeleteTask}
            />
          )}
          keyExtractor={(item) => item.id}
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
  hintBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    margin: SPACING.md,
    marginBottom: 0,
    padding: SPACING.sm,
    borderRadius: 8,
    borderWidth: 1,
  },
  hintText: {
    fontSize: 12,
    fontWeight: '500',
  },
  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: SPACING.xl,
  },
  emptyIconContainer: {
    marginBottom: SPACING.xl,
  },
  clipboardGraphic: {
    width: 100,
    height: 100,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#EFF6FF',
    borderRadius: 50,
  },
  pencilOverlay: {
    position: 'absolute',
    bottom: 12,
    right: 12,
    backgroundColor: '#E0F2FE',
    padding: 6,
    borderRadius: 15,
    borderWidth: 1.5,
    borderColor: COLORS.white,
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
  // Swipeable task card styles
  listContent: {
    padding: SPACING.md,
    paddingBottom: 100,
  },
  cardContainer: {
    marginBottom: SPACING.md,
    borderRadius: SIZES.radiusMd,
    overflow: 'hidden',
  },
  swipeBackground: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#EF4444',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 24,
    borderRadius: SIZES.radiusMd,
  },
  swipeIconLeft: {
    alignSelf: 'center',
  },
  swipeIconRight: {
    alignSelf: 'center',
  },
  taskCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: SPACING.md,
    borderRadius: SIZES.radiusMd,
    borderWidth: 1,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.03,
    shadowRadius: 4,
  },
  cardLeft: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    flex: 1,
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: SPACING.md,
    marginTop: 2,
  },
  checkboxChecked: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  textContainer: {
    flex: 1,
    paddingRight: SPACING.sm,
  },
  planText: {
    fontSize: 15,
    fontWeight: 'bold',
    lineHeight: 20,
  },
  descText: {
    fontSize: 12,
    marginTop: 2,
    lineHeight: 16,
  },
  textLineThrough: {
    textDecorationLine: 'line-through',
  },
  badgeRow: {
    flexDirection: 'row',
    marginTop: 8,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 3,
    paddingHorizontal: 8,
    borderRadius: 6,
    marginRight: SPACING.sm,
  },
  badgeText: {
    fontSize: 10,
    fontWeight: '600',
  },
  cardDeleteBtn: {
    padding: 6,
  },
});
