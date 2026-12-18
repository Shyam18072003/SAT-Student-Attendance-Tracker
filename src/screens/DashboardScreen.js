import React from "react";
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TouchableOpacity,
  Alert,
  Share,
  Platform,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import {
  Settings,
  HelpCircle,
  Bug,
  MessageSquare,
  Share2,
  Star,
  Grid,
  ChevronRight,
  TrendingUp,
  BookOpen,
} from "lucide-react-native";
import { COLORS, SPACING, SIZES } from "../theme/theme";

export default function DashboardScreen({ navigation }) {
  const handleShare = async () => {
    try {
      await Share.share({
        message:
          "Manage your academic attendance, routine, and projects with AttendanceTracker Pro! Download now.",
      });
    } catch (error) {
      Alert.alert("Error", "Failed to share the app.");
    }
  };

  const handleRateUs = () => {
    Alert.alert(
      "Rate Us",
      "Thank you for loving AttendanceTracker Pro! App Store/Play Store rating flow will open here.",
    );
  };

  const handleMoreApps = () => {
    Alert.alert(
      "More Apps",
      "Check out our developer profile for more utility apps!",
    );
  };

  const handleMenuPress = (item) => {
    Alert.alert(item, `${item} feature is coming soon in the next update!`);
  };

  return (
    <SafeAreaView style={styles.container} edges={["top", "left", "right"]}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Header Block */}
        <View style={styles.header}>
          <View>
            <Text style={styles.title}>AttendanceTracker</Text>
            <Text style={styles.subtitle}>Welcome back, Student!</Text>
          </View>
          <LinearGradient
            colors={[COLORS.primary, COLORS.secondary]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.badge}
          >
            <Text style={styles.badgeText}>v1.0.0 Pro</Text>
          </LinearGradient>
        </View>

        {/* Dynamic Glassmorphic Stats Card */}
        <View style={styles.statsCardWrapper}>
          <LinearGradient
            colors={["rgba(255, 255, 255, 0.05)", "rgba(255, 255, 255, 0.02)"]}
            style={styles.statsCard}
          >
            <View style={styles.statsHeader}>
              <Text style={styles.statsTitle}>Overview Status</Text>
              <TrendingUp color={COLORS.accent} size={20} />
            </View>
            <View style={styles.statsGrid}>
              <View style={styles.statItem}>
                <Text style={styles.statValue}>85%</Text>
                <Text style={styles.statLabel}>Avg Attendance</Text>
              </View>
              <View style={styles.verticalDivider} />
              <View style={styles.statItem}>
                <Text style={styles.statValue}>4/5</Text>
                <Text style={styles.statLabel}>Tasks Done</Text>
              </View>
              <View style={styles.verticalDivider} />
              <View style={styles.statItem}>
                <Text style={styles.statValue}>3</Text>
                <Text style={styles.statLabel}>Active Projects</Text>
              </View>
            </View>
          </LinearGradient>
        </View>

        {/* Menu Cards (2x2 Grid) */}
        <Text style={styles.sectionTitle}>Quick Utilities</Text>
        <View style={styles.menuGrid}>
          {/* Card 1: Settings */}
          <TouchableOpacity
            style={styles.menuCard}
            onPress={() => handleMenuPress("Settings")}
            activeOpacity={0.7}
          >
            <View
              style={[
                styles.iconWrapper,
                { backgroundColor: "rgba(99, 102, 241, 0.15)" },
              ]}
            >
              <Settings color={COLORS.primary} size={24} />
            </View>
            <Text style={styles.menuCardTitle}>Settings</Text>
            <Text style={styles.menuCardDesc}>Preferences & info</Text>
          </TouchableOpacity>

          {/* Card 2: FAQs */}
          <TouchableOpacity
            style={styles.menuCard}
            onPress={() => handleMenuPress("FAQs")}
            activeOpacity={0.7}
          >
            <View
              style={[
                styles.iconWrapper,
                { backgroundColor: "rgba(139, 92, 246, 0.15)" },
              ]}
            >
              <HelpCircle color={COLORS.secondary} size={24} />
            </View>
            <Text style={styles.menuCardTitle}>FAQs</Text>
            <Text style={styles.menuCardDesc}>Questions & help</Text>
          </TouchableOpacity>

          {/* Card 3: Bug Reports */}
          <TouchableOpacity
            style={styles.menuCard}
            onPress={() => handleMenuPress("Bug Reports")}
            activeOpacity={0.7}
          >
            <View
              style={[
                styles.iconWrapper,
                { backgroundColor: "rgba(239, 68, 68, 0.15)" },
              ]}
            >
              <Bug color={COLORS.error} size={24} />
            </View>
            <Text style={styles.menuCardTitle}>Bug Reports</Text>
            <Text style={styles.menuCardDesc}>Report app issues</Text>
          </TouchableOpacity>

          {/* Card 4: Testimonials */}
          <TouchableOpacity
            style={styles.menuCard}
            onPress={() => handleMenuPress("Testimonials")}
            activeOpacity={0.7}
          >
            <View
              style={[
                styles.iconWrapper,
                { backgroundColor: "rgba(56, 189, 248, 0.15)" },
              ]}
            >
              <MessageSquare color={COLORS.accent} size={24} />
            </View>
            <Text style={styles.menuCardTitle}>Testimonials</Text>
            <Text style={styles.menuCardDesc}>Student feedback</Text>
          </TouchableOpacity>

          {/* PYQ Vault shortcut */}
          <TouchableOpacity
            style={styles.menuCard}
            onPress={() => navigation.navigate("PYQ")}
            activeOpacity={0.7}
          >
            <View
              style={[
                styles.iconWrapper,
                { backgroundColor: "rgba(59, 130, 246, 0.15)" },
              ]}
            >
              <BookOpen color={COLORS.primary} size={24} />
            </View>
            <Text style={styles.menuCardTitle}>PYQ Vault</Text>
            <Text style={styles.menuCardDesc}>Browse previous papers</Text>
          </TouchableOpacity>
        </View>

        {/* Action Cards (Horizontal / List) */}
        <Text style={styles.sectionTitle}>Support & Actions</Text>
        <View style={styles.actionsContainer}>
          {/* Action 1: Share */}
          <TouchableOpacity
            style={styles.actionRow}
            onPress={handleShare}
            activeOpacity={0.7}
          >
            <View style={styles.actionLeft}>
              <View
                style={[
                  styles.actionIconWrapper,
                  { backgroundColor: "rgba(16, 185, 129, 0.15)" },
                ]}
              >
                <Share2 color={COLORS.success} size={20} />
              </View>
              <View>
                <Text style={styles.actionTitle}>Share with Friends</Text>
                <Text style={styles.actionSubtitle}>
                  Help classmates stay organized
                </Text>
              </View>
            </View>
            <ChevronRight color={COLORS.textSecondary} size={20} />
          </TouchableOpacity>

          {/* Action 2: Rate Us */}
          <TouchableOpacity
            style={styles.actionRow}
            onPress={handleRateUs}
            activeOpacity={0.7}
          >
            <View style={styles.actionLeft}>
              <View
                style={[
                  styles.actionIconWrapper,
                  { backgroundColor: "rgba(245, 158, 11, 0.15)" },
                ]}
              >
                <Star color={COLORS.warning} size={20} />
              </View>
              <View>
                <Text style={styles.actionTitle}>Rate Us</Text>
                <Text style={styles.actionSubtitle}>
                  Show some love on the App Store
                </Text>
              </View>
            </View>
            <ChevronRight color={COLORS.textSecondary} size={20} />
          </TouchableOpacity>

          {/* Action 3: More Apps */}
          <TouchableOpacity
            style={styles.actionRow}
            onPress={handleMoreApps}
            activeOpacity={0.7}
          >
            <View style={styles.actionLeft}>
              <View
                style={[
                  styles.actionIconWrapper,
                  { backgroundColor: "rgba(139, 92, 246, 0.15)" },
                ]}
              >
                <Grid color={COLORS.secondary} size={20} />
              </View>
              <View>
                <Text style={styles.actionTitle}>More Apps</Text>
                <Text style={styles.actionSubtitle}>
                  Explore other tools we built
                </Text>
              </View>
            </View>
            <ChevronRight color={COLORS.textSecondary} size={20} />
          </TouchableOpacity>
        </View>

        {/* Footer */}
        <View style={styles.footer}>
          <Text style={styles.footerText}>MADE WITH ❤️ IN 🇮🇳</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  scrollContent: {
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.md,
    paddingBottom: Platform.OS === "ios" ? 120 : 100, // Leave room for tab bar
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: SPACING.lg,
  },
  title: {
    fontSize: 24,
    fontWeight: "bold",
    color: COLORS.textPrimary,
  },
  subtitle: {
    fontSize: 14,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  badge: {
    paddingHorizontal: SPACING.sm + 4,
    paddingVertical: SPACING.xs,
    borderRadius: SIZES.radiusSm + 4,
  },
  badgeText: {
    color: COLORS.white,
    fontSize: 12,
    fontWeight: "bold",
  },
  statsCardWrapper: {
    borderRadius: SIZES.radiusMd,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: COLORS.glassBorder,
    marginBottom: SPACING.lg,
  },
  statsCard: {
    padding: SPACING.md,
  },
  statsHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: SPACING.md,
  },
  statsTitle: {
    fontSize: 14,
    fontWeight: "600",
    color: COLORS.textSecondary,
    textTransform: "uppercase",
    letterSpacing: 1,
  },
  statsGrid: {
    flexDirection: "row",
    justifyContent: "space-around",
    alignItems: "center",
  },
  statItem: {
    alignItems: "center",
    flex: 1,
  },
  statValue: {
    fontSize: 20,
    fontWeight: "bold",
    color: COLORS.textPrimary,
  },
  statLabel: {
    fontSize: 11,
    color: COLORS.textSecondary,
    marginTop: 4,
    textAlign: "center",
  },
  verticalDivider: {
    width: 1,
    height: 30,
    backgroundColor: COLORS.divider,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: COLORS.textPrimary,
    marginBottom: SPACING.md,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  menuGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    marginBottom: SPACING.lg,
  },
  menuCard: {
    width: "48%",
    backgroundColor: COLORS.cardBg,
    borderRadius: SIZES.radiusMd,
    padding: SPACING.md,
    marginBottom: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.glassBorder,
  },
  iconWrapper: {
    width: 44,
    height: 44,
    borderRadius: SIZES.radiusSm + 4,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: SPACING.sm + 4,
  },
  menuCardTitle: {
    fontSize: 15,
    fontWeight: "600",
    color: COLORS.textPrimary,
    marginBottom: 4,
  },
  menuCardDesc: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  actionsContainer: {
    backgroundColor: COLORS.cardBg,
    borderRadius: SIZES.radiusMd,
    paddingVertical: SPACING.xs,
    borderWidth: 1,
    borderColor: COLORS.glassBorder,
    marginBottom: SPACING.xl,
  },
  actionRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.divider,
  },
  actionLeft: {
    flexDirection: "row",
    alignItems: "center",
  },
  actionIconWrapper: {
    width: 36,
    height: 36,
    borderRadius: SIZES.radiusSm,
    justifyContent: "center",
    alignItems: "center",
    marginRight: SPACING.md,
  },
  actionTitle: {
    fontSize: 14,
    fontWeight: "600",
    color: COLORS.textPrimary,
  },
  actionSubtitle: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  footer: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: SPACING.lg,
  },
  footerText: {
    fontSize: 12,
    color: COLORS.textSecondary,
    fontWeight: "600",
    letterSpacing: 1.5,
  },
});
