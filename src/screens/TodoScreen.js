import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { COLORS } from '../theme/theme';

export default function TodoScreen() {
  return (
    <View style={styles.container}>
      <Text style={styles.text}>To-Do Screen Placeholder</Text>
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
