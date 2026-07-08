import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { COLORS } from '../theme/theme';

export default function RoutineScreen() {
  return (
    <View style={styles.container}>
      <Text style={styles.text}>Routine Screen Placeholder</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
    justifyContent: 'center',
    alignItems: 'center',
  },
  text: {
    color: COLORS.textPrimary,
    fontSize: 18,
  },
});
