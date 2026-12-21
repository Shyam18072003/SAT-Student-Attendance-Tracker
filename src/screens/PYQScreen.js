import React, {
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  ActivityIndicator,
  Linking,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import * as DocumentPicker from "expo-document-picker";
import { useFocusEffect } from "@react-navigation/native";
import { AppContext } from "../context/AppContext";
import { useAuth } from "../context/AuthContext";
import { COLORS, SPACING, SIZES } from "../theme/theme";
import {
  fetchPyqHierarchy,
  fetchPyqPapers,
  getEquivalentPyqSubjectIds,
  subscribeToPyqChanges,
  uploadPyqPaper,
} from "../services/pyqService";

const LEVELS = [
  { key: "pyq_universities", label: "University", parentField: null },
  { key: "pyq_colleges", label: "College", parentField: "university_id" },
  { key: "pyq_branches", label: "Branch", parentField: "college_id" },
  { key: "pyq_semesters", label: "Semester", parentField: "branch_id" },
  { key: "pyq_subjects", label: "Subject", parentField: "semester_id" },
];
const SELECTION_KEYS = [
  "universityId",
  "collegeId",
  "branchId",
  "semesterId",
  "subjectId",
];
const EMPTY_HIERARCHY = Object.fromEntries(LEVELS.map(({ key }) => [key, []]));

function SelectModal({
  visible,
  title,
  options,
  selectedId,
  onClose,
  onSelect,
  colors,
}) {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.modalOverlay}>
        <View
          style={[
            styles.modalCard,
            { backgroundColor: colors.card, borderColor: colors.border },
          ]}
        >
          <View style={styles.modalHeader}>
            <Text style={[styles.modalTitle, { color: colors.text }]}>
              {title}
            </Text>
            <TouchableOpacity
              onPress={onClose}
              accessibilityLabel="Close selection"
            >
              <Ionicons name="close" size={22} color={colors.subtle} />
            </TouchableOpacity>
          </View>
          <ScrollView style={styles.optionsList}>
            {options.length === 0 ? (
              <Text style={[styles.emptyOption, { color: colors.subtle }]}>
                No options available at this level.
              </Text>
            ) : (
              options.map((option) => (
                <TouchableOpacity
                  key={option.id}
                  style={[
                    styles.option,
                    { borderBottomColor: colors.border },
                    selectedId === option.id && styles.selectedOption,
                  ]}
                  onPress={() => onSelect(option)}
                >
                  <Text style={[styles.optionText, { color: colors.text }]}>
                    {option.name}
                  </Text>
                  {selectedId === option.id && (
                    <Ionicons
                      name="checkmark-circle"
                      size={20}
                      color={COLORS.primary}
                    />
                  )}
                </TouchableOpacity>
              ))
            )}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

export default function PYQScreen({ navigation }) {
  const { isDarkMode } = useContext(AppContext);
  const { isAdmin } = useAuth();
  const [hierarchy, setHierarchy] = useState(EMPTY_HIERARCHY);
  const [selection, setSelection] = useState({
    universityId: null,
    collegeId: null,
    branchId: null,
    semesterId: null,
    subjectId: null,
  });
  const [papers, setPapers] = useState([]);
  const [loadingHierarchy, setLoadingHierarchy] = useState(true);
  const [loadingPapers, setLoadingPapers] = useState(false);
  const [pickerLevel, setPickerLevel] = useState(null);
  const [notice, setNotice] = useState("");
  const [uploadYear, setUploadYear] = useState(
    String(new Date().getFullYear()),
  );
  const [uploadingYear, setUploadingYear] = useState(null);
  const requestId = useRef(0);
  const refreshLatestRef = useRef(() => {});

  const cardColor = isDarkMode ? "#1E293B" : COLORS.cardBg;
  const bgColor = isDarkMode ? "#0F172A" : COLORS.background;
  const textColor = isDarkMode ? "#F8FAFC" : COLORS.textPrimary;
  const subtleColor = isDarkMode ? "#94A3B8" : COLORS.textSecondary;
  const borderColor = isDarkMode ? "#334155" : COLORS.divider;
  const colors = {
    card: cardColor,
    background: bgColor,
    text: textColor,
    subtle: subtleColor,
    border: borderColor,
  };

  const fetchHierarchy = useCallback(async () => {
    try {
      const nextHierarchy = await fetchPyqHierarchy();
      setHierarchy(nextHierarchy);
      setSelection((current) => {
        const universityId = nextHierarchy.pyq_universities.some(
          (row) => row.id === current.universityId,
        )
          ? current.universityId
          : null;
        const collegeId =
          universityId &&
          nextHierarchy.pyq_colleges.some(
            (row) =>
              row.id === current.collegeId &&
              row.university_id === universityId,
          )
            ? current.collegeId
            : null;
        const branchId =
          collegeId &&
          nextHierarchy.pyq_branches.some(
            (row) =>
              row.id === current.branchId && row.college_id === collegeId,
          )
            ? current.branchId
            : null;
        const semesterId =
          branchId &&
          nextHierarchy.pyq_semesters.some(
            (row) =>
              row.id === current.semesterId && row.branch_id === branchId,
          )
            ? current.semesterId
            : null;
        const subjectId =
          semesterId &&
          nextHierarchy.pyq_subjects.some(
            (row) =>
              row.id === current.subjectId && row.semester_id === semesterId,
          )
            ? current.subjectId
            : null;
        if (subjectId !== current.subjectId) {
          requestId.current += 1;
          setPapers([]);
        }
        return { universityId, collegeId, branchId, semesterId, subjectId };
      });
      setNotice("");
    } catch (error) {
      setNotice(error.message || "Could not load the PYQ catalog.");
    } finally {
      setLoadingHierarchy(false);
    }
  }, []);

  const fetchPapers = useCallback(async () => {
    const request = ++requestId.current;
    const currentSubjectId = selection.subjectId;
    if (!SELECTION_KEYS.every((key) => selection[key])) {
      setPapers([]);
      setLoadingPapers(false);
      return;
    }
    setLoadingPapers(true);
    try {
      const subjectIds = getEquivalentPyqSubjectIds(hierarchy, selection);
      const result = await fetchPyqPapers({
        universityId: selection.universityId,
        subjectIds,
      });
      if (
        request === requestId.current &&
        currentSubjectId === selection.subjectId
      ) {
        setPapers(
          result.filter((paper) => subjectIds.includes(paper.subject_id)),
        );
        setNotice("");
      }
    } catch (error) {
      if (request === requestId.current) {
        setPapers([]);
        setNotice(error.message || "Could not load papers for this subject.");
      }
    } finally {
      if (request === requestId.current) setLoadingPapers(false);
    }
  }, [hierarchy, selection]);

  useFocusEffect(
    useCallback(() => {
      fetchHierarchy();
      fetchPapers();
    }, [fetchHierarchy, fetchPapers]),
  );

  useEffect(() => {
    refreshLatestRef.current = () => {
      fetchHierarchy();
      fetchPapers();
    };
  }, [fetchHierarchy, fetchPapers]);

  useEffect(() => {
    try {
      return subscribeToPyqChanges(() => refreshLatestRef.current());
    } catch (error) {
      setNotice(error.message || "Supabase is not configured.");
      return undefined;
    }
  }, []);

  const selectedRecordFor = (index) =>
    (hierarchy[LEVELS[index].key] || []).find(
      (record) => record.id === selection[SELECTION_KEYS[index]],
    );

  const optionsForLevel = (index) => {
    const level = LEVELS[index];
    const parentId = index === 0 ? null : selection[SELECTION_KEYS[index - 1]];
    const rows = hierarchy[level.key] || [];
    if (!level.parentField) return rows;
    return rows.filter((row) => row[level.parentField] === parentId);
  };

  const selectHierarchy = (index, record) => {
    requestId.current += 1;
    setPapers([]);
    setLoadingPapers(false);
    setNotice("");
    setSelection((current) => {
      const next = { ...current };
      for (let i = index; i < SELECTION_KEYS.length; i += 1) {
        next[SELECTION_KEYS[i]] = i === index ? record.id : null;
      }
      return next;
    });
    setPickerLevel(null);
  };

  const openPaper = async (paper, download = false) => {
    if (
      !paper?.subject_id ||
      !equivalentSubjectIds.includes(paper.subject_id) ||
      !paper.file_url
    ) {
      setNotice("This paper is not available for the selected subject.");
      return;
    }
    const url = download
      ? `${paper.file_url}${paper.file_url.includes("?") ? "&" : "?"}download=${encodeURIComponent(paper.file_name || `${paper.exam_year}.pdf`)}`
      : paper.file_url;
    try {
      if (Platform.OS === "web")
        window.open(url, "_blank", "noopener,noreferrer");
      else await Linking.openURL(url);
    } catch (error) {
      setNotice(
        error.message ||
          `Could not ${download ? "download" : "open"} this PDF.`,
      );
    }
  };

  const uploadForYear = async (year, asset) => {
    if (!isAdmin) return;
    if (
      !selection.universityId ||
      !selection.branchId ||
      !selection.semesterId ||
      !selection.subjectId
    ) {
      setNotice("Select a university, branch, semester, and subject first.");
      return;
    }
    try {
      setUploadingYear(String(year));
      await uploadPyqPaper({
        universityId: selection.universityId,
        collegeId: null,
        branchId: selection.branchId,
        semesterId: selection.semesterId,
        subjectId: selection.subjectId,
        examYear: year,
        asset,
        title: asset.name?.replace(/\.pdf$/i, "") || `Question Paper ${year}`,
      });
      await fetchPapers();
      setNotice(`PDF for ${year} uploaded successfully.`);
    } catch (error) {
      setNotice(
        error.message ||
          "PDF upload failed. Verify the Supabase bucket and admin policy.",
      );
    } finally {
      setUploadingYear(null);
    }
  };

  const choosePdf = async (year) => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: "application/pdf",
        multiple: false,
        copyToCacheDirectory: true,
      });
      if (result.canceled || !result.assets?.[0]) return;
      const asset = result.assets[0];
      if (
        asset.mimeType !== "application/pdf" &&
        !asset.name?.toLowerCase().endsWith(".pdf")
      ) {
        setNotice("Choose a PDF file.");
        return;
      }
      await uploadForYear(year, asset);
    } catch (error) {
      setNotice(error.message || "Could not select the PDF.");
    }
  };

  const selectedSubject = selectedRecordFor(4);
  const equivalentSubjectIds = useMemo(
    () => getEquivalentPyqSubjectIds(hierarchy, selection),
    [hierarchy, selection],
  );
  const visiblePapers = papers.filter((paper) =>
    equivalentSubjectIds.includes(paper.subject_id),
  );

  return (
    <SafeAreaView
      style={[styles.container, { backgroundColor: bgColor }]}
      edges={["top", "left", "right"]}
    >
      <View style={[styles.header, { borderBottomColor: borderColor }]}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={styles.backButton}
          accessibilityLabel="Go back"
        >
          <Ionicons name="chevron-back" size={23} color={textColor} />
        </TouchableOpacity>
        <View style={styles.headerText}>
          <Text style={[styles.headerTitle, { color: textColor }]}>
            PYQ Vault
          </Text>
          <Text style={[styles.headerSubtitle, { color: subtleColor }]}>
            Previous year question papers
          </Text>
        </View>
        <TouchableOpacity
          onPress={() => {
            fetchHierarchy();
            fetchPapers();
          }}
          style={styles.backButton}
          accessibilityLabel="Refresh papers"
        >
          <Ionicons name="refresh" size={20} color={COLORS.primary} />
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <LinearGradient
          colors={isDarkMode ? ["#1D4ED8", "#4338CA"] : ["#2563EB", "#7C3AED"]}
          style={styles.hero}
        >
          <View style={styles.heroIcon}>
            <Ionicons name="library-outline" size={25} color={COLORS.white} />
          </View>
          <Text style={styles.heroTitle}>Prepare with confidence</Text>
          <Text style={styles.heroSubtitle}>
            Browse verified papers by your exact academic hierarchy.
          </Text>
        </LinearGradient>

        {notice ? (
          <View style={[styles.notice, { borderColor }]}>
            <Ionicons
              name="information-circle-outline"
              size={18}
              color={COLORS.primary}
            />
            <Text style={[styles.noticeText, { color: textColor }]}>
              {notice}
            </Text>
          </View>
        ) : null}

        <View
          style={[styles.card, { backgroundColor: cardColor, borderColor }]}
        >
          <View style={styles.cardHeading}>
            <View style={styles.headingIcon}>
              <Ionicons
                name="options-outline"
                size={19}
                color={COLORS.primary}
              />
            </View>
            <View style={styles.headingText}>
              <Text style={[styles.sectionTitle, { color: textColor }]}>
                Choose your course
              </Text>
              <Text style={[styles.sectionSubtitle, { color: subtleColor }]}>
                Selections are linked by record IDs.
              </Text>
            </View>
          </View>
          {LEVELS.map((level, index) => {
            const selectedRecord = selectedRecordFor(index);
            const disabled = index > 0 && !selection[SELECTION_KEYS[index - 1]];
            return (
              <View key={level.key} style={styles.fieldGroup}>
                <Text style={[styles.label, { color: subtleColor }]}>
                  {level.label}
                </Text>
                <TouchableOpacity
                  disabled={disabled || loadingHierarchy}
                  style={[
                    styles.selectButton,
                    { backgroundColor: bgColor, borderColor },
                    disabled && styles.disabledControl,
                  ]}
                  onPress={() => setPickerLevel(index)}
                >
                  <Text
                    style={[
                      styles.selectText,
                      { color: selectedRecord ? textColor : subtleColor },
                    ]}
                    numberOfLines={1}
                  >
                    {selectedRecord?.name ||
                      `Select ${level.label.toLowerCase()}`}
                  </Text>
                  <Ionicons name="chevron-down" size={18} color={subtleColor} />
                </TouchableOpacity>
              </View>
            );
          })}
          {loadingHierarchy && (
            <ActivityIndicator
              color={COLORS.primary}
              style={styles.inlineLoader}
            />
          )}
        </View>

        <View style={styles.resultsHeading}>
          <View>
            <Text style={[styles.sectionTitle, { color: textColor }]}>
              Available papers
            </Text>
            <Text style={[styles.sectionSubtitle, { color: subtleColor }]}>
              {selectedSubject
                ? selectedSubject.name
                : "Select a subject to see its papers"}
            </Text>
          </View>
          {isAdmin && (
            <TouchableOpacity
              style={styles.adminButton}
              onPress={() => navigation.navigate("AdminPYQ")}
            >
              <Ionicons
                name="settings-outline"
                size={17}
                color={COLORS.white}
              />
              <Text style={styles.adminButtonText}>Admin</Text>
            </TouchableOpacity>
          )}
        </View>

        {isAdmin && selectedSubject && (
          <View
            style={[
              styles.adminUploadCard,
              { backgroundColor: cardColor, borderColor },
            ]}
          >
            <View style={styles.inlineUploadForm}>
              <TextInput
                style={[
                  styles.yearInput,
                  { color: textColor, backgroundColor: bgColor, borderColor },
                ]}
                value={uploadYear}
                onChangeText={setUploadYear}
                keyboardType="numeric"
                placeholder="Year"
                placeholderTextColor={subtleColor}
                accessibilityLabel="Exam year for new PDF"
              />
              <TouchableOpacity
                style={styles.uploadButton}
                onPress={() => choosePdf(uploadYear)}
                disabled={uploadingYear !== null}
              >
                {uploadingYear === uploadYear ? (
                  <ActivityIndicator color={COLORS.white} size="small" />
                ) : (
                  <Ionicons
                    name="cloud-upload-outline"
                    size={18}
                    color={COLORS.white}
                  />
                )}
                <Text style={styles.uploadButtonText}>Upload for year</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        {!selection.subjectId ? (
          <View
            style={[
              styles.emptyCard,
              { backgroundColor: cardColor, borderColor },
            ]}
          >
            <View style={styles.emptyIcon}>
              <Ionicons
                name="document-text-outline"
                size={27}
                color={COLORS.primary}
              />
            </View>
            <Text style={[styles.emptyTitle, { color: textColor }]}>
              Choose a subject
            </Text>
            <Text style={[styles.emptyDescription, { color: subtleColor }]}>
              Select all five levels above. Papers from other subjects are never
              mixed into this list.
            </Text>
          </View>
        ) : loadingPapers ? (
          <View
            style={[
              styles.emptyCard,
              { backgroundColor: cardColor, borderColor },
            ]}
          >
            <ActivityIndicator color={COLORS.primary} />
            <Text style={[styles.emptyDescription, { color: subtleColor }]}>
              Loading papers…
            </Text>
          </View>
        ) : visiblePapers.length === 0 ? (
          <View
            style={[
              styles.emptyCard,
              { backgroundColor: cardColor, borderColor },
            ]}
          >
            <View style={styles.emptyIcon}>
              <Ionicons
                name="documents-outline"
                size={27}
                color={COLORS.primary}
              />
            </View>
            <Text style={[styles.emptyTitle, { color: textColor }]}>
              No papers yet
            </Text>
            <Text style={[styles.emptyDescription, { color: subtleColor }]}>
              No previous year papers are available for{" "}
              {selectedSubject?.name || "this subject"}.
            </Text>
          </View>
        ) : (
          visiblePapers.map((paper) => (
            <View
              key={paper.id}
              style={[
                styles.paperCard,
                { backgroundColor: cardColor, borderColor },
              ]}
            >
              <View style={styles.paperIcon}>
                <Ionicons
                  name="document-text"
                  size={23}
                  color={COLORS.primary}
                />
              </View>
              <View style={styles.paperInfo}>
                <Text style={[styles.paperYear, { color: textColor }]}>
                  {paper.exam_year}
                </Text>
                <Text
                  style={[styles.paperTitle, { color: subtleColor }]}
                  numberOfLines={2}
                >
                  {paper.title}
                </Text>
                {paper.file_size ? (
                  <Text style={[styles.fileSize, { color: subtleColor }]}>
                    {(paper.file_size / (1024 * 1024)).toFixed(1)} MB · PDF
                  </Text>
                ) : (
                  <Text style={[styles.fileSize, { color: subtleColor }]}>
                    PDF question paper
                  </Text>
                )}
              </View>
              <View style={styles.paperActions}>
                <TouchableOpacity
                  style={styles.viewButton}
                  onPress={() => openPaper(paper)}
                  accessibilityLabel={`View ${paper.exam_year} question paper`}
                >
                  <Ionicons name="eye-outline" size={16} color={COLORS.white} />
                  <Text style={styles.actionButtonText}>View</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.downloadButton, { borderColor }]}
                  onPress={() => openPaper(paper, true)}
                  accessibilityLabel={`Download ${paper.exam_year} question paper`}
                >
                  <Ionicons
                    name="download-outline"
                    size={16}
                    color={COLORS.primary}
                  />
                  <Text style={styles.downloadButtonText}>Download</Text>
                </TouchableOpacity>
                {isAdmin && (
                  <TouchableOpacity
                    style={[styles.replaceButton, { borderColor }]}
                    onPress={() => choosePdf(String(paper.exam_year))}
                    disabled={uploadingYear === String(paper.exam_year)}
                  >
                    {uploadingYear === String(paper.exam_year) ? (
                      <ActivityIndicator color={COLORS.primary} size="small" />
                    ) : (
                      <Ionicons
                        name="swap-horizontal-outline"
                        size={16}
                        color={COLORS.primary}
                      />
                    )}
                    <Text style={styles.downloadButtonText}>Replace</Text>
                  </TouchableOpacity>
                )}
              </View>
            </View>
          ))
        )}
      </ScrollView>

      {pickerLevel !== null && (
        <SelectModal
          visible
          title={`Select ${LEVELS[pickerLevel].label}`}
          options={optionsForLevel(pickerLevel)}
          selectedId={selection[SELECTION_KEYS[pickerLevel]]}
          onClose={() => setPickerLevel(null)}
          onSelect={(record) => selectHierarchy(pickerLevel, record)}
          colors={colors}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderBottomWidth: 1,
  },
  backButton: {
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
  },
  headerText: { flex: 1 },
  headerTitle: { fontSize: 20, fontWeight: "800" },
  headerSubtitle: { fontSize: 12, marginTop: 2 },
  content: {
    padding: SPACING.md,
    paddingBottom: SPACING.xxl,
    maxWidth: 850,
    width: "100%",
    alignSelf: "center",
  },
  hero: {
    borderRadius: SIZES.radiusLg,
    padding: SPACING.lg,
    marginBottom: SPACING.md,
  },
  heroIcon: {
    width: 46,
    height: 46,
    borderRadius: 16,
    backgroundColor: "rgba(255,255,255,0.2)",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: SPACING.sm,
  },
  heroTitle: { color: COLORS.white, fontSize: 21, fontWeight: "800" },
  heroSubtitle: {
    color: "rgba(255,255,255,0.86)",
    fontSize: 13,
    lineHeight: 19,
    marginTop: 5,
    maxWidth: 440,
  },
  card: {
    borderWidth: 1,
    borderRadius: SIZES.radiusMd,
    padding: SPACING.md,
    marginBottom: SPACING.md,
  },
  cardHeading: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: SPACING.sm,
  },
  headingIcon: {
    width: 38,
    height: 38,
    borderRadius: 13,
    backgroundColor: "rgba(59,130,246,0.12)",
    alignItems: "center",
    justifyContent: "center",
    marginRight: SPACING.sm,
  },
  headingText: { flex: 1 },
  sectionTitle: { fontSize: 16, fontWeight: "800" },
  sectionSubtitle: { fontSize: 12, marginTop: 3, lineHeight: 17 },
  fieldGroup: { marginTop: SPACING.sm },
  label: { fontSize: 12, fontWeight: "700", marginBottom: 6 },
  selectButton: {
    minHeight: 46,
    borderWidth: 1,
    borderRadius: SIZES.radiusSm,
    paddingHorizontal: SPACING.md,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  selectText: { flex: 1, fontSize: 14, marginRight: SPACING.sm },
  inlineLoader: { marginTop: SPACING.md },
  resultsHeading: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: SPACING.md,
    marginBottom: SPACING.sm,
  },
  adminButton: {
    backgroundColor: COLORS.primary,
    borderRadius: SIZES.radiusSm,
    paddingHorizontal: 11,
    paddingVertical: 9,
    flexDirection: "row",
    alignItems: "center",
  },
  adminButtonText: {
    color: COLORS.white,
    fontWeight: "800",
    fontSize: 12,
    marginLeft: 5,
  },
  adminUploadCard: {
    borderWidth: 1,
    borderRadius: SIZES.radiusMd,
    padding: SPACING.sm,
    marginBottom: SPACING.sm,
  },
  inlineUploadForm: { flexDirection: "row", alignItems: "center" },
  yearInput: {
    width: 82,
    height: 42,
    borderWidth: 1,
    borderRadius: SIZES.radiusSm,
    paddingHorizontal: 10,
    marginRight: SPACING.sm,
    textAlign: "center",
  },
  uploadButton: {
    flex: 1,
    minHeight: 42,
    backgroundColor: COLORS.primary,
    borderRadius: SIZES.radiusSm,
    paddingHorizontal: SPACING.sm,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
  },
  uploadButtonText: {
    color: COLORS.white,
    fontWeight: "700",
    fontSize: 12,
    marginLeft: 6,
  },
  emptyCard: {
    borderWidth: 1,
    borderRadius: SIZES.radiusMd,
    padding: SPACING.lg,
    alignItems: "center",
    marginTop: SPACING.xs,
  },
  emptyIcon: {
    width: 54,
    height: 54,
    borderRadius: 19,
    backgroundColor: "rgba(59,130,246,0.10)",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: SPACING.sm,
  },
  emptyTitle: { fontSize: 16, fontWeight: "800", textAlign: "center" },
  emptyDescription: {
    fontSize: 13,
    textAlign: "center",
    lineHeight: 19,
    marginTop: 5,
    maxWidth: 420,
  },
  paperCard: {
    borderWidth: 1,
    borderRadius: SIZES.radiusMd,
    padding: SPACING.md,
    marginBottom: SPACING.sm,
    flexDirection: "row",
    alignItems: "center",
  },
  paperIcon: {
    width: 44,
    height: 48,
    borderRadius: 13,
    backgroundColor: "rgba(59,130,246,0.10)",
    alignItems: "center",
    justifyContent: "center",
    marginRight: SPACING.sm,
  },
  paperInfo: { flex: 1, minWidth: 90 },
  paperYear: { fontSize: 19, fontWeight: "800" },
  paperTitle: { fontSize: 12, marginTop: 2 },
  fileSize: { fontSize: 10, marginTop: 4 },
  paperActions: { alignItems: "stretch", marginLeft: SPACING.sm, minWidth: 88 },
  viewButton: {
    minHeight: 31,
    backgroundColor: COLORS.primary,
    borderRadius: 7,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 8,
    marginBottom: 5,
  },
  actionButtonText: {
    color: COLORS.white,
    fontSize: 11,
    fontWeight: "700",
    marginLeft: 4,
  },
  downloadButton: {
    minHeight: 30,
    borderWidth: 1,
    borderRadius: 7,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 7,
    marginBottom: 5,
  },
  downloadButtonText: {
    color: COLORS.primary,
    fontSize: 10,
    fontWeight: "700",
    marginLeft: 3,
  },
  replaceButton: {
    minHeight: 29,
    borderWidth: 1,
    borderRadius: 7,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 7,
  },
  notice: {
    borderWidth: 1,
    borderRadius: SIZES.radiusSm,
    padding: SPACING.sm,
    marginBottom: SPACING.sm,
    backgroundColor: "rgba(59,130,246,0.08)",
    flexDirection: "row",
    alignItems: "center",
  },
  noticeText: { flex: 1, fontSize: 12, lineHeight: 18, marginLeft: 6 },
  disabledControl: { opacity: 0.45 },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(15,23,42,0.55)",
    justifyContent: "center",
    padding: SPACING.lg,
  },
  modalCard: {
    maxHeight: "80%",
    width: "100%",
    maxWidth: 520,
    alignSelf: "center",
    borderWidth: 1,
    borderRadius: SIZES.radiusLg,
    padding: SPACING.md,
  },
  modalHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: SPACING.sm,
  },
  modalTitle: { fontSize: 17, fontWeight: "800" },
  optionsList: { maxHeight: 500 },
  option: {
    minHeight: 48,
    borderBottomWidth: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: SPACING.xs,
  },
  selectedOption: { backgroundColor: "rgba(59,130,246,0.08)" },
  optionText: { fontSize: 14, flex: 1 },
  emptyOption: { textAlign: "center", padding: SPACING.lg, fontSize: 13 },
});
