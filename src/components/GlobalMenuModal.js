import React, { useContext, useRef, useEffect, useState } from "react";
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Animated,
  Dimensions,
  Share,
  Alert,
  TouchableWithoutFeedback,
  Image,
  TextInput,
  Platform,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import { AppContext } from "../context/AppContext";
import { COLORS, SPACING, SIZES } from "../theme/theme";
import { navigationRef } from "../../App";
import { signOut } from "firebase/auth";
import { auth } from "../config/firebaseConfig";
import { useNavigation } from "@react-navigation/native";
import { useAuth } from "../context/AuthContext";

const { width } = Dimensions.get("window");
const DRAWER_WIDTH = width * 0.85;

export default function GlobalMenuModal() {
  const {
    isMenuOpen,
    setIsMenuOpen,
    userName,
    userAvatar,
    updateProfile,
    isDarkMode,
  } = useContext(AppContext);

  const navigation = useNavigation();
  const { logout } = useAuth();
  const slideAnim = useRef(new Animated.Value(-DRAWER_WIDTH)).current;

  // Local state for profile editing modal
  const [editProfileVisible, setEditProfileVisible] = useState(false);
  const [editedName, setEditedName] = useState("");
  const [editedAvatar, setEditedAvatar] = useState(null);

  useEffect(() => {
    if (isMenuOpen) {
      // Slide in
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 300,
        useNativeDriver: true,
      }).start();
    } else {
      // Slide out
      Animated.timing(slideAnim, {
        toValue: -DRAWER_WIDTH,
        duration: 250,
        useNativeDriver: true,
      }).start();
    }
  }, [isMenuOpen]);

  const closeDrawer = () => {
    Animated.timing(slideAnim, {
      toValue: -DRAWER_WIDTH,
      duration: 250,
      useNativeDriver: true,
    }).start(() => {
      setIsMenuOpen(false);
    });
  };

  const handleShare = async () => {
    try {
      await Share.share({
        message:
          "Download SAT (Student Attendance Tracker) now! Keep track of your college routine, attendance statistics, and play mini-games to refresh your mind.",
      });
    } catch (error) {
      Alert.alert("Error", "Could not share the app.");
    }
  };

  const handleRateUs = () => {
    Alert.alert(
      "Rate Us 5 Stars ⭐",
      "Thank you for using SAT! The Google Play / App Store rating page will open here. We appreciate your support!",
      [{ text: "Awesome!", onPress: () => {} }],
    );
  };

  const handleFeaturePress = (featureName) => {
    Alert.alert(
      featureName,
      `The ${featureName} feature will be available in the next version update.`,
      [{ text: "OK", onPress: () => {} }],
    );
  };

  const handleSettingsPress = () => {
    closeDrawer();
    if (navigationRef.isReady()) {
      navigationRef.navigate("Settings");
    }
  };

  const handleTeacherContactsPress = () => {
    closeDrawer();
    if (navigationRef.isReady()) {
      navigationRef.navigate("TeacherContacts");
    }
  };

  const handleSubjectsPress = () => {
    closeDrawer();
    if (navigationRef.isReady()) {
      navigationRef.navigate("SubjectsList");
    }
  };

  const handleDailyLogPress = () => {
    closeDrawer();
    if (navigationRef.isReady()) {
      navigationRef.navigate("DailyLog");
    }
  };

  const handlePYQPress = () => {
    closeDrawer();
    if (navigationRef.isReady()) {
      navigationRef.navigate("PYQ");
    }
  };

  const handleEditProfilePress = () => {
    setEditedName(userName);
    setEditedAvatar(userAvatar);
    setEditProfileVisible(true);
  };

  const pickAvatarImage = async () => {
    if (Platform.OS !== "web") {
      const { status } =
        await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== "granted") {
        Alert.alert(
          "Permission Denied",
          "Gallery access is required to change profile pictures.",
        );
        return;
      }
    }

    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        setEditedAvatar(result.assets[0].uri);
      }
    } catch (error) {
      console.error("Avatar selection error:", error);
      Alert.alert("Error", "Failed to pick image.");
    }
  };

  const saveProfile = async () => {
    if (!editedName.trim()) {
      Alert.alert("Validation Error", "Profile Name cannot be empty.");
      return;
    }
    await updateProfile(editedName.trim(), editedAvatar);
    setEditProfileVisible(false);
  };

  const handleLogout = async () => {
    const performLogout = async () => {
      try {
        closeDrawer();

        // Sign out from Firebase Auth
        await signOut(auth);

        // Clear local simulated states in AuthContext
        if (logout) {
          await logout();
        }
      } catch (error) {
        console.error("Logout error:", error);
        if (Platform.OS === "web") {
          alert("Could not sign out.");
        } else {
          Alert.alert("Error", "Could not sign out.");
        }
      }
    };

    if (Platform.OS === "web") {
      const confirmLogout = window.confirm("Are you sure you want to log out?");
      if (confirmLogout) {
        await performLogout();
      }
    } else {
      Alert.alert("Log Out", "Are you sure you want to log out?", [
        { text: "Cancel", style: "cancel" },
        {
          text: "Yes",
          style: "destructive",
          onPress: async () => {
            await performLogout();
          },
        },
      ]);
    }
  };

  // Cleaned up menu list (Settings, Teacher Contacts, and Subjects)
  const menuItems = [
    {
      title: "Settings",
      iconName: "settings-outline",
      color: "#3B82F6",
      bgColor: "#EFF6FF",
      onPress: handleSettingsPress,
    },
    {
      title: "Teacher Contacts",
      iconName: "call-outline",
      color: "#10B981",
      bgColor: "#ECFDF5",
      onPress: handleTeacherContactsPress,
    },
    {
      title: "Subjects",
      iconName: "book-outline",
      color: "#8B5CF6",
      bgColor: "#F5F3FF",
      onPress: handleSubjectsPress,
    },
    {
      title: "Daily Log",
      iconName: "calendar-outline",
      color: "#EC4899",
      bgColor: "#FCE7F3",
      onPress: handleDailyLogPress,
    },
    {
      title: "PYQ Vault",
      iconName: "library-outline",
      color: "#2563EB",
      bgColor: "#EFF6FF",
      onPress: handlePYQPress,
    },
  ];

  const supportItems = [
    {
      title: "Share with friends",
      iconName: "share-social-outline",
      color: "#3B82F6",
      bgColor: "#EFF6FF",
      onPress: handleShare,
    },
    {
      title: "Rate us 5 stars",
      iconName: "star-outline",
      color: "#F59E0B",
      bgColor: "#FEF3C7",
      onPress: handleRateUs,
    },
    {
      title: "More Apps",
      iconName: "apps-outline",
      color: "#8B5CF6",
      bgColor: "#F5F3FF",
      onPress: () => handleFeaturePress("More Apps"),
    },
  ];

  return (
    <Modal
      transparent
      visible={isMenuOpen}
      animationType="none"
      onRequestClose={closeDrawer}
    >
      <View style={styles.modalOverlay}>
        <TouchableWithoutFeedback onPress={closeDrawer}>
          <View style={styles.backdrop} />
        </TouchableWithoutFeedback>

        <Animated.View
          style={[
            styles.drawerContainer,
            { transform: [{ translateX: slideAnim }] },
          ]}
        >
          {/* Header Layout aligned with Title Left and Avatar Far Right */}
          <View style={styles.header}>
            <View style={styles.headerLeft}>
              <TouchableOpacity
                style={styles.closeButton}
                onPress={closeDrawer}
                activeOpacity={0.7}
              >
                <Ionicons name="close" size={22} color={COLORS.textPrimary} />
              </TouchableOpacity>
              <View style={styles.headerTitleContainer}>
                <Text style={styles.headerTitle} numberOfLines={2}>
                  Student Attendance Tracker
                </Text>
                <View style={styles.versionBadge}>
                  <Text style={styles.versionText}>v1.3.6</Text>
                </View>
              </View>
            </View>

            {/* Profile Avatar on far right of header */}
            <View style={styles.avatarHeader}>
              {userAvatar ? (
                <Image source={{ uri: userAvatar }} style={styles.avatarImg} />
              ) : (
                <Ionicons
                  name="person"
                  size={20}
                  color={COLORS.textSecondary}
                />
              )}
            </View>
          </View>

          {/* Centered Profile Info Section */}
          <View style={styles.profileInfoContainer}>
            <View style={styles.profileAvatarLarge}>
              {userAvatar ? (
                <Image
                  source={{ uri: userAvatar }}
                  style={styles.profileAvatarImgLarge}
                />
              ) : (
                <Ionicons
                  name="person"
                  size={32}
                  color={COLORS.textSecondary}
                />
              )}
            </View>
            <Text style={styles.profileName}>{userName}</Text>
            <TouchableOpacity
              style={styles.editProfileBtn}
              onPress={handleEditProfilePress}
              activeOpacity={0.7}
            >
              <Text style={styles.editProfileText}>Edit Profile</Text>
            </TouchableOpacity>
          </View>

          <ScrollView
            style={styles.scrollContainer}
            showsVerticalScrollIndicator={false}
          >
            {/* MENU SECTION */}
            <View style={styles.section}>
              <Text style={styles.sectionHeader}>MENU</Text>
              {menuItems.map((item, idx) => (
                <TouchableOpacity
                  key={idx}
                  style={styles.menuRow}
                  onPress={item.onPress}
                  activeOpacity={0.7}
                >
                  <View style={styles.menuRowLeft}>
                    <View
                      style={[
                        styles.iconContainer,
                        { backgroundColor: item.bgColor },
                      ]}
                    >
                      <Ionicons
                        name={item.iconName}
                        size={20}
                        color={item.color}
                      />
                    </View>
                    <Text style={styles.menuRowText}>{item.title}</Text>
                  </View>
                  <Ionicons
                    name="chevron-forward"
                    size={18}
                    color={COLORS.textSecondary}
                  />
                </TouchableOpacity>
              ))}
            </View>

            {/* SUPPORT US SECTION */}
            <View style={styles.section}>
              <Text style={styles.sectionHeader}>SUPPORT US</Text>
              {supportItems.map((item, idx) => (
                <TouchableOpacity
                  key={idx}
                  style={styles.menuRow}
                  onPress={item.onPress}
                  activeOpacity={0.7}
                >
                  <View style={styles.menuRowLeft}>
                    <View
                      style={[
                        styles.iconContainer,
                        { backgroundColor: item.bgColor },
                      ]}
                    >
                      <Ionicons
                        name={item.iconName}
                        size={20}
                        color={item.color}
                      />
                    </View>
                    <Text style={styles.menuRowText}>{item.title}</Text>
                  </View>
                  <Ionicons
                    name="chevron-forward"
                    size={18}
                    color={COLORS.textSecondary}
                  />
                </TouchableOpacity>
              ))}
            </View>

            {/* LOG OUT SECTION */}
            <View
              style={[
                styles.logoutDivider,
                { backgroundColor: isDarkMode ? "#334155" : COLORS.divider },
              ]}
            />
            <TouchableOpacity
              style={[
                styles.logoutRow,
                {
                  backgroundColor: isDarkMode ? "#1E293B" : COLORS.cardBg,
                  borderColor: isDarkMode ? "#334155" : COLORS.divider,
                },
              ]}
              onPress={handleLogout}
              activeOpacity={0.7}
            >
              <View style={styles.menuRowLeft}>
                <View
                  style={[
                    styles.iconContainer,
                    {
                      backgroundColor: isDarkMode
                        ? "rgba(239, 68, 68, 0.15)"
                        : "#FEF2F2",
                    },
                  ]}
                >
                  <Ionicons name="log-out-outline" size={20} color="#EF4444" />
                </View>
                <Text
                  style={[
                    styles.logoutRowText,
                    { color: isDarkMode ? "#FFAAAA" : "#EF4444" },
                  ]}
                >
                  Log Out
                </Text>
              </View>
              <Ionicons
                name="chevron-forward"
                size={18}
                color={isDarkMode ? "#94A3B8" : COLORS.textSecondary}
              />
            </TouchableOpacity>
          </ScrollView>
        </Animated.View>
      </View>

      {/* Edit Profile Sub-Modal */}
      <Modal
        visible={editProfileVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setEditProfileVisible(false)}
      >
        <View style={styles.editOverlay}>
          <View style={styles.editCard}>
            <Text style={styles.editTitle}>Edit Profile Info</Text>

            {/* Avatar edit picker */}
            <TouchableOpacity
              style={styles.avatarPickerContainer}
              onPress={pickAvatarImage}
              activeOpacity={0.8}
            >
              <View style={styles.avatarLargeEdit}>
                {editedAvatar ? (
                  <Image
                    source={{ uri: editedAvatar }}
                    style={styles.avatarLargeEditImg}
                  />
                ) : (
                  <Ionicons
                    name="camera-outline"
                    size={32}
                    color={COLORS.textSecondary}
                  />
                )}
              </View>
              <Text style={styles.avatarPickerText}>Tap to change picture</Text>
            </TouchableOpacity>

            {/* Name Input */}
            <Text style={styles.inputLabel}>Profile Name</Text>
            <TextInput
              style={styles.textInput}
              value={editedName}
              onChangeText={setEditedName}
              placeholder="Shyam Kumar Mishra"
              placeholderTextColor={COLORS.textSecondary}
            />

            {/* Modal actions */}
            <View style={styles.editActions}>
              <TouchableOpacity
                style={[styles.editBtn, styles.cancelProfileBtn]}
                onPress={() => setEditProfileVisible(false)}
                activeOpacity={0.7}
              >
                <Text style={styles.btnCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.editBtn, styles.saveProfileBtn]}
                onPress={saveProfile}
                activeOpacity={0.7}
              >
                <Text style={styles.btnSaveText}>Save</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    flexDirection: "row",
  },
  backdrop: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "rgba(0, 0, 0, 0.4)",
  },
  drawerContainer: {
    width: DRAWER_WIDTH,
    height: "100%",
    backgroundColor: COLORS.background,
    borderTopRightRadius: SIZES.radiusLg,
    borderBottomRightRadius: SIZES.radiusLg,
    paddingTop: 50,
    paddingHorizontal: SPACING.md,
    shadowColor: "#000",
    shadowOffset: { width: 4, height: 0 },
    shadowOpacity: 0.15,
    shadowRadius: 10,
    elevation: 16,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: SPACING.md,
    paddingBottom: SPACING.sm,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.divider,
  },
  headerLeft: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },
  closeButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: COLORS.cardBg,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 10,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
    borderWidth: 1,
    borderColor: COLORS.divider,
  },
  headerTitleContainer: {
    flex: 1,
    justifyContent: "center",
  },
  headerTitle: {
    fontSize: 14,
    fontWeight: "bold",
    color: COLORS.textPrimary,
    lineHeight: 18,
  },
  versionBadge: {
    backgroundColor: "#EFF6FF",
    paddingHorizontal: SPACING.sm,
    paddingVertical: 2,
    borderRadius: SIZES.radiusSm,
    marginTop: 3,
    alignSelf: "flex-start",
  },
  versionText: {
    fontSize: 11,
    color: "#3B82F6",
    fontWeight: "600",
  },
  avatarHeader: {
    width: 42,
    height: 42,
    borderRadius: 21,
    borderWidth: 1.5,
    borderColor: COLORS.primary,
    backgroundColor: "#E5E7EB",
    justifyContent: "center",
    alignItems: "center",
    marginLeft: SPACING.sm,
    overflow: "hidden",
  },
  avatarImg: {
    width: "100%",
    height: "100%",
  },
  profileInfoContainer: {
    alignItems: "center",
    marginBottom: SPACING.md,
    backgroundColor: COLORS.cardBg,
    padding: SPACING.md,
    borderRadius: SIZES.radiusMd,
    borderWidth: 1,
    borderColor: COLORS.divider,
  },
  profileAvatarLarge: {
    width: 64,
    height: 64,
    borderRadius: 32,
    borderWidth: 2,
    borderColor: COLORS.primary,
    backgroundColor: "#E5E7EB",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: SPACING.sm,
    overflow: "hidden",
  },
  profileAvatarImgLarge: {
    width: "100%",
    height: "100%",
  },
  profileName: {
    fontSize: 16,
    fontWeight: "bold",
    color: COLORS.textPrimary,
  },
  editProfileBtn: {
    marginTop: 2,
    paddingVertical: 2,
    paddingHorizontal: 8,
  },
  editProfileText: {
    fontSize: 12,
    color: COLORS.primary,
    fontWeight: "600",
  },
  scrollContainer: {
    flex: 1,
  },
  section: {
    marginBottom: SPACING.md,
  },
  sectionHeader: {
    fontSize: 11,
    fontWeight: "bold",
    color: COLORS.textSecondary,
    marginBottom: 6,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  menuRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: COLORS.cardBg,
    padding: SPACING.md,
    borderRadius: SIZES.radiusMd,
    marginBottom: SPACING.sm,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.03,
    shadowRadius: 4,
    elevation: 1,
    borderWidth: 1,
    borderColor: COLORS.divider,
  },
  menuRowLeft: {
    flexDirection: "row",
    alignItems: "center",
  },
  iconContainer: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    marginRight: SPACING.md,
  },
  menuRowText: {
    fontSize: 14,
    color: COLORS.textPrimary,
    fontWeight: "500",
  },
  editOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    justifyContent: "center",
    alignItems: "center",
    padding: SPACING.lg,
  },
  editCard: {
    backgroundColor: COLORS.cardBg,
    borderRadius: SIZES.radiusLg,
    width: "100%",
    maxWidth: 340,
    padding: SPACING.lg,
    alignItems: "center",
    borderWidth: 1,
    borderColor: COLORS.divider,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.1,
    shadowRadius: 20,
    elevation: 10,
  },
  editTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: COLORS.textPrimary,
    marginBottom: SPACING.md,
  },
  avatarPickerContainer: {
    alignItems: "center",
    marginBottom: SPACING.md,
  },
  avatarLargeEdit: {
    width: 80,
    height: 80,
    borderRadius: 40,
    borderWidth: 2,
    borderColor: COLORS.primary,
    backgroundColor: "#F3F4F6",
    justifyContent: "center",
    alignItems: "center",
    overflow: "hidden",
  },
  avatarLargeEditImg: {
    width: "100%",
    height: "100%",
  },
  avatarPickerText: {
    fontSize: 12,
    color: COLORS.primary,
    fontWeight: "600",
    marginTop: 6,
  },
  inputLabel: {
    fontSize: 13,
    fontWeight: "bold",
    color: COLORS.textSecondary,
    alignSelf: "flex-start",
    marginBottom: 6,
  },
  textInput: {
    width: "100%",
    borderWidth: 1,
    borderColor: COLORS.divider,
    borderRadius: SIZES.radiusMd,
    padding: SPACING.md,
    fontSize: 15,
    color: COLORS.textPrimary,
    backgroundColor: COLORS.background,
    marginBottom: SPACING.lg,
  },
  editActions: {
    flexDirection: "row",
    width: "100%",
    justifyContent: "space-between",
  },
  editBtn: {
    flex: 1,
    height: 46,
    borderRadius: 23,
    alignItems: "center",
    justifyContent: "center",
  },
  cancelProfileBtn: {
    backgroundColor: COLORS.divider,
    marginRight: SPACING.sm,
  },
  saveProfileBtn: {
    backgroundColor: COLORS.primary,
    marginLeft: SPACING.sm,
  },
  btnCancelText: {
    color: COLORS.textPrimary,
    fontWeight: "bold",
    fontSize: 14,
  },
  btnSaveText: {
    color: COLORS.white,
    fontWeight: "bold",
    fontSize: 14,
  },
  logoutDivider: {
    height: 1,
    marginVertical: SPACING.md,
  },
  logoutRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: SPACING.md,
    borderRadius: SIZES.radiusMd,
    marginBottom: SPACING.lg,
    borderWidth: 1,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.03,
    shadowRadius: 4,
    elevation: 1,
  },
  logoutRowText: {
    fontSize: 14,
    fontWeight: "bold",
  },
});
