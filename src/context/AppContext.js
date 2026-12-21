import React, { createContext, useState, useEffect } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import Constants from "expo-constants";
import { Platform } from "react-native";

export const AppContext = createContext();

// Expo Go on Android does not provide the remote-push native module. Load the
// notifications package only in a development/production app binary. The app
// uses local scheduled reminders; those remain enabled in custom builds.
const canUseNotifications =
  Platform.OS !== "web" && Constants.appOwnership !== "expo";
let notificationsModulePromise;

const getNotifications = async () => {
  if (!canUseNotifications) return null;
  if (!notificationsModulePromise) {
    notificationsModulePromise = import("expo-notifications")
      .then((notifications) => {
        notifications.setNotificationHandler({
          handleNotification: async () => ({
            shouldShowAlert: true,
            shouldPlaySound: true,
            shouldSetBadge: false,
          }),
        });
        return notifications;
      })
      .catch((error) => {
        notificationsModulePromise = undefined;
        throw error;
      });
  }
  return notificationsModulePromise;
};

const DEFAULT_SUBJECTS = [];

const DEFAULT_WEEKDAY_ROUTINE = {
  Monday: [],
  Tuesday: [],
  Wednesday: [],
  Thursday: [],
  Friday: [],
  Saturday: [],
  Sunday: [],
};

const DEFAULT_TEACHERS = [];

const STICKY_NOTE_COLORS = [
  "#FEF08A", // soft yellow
  "#BFDBFE", // soft blue
  "#BBF7D0", // soft green
  "#FBCFE8", // soft pink
  "#E9D5FF", // soft purple
  "#FED7AA", // soft orange
];

