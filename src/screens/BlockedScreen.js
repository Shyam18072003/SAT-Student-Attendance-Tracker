import React from 'react';
import { StyleSheet, Text, View, TouchableOpacity, SafeAreaView, StatusBar, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { COLORS, SPACING, SIZES } from '../theme/theme';

export default function BlockedScreen() {
  const { logout } = useAuth();

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#0F172A" />
      
      <View style={styles.content}>
        {/* Animated-like Warning Icon Container with glowing effect */}
        <View style={styles.iconWrapper}>
          <View style={styles.glowBg} />
          <View style={styles.iconContainer}>
            <Ionicons name="ban-outline" size={64} color="#EF4444" />
          </View>
        </View>

        {/* Warning Messages */}
        <Text style={styles.title}>Access Denied</Text>
        
        <View style={styles.messageCard}>
          <Text style={styles.messageText}>
            Your account has been suspended by the Admin.
          </Text>
          <Text style={styles.subMessageText}>
            If you believe this is a mistake or would like to request reactivation, please contact the institution administrator or support services.
          </Text>
        </View>

        {/* Information badge */}
        <View style={styles.infoBadge}>
          <Ionicons name="information-circle-outline" size={16} color="#94A3B8" />
          <Text style={styles.infoBadgeText}>Status: Suspended (Role: Student)</Text>
        </View>
      </View>

      {/* Footer sign out button */}
      <View style={styles.footer}>
        <TouchableOpacity 
          style={styles.logoutButton} 
          onPress={logout}
          activeOpacity={0.8}
        >
          <Ionicons name="log-out-outline" size={20} color="#F8FAFC" style={styles.logoutIcon} />
          <Text style={styles.logoutText}>Sign Out & Switch Account</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0F172A', // Slate 900
    justifyContent: 'space-between',
    paddingTop: Platform.OS === 'android' ? 40 : 0,
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: SPACING.xl,
  },
  iconWrapper: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.xl,
  },
  glowBg: {
    position: 'absolute',
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: 'rgba(239, 68, 68, 0.15)',
    filter: Platform.OS === 'web' ? 'blur(20px)' : undefined, // Safe CSS Blur fallback for Web
  },
  iconContainer: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: '#1E293B', // Slate 800
    borderWidth: 2,
    borderColor: 'rgba(239, 68, 68, 0.4)',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#EF4444',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.2,
    shadowRadius: 16,
    elevation: 8,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#F8FAFC', // Slate 50
    marginBottom: SPACING.md,
    textAlign: 'center',
    letterSpacing: 0.5,
  },
  messageCard: {
    width: '100%',
    backgroundColor: '#1E293B', // Slate 800
    borderRadius: SIZES.radiusLg,
    borderWidth: 1,
    borderColor: '#334155', // Slate 700
    padding: SPACING.lg,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.15,
    shadowRadius: 20,
    elevation: 5,
  },
  messageText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#F8FAFC',
    textAlign: 'center',
    marginBottom: SPACING.sm,
    lineHeight: 22,
  },
  subMessageText: {
    fontSize: 13,
    color: '#94A3B8', // Slate 400
    textAlign: 'center',
    lineHeight: 18,
  },
  infoBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(51, 65, 85, 0.5)',
    paddingVertical: SPACING.xs + 2,
    paddingHorizontal: SPACING.md,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#334155',
    marginTop: SPACING.lg,
  },
  infoBadgeText: {
    color: '#94A3B8',
    fontSize: 11,
    fontWeight: '600',
    marginLeft: 6,
  },
  footer: {
    padding: SPACING.xl,
    alignItems: 'center',
  },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#374151', // Dark gray
    paddingVertical: 14,
    paddingHorizontal: SPACING.xl,
    borderRadius: 30,
    width: '100%',
    maxWidth: 280,
    borderWidth: 1,
    borderColor: '#4B5563',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
    elevation: 3,
  },
  logoutIcon: {
    marginRight: SPACING.sm,
  },
  logoutText: {
    color: '#F8FAFC',
    fontWeight: 'bold',
    fontSize: 14,
  },
});
