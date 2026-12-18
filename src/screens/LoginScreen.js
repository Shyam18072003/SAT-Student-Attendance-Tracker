import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Alert,
  StatusBar,
  ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { signInWithEmailAndPassword, createUserWithEmailAndPassword, updateProfile, signOut } from 'firebase/auth';
import { auth } from '../config/firebaseConfig';

const LoginScreen = () => {
  // State Management
  const [isLoginMode, setIsLoginMode] = useState(true);
  const [isLoading, setIsLoading] = useState(false);

  // Form States
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  // Password Visibility
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // Core Authentication Handler
  const handleAuth = async () => {
    // Common validations
    if (!email.trim()) {
      Alert.alert("Required", "Kripya apna email address daalein.");
      return;
    }
    if (!password) {
      Alert.alert("Required", "Kripya apna password daalein.");
      return;
    }

    setIsLoading(true);

    try {
      if (isLoginMode) {
        // --- LOGIN LOGIC ---
        console.log("Login button dabaya gaya...");

        const userCredential = await signInWithEmailAndPassword(auth, email.trim(), password);

        console.log("Login Success! User UID:", userCredential.user.uid);
        Alert.alert("Success", "Firebase ne login pass kar diya hai!");

      } else {
        // ─── SIGN UP FLOW ───
        if (!name.trim()) {
          Alert.alert("Required", "Kripya apna naam daalein.");
          setIsLoading(false);
          return;
        }
        if (password.length < 6) {
          Alert.alert("Weak Password", "Password kam se kam 6 characters ka hona chahiye.");
          setIsLoading(false);
          return;
        }
        if (password !== confirmPassword) {
          Alert.alert("Mismatch", "Passwords match nahi ho rahe hain!");
          setIsLoading(false);
          return;
        }

        // 1. Create the account
        const userCredential = await createUserWithEmailAndPassword(auth, email.trim(), password);

        // 2. Set the display name
        await updateProfile(userCredential.user, { displayName: name.trim() });

        // 3. CRITICAL: Sign out immediately to prevent auto-login
        await signOut(auth);

        // 4. Switch UI to Login mode, keep email pre-filled
        setIsLoginMode(true);
        setPassword('');
        setConfirmPassword('');
        setShowPassword(false);
        setShowConfirmPassword(false);
        // email is intentionally NOT cleared so it stays pre-filled

        // 5. Inform the user
        Alert.alert("Success", "Account created successfully! Please enter your password to login.");
      }
    } catch (error) {
      const errorCode = error.code || "";
      console.log("Firebase Auth Error:", errorCode, error.message);

      if (errorCode === 'auth/invalid-credential' || errorCode === 'auth/invalid-login-credentials') {
        Alert.alert("Login Failed", "Email ya Password galat hai.");
      } else if (errorCode === 'auth/email-already-in-use') {
        Alert.alert("Error", "Yeh email pehle se registered hai. Kripya login karein.");
      } else if (errorCode === 'auth/weak-password') {
        Alert.alert("Weak Password", "Password kam se kam 6 characters ka hona chahiye.");
      } else if (errorCode === 'auth/invalid-email') {
        Alert.alert("Invalid Email", "Kripya ek sahi email format daalein.");
      } else if (errorCode === 'auth/user-not-found') {
        Alert.alert("Not Found", "Yeh account nahi mila. Kripya pehle account banayein.");
      } else if (errorCode === 'auth/wrong-password') {
        Alert.alert("Wrong Password", "Aapne galat password enter kiya hai.");
      } else if (errorCode === 'auth/network-request-failed') {
        Alert.alert("Network Error", "Internet connection check karein.");
      } else {
        Alert.alert("Error", error.message || "Kuch galat ho gaya, dobara try karein.");
      }
    } finally {
      setIsLoading(false);
    }
  };

  // Toggle between Login and Sign Up
  const toggleMode = () => {
    setIsLoginMode(!isLoginMode);
    setPassword('');
    setConfirmPassword('');
    setShowPassword(false);
    setShowConfirmPassword(false);
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <StatusBar barStyle="light-content" backgroundColor="#111520" />
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >

        {/* ─── HEADER ─── */}
        <View style={styles.headerContainer}>
          <View style={styles.logoCircle}>
            <Ionicons name="school" size={42} color="#5C88FF" />
          </View>
          <Text style={styles.appTitle}>Attendance Tracker</Text>
          <Text style={styles.appSubtitle}>
            {isLoginMode ? 'Welcome back! Login to your account' : 'Create your new account'}
          </Text>
        </View>

        {/* ─── FORM ─── */}
        <View style={styles.formContainer}>

          {/* Name Input (Sign Up only) */}
          {!isLoginMode && (
            <View style={styles.inputWrapper}>
              <Ionicons name="person-outline" size={20} color="#5C6B8A" style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="Full Name"
                placeholderTextColor="#5C6B8A"
                value={name}
                onChangeText={setName}
                autoCorrect={false}
              />
            </View>
          )}

          {/* Email Input */}
          <View style={styles.inputWrapper}>
            <Ionicons name="mail-outline" size={20} color="#5C6B8A" style={styles.inputIcon} />
            <TextInput
              style={styles.input}
              placeholder="Email Address"
              placeholderTextColor="#5C6B8A"
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
            />
          </View>

          {/* Password Input */}
          <View style={styles.inputWrapper}>
            <Ionicons name="lock-closed-outline" size={20} color="#5C6B8A" style={styles.inputIcon} />
            <TextInput
              style={styles.input}
              placeholder="Password"
              placeholderTextColor="#5C6B8A"
              value={password}
              onChangeText={setPassword}
              secureTextEntry={!showPassword}
              autoCapitalize="none"
            />
            <TouchableOpacity onPress={() => setShowPassword(!showPassword)} style={styles.eyeIcon}>
              <Ionicons
                name={showPassword ? 'eye-outline' : 'eye-off-outline'}
                size={20}
                color="#5C6B8A"
              />
            </TouchableOpacity>
          </View>

          {/* Confirm Password Input (Sign Up only) */}
          {!isLoginMode && (
            <View style={styles.inputWrapper}>
              <Ionicons name="lock-closed-outline" size={20} color="#5C6B8A" style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="Confirm Password"
                placeholderTextColor="#5C6B8A"
                value={confirmPassword}
                onChangeText={setConfirmPassword}
                secureTextEntry={!showConfirmPassword}
                autoCapitalize="none"
              />
              <TouchableOpacity onPress={() => setShowConfirmPassword(!showConfirmPassword)} style={styles.eyeIcon}>
                <Ionicons
                  name={showConfirmPassword ? 'eye-outline' : 'eye-off-outline'}
                  size={20}
                  color="#5C6B8A"
                />
              </TouchableOpacity>
            </View>
          )}

          {/* Main Action Button */}
          <TouchableOpacity
            style={[styles.mainButton, isLoading && styles.mainButtonDisabled]}
            onPress={handleAuth}
            activeOpacity={0.8}
            disabled={isLoading}
          >
            {isLoading ? (
              <ActivityIndicator color="#FFFFFF" size="small" />
            ) : (
              <Text style={styles.mainButtonText}>
                {isLoginMode ? 'Login' : 'Create Account'}
              </Text>
            )}
          </TouchableOpacity>

          {/* Mode Toggle */}
          <View style={styles.toggleContainer}>
            <Text style={styles.toggleText}>
              {isLoginMode ? "Don't have an account? " : 'Already have an account? '}
            </Text>
            <TouchableOpacity onPress={toggleMode}>
              <Text style={styles.toggleTextBold}>
                {isLoginMode ? 'Create one' : 'Login here'}
              </Text>
            </TouchableOpacity>
          </View>

        </View>

        {/* ─── FOOTER ─── */}
        <Text style={styles.footerText}>
          Secured by Firebase Authentication
        </Text>

      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#111520',
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: 24,
    paddingVertical: 40,
  },

  // ─── Header ───
  headerContainer: {
    alignItems: 'center',
    marginBottom: 36,
  },
  logoCircle: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: 'rgba(92, 136, 255, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 18,
    borderWidth: 1.5,
    borderColor: 'rgba(92, 136, 255, 0.25)',
  },
  appTitle: {
    fontSize: 28,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: 0.3,
    marginBottom: 8,
  },
  appSubtitle: {
    fontSize: 14,
    color: '#7A8599',
    fontWeight: '500',
  },

  // ─── Form ───
  formContainer: {
    width: '100%',
    maxWidth: 420,
    alignSelf: 'center',
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1C2333',
    borderRadius: 28,
    marginBottom: 14,
    paddingHorizontal: 18,
    height: 56,
    borderWidth: 1,
    borderColor: '#2A344A',
  },
  inputIcon: {
    marginRight: 12,
  },
  input: {
    flex: 1,
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '500',
  },
  eyeIcon: {
    padding: 6,
  },

  // ─── Button ───
  mainButton: {
    backgroundColor: '#5C88FF',
    borderRadius: 28,
    height: 56,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 8,
    shadowColor: '#5C88FF',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 10,
    elevation: 8,
  },
  mainButtonDisabled: {
    opacity: 0.7,
  },
  mainButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 0.5,
  },

  // ─── Toggle ───
  toggleContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 24,
  },
  toggleText: {
    color: '#7A8599',
    fontSize: 14,
  },
  toggleTextBold: {
    color: '#A78BFA',
    fontSize: 14,
    fontWeight: '700',
  },

  // ─── Footer ───
  footerText: {
    fontSize: 11,
    color: '#3D4A63',
    textAlign: 'center',
    marginTop: 32,
    fontWeight: '500',
    letterSpacing: 0.5,
  },
});

export default LoginScreen;