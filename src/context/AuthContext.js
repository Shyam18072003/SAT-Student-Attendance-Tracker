import React, { createContext, useState, useEffect, useContext } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { auth, db } from "../config/firebaseConfig";
import { getIdTokenResult, onAuthStateChanged, signOut } from "firebase/auth";
import {
  doc,
  onSnapshot,
  setDoc,
  getDoc,
  serverTimestamp,
} from "firebase/firestore";

export const AuthContext = createContext({});

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [isBlocked, setIsBlocked] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const [isSimulationMode, setIsSimulationMode] = useState(false);

  // Helper to check if Firebase is configured with real keys
  const isFirebaseConfigured = () => {
    try {
      const config = auth?.app?.options;
      return config && config.apiKey && config.apiKey !== "PLACEHOLDER_API_KEY";
    } catch {
      return false;
    }
  };

  // Set up Firebase Auth real-time listener if configured
  useEffect(() => {
    let unsubscribeSnapshot = null;

    // Load any simulated session first
    const checkSimulatedSession = async () => {
      try {
        const simUser = await AsyncStorage.getItem("SAT_simulated_user");
        if (simUser) {
          const parsedUser = JSON.parse(simUser);
          setUser(parsedUser);
          setIsAdmin(false);
          setIsSimulationMode(true);

          // Connect real-time Firestore to the simulated user if Firestore is operational
          if (isFirebaseConfigured()) {
            setupFirestoreListener(parsedUser.uid);
          } else {
            // Simulator fallback check
            const localBlockStatus = await AsyncStorage.getItem(
              `SAT_blocked_${parsedUser.uid}`,
            );
            setIsBlocked(localBlockStatus === "true");
            setLoading(false);
          }
          return true;
        }
      } catch (err) {
        console.warn("Failed to load simulated session:", err);
      }
      return false;
    };

    const setupFirestoreListener = (uid) => {
      if (unsubscribeSnapshot) unsubscribeSnapshot();

      try {
        const userDocRef = doc(db, "users", uid);
        unsubscribeSnapshot = onSnapshot(
          userDocRef,
          async (docSnap) => {
            if (docSnap.exists()) {
              const data = docSnap.data();
              setIsBlocked(data.isBlocked === true);
            } else {
              setIsBlocked(false);

              // If Firebase is configured and user is signed in, register the user document
              if (isFirebaseConfigured() && auth.currentUser) {
                try {
                  const currentFirebaseUser = auth.currentUser;
                  const displayName =
                    currentFirebaseUser.displayName ||
                    currentFirebaseUser.email.split("@")[0];

                  await setDoc(userDocRef, {
                    username: displayName,
                    phone: currentFirebaseUser.phoneNumber || "",
                    isBlocked: false,
                    role: "student",
                    createdAt: serverTimestamp(),
                  });
                  console.log("Registered first-time user in Firestore:", uid);
                } catch (registerErr) {
                  console.warn(
                    "Failed to auto-register user on snapshot:",
                    registerErr,
                  );
                }
              }
            }
            setLoading(false);
          },
          (error) => {
            console.error("Firestore real-time listener error:", error);
            setLoading(false);
          },
        );
      } catch (e) {
        console.error("Failed to setup Firestore listener:", e);
        setLoading(false);
      }
    };

    const initAuth = async () => {
      const hasSimSession = await checkSimulatedSession();

      if (!isFirebaseConfigured()) {
        console.log(
          "Firebase is running in Simulator Mode (placeholder credentials).",
        );
        if (!hasSimSession) {
          setLoading(false);
        }
        return;
      }

      // If Firebase is configured, listen to auth state
      const unsubscribeAuth = onAuthStateChanged(auth, async (firebaseUser) => {
        if (firebaseUser) {
          setIsSimulationMode(false);
          setUser(firebaseUser);
          try {
            const token = await getIdTokenResult(firebaseUser);
            setIsAdmin(
              token.claims.admin === true ||
                token.claims.pyq_admin === true ||
                token.claims.role === "admin",
            );
          } catch (error) {
            console.warn("Could not read administrator claims:", error);
            setIsAdmin(false);
          }
          setupFirestoreListener(firebaseUser.uid);
        } else {
          // If no firebase user, and we don't have a simulated user active
          const simActive = await checkSimulatedSession();
          if (!simActive) {
            setUser(null);
            setIsAdmin(false);
            setIsBlocked(false);
            setLoading(false);
          }
        }
      });

      return () => {
        unsubscribeAuth();
        if (unsubscribeSnapshot) unsubscribeSnapshot();
      };
    };

    initAuth();

    return () => {
      if (unsubscribeSnapshot) unsubscribeSnapshot();
    };
  }, []);

  // Custom function to create user document in Firestore on first login
  const handleUserRegistration = async (uid, username, phone) => {
    if (!isFirebaseConfigured()) {
      console.log(
        "Skipping Firestore registration: placeholder credentials in use.",
      );
      return;
    }

    try {
      const userDocRef = doc(db, "users", uid);
      const userSnap = await getDoc(userDocRef);

      if (!userSnap.exists()) {
        // Create user document with defaults
        await setDoc(userDocRef, {
          username: username || "Student User",
          phone: phone || "",
          isBlocked: false,
          role: "student",
          createdAt: serverTimestamp(),
        });
        console.log("New user document created in Firestore for UID:", uid);
      } else {
        console.log("User document already exists in Firestore for UID:", uid);
      }
    } catch (error) {
      console.error("Error checking/creating user in Firestore:", error);
    }
  };

  // Simulated Login helper (for development & validation)
  const loginSimulated = async (username, phone) => {
    setLoading(true);
    const mockUid = `sim_${Date.now()}`;
    const mockUser = {
      uid: mockUid,
      displayName: username,
      phoneNumber: phone,
      isAnonymous: false,
    };

    try {
      await AsyncStorage.setItem(
        "SAT_simulated_user",
        JSON.stringify(mockUser),
      );
      setUser(mockUser);
      setIsAdmin(false);
      setIsSimulationMode(true);

      // Attempt register user in Firestore if Firebase config is ready
      if (isFirebaseConfigured()) {
        await handleUserRegistration(mockUid, username, phone);
        // Start listening
        const userDocRef = doc(db, "users", mockUid);
        onSnapshot(userDocRef, (docSnap) => {
          if (docSnap.exists()) {
            setIsBlocked(docSnap.data().isBlocked === true);
          }
        });
      } else {
        setIsBlocked(false);
      }
    } catch (err) {
      console.error("Simulation login failed:", err);
    } finally {
      setLoading(false);
    }
  };

  // Standard Login Action
  const loginWithFirebaseUser = async (firebaseUser, username, phone) => {
    setLoading(true);
    setUser(firebaseUser);
    setIsSimulationMode(false);

    // Register user in Firestore
    await handleUserRegistration(firebaseUser.uid, username, phone);
    setLoading(false);
  };

  // Logout action
  const logout = async () => {
    setLoading(true);
    try {
      if (isFirebaseConfigured()) {
        await signOut(auth);
      }
      await AsyncStorage.removeItem("SAT_simulated_user");
      setUser(null);
      setIsAdmin(false);
      setIsBlocked(false);
    } catch (error) {
      console.error("Logout error:", error);
    } finally {
      setLoading(false);
    }
  };

  // Dynamic status update helper for local simulations (e.g. debugging block screens locally)
  const setSimulatedBlockStatus = async (status) => {
    if (user && isSimulationMode) {
      setIsBlocked(status);
      await AsyncStorage.setItem(
        `SAT_blocked_${user.uid}`,
        status ? "true" : "false",
      );

      // Update Firestore if online
      if (isFirebaseConfigured()) {
        try {
          const userDocRef = doc(db, "users", user.uid);
          await setDoc(userDocRef, { isBlocked: status }, { merge: true });
        } catch (e) {
          console.error(
            "Failed to sync simulated block status to Firestore:",
            e,
          );
        }
      }
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isBlocked,
        isAdmin,
        loading,
        isSimulationMode,
        loginSimulated,
        loginWithFirebaseUser,
        logout,
        setSimulatedBlockStatus,
        isFirebaseConfigured: isFirebaseConfigured(),
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
