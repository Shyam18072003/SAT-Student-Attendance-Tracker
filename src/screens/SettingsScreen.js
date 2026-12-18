import React, { useContext } from 'react';
import { StyleSheet, Text, View, Switch, TouchableOpacity, SafeAreaView, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AppContext } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import { COLORS, SPACING, SIZES } from '../theme/theme';

export default function SettingsScreen({ navigation }) {
  const { isDarkMode, toggleDarkMode } = useContext(AppContext);
  const { isSimulationMode, isBlocked, setSimulatedBlockStatus } = useAuth();

  // Dynamic colors based on isDarkMode state
  const bgStyle = isDarkMode ? '#0F172A' : COLORS.background;
  const cardStyle = isDarkMode ? '#1E293B' : COLORS.cardBg;
  const textPrimaryStyle = isDarkMode ? '#F8FAFC' : COLORS.textPrimary;
  const textSecondaryStyle = isDarkMode ? '#94A3B8' : COLORS.textSecondary;
  const borderStyle = isDarkMode ? '#334155' : COLORS.divider;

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
        <Text style={[styles.headerTitle, { color: textPrimaryStyle }]}>Settings</Text>
        <View style={{ width: 40 }} />
      </View>

      <View style={styles.container}>
        {/* Dark Mode toggle row */}
        <View style={[styles.rowCard, { backgroundColor: cardStyle, borderColor: borderStyle }]}>
          <View style={styles.rowLeft}>
            <View style={[styles.iconContainer, { backgroundColor: isDarkMode ? '#334155' : '#EFF6FF' }]}>
              <Ionicons name="moon-outline" size={22} color={isDarkMode ? '#3B82F6' : COLORS.primary} />
            </View>
            <Text style={[styles.rowText, { color: textPrimaryStyle }]}>Dark Mode</Text>
          </View>
          <Switch
            value={isDarkMode}
            onValueChange={toggleDarkMode}
            trackColor={{ false: COLORS.divider, true: '#3B82F6' }}
            thumbColor={isDarkMode ? '#F8FAFC' : '#F3F4F6'}
          />
        </View>

        {/* Reminder Control row */}
        <TouchableOpacity
          style={[styles.rowCard, { backgroundColor: cardStyle, borderColor: borderStyle }]}
          onPress={() => navigation.navigate('ReminderControl')}
          activeOpacity={0.7}
        >
          <View style={styles.rowLeft}>
            <View style={[styles.iconContainer, { backgroundColor: isDarkMode ? '#334155' : '#F5F3FF' }]}>
              <Ionicons name="notifications-outline" size={22} color={isDarkMode ? '#8B5CF6' : '#8B5CF6'} />
            </View>
            <View>
              <Text style={[styles.rowText, { color: textPrimaryStyle }]}>Notification & Reminders</Text>
              <Text style={[styles.subRowText, { color: textSecondaryStyle }]}>Configure daily 6:00 AM routines</Text>
            </View>
          </View>
          <Ionicons name="chevron-forward" size={20} color={textSecondaryStyle} />
        </TouchableOpacity>

        {/* Simulated Account Block Developer row */}
        {isSimulationMode && (
          <View style={[styles.rowCard, { backgroundColor: cardStyle, borderColor: borderStyle, marginTop: SPACING.md }]}>
            <View style={styles.rowLeft}>
              <View style={[styles.iconContainer, { backgroundColor: isDarkMode ? 'rgba(239, 68, 68, 0.15)' : '#FEF2F2' }]}>
                <Ionicons name="ban-outline" size={22} color="#EF4444" />
              </View>
              <View>
                <Text style={[styles.rowText, { color: textPrimaryStyle }]}>Simulate Admin Block</Text>
                <Text style={[styles.subRowText, { color: textSecondaryStyle }]}>Test real-time suspension screen</Text>
              </View>
            </View>
            <Switch
              value={isBlocked}
              onValueChange={(val) => setSimulatedBlockStatus(val)}
              trackColor={{ false: COLORS.divider, true: '#EF4444' }}
              thumbColor={isBlocked ? '#EF4444' : '#F3F4F6'}
            />
          </View>
        )}
      </View>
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
  container: {
    padding: SPACING.md,
  },
  rowCard: {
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
  rowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconContainer: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: SPACING.md,
  },
  rowText: {
    fontSize: 15,
    fontWeight: 'bold',
  },
  subRowText: {
    fontSize: 11,
    marginTop: 2,
  },
});
