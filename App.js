import React, { useContext } from 'react';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { NavigationContainer, DefaultTheme, DarkTheme, createNavigationContainerRef } from '@react-navigation/native';
import AppNavigator from './src/navigation/AppNavigator';
import { AppProvider, AppContext } from './src/context/AppContext';
import { AuthProvider } from './src/context/AuthContext';
import GlobalMenuModal from './src/components/GlobalMenuModal';
import { COLORS } from './src/theme/theme';

// Expose a global navigation reference to navigate from drawers/modals outside screen stacks
export const navigationRef = createNavigationContainerRef();

// Define a premium light theme configuration matching our design system
const customLightTheme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    primary: COLORS.primary,
    background: COLORS.background,
    card: COLORS.cardBg,
    text: COLORS.textPrimary,
    border: COLORS.divider,
    notification: COLORS.secondary,
  },
};

// Define a premium dark theme configuration
const customDarkTheme = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    primary: COLORS.primary,
    background: '#0F172A', // Slate 900
    card: '#1E293B', // Slate 800
    text: '#F8FAFC', // Slate 50
    border: '#334155', // Slate 700
    notification: COLORS.secondary,
  },
};

function MainApp() {
  const { isDarkMode } = useContext(AppContext);
  const currentTheme = isDarkMode ? customDarkTheme : customLightTheme;
  const statusStyle = isDarkMode ? 'light' : 'dark';
  const statusBg = isDarkMode ? '#0F172A' : COLORS.background;

  return (
    <NavigationContainer ref={navigationRef} theme={currentTheme}>
      <StatusBar style={statusStyle} backgroundColor={statusBg} />
      <AppNavigator />
      <GlobalMenuModal />
    </NavigationContainer>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppProvider>
        <SafeAreaProvider>
          <MainApp />
        </SafeAreaProvider>
      </AppProvider>
    </AuthProvider>
  );
}
