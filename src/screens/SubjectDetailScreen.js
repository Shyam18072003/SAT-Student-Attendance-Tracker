import React, { useContext, useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  Image,
  Alert,
  Platform,
  SafeAreaView,
  ScrollView,
  Modal,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import ImageViewer from 'react-native-image-zoom-viewer';
import { AppContext } from '../context/AppContext';
import { COLORS, SPACING, SIZES } from '../theme/theme';

export default function SubjectDetailScreen({ route, navigation }) {
  const { subjectId, subjectName } = route.params;
  const { isDarkMode, subjects, updateSubject } = useContext(AppContext);

  // Modal zoom state
  const [zoomVisible, setZoomVisible] = useState(false);

  // Retrieve latest subject data from global context
  const currentSubject = subjects.find((s) => s.id === subjectId) || { name: subjectName };

  // Dynamic Theme Colors
  const bgStyle = isDarkMode ? '#0F172A' : COLORS.background;
  const cardStyle = isDarkMode ? '#1E293B' : COLORS.cardBg;
  const textPrimaryStyle = isDarkMode ? '#F8FAFC' : COLORS.textPrimary;
  const textSecondaryStyle = isDarkMode ? '#94A3B8' : COLORS.textSecondary;
  const borderStyle = isDarkMode ? '#334155' : COLORS.divider;

  const handlePickToCImage = async () => {
    if (Platform.OS !== 'web') {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission Denied', 'Gallery access is required to upload a Table of Contents.');
        return;
      }
    }

    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true, // Native cropper overlay
        aspect: [1, 1],
        quality: 1,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        updateSubject(subjectId, { tocImage: result.assets[0].uri });
        Alert.alert('Success', 'Table of Contents updated.');
      }
    } catch (e) {
      console.error('ToC Image pick error:', e);
      Alert.alert('Error', 'Failed to select image.');
    }
  };

  const handleRemoveToCImage = () => {
    const title = "Remove Image";
    const message = "Are you sure you want to clear the Table of Contents image?";

    if (Platform.OS === 'web') {
      const confirmRemove = window.confirm(`${title}\n\n${message}`);
      if (confirmRemove) {
        updateSubject(subjectId, { tocImage: null });
      }
    } else {
      Alert.alert(
        title,
        message,
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Remove',
            style: 'destructive',
            onPress: () => updateSubject(subjectId, { tocImage: null }),
          },
        ]
      );
    }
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
        <Text style={[styles.headerTitle, { color: textPrimaryStyle }]} numberOfLines={1}>
          {currentSubject.name}
        </Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <Text style={[styles.sectionTitle, { color: textPrimaryStyle }]}>Table of Contents</Text>

        {currentSubject.tocImage ? (
          /* Populated ToC Image State */
          <View style={styles.imageContainer}>
            <TouchableOpacity
              style={[styles.imageWrapper, { borderColor: borderStyle, backgroundColor: cardStyle }]}
              onPress={() => setZoomVisible(true)}
              activeOpacity={0.9}
            >
              <Image
                source={{ uri: currentSubject.tocImage }}
                style={styles.tocImage}
                resizeMode="contain"
              />
              <View style={styles.zoomIndicator}>
                <Ionicons name="scan-outline" size={18} color={COLORS.white} />
                <Text style={styles.zoomIndicatorText}>Tap to Zoom</Text>
              </View>
            </TouchableOpacity>

            <View style={styles.actionRow}>
              <TouchableOpacity
                style={[styles.actionBtn, styles.updateBtn]}
                onPress={handlePickToCImage}
                activeOpacity={0.8}
              >
                <Ionicons name="image-outline" size={18} color={COLORS.white} style={{ marginRight: 6 }} />
                <Text style={styles.btnText}>Update Image</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.actionBtn, styles.removeBtn]}
                onPress={handleRemoveToCImage}
                activeOpacity={0.8}
              >
                <Ionicons name="trash-outline" size={18} color={COLORS.error} style={{ marginRight: 6 }} />
                <Text style={[styles.btnText, { color: COLORS.error }]}>Remove</Text>
              </TouchableOpacity>
            </View>
          </View>
        ) : (
          /* Empty ToC Image State Placeholders */
          <View style={styles.emptyContainer}>
            <View style={[styles.dashedBox, { backgroundColor: cardStyle, borderColor: borderStyle }]}>
              <Ionicons name="document-text-outline" size={56} color={textSecondaryStyle} style={{ marginBottom: SPACING.md }} />
              <Text style={[styles.emptyLabel, { color: textSecondaryStyle }]}>No Table of Contents Uploaded</Text>
              <Text style={[styles.emptySubLabel, { color: textSecondaryStyle }]}>
                Upload a picture of the index page to keep track of topics.
              </Text>
            </View>

            <TouchableOpacity
              style={styles.uploadBtn}
              onPress={handlePickToCImage}
              activeOpacity={0.8}
            >
              <Ionicons name="cloud-upload-outline" size={20} color={COLORS.white} style={{ marginRight: 8 }} />
              <Text style={styles.uploadBtnText}>Upload Table of Contents</Text>
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>

      {/* Full-screen Zoom Modal */}
      {currentSubject.tocImage && (
        <Modal
          visible={zoomVisible}
          transparent={true}
          onRequestClose={() => setZoomVisible(false)}
          animationType="fade"
        >
          <View style={styles.zoomModalContainer}>
            <ImageViewer
              imageUrls={[{ url: currentSubject.tocImage }]}
              onCancel={() => setZoomVisible(false)}
              enableSwipeDown={true}
              saveToLocalByLongPress={false}
              renderHeader={() => (
                <SafeAreaView style={styles.zoomHeader}>
                  <TouchableOpacity
                    style={styles.closeZoomBtn}
                    onPress={() => setZoomVisible(false)}
                    activeOpacity={0.7}
                  >
                    <Ionicons name="close" size={32} color={COLORS.white} />
                  </TouchableOpacity>
                </SafeAreaView>
              )}
            />
          </View>
        </Modal>
      )}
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
    flex: 1,
    textAlign: 'center',
  },
  scrollContent: {
    padding: SPACING.md,
    paddingBottom: 60,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: SPACING.md,
  },
  imageContainer: {
    alignItems: 'center',
    width: '100%',
  },
  imageWrapper: {
    width: '100%',
    height: 380,
    borderRadius: SIZES.radiusLg,
    borderWidth: 1,
    padding: SPACING.sm,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.03,
    shadowRadius: 10,
    elevation: 2,
    position: 'relative',
  },
  tocImage: {
    width: '100%',
    height: '100%',
    borderRadius: SIZES.radiusMd,
  },
  zoomIndicator: {
    position: 'absolute',
    bottom: 12,
    right: 12,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    borderRadius: 16,
    paddingVertical: 4,
    paddingHorizontal: 10,
    flexDirection: 'row',
    alignItems: 'center',
  },
  zoomIndicatorText: {
    color: COLORS.white,
    fontSize: 10,
    fontWeight: 'bold',
    marginLeft: 4,
  },
  actionRow: {
    flexDirection: 'row',
    width: '100%',
    justifyContent: 'space-between',
    marginTop: SPACING.md,
  },
  actionBtn: {
    height: 48,
    borderRadius: 24,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 2,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
  },
  updateBtn: {
    backgroundColor: COLORS.primary,
    width: '60%',
    shadowColor: COLORS.primary,
  },
  removeBtn: {
    backgroundColor: '#FEE2E2',
    borderWidth: 1,
    borderColor: '#FCA5A5',
    width: '35%',
    shadowColor: '#EF4444',
  },
  btnText: {
    color: COLORS.white,
    fontWeight: 'bold',
    fontSize: 14,
  },
  emptyContainer: {
    alignItems: 'center',
    width: '100%',
  },
  dashedBox: {
    width: '100%',
    height: 280,
    borderRadius: SIZES.radiusLg,
    borderWidth: 2,
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
    padding: SPACING.lg,
    marginBottom: SPACING.lg,
  },
  emptyLabel: {
    fontSize: 15,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  emptySubLabel: {
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 18,
  },
  uploadBtn: {
    backgroundColor: COLORS.primary,
    height: 50,
    borderRadius: 25,
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 6,
    elevation: 3,
  },
  uploadBtnText: {
    color: COLORS.white,
    fontWeight: 'bold',
    fontSize: 15,
  },
  // Zoom Viewer styles
  zoomModalContainer: {
    flex: 1,
    backgroundColor: '#000',
  },
  zoomHeader: {
    position: 'absolute',
    top: Platform.OS === 'android' ? 24 : 45,
    right: 20,
    zIndex: 9999,
  },
  closeZoomBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.4)',
  },
});