export function AppProvider({ children }) {
  const [subjects, setSubjects] = useState([]);
  const [routineImage, setRoutineImage] = useState(null);
  const [isWeekDayView, setIsWeekDayView] = useState(false);
  const [weekdayRoutine, setWeekdayRoutine] = useState(DEFAULT_WEEKDAY_ROUTINE);
  const [gameScores, setGameScores] = useState({
    playerX: 0,
    draws: 0,
    playerO: 0,
  });
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [loading, setLoading] = useState(true);

  // Profile management states
  const [userName, setUserName] = useState("Shyam Kumar Mishra");
  const [userAvatar, setUserAvatar] = useState(null);

  // Settings: Dark Mode
  const [isDarkMode, setIsDarkMode] = useState(false);

  // Teacher Contacts
  const [teacherContacts, setTeacherContacts] = useState([]);

  // Sticky Notes State
  const [stickyNotes, setStickyNotes] = useState([]);

  // To-Do Tasks State
  const [tasks, setTasks] = useState([]);

  // College Header Info State
  const [collegeName, setCollegeName] = useState("GEC Kishanganj");
  const [collegeLogo, setCollegeLogo] = useState(null);

  // Load state from AsyncStorage on startup
  useEffect(() => {
    async function loadData() {
      try {
        const storedSubjects = await AsyncStorage.getItem("SAT_subjects");
        const storedRoutineImage =
          await AsyncStorage.getItem("SAT_routineImage");
        const storedIsWeekDayView =
          await AsyncStorage.getItem("SAT_isWeekDayView");
        const storedGameScores = await AsyncStorage.getItem("SAT_gameScores");
        const storedUserName = await AsyncStorage.getItem("SAT_userName");
        const storedUserAvatar = await AsyncStorage.getItem("SAT_userAvatar");
        const storedDarkMode = await AsyncStorage.getItem("SAT_darkMode");
        const storedTeachers = await AsyncStorage.getItem("SAT_teachers");
        const storedWeekdayRoutine =
          await AsyncStorage.getItem("SAT_weekdayRoutine");
        const storedStickyNotes = await AsyncStorage.getItem("SAT_stickyNotes");
        const storedTasks = await AsyncStorage.getItem("SAT_tasks");
        const storedCollegeName = await AsyncStorage.getItem("SAT_collegeName");
        const storedCollegeLogo = await AsyncStorage.getItem("SAT_collegeLogo");

        if (storedSubjects !== null) {
          setSubjects(JSON.parse(storedSubjects));
        } else {
          setSubjects(DEFAULT_SUBJECTS);
          await AsyncStorage.setItem(
            "SAT_subjects",
            JSON.stringify(DEFAULT_SUBJECTS),
          );
        }

        if (storedRoutineImage !== null) {
          setRoutineImage(storedRoutineImage);
        }

        if (storedIsWeekDayView !== null) {
          setIsWeekDayView(JSON.parse(storedIsWeekDayView));
        }

        if (storedGameScores !== null) {
          setGameScores(JSON.parse(storedGameScores));
        }

        if (storedUserName !== null) {
          setUserName(storedUserName);
        }

        if (storedUserAvatar !== null) {
          setUserAvatar(storedUserAvatar);
        }

        if (storedDarkMode !== null) {
          setIsDarkMode(JSON.parse(storedDarkMode));
        }

        if (storedTeachers !== null) {
          setTeacherContacts(JSON.parse(storedTeachers));
        } else {
          setTeacherContacts(DEFAULT_TEACHERS);
          await AsyncStorage.setItem(
            "SAT_teachers",
            JSON.stringify(DEFAULT_TEACHERS),
          );
        }

        if (storedWeekdayRoutine !== null) {
          setWeekdayRoutine(JSON.parse(storedWeekdayRoutine));
        } else {
          setWeekdayRoutine(DEFAULT_WEEKDAY_ROUTINE);
          await AsyncStorage.setItem(
            "SAT_weekdayRoutine",
            JSON.stringify(DEFAULT_WEEKDAY_ROUTINE),
          );
        }

        if (storedStickyNotes !== null) {
          setStickyNotes(JSON.parse(storedStickyNotes));
        }

        if (storedTasks !== null) {
          setTasks(JSON.parse(storedTasks));
        }

        if (storedCollegeName !== null) {
          setCollegeName(storedCollegeName);
        }

        if (storedCollegeLogo !== null) {
          setCollegeLogo(storedCollegeLogo);
        }
      } catch (error) {
        console.error("Failed to load storage data:", error);
      } finally {
        setLoading(false);
      }
    }

    loadData();
    requestNotificationPermissions();
  }, []);

  // Request notifications permissions
  const requestNotificationPermissions = async () => {
    try {
      const Notifications = await getNotifications();
      if (!Notifications) return;
      const { status: existingStatus } =
        await Notifications.getPermissionsAsync();
      let finalStatus = existingStatus;
      if (existingStatus !== "granted") {
        const { status } = await Notifications.requestPermissionsAsync();
        finalStatus = status;
      }
      if (finalStatus !== "granted") {
        console.log("Failed to get push token for notification!");
      }
    } catch (e) {
      console.log("Error requesting notification permissions:", e);
    }
  };

  // Helper to schedule 6:00 AM local notifications for classes.
  const rescheduleAll6AMNotifications = async (routine) => {
    try {
      const Notifications = await getNotifications();
      if (!Notifications) return;
      // 1. Cancel all existing notifications
      await Notifications.cancelAllScheduledNotificationsAsync();

      const dayMap = {
        Sunday: 1,
        Monday: 2,
        Tuesday: 3,
        Wednesday: 4,
        Thursday: 5,
        Friday: 6,
        Saturday: 7,
      };

      // 2. Loop over each day of the week
      for (const [day, classes] of Object.entries(routine)) {
        if (!classes || classes.length === 0) continue;

        const weekdayIndex = dayMap[day];
        if (!weekdayIndex) continue;

        // Construct notification text body dynamically listing classes
        const classStrings = classes
          .map(
            (c) => `- ${c.subject} by ${c.teacher || "Teacher"} at ${c.time}`,
          )
          .join("\n");

        // Schedule weekly repeating notification at 6:00 AM
        await Notifications.scheduleNotificationAsync({
          content: {
            title: `SAT Reminder: Today's Class Schedule (${day})`,
            body: classStrings,
            sound: true,
          },
          trigger: {
            weekday: weekdayIndex,
            hour: 6,
            minute: 0,
            repeats: true,
          },
        });
      }
      console.log(
        "Rescheduled weekly 6:00 AM class notifications successfully.",
      );
    } catch (error) {
      console.error("Error rescheduling 6:00 AM class notifications:", error);
    }
  };

  // Sync state functions
  const saveSubjects = async (newSubjects) => {
    setSubjects(newSubjects);
    try {
      await AsyncStorage.setItem("SAT_subjects", JSON.stringify(newSubjects));
    } catch (e) {
      console.error(e);
    }
  };

  const saveRoutineImage = async (uri) => {
    setRoutineImage(uri);
    try {
      if (uri) {
        await AsyncStorage.setItem("SAT_routineImage", uri);
      } else {
        await AsyncStorage.removeItem("SAT_routineImage");
      }
    } catch (e) {
      console.error(e);
    }
  };

  const saveIsWeekDayView = async (value) => {
    setIsWeekDayView(value);
    try {
      await AsyncStorage.setItem("SAT_isWeekDayView", JSON.stringify(value));
    } catch (e) {
      console.error(e);
    }
  };

  const saveGameScores = async (scores) => {
    setGameScores(scores);
    try {
      await AsyncStorage.setItem("SAT_gameScores", JSON.stringify(scores));
    } catch (e) {
      console.error(e);
    }
  };

  // State mutation actions using functional setState
  const addSubject = async (
    name,
    attended = 0,
    missed = 0,
    requiredPercentage = 75,
    notificationsEnabled = false,
    category = "Theory",
    teacherName = "",
  ) => {
    const newSubject = {
      id: Date.now().toString(),
      name,
      category,
      attended: parseInt(attended) || 0,
      missed: parseInt(missed) || 0,
      requiredPercentage: parseInt(requiredPercentage) || 75,
      notificationsEnabled,
      lastUpdated: new Date().toLocaleString(),
      calendarLogs: {},
      teacherName,
    };
    setSubjects((prev) => {
      const updated = [...prev, newSubject];
      AsyncStorage.setItem("SAT_subjects", JSON.stringify(updated)).catch((e) =>
        console.error("AsyncStorage add error:", e),
      );
      return updated;
    });
  };

  const deleteSubject = async (id) => {
    setSubjects((prev) => {
      const updated = prev.filter((s) => s.id !== id);
      AsyncStorage.setItem("SAT_subjects", JSON.stringify(updated)).catch((e) =>
        console.error("AsyncStorage delete error:", e),
      );
      return updated;
    });
  };

  const updateSubject = async (id, updatedDetails) => {
    setSubjects((prev) => {
      const updated = prev.map((subject) => {
        if (subject.id === id) {
          return {
            ...subject,
            ...updatedDetails,
            lastUpdated: new Date().toLocaleString(),
          };
        }
        return subject;
      });
      AsyncStorage.setItem("SAT_subjects", JSON.stringify(updated)).catch((e) =>
        console.error("AsyncStorage update error:", e),
      );
      return updated;
    });
  };

  const updateAttendance = async (id, field, operation) => {
    setSubjects((prev) => {
      const updated = prev.map((subject) => {
        if (subject.id === id) {
          let value = subject[field];
          if (operation === "+") {
            value += 1;
          } else if (operation === "-") {
            value = Math.max(0, value - 1);
          }
          return {
            ...subject,
            [field]: value,
            lastUpdated: new Date().toLocaleString(),
          };
        }
        return subject;
      });
      AsyncStorage.setItem("SAT_subjects", JSON.stringify(updated)).catch((e) =>
        console.error("AsyncStorage attendance change error:", e),
      );
      return updated;
    });
  };

  const cycleDateStatus = async (subjectId, dateString) => {
    setSubjects((prev) => {
      const updated = prev.map((subject) => {
        if (subject.id === subjectId) {
          const logs = { ...(subject.calendarLogs || {}) };
          const currentStatus = logs[dateString];
          let nextStatus = null;
          let attendedDiff = 0;
          let missedDiff = 0;

          // Sequence: Present -> Absent -> Mixed -> Off-day -> Clear
          if (!currentStatus) {
            nextStatus = "Present";
            attendedDiff = 1;
          } else if (currentStatus === "Present") {
            nextStatus = "Absent";
            attendedDiff = -1;
            missedDiff = 1;
          } else if (currentStatus === "Absent") {
            nextStatus = "Mixed";
            missedDiff = -1;
          } else if (currentStatus === "Mixed") {
            nextStatus = "Off-day";
          } else if (currentStatus === "Off-day") {
            nextStatus = null; // Clear from log
          }

          if (nextStatus) {
            logs[dateString] = nextStatus;
          } else {
            delete logs[dateString];
          }

          return {
            ...subject,
            calendarLogs: logs,
            attended: Math.max(0, subject.attended + attendedDiff),
            missed: Math.max(0, subject.missed + missedDiff),
            lastUpdated: new Date().toLocaleString(),
          };
        }
        return subject;
      });
      AsyncStorage.setItem("SAT_subjects", JSON.stringify(updated)).catch((e) =>
        console.error("AsyncStorage cycle date status error:", e),
      );
      return updated;
    });
  };

  const incrementScore = async (winner) => {
    let updatedScores = { ...gameScores };
    if (winner === "X") {
      updatedScores.playerX += 1;
    } else if (winner === "O") {
      updatedScores.playerO += 1;
    } else if (winner === "draw") {
      updatedScores.draws += 1;
    } else if (winner === "reset_all") {
      updatedScores = { playerX: 0, draws: 0, playerO: 0 };
    }
    await saveGameScores(updatedScores);
  };

  const updateProfile = async (name, avatarUri) => {
    setUserName(name);
    setUserAvatar(avatarUri);
    try {
      await AsyncStorage.setItem("SAT_userName", name);
      if (avatarUri) {
        await AsyncStorage.setItem("SAT_userAvatar", avatarUri);
      } else {
        await AsyncStorage.removeItem("SAT_userAvatar");
      }
    } catch (e) {
      console.error("AsyncStorage profile save error:", e);
    }
  };

  const toggleDarkMode = async () => {
    const nextVal = !isDarkMode;
    setIsDarkMode(nextVal);
    try {
      await AsyncStorage.setItem("SAT_darkMode", JSON.stringify(nextVal));
    } catch (e) {
      console.error(e);
    }
  };

  // Teacher Contacts operations
  const addTeacherContact = async (name, position, phone) => {
    const newTeacher = { id: Date.now().toString(), name, position, phone };
    setTeacherContacts((prev) => {
      const updated = [...prev, newTeacher];
      AsyncStorage.setItem("SAT_teachers", JSON.stringify(updated)).catch((e) =>
        console.error(e),
      );
      return updated;
    });
  };

  const updateTeacherContact = async (id, name, position, phone) => {
    setTeacherContacts((prev) => {
      const updated = prev.map((t) =>
        t.id === id ? { ...t, name, position, phone } : t,
      );
      AsyncStorage.setItem("SAT_teachers", JSON.stringify(updated)).catch((e) =>
        console.error(e),
      );
      return updated;
    });
  };

  const deleteTeacherContact = async (id) => {
    setTeacherContacts((prev) => {
      const updated = prev.filter((t) => t.id !== id);
      AsyncStorage.setItem("SAT_teachers", JSON.stringify(updated)).catch((e) =>
        console.error(e),
      );
      return updated;
    });
  };

  // Schedule Reminder Operations
  const addScheduleClass = async (day, subject, teacher, time) => {
    const newClass = { id: Date.now().toString(), subject, teacher, time };
    setWeekdayRoutine((prev) => {
      const dayClasses = prev[day] || [];
      const updated = {
        ...prev,
        [day]: [...dayClasses, newClass],
      };
      AsyncStorage.setItem("SAT_weekdayRoutine", JSON.stringify(updated)).catch(
        (e) => console.error(e),
      );
      rescheduleAll6AMNotifications(updated);
      return updated;
    });
  };

  const deleteScheduleClass = async (day, classId) => {
    setWeekdayRoutine((prev) => {
      const dayClasses = prev[day] || [];
      const updated = {
        ...prev,
        [day]: dayClasses.filter((c) => c.id !== classId),
      };
      AsyncStorage.setItem("SAT_weekdayRoutine", JSON.stringify(updated)).catch(
        (e) => console.error(e),
      );
      rescheduleAll6AMNotifications(updated);
      return updated;
    });
  };

  const updateScheduleClass = async (day, classId, updatedClass) => {
    setWeekdayRoutine((prev) => {
      const dayClasses = prev[day] || [];
      const updated = {
        ...prev,
        [day]: dayClasses.map((c) =>
          c.id === classId ? { ...c, ...updatedClass } : c,
        ),
      };
      AsyncStorage.setItem("SAT_weekdayRoutine", JSON.stringify(updated)).catch(
        (e) => console.error(e),
      );
      rescheduleAll6AMNotifications(updated);
      return updated;
    });
  };

  // Sticky Notes Operations
  const addStickyNote = async (title, description) => {
    const colorIndex = stickyNotes.length % STICKY_NOTE_COLORS.length;
    const color = STICKY_NOTE_COLORS[colorIndex];
    const newNote = {
      id: Date.now().toString(),
      title,
      description,
      date: new Date().toLocaleDateString(undefined, {
        month: "short",
        day: "numeric",
        year: "numeric",
      }),
      color,
    };
    setStickyNotes((prev) => {
      const updated = [newNote, ...prev];
      AsyncStorage.setItem("SAT_stickyNotes", JSON.stringify(updated)).catch(
        (e) => console.error(e),
      );
      return updated;
    });
  };

  const deleteStickyNote = async (id) => {
    setStickyNotes((prev) => {
      const updated = prev.filter((note) => note.id !== id);
      AsyncStorage.setItem("SAT_stickyNotes", JSON.stringify(updated)).catch(
        (e) => console.error(e),
      );
      return updated;
    });
  };

  // To-Do Tasks Operations
  const addTask = async (plan, description, dateString, timeString) => {
    const newTask = {
      id: Date.now().toString(),
      plan,
      description,
      date: dateString,
      time: timeString,
      completed: false,
    };
    setTasks((prev) => {
      const updated = [newTask, ...prev];
      AsyncStorage.setItem("SAT_tasks", JSON.stringify(updated)).catch((e) =>
        console.error(e),
      );
      return updated;
    });
  };

  const deleteTask = async (id) => {
    setTasks((prev) => {
      const updated = prev.filter((t) => t.id !== id);
      AsyncStorage.setItem("SAT_tasks", JSON.stringify(updated)).catch((e) =>
        console.error(e),
      );
      return updated;
    });
  };

  const toggleTaskCompleted = async (id) => {
    setTasks((prev) => {
      const updated = prev.map((t) =>
        t.id === id ? { ...t, completed: !t.completed } : t,
      );
      AsyncStorage.setItem("SAT_tasks", JSON.stringify(updated)).catch((e) =>
        console.error(e),
      );
      return updated;
    });
  };

  // College Header Info Updater
  const updateCollegeHeaderInfo = async (name, logoUri) => {
    setCollegeName(name);
    setCollegeLogo(logoUri);
    try {
      await AsyncStorage.setItem("SAT_collegeName", name);
      if (logoUri) {
        await AsyncStorage.setItem("SAT_collegeLogo", logoUri);
      } else {
        await AsyncStorage.removeItem("SAT_collegeLogo");
      }
    } catch (e) {
      console.error("AsyncStorage college info save error:", e);
    }
  };

  return (
    <AppContext.Provider
      value={{
        subjects,
        routineImage,
        isWeekDayView,
        weekdayRoutine,
        gameScores,
        isMenuOpen,
        loading,
        userName,
        userAvatar,
        isDarkMode,
        teacherContacts,
        stickyNotes,
        tasks,
        collegeName,
        collegeLogo,
        setIsMenuOpen,
        addSubject,
        deleteSubject,
        updateSubject,
        updateAttendance,
        cycleDateStatus,
        setRoutineImage: saveRoutineImage,
        setIsWeekDayView: saveIsWeekDayView,
        incrementScore,
        setWeekdayRoutine,
        updateProfile,
        toggleDarkMode,
        addTeacherContact,
        updateTeacherContact,
        deleteTeacherContact,
        addScheduleClass,
        deleteScheduleClass,
        updateScheduleClass,
        addStickyNote,
        deleteStickyNote,
        addTask,
        deleteTask,
        toggleTaskCompleted,
        updateCollegeHeaderInfo,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}
