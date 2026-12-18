import React, { useContext, useState } from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import {
  TouchableOpacity,
  Text,
  StyleSheet,
  View,
  Platform,
  Modal,
  TextInput,
  Image,
  Alert,
  ActivityIndicator,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import { AppContext } from "../context/AppContext";
import { useAuth } from "../context/AuthContext";
import { COLORS, SPACING, SIZES } from "../theme/theme";
import LoginScreen from "../screens/LoginScreen";
import BlockedScreen from "../screens/BlockedScreen";

import AttendanceScreen from "../screens/AttendanceScreen";
import AddSubjectScreen from "../screens/AddSubjectScreen";
import RoutineScreen from "../screens/RoutineScreen";
import MiniGamesScreen from "../screens/MiniGamesScreen";
import SubjectCalendarScreen from "../screens/SubjectCalendarScreen";
import UpdateAttendanceScreen from "../screens/UpdateAttendanceScreen";
import SettingsScreen from "../screens/SettingsScreen";
import ReminderControlScreen from "../screens/ReminderControlScreen";
import TeacherContactsScreen from "../screens/TeacherContactsScreen";
import StickyNotesScreen from "../screens/StickyNotesScreen";
import AddStickyNoteScreen from "../screens/AddStickyNoteScreen";
import ToDoScreen from "../screens/ToDoScreen";
import AddTaskScreen from "../screens/AddTaskScreen";
import SubjectsListScreen from "../screens/SubjectsListScreen";
import SubjectDetailScreen from "../screens/SubjectDetailScreen";
import DailyLogScreen from "../screens/DailyLogScreen";
import PYQScreen from "../screens/PYQScreen";
import AdminPYQScreen from "../screens/AdminPYQScreen";

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

function TabHeader({ navigation }) {
  const {
    setIsMenuOpen,
    collegeName,
    collegeLogo,
    updateCollegeHeaderInfo,
    isDarkMode,
  } = useContext(AppContext);

  const [modalVisible, setModalVisible] = useState(false);
  const [tempName, setTempName] = useState(collegeName);
  const [tempLogo, setTempLogo] = useState(collegeLogo);

  // Dynamic Theme Colors
  const cardStyle = isDarkMode ? "#1E293B" : COLORS.cardBg;
  const bgStyle = isDarkMode ? "#0F172A" : COLORS.background;
  const textPrimaryStyle = isDarkMode ? "#F8FAFC" : COLORS.textPrimary;
  const textSecondaryStyle = isDarkMode ? "#94A3B8" : COLORS.textSecondary;
  const borderStyle = isDarkMode ? "#334155" : COLORS.divider;

  const handleOpenModal = () => {
    setTempName(collegeName);
    setTempLogo(collegeLogo);
    setModalVisible(true);
  };

  const pickImage = async () => {
    try {
      if (Platform.OS !== "web") {
        const { status } =
          await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (status !== "granted") {
          Alert.alert(
            "Permission Denied",
            "Gallery access is required to upload a logo image.",
          );
          return;
        }
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [1, 1],
        quality: 1,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        setTempLogo(result.assets[0].uri);
      }
    } catch (e) {
      console.error("Logo selection error:", e);
      Alert.alert("Error", "Failed to pick logo image.");
    }
  };

  const handleSave = () => {
    if (!tempName.trim()) {
      Alert.alert("Validation Error", "College name cannot be empty.");
      return;
    }
    updateCollegeHeaderInfo(tempName.trim(), tempLogo);
    setModalVisible(false);
  };

  return (
    <View
      style={[
        styles.headerContainer,
        { backgroundColor: bgStyle, borderBottomColor: borderStyle },
      ]}
    >
      {/* Left Menu Button */}
      <TouchableOpacity
        style={[
          styles.headerButton,
          { backgroundColor: cardStyle, borderColor: borderStyle },
        ]}
        onPress={() => setIsMenuOpen(true)}
        activeOpacity={0.7}
      >
        <Ionicons name="menu" size={24} color={textPrimaryStyle} />
      </TouchableOpacity>

      {/* Centered Personal College Logo/Name Section */}
      <TouchableOpacity
        style={styles.headerCenterSection}
        onPress={handleOpenModal}
        activeOpacity={0.7}
      >
        <View style={styles.logoAndNameRow}>
          <View
            style={[
              styles.miniLogoContainer,
              { borderColor: borderStyle, backgroundColor: cardStyle },
            ]}
          >
            {collegeLogo ? (
              <Image
                source={{ uri: collegeLogo }}
                style={styles.miniLogoImage}
              />
            ) : (
              <Ionicons name="school" size={16} color={COLORS.primary} />
            )}
          </View>
          <View style={styles.nameAndEditColumn}>
            <Text
              style={[styles.collegeNameText, { color: textPrimaryStyle }]}
              numberOfLines={1}
            >
              {collegeName}
            </Text>
            <Text style={[styles.editLabelText, { color: COLORS.primary }]}>
              Edit Info
            </Text>
          </View>
        </View>
      </TouchableOpacity>

      {/* Right Add Subject Button */}
      <TouchableOpacity
        style={[
          styles.headerButton,
          { backgroundColor: cardStyle, borderColor: borderStyle },
        ]}
        onPress={() => navigation.navigate("AddSubject")}
        activeOpacity={0.7}
      >
        <Ionicons name="add" size={24} color={textPrimaryStyle} />
      </TouchableOpacity>

      {/* Edit Header Modal */}
      <Modal
        visible={modalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View
            style={[
              styles.modalCard,
              { backgroundColor: cardStyle, borderColor: borderStyle },
            ]}
          >
            <Text style={[styles.modalTitle, { color: textPrimaryStyle }]}>
              Edit Header Info
            </Text>

            {/* Logo upload picker preview */}
            <TouchableOpacity
              style={styles.logoPickerContainer}
              onPress={pickImage}
              activeOpacity={0.8}
            >
              <View
                style={[
                  styles.logoLargePreview,
                  { borderColor: borderStyle, backgroundColor: bgStyle },
                ]}
              >
                {tempLogo ? (
                  <Image
                    source={{ uri: tempLogo }}
                    style={styles.logoLargePreviewImg}
                  />
                ) : (
                  <Ionicons
                    name="camera-outline"
                    size={32}
                    color={textSecondaryStyle}
                  />
                )}
              </View>
              <Text
                style={[styles.logoPickerBtnText, { color: COLORS.primary }]}
              >
                Upload Logo
              </Text>
            </TouchableOpacity>

            {/* College Name TextInput */}
            <Text style={[styles.inputLabel, { color: textSecondaryStyle }]}>
              College / Institution Name
            </Text>
            <TextInput
              style={[
                styles.textInput,
                {
                  color: textPrimaryStyle,
                  borderColor: borderStyle,
                  backgroundColor: bgStyle,
                },
              ]}
              value={tempName}
              onChangeText={setTempName}
              placeholder="e.g. NIT Patna"
              placeholderTextColor={textSecondaryStyle}
            />

            {/* Modal Actions */}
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
                onPress={handleSave}
                activeOpacity={0.7}
              >
                <Text style={styles.btnSaveText}>Save</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

// Bottom Tab Navigator including Attendance, Routine, Sticky Notes, To-Do, Mini-Games
function MainTabs() {
  return (
    <Tab.Navigator
      screenOptions={({ navigation, route }) => ({
        header: () => <TabHeader navigation={navigation} />,
        tabBarActiveTintColor: COLORS.primary,
        tabBarInactiveTintColor: COLORS.textSecondary,
        tabBarStyle: styles.tabBar,
        tabBarLabelStyle: styles.tabBarLabel,
        tabBarIconStyle: styles.tabBarIcon,
      })}
    >
      <Tab.Screen
        name="Attendance"
        component={AttendanceScreen}
        options={{
          tabBarLabel: "Attendance",
          tabBarIcon: ({ color, focused }) => (
            <Ionicons
              name={focused ? "checkmark-circle" : "checkmark-circle-outline"}
              size={24}
              color={color}
            />
          ),
        }}
      />
      <Tab.Screen
        name="Routine"
        component={RoutineScreen}
        options={{
          tabBarLabel: "Routine",
          tabBarIcon: ({ color, focused }) => (
            <Ionicons
              name={focused ? "calendar" : "calendar-outline"}
              size={24}
              color={color}
            />
          ),
        }}
      />
      <Tab.Screen
        name="StickyNotesTab"
        component={StickyNotesScreen}
        options={{
          tabBarLabel: "Sticky Notes",
          headerShown: false, // Customized header internally
          tabBarIcon: ({ color, focused }) => (
            <Ionicons
              name={focused ? "document-text" : "document-text-outline"}
              size={24}
              color={color}
            />
          ),
        }}
      />
      <Tab.Screen
        name="ToDoTab"
        component={ToDoScreen}
        options={{
          tabBarLabel: "To-Do",
          headerShown: false, // Customized header internally
          tabBarIcon: ({ color, focused }) => (
            <Ionicons
              name={focused ? "checkbox" : "checkbox-outline"}
              size={24}
              color={color}
            />
          ),
        }}
      />
      <Tab.Screen
        name="MiniGames"
        component={MiniGamesScreen}
        options={{
          tabBarLabel: "Mini-Games",
          tabBarIcon: ({ color, focused }) => (
            <Ionicons
              name={focused ? "game-controller" : "game-controller-outline"}
              size={24}
              color={color}
            />
          ),
        }}
      />
    </Tab.Navigator>
  );
}

export default function AppNavigator() {
  const { user, isBlocked, loading } = useAuth();

  if (loading) {
    return (
      <View
        style={{
          flex: 1,
          backgroundColor: "#0F172A",
          justifyContent: "center",
          alignItems: "center",
        }}
      >
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      {!user ? (
        <Stack.Screen name="Login" component={LoginScreen} />
      ) : isBlocked ? (
        <Stack.Screen name="Blocked" component={BlockedScreen} />
      ) : (
        <>
          <Stack.Screen name="MainTabs" component={MainTabs} />
          <Stack.Screen
            name="AddSubject"
            component={AddSubjectScreen}
            options={({ navigation }) => ({
              headerShown: true,
              headerTitle: "Add Subject",
              headerTitleAlign: "center",
              headerTitleStyle: styles.stackHeaderTitle,
              headerStyle: styles.stackHeader,
              headerLeft: () => (
                <TouchableOpacity
                  style={styles.backButton}
                  onPress={() => navigation.goBack()}
                  activeOpacity={0.7}
                >
                  <Ionicons
                    name="chevron-back"
                    size={24}
                    color={COLORS.textPrimary}
                  />
                </TouchableOpacity>
              ),
              headerShadowVisible: false,
            })}
          />
          <Stack.Screen
            name="SubjectCalendar"
            component={SubjectCalendarScreen}
            options={{
              headerShown: false,
            }}
          />
          <Stack.Screen
            name="UpdateAttendance"
            component={UpdateAttendanceScreen}
            options={{
              headerShown: false,
            }}
          />
          <Stack.Screen
            name="Settings"
            component={SettingsScreen}
            options={{
              headerShown: false,
            }}
          />
          <Stack.Screen
            name="ReminderControl"
            component={ReminderControlScreen}
            options={{
              headerShown: false,
            }}
          />
          <Stack.Screen
            name="TeacherContacts"
            component={TeacherContactsScreen}
            options={{
              headerShown: false,
            }}
          />
          <Stack.Screen
            name="AddStickyNote"
            component={AddStickyNoteScreen}
            options={{
              headerShown: false,
            }}
          />
          <Stack.Screen
            name="AddTask"
            component={AddTaskScreen}
            options={{
              headerShown: false,
            }}
          />
          <Stack.Screen
            name="SubjectsList"
            component={SubjectsListScreen}
            options={{
              headerShown: false,
            }}
          />
          <Stack.Screen
            name="SubjectDetail"
            component={SubjectDetailScreen}
            options={{
              headerShown: false,
            }}
          />
          <Stack.Screen
            name="DailyLog"
            component={DailyLogScreen}
            options={{
              headerShown: false,
            }}
          />
          <Stack.Screen
            name="PYQ"
            component={PYQScreen}
            options={{
              headerShown: false,
            }}
          />
          <Stack.Screen
            name="AdminPYQ"
            component={AdminPYQScreen}
            options={{
              headerShown: false,
            }}
          />
        </>
      )}
    </Stack.Navigator>
  );
}

const styles = StyleSheet.create({
  headerContainer: {
    height: Platform.OS === "ios" ? 110 : 80,
    paddingTop: Platform.OS === "ios" ? 45 : 15,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: SPACING.md,
    borderBottomWidth: 1,
  },
  headerButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
    borderWidth: 1,
  },
  headerCenterSection: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: SPACING.sm,
  },
  logoAndNameRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
  },
  miniLogoContainer: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 1,
    justifyContent: "center",
    alignItems: "center",
    overflow: "hidden",
    marginRight: 8,
  },
  miniLogoImage: {
    width: "100%",
    height: "100%",
  },
  nameAndEditColumn: {
    justifyContent: "center",
    maxWidth: 160,
  },
  collegeNameText: {
    fontSize: 14,
    fontWeight: "bold",
  },
  editLabelText: {
    fontSize: 9,
    fontWeight: "600",
    marginTop: 1,
  },
  tabBar: {
    backgroundColor: COLORS.cardBg,
    borderTopWidth: 1,
    borderTopColor: COLORS.divider,
    height: Platform.OS === "ios" ? 88 : 68,
    paddingBottom: Platform.OS === "ios" ? 28 : 10,
    paddingTop: 10,
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    elevation: 8,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
  },
  tabBarLabel: {
    fontSize: 10,
    fontWeight: "500",
    marginTop: 2,
  },
  tabBarIcon: {
    marginBottom: -2,
  },
  stackHeader: {
    backgroundColor: COLORS.background,
  },
  stackHeaderTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: COLORS.textPrimary,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.cardBg,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
    borderWidth: 1,
    borderColor: COLORS.divider,
  },
  // Modal Edit styles
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    justifyContent: "center",
    alignItems: "center",
    padding: SPACING.lg,
  },
  modalCard: {
    width: "100%",
    maxWidth: 340,
    borderRadius: SIZES.radiusLg,
    borderWidth: 1,
    padding: SPACING.lg,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.1,
    shadowRadius: 20,
    elevation: 10,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: "bold",
    marginBottom: SPACING.md,
    textAlign: "center",
  },
  logoPickerContainer: {
    alignItems: "center",
    marginBottom: SPACING.md,
  },
  logoLargePreview: {
    width: 80,
    height: 80,
    borderRadius: 40,
    borderWidth: 1.5,
    justifyContent: "center",
    alignItems: "center",
    overflow: "hidden",
    marginBottom: 6,
  },
  logoLargePreviewImg: {
    width: "100%",
    height: "100%",
  },
  logoPickerBtnText: {
    fontSize: 12,
    fontWeight: "bold",
  },
  inputLabel: {
    fontSize: 12,
    fontWeight: "600",
    marginBottom: 4,
    marginTop: SPACING.sm,
  },
  textInput: {
    height: 44,
    borderWidth: 1,
    borderRadius: SIZES.radiusMd,
    paddingHorizontal: SPACING.md,
    fontSize: 14,
    marginBottom: SPACING.lg,
  },
  modalActions: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  modalBtn: {
    flex: 1,
    height: 46,
    borderRadius: 23,
    alignItems: "center",
    justifyContent: "center",
  },
  cancelBtn: {
    backgroundColor: "#E5E7EB",
    marginRight: SPACING.sm,
  },
  saveBtn: {
    backgroundColor: COLORS.primary,
    marginLeft: SPACING.sm,
  },
  btnCancelText: {
    color: "#374151",
    fontWeight: "bold",
  },
  btnSaveText: {
    color: COLORS.white,
    fontWeight: "bold",
  },
});
