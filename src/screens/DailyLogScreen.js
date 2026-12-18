import React, { useContext, useState, useEffect } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  Modal,
  Image,
  Alert,
  Platform,
  SafeAreaView,
  ScrollView,
  ActivityIndicator,
  Linking,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Calendar } from 'react-native-calendars';
import * as ImagePicker from 'expo-image-picker';
import * as Location from 'expo-location';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { AppContext } from '../context/AppContext';
import { COLORS, SPACING, SIZES } from '../theme/theme';

export default function DailyLogScreen({ navigation }) {
  const { isDarkMode } = useContext(AppContext);
  const [logs, setLogs] = useState({});
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);

  // Detail Modal States
  const [detailsModalVisible, setDetailsModalVisible] = useState(false);
  const [selectedDate, setSelectedDate] = useState('');
  const [selectedRecord, setSelectedRecord] = useState(null);

  // Dynamic Theme Colors
  const bgStyle = isDarkMode ? '#0F172A' : COLORS.background;
  const cardStyle = isDarkMode ? '#1E293B' : COLORS.cardBg;
  const textPrimaryStyle = isDarkMode ? '#F8FAFC' : COLORS.textPrimary;
  const textSecondaryStyle = isDarkMode ? '#94A3B8' : COLORS.textSecondary;
  const borderStyle = isDarkMode ? '#334155' : COLORS.divider;

  // Format today's date in YYYY-MM-DD
  const getTodayString = () => {
    const d = new Date();
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  // Load logs on mount
  useEffect(() => {
    const loadLogs = async () => {
      try {
        const stored = await AsyncStorage.getItem('SAT_daily_logs');
        if (stored) {
          setLogs(JSON.parse(stored));
        }
      } catch (e) {
        console.error('Failed to load daily logs:', e);
      } finally {
        setLoading(false);
      }
    };
    loadLogs();
  }, []);

  // Save logs helper
  const saveLogs = async (updatedLogs) => {
    try {
      setLogs(updatedLogs);
      await AsyncStorage.setItem('SAT_daily_logs', JSON.stringify(updatedLogs));
    } catch (e) {
      console.error('Failed to save daily logs:', e);
      Alert.alert('Error', 'Failed to save attendance logs.');
    }
  };

  // Mark today as Absent
  const handleMarkAbsent = async () => {
    const today = getTodayString();
    
    // Check if record already exists for today
    if (logs[today]) {
      const confirmOver = Platform.OS === 'web' 
        ? window.confirm('Overwrite record?\n\nYou have already marked attendance for today. Overwrite it?')
        : await new Promise((resolve) => {
            Alert.alert(
              'Overwrite Record',
              'You have already marked attendance for today. Do you want to overwrite it?',
              [
                { text: 'Cancel', onPress: () => resolve(false), style: 'cancel' },
                { text: 'Overwrite', onPress: () => resolve(true) }
              ]
            );
          });
      if (!confirmOver) return;
    }

    const updated = {
      ...logs,
      [today]: {
        status: 'absent',
        timestamp: new Date().toLocaleTimeString(),
      }
    };
    await saveLogs(updated);
    Alert.alert('Success', 'Marked as Absent for today.');
  };

  // Mark today as Present (with Location + Camera picture)
  const handleMarkPresent = async () => {
    const today = getTodayString();

    if (logs[today]) {
      const confirmOver = Platform.OS === 'web' 
        ? window.confirm('Overwrite record?\n\nYou have already marked attendance for today. Overwrite it?')
        : await new Promise((resolve) => {
            Alert.alert(
              'Overwrite Record',
              'You have already marked attendance for today. Do you want to overwrite it?',
              [
                { text: 'Cancel', onPress: () => resolve(false), style: 'cancel' },
                { text: 'Overwrite', onPress: () => resolve(true) }
              ]
            );
          });
      if (!confirmOver) return;
    }

    setActionLoading(true);

    try {
      // 1. Request Camera and Location Permissions
      if (Platform.OS !== 'web') {
        const { status: cameraStatus } = await ImagePicker.requestCameraPermissionsAsync();
        const { status: locationStatus } = await Location.requestForegroundPermissionsAsync();
        
        if (cameraStatus !== 'granted' || locationStatus !== 'granted') {
          Alert.alert(
            'Permissions Required',
            'Camera and Location access are required to mark attendance as Present.'
          );
          setActionLoading(false);
          return;
        }
      }

      // 2. Launch Camera (or library on web fallback)
      let photoResult;
      if (Platform.OS === 'web') {
        photoResult = await ImagePicker.launchImageLibraryAsync({
          mediaTypes: ImagePicker.MediaTypeOptions.Images,
          allowsEditing: true,
          aspect: [1, 1],
          quality: 0.8,
        });
      } else {
        photoResult = await ImagePicker.launchCameraAsync({
          allowsEditing: true,
          aspect: [1, 1],
          quality: 0.8,
        });
      }

      if (photoResult.canceled || !photoResult.assets || photoResult.assets.length === 0) {
        setActionLoading(false);
        return;
      }

      const photoUri = photoResult.assets[0].uri;

      // 3. Fetch GPS Location coordinates
      let locationCoords = { latitude: 25.6186, longitude: 85.1741 }; // Fallback (NIT Patna coordinates)
      try {
        const location = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.Balanced,
          timeout: 6000,
        });
        if (location && location.coords) {
          locationCoords = {
            latitude: location.coords.latitude,
            longitude: location.coords.longitude,
          };
        }
      } catch (locErr) {
        console.warn('GPS location request failed, using fallbacks:', locErr);
      }

      // 4. Save record
      const updated = {
        ...logs,
        [today]: {
          status: 'present',
          photo: photoUri,
          location: locationCoords,
          timestamp: new Date().toLocaleTimeString(),
        }
      };

      await saveLogs(updated);
      Alert.alert('Success', 'Successfully marked as Present for today!');
    } catch (err) {
      console.error('Mark present error:', err);
      Alert.alert('Error', 'Failed to capture details and save attendance.');
    } finally {
      setActionLoading(false);
    }
  };

  // Day Press on Calendar
  const handleDayPress = (day) => {
    const record = logs[day.dateString];
    if (record) {
      setSelectedDate(day.dateString);
      setSelectedRecord(record);
      setDetailsModalVisible(true);
    }
  };

  // Delete Log Record
  const handleDeleteRecord = async () => {
    const title = "Delete Attendance Log";
    const message = `Are you sure you want to delete the record for ${selectedDate}?`;

    if (Platform.OS === 'web') {
      const confirmDel = window.confirm(`${title}\n\n${message}`);
      if (confirmDel) {
        const updated = { ...logs };
        delete updated[selectedDate];
        await saveLogs(updated);
        setDetailsModalVisible(false);
        Alert.alert('Deleted', 'Record removed successfully.');
      }
    } else {
      Alert.alert(
        title,
        message,
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Delete',
            style: 'destructive',
            onPress: async () => {
              const updated = { ...logs };
              delete updated[selectedDate];
              await saveLogs(updated);
              setDetailsModalVisible(false);
              Alert.alert('Deleted', 'Record removed successfully.');
            },
          },
        ]
      );
    }
  };

  // Format markedDates mapping YYYY-MM-DD to react-native-calendars structure
  const getMarkedDates = () => {
    const marked = {};
    Object.keys(logs).forEach((date) => {
      const record = logs[date];
      if (record.status === 'present') {
        marked[date] = {
          selected: true,
          selectedColor: '#10B981', // Solid Green Background
          selectedTextColor: COLORS.white,
          dotColor: '#10B981',
        };
      } else if (record.status === 'absent') {
        marked[date] = {
          selected: true,
          selectedColor: '#EF4444', // Solid Red Background
          selectedTextColor: COLORS.white,
          dotColor: '#EF4444',
        };
      }
    });
    return marked;
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: bgStyle }]}>
      {/* Custom Header */}
      <View style={[styles.header, { backgroundColor: cardStyle, borderBottomColor: borderStyle }]}>
        <TouchableOpacity
          style={[styles.headerBtn, { backgroundColor: isDarkMode ? '#334155' : '#EFF6FF' }]}
          onPress={() => navigation.goBack()}
          activeOpacity={0.7}
        >
          <Ionicons name="chevron-back" size={24} color={textPrimaryStyle} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: textPrimaryStyle }]}>Daily Log</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Present/Absent Actions Bar */}
        <View style={styles.buttonBar}>
          <TouchableOpacity
            style={[styles.actionBtn, styles.presentBtn]}
            onPress={handleMarkPresent}
            disabled={actionLoading}
            activeOpacity={0.8}
          >
            {actionLoading ? (
              <ActivityIndicator color={COLORS.white} />
            ) : (
              <>
                <Ionicons name="checkmark-circle-outline" size={20} color={COLORS.white} style={{ marginRight: 6 }} />
                <Text style={styles.btnText}>Mark Present</Text>
              </>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.actionBtn, styles.absentBtn]}
            onPress={handleMarkAbsent}
            disabled={actionLoading}
            activeOpacity={0.8}
          >
            <Ionicons name="close-circle-outline" size={20} color={COLORS.white} style={{ marginRight: 6 }} />
            <Text style={styles.btnText}>Mark Absent</Text>
          </TouchableOpacity>
        </View>

        {/* Loading Indicator */}
        {loading ? (
          <ActivityIndicator size="large" color={COLORS.primary} style={{ marginTop: 40 }} />
        ) : (
          <View style={[styles.calendarContainer, { borderColor: borderStyle }]}>
            <Calendar
              markedDates={getMarkedDates()}
              onDayPress={handleDayPress}
              theme={{
                calendarBackground: cardStyle,
                textSectionTitleColor: textSecondaryStyle,
                selectedDayBackgroundColor: COLORS.primary,
                selectedDayTextColor: COLORS.white,
                todayTextColor: COLORS.primary,
                dayTextColor: textPrimaryStyle,
                textDisabledColor: isDarkMode ? '#475569' : '#CBD5E1',
                dotColor: COLORS.primary,
                selectedDotColor: COLORS.white,
                arrowColor: COLORS.primary,
                disabledArrowColor: '#d9e1e8',
                monthTextColor: textPrimaryStyle,
                indicatorColor: COLORS.primary,
                textDayFontWeight: '500',
                textMonthFontWeight: 'bold',
                textDayHeaderFontWeight: '600',
                textDayFontSize: 14,
                textMonthFontSize: 16,
                textDayHeaderFontSize: 12,
              }}
            />
          </View>
        )}

        <Text style={[styles.hintText, { color: textSecondaryStyle }]}>
          💡 Tapping a marked date on the calendar allows you to view details, verify coordinates, or clear log history.
        </Text>
      </ScrollView>

      {/* Record Details Modal */}
      <Modal
        visible={detailsModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setDetailsModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, { backgroundColor: cardStyle, borderColor: borderStyle }]}>
            <Text style={[styles.modalTitle, { color: textPrimaryStyle }]}>Attendance Details</Text>
            
            <View style={styles.modalContent}>
              <View style={styles.detailRow}>
                <Text style={[styles.detailLabel, { color: textSecondaryStyle }]}>Date:</Text>
                <Text style={[styles.detailValue, { color: textPrimaryStyle }]}>{selectedDate}</Text>
              </View>

              <View style={styles.detailRow}>
                <Text style={[styles.detailLabel, { color: textSecondaryStyle }]}>Status:</Text>
                <Text
                  style={[
                    styles.detailValue,
                    {
                      color: selectedRecord?.status === 'present' ? '#10B981' : '#EF4444',
                      fontWeight: 'bold',
                      textTransform: 'uppercase',
                    },
                  ]}
                >
                  {selectedRecord?.status}
                </Text>
              </View>

              {selectedRecord?.timestamp && (
                <View style={styles.detailRow}>
                  <Text style={[styles.detailLabel, { color: textSecondaryStyle }]}>Time marked:</Text>
                  <Text style={[styles.detailValue, { color: textPrimaryStyle }]}>{selectedRecord.timestamp}</Text>
                </View>
              )}

              {selectedRecord?.status === 'present' && (
                <>
                  {/* Photo Preview */}
                  <Text style={[styles.subSectionTitle, { color: textSecondaryStyle }]}>Selfie Proof</Text>
                  {selectedRecord.photo ? (
                    <Image source={{ uri: selectedRecord.photo }} style={styles.photoPreview} resizeMode="cover" />
                  ) : (
                    <Text style={{ color: textSecondaryStyle }}>No photo captured.</Text>
                  )}

                  {/* Coordinates Info */}
                  <Text style={[styles.subSectionTitle, { color: textSecondaryStyle }]}>Location coordinates</Text>
                  <View style={[styles.locationBox, { backgroundColor: bgStyle, borderColor: borderStyle }]}>
                    <Ionicons name="location-outline" size={16} color={COLORS.primary} style={{ marginRight: 6 }} />
                    <Text style={[styles.coordsText, { color: textPrimaryStyle }]}>
                      Lat: {selectedRecord.location?.latitude?.toFixed(5) || '—'}
                      {'\n'}
                      Lng: {selectedRecord.location?.longitude?.toFixed(5) || '—'}
                    </Text>
                  </View>

                  {selectedRecord.location?.latitude && selectedRecord.location?.longitude ? (
                    <TouchableOpacity
                      style={styles.viewOnMapBtn}
                      onPress={() => {
                        const url = `https://www.google.com/maps/search/?api=1&query=${selectedRecord.location.latitude},${selectedRecord.location.longitude}`;
                        Linking.openURL(url).catch((err) => {
                          console.error("Failed to open map URL:", err);
                          Alert.alert("Error", "Failed to open map application.");
                        });
                      }}
                      activeOpacity={0.7}
                    >
                      <Ionicons name="map-outline" size={16} color={COLORS.primary} style={{ marginRight: 4 }} />
                      <Text style={[styles.viewOnMapText, { color: COLORS.primary }]}>View on Map</Text>
                    </TouchableOpacity>
                  ) : null}
                </>
              )}
            </View>

            {/* Modal actions */}
            <View style={styles.modalActions}>
              <TouchableOpacity
                style={[styles.modalBtn, styles.deleteBtn]}
                onPress={handleDeleteRecord}
                activeOpacity={0.7}
              >
                <Text style={styles.deleteBtnText}>Delete Record</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalBtn, styles.closeBtn]}
                onPress={() => setDetailsModalVisible(false)}
                activeOpacity={0.7}
              >
                <Text style={styles.closeBtnText}>Close</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.md,
    height: 56,
    borderBottomWidth: 1,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
  },
  headerBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  scrollContent: {
    padding: SPACING.md,
    paddingBottom: 60,
  },
  buttonBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: SPACING.lg,
  },
  actionBtn: {
    flex: 1,
    height: 50,
    borderRadius: SIZES.radiusMd,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 2,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
  },
  presentBtn: {
    backgroundColor: '#10B981',
    marginRight: 6,
    shadowColor: '#10B981',
  },
  absentBtn: {
    backgroundColor: '#EF4444',
    marginLeft: 6,
    shadowColor: '#EF4444',
  },
  btnText: {
    color: COLORS.white,
    fontWeight: 'bold',
    fontSize: 14,
  },
  calendarContainer: {
    borderWidth: 1,
    borderRadius: SIZES.radiusLg,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.03,
    shadowRadius: 10,
    elevation: 2,
  },
  hintText: {
    fontSize: 11,
    marginTop: SPACING.md,
    textAlign: 'center',
    lineHeight: 16,
  },
  // Modal layout
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: SPACING.lg,
  },
  modalCard: {
    width: '100%',
    maxWidth: 340,
    borderRadius: SIZES.radiusLg,
    borderWidth: 1,
    padding: SPACING.lg,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.1,
    shadowRadius: 20,
    elevation: 10,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: SPACING.md,
    textAlign: 'center',
  },
  modalContent: {
    marginVertical: SPACING.sm,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  detailLabel: {
    fontSize: 13,
    fontWeight: '600',
  },
  detailValue: {
    fontSize: 13,
    fontWeight: '600',
  },
  subSectionTitle: {
    fontSize: 12,
    fontWeight: '700',
    marginTop: 12,
    marginBottom: 6,
  },
  photoPreview: {
    width: '100%',
    height: 160,
    borderRadius: SIZES.radiusMd,
    marginBottom: 6,
  },
  locationBox: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 10,
    borderRadius: SIZES.radiusMd,
    borderWidth: 1,
  },
  coordsText: {
    fontSize: 11,
    fontWeight: '500',
    lineHeight: 16,
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: SPACING.lg,
  },
  modalBtn: {
    flex: 1,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  deleteBtn: {
    backgroundColor: '#FEE2E2',
    borderWidth: 1,
    borderColor: '#FCA5A5',
    marginRight: 6,
  },
  closeBtn: {
    backgroundColor: COLORS.primary,
    marginLeft: 6,
  },
  deleteBtnText: {
    color: COLORS.error,
    fontWeight: 'bold',
    fontSize: 13,
  },
  closeBtnText: {
    color: COLORS.white,
    fontWeight: 'bold',
    fontSize: 13,
  },
  viewOnMapBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 10,
    paddingVertical: 6,
  },
  viewOnMapText: {
    fontSize: 12,
    fontWeight: 'bold',
    textDecorationLine: 'underline',
  },
});
