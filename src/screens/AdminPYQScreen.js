import React, {
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  ActivityIndicator,
  Alert,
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
import * as DocumentPicker from "expo-document-picker";
import { useFocusEffect } from "@react-navigation/native";
import { AppContext } from "../context/AppContext";
import { useAuth } from "../context/AuthContext";
import { COLORS, SPACING, SIZES } from "../theme/theme";
import {
  createPyqSubjectsAcrossColleges,
  getEquivalentPyqSubjectIds,
  fetchPyqHierarchy,
  fetchPyqPapers,
  savePyqMetadata,
  setPyqSortOrder,
  subscribeToPyqChanges,
  uploadPyqPaper,
} from "../services/pyqService";

const LEVELS = [
  {
    key: "pyq_universities",
    label: "University",
    shortLabel: "University",
    parentField: null,
  },
  {
    key: "pyq_colleges",
    label: "College",
    shortLabel: "College",
    parentField: "university_id",
  },
  {
    key: "pyq_branches",
    label: "Branch",
    shortLabel: "Branch",
    parentField: "college_id",
  },
  {
    key: "pyq_semesters",
    label: "Semester",
    shortLabel: "Semester",
    parentField: "branch_id",
  },
  {
    key: "pyq_subjects",
    label: "Subject",
    shortLabel: "Subject",
    parentField: "semester_id",
  },
];
const SELECTION_KEYS = [
  "universityId",
  "collegeId",
  "branchId",
  "semesterId",
  "subjectId",
];
const EMPTY_HIERARCHY = Object.fromEntries(LEVELS.map(({ key }) => [key, []]));
const UPLOAD_LEVELS = [
  { key: "pyq_universities", label: "University" },
  { key: "pyq_branches", label: "Branch" },
  { key: "pyq_semesters", label: "Semester" },
  { key: "pyq_subjects", label: "Subject" },
];
const UPLOAD_SELECTION_KEYS = [
  "universityId",
  "branchId",
  "semesterId",
  "subjectId",
];
const STANDARD_SEMESTERS = Array.from(
  { length: 8 },
  (_, index) => `Semester ${index + 1}`,
);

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
                    {option.label || option.name}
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

export default function AdminPYQScreen({ navigation }) {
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
  const [uploadSelection, setUploadSelection] = useState({
    universityId: null,
    branchId: null,
    semesterId: null,
    subjectId: null,
  });
  const [levelIndex, setLevelIndex] = useState(0);
  const [pickerLevel, setPickerLevel] = useState(null);
  const [uploadPickerLevel, setUploadPickerLevel] = useState(null);
  const [subjectFormPickerLevel, setSubjectFormPickerLevel] = useState(null);
  const [subjectFormUniversityId, setSubjectFormUniversityId] = useState(null);
  const [subjectFormBranchName, setSubjectFormBranchName] = useState("");
  const [subjectFormSemesterName, setSubjectFormSemesterName] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [editorVisible, setEditorVisible] = useState(false);
  const [name, setName] = useState("");
  const [sortOrder, setSortOrder] = useState("0");
  const [examYear, setExamYear] = useState(String(new Date().getFullYear()));
  const [paperTitle, setPaperTitle] = useState("");
  const [pickedPdf, setPickedPdf] = useState(null);
  const [papers, setPapers] = useState([]);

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

  const refreshAdminData = useCallback(async () => {
    try {
      const nextHierarchy = await fetchPyqHierarchy();
      setHierarchy(nextHierarchy);
      setNotice("");
    } catch (error) {
      setNotice(error.message || "Unable to load PYQ administration data.");
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      refreshAdminData();
    }, [refreshAdminData]),
  );

  useEffect(() => {
    let active = true;
    if (
      !uploadSelection.universityId ||
      !uploadSelection.branchId ||
      !uploadSelection.semesterId ||
      !uploadSelection.subjectId
    ) {
      setPapers([]);
      return () => {
        active = false;
      };
    }
    setPapers([]);
    const subjectIds = getEquivalentPyqSubjectIds(hierarchy, uploadSelection);
    fetchPyqPapers({ universityId: uploadSelection.universityId, subjectIds })
      .then((rows) => {
        if (active)
          setPapers(
            rows.filter((paper) => subjectIds.includes(paper.subject_id)),
          );
      })
      .catch((error) => {
        if (active)
          setNotice(
            error.message || "Could not load papers for the selected subject.",
          );
      });
    return () => {
      active = false;
    };
  }, [hierarchy, uploadSelection]);

  useEffect(() => {
    try {
      return subscribeToPyqChanges(() => refreshAdminData());
    } catch (error) {
      setNotice(error.message || "Supabase is not configured.");
      return undefined;
    }
  }, [refreshAdminData]);

  const currentLevel = LEVELS[levelIndex];
  const currentParentId =
    levelIndex === 0 ? null : selection[SELECTION_KEYS[levelIndex - 1]];
  const currentItems = useMemo(() => {
    const records = hierarchy[currentLevel.key] || [];
    if (!currentLevel.parentField) return records;
    return records.filter(
      (row) => row[currentLevel.parentField] === currentParentId,
    );
  }, [currentLevel, currentParentId, hierarchy]);

  const subjectFormBranches = useMemo(() => {
    const collegeIds = new Set(
      (hierarchy.pyq_colleges || [])
        .filter(
          (college) =>
            !subjectFormUniversityId ||
            college.university_id === subjectFormUniversityId,
        )
        .map((college) => college.id),
    );
    const uniqueBranches = new Map();
    (hierarchy.pyq_branches || [])
      .filter((branch) => collegeIds.has(branch.college_id))
      .filter(
        (branch) =>
          !subjectFormSemesterName ||
          (hierarchy.pyq_semesters || []).some(
            (semester) =>
              semester.branch_id === branch.id &&
              semester.name === subjectFormSemesterName,
          ),
      )
      .forEach((branch) => {
        if (!uniqueBranches.has(branch.name)) {
          uniqueBranches.set(branch.name, {
            id: branch.name,
            name: branch.name,
            label: branch.name,
          });
        }
      });
    return [...uniqueBranches.values()].sort((a, b) =>
      a.name.localeCompare(b.name),
    );
  }, [hierarchy, subjectFormSemesterName, subjectFormUniversityId]);

  const subjectSemesterOptions = useMemo(
    () => STANDARD_SEMESTERS.map((name) => ({ id: name, name, label: name })),
    [],
  );

  const subjectFormOptions = (index) => {
    if (index === 0) return hierarchy.pyq_universities || [];
    if (index === 1) return subjectSemesterOptions;
    return subjectFormBranches;
  };

  const optionsForUploadLevel = (index) => {
    const universityId = uploadSelection.universityId;
    const branchId = uploadSelection.branchId;
    const semesterId = uploadSelection.semesterId;
    if (index === 0) return hierarchy.pyq_universities || [];
    if (index === 1) {
      const collegeIds = new Set(
        (hierarchy.pyq_colleges || [])
          .filter((row) => row.university_id === universityId)
          .map((row) => row.id),
      );
      const branches = (hierarchy.pyq_branches || []).filter((row) =>
        collegeIds.has(row.college_id),
      );
      const uniqueBranches = new Map();
      branches.forEach((branch) => {
        if (!uniqueBranches.has(branch.name)) {
          uniqueBranches.set(branch.name, branch);
        }
      });
      return [...uniqueBranches.values()];
    }
    if (index === 2)
      return (hierarchy.pyq_semesters || []).filter(
        (row) => row.branch_id === branchId,
      );
    return (hierarchy.pyq_subjects || []).filter(
      (row) => row.semester_id === semesterId,
    );
  };

  const optionsForLevel = (index) => {
    const level = LEVELS[index];
    const parentId = index === 0 ? null : selection[SELECTION_KEYS[index - 1]];
    const rows = hierarchy[level.key] || [];
    if (!level.parentField) return rows;
    return rows.filter((row) => row[level.parentField] === parentId);
  };

  const selectHierarchy = (index, record) => {
    const nextSelection = { ...selection };
    for (let i = index; i < SELECTION_KEYS.length; i += 1) {
      nextSelection[SELECTION_KEYS[i]] = i === index ? record.id : null;
    }
    setSelection(nextSelection);
    setPapers([]);
    setPickedPdf(null);
    setPickerLevel(null);
  };

  const selectUploadHierarchy = (index, record) => {
    setUploadSelection((current) => {
      const next = { ...current };
      for (let i = index; i < UPLOAD_SELECTION_KEYS.length; i += 1) {
        next[UPLOAD_SELECTION_KEYS[i]] = i === index ? record.id : null;
      }
      return next;
    });
    setPapers([]);
    setUploadPickerLevel(null);
  };

  const selectSubjectFormRecord = (index, record) => {
    if (index === 0) {
      setSubjectFormUniversityId(record.id);
      setSubjectFormSemesterName("");
      setSubjectFormBranchName("");
    } else if (index === 1) {
      setSubjectFormSemesterName(record.name);
      setSubjectFormBranchName("");
    } else {
      setSubjectFormBranchName(record.name);
    }
    setSubjectFormPickerLevel(null);
  };

  const openAddForm = () => {
    setEditingId(null);
    setName("");
    setSortOrder(String(currentItems.length));
    if (currentLevel.key === "pyq_subjects") {
      setSubjectFormUniversityId(selection.universityId);
      const selectedBranch = hierarchy.pyq_branches.find(
        (row) => row.id === selection.branchId,
      );
      const selectedSemester = hierarchy.pyq_semesters.find(
        (row) => row.id === selection.semesterId,
      );
      setSubjectFormBranchName(selectedBranch?.name || "");
      setSubjectFormSemesterName(selectedSemester?.name || "");
    }
    setEditorVisible(true);
  };

  const openEditForm = (record) => {
    setEditingId(record.id);
    setName(record.name);
    setSortOrder(String(record.sort_order ?? 0));
    if (currentLevel.key === "pyq_subjects") {
      const semester = hierarchy.pyq_semesters.find(
        (row) => row.id === record.semester_id,
      );
      const branch = hierarchy.pyq_branches.find(
        (row) => row.id === semester?.branch_id,
      );
      const college = hierarchy.pyq_colleges.find(
        (row) => row.id === branch?.college_id,
      );
      setSubjectFormUniversityId(college?.university_id || null);
      setSubjectFormBranchName(branch?.name || "");
      setSubjectFormSemesterName(semester?.name || "");
      setSelection((current) => ({
        ...current,
        universityId: college?.university_id || current.universityId,
        collegeId: college?.id || null,
        branchId: branch?.id || null,
        semesterId: semester?.id || null,
        subjectId: record.id,
      }));
    }
    setEditorVisible(true);
  };

  const saveMetadata = async () => {
    const creatingSubjectsAcrossColleges =
      currentLevel.key === "pyq_subjects" && !editingId;
    const existingSubject = editingId
      ? hierarchy.pyq_subjects.find((subject) => subject.id === editingId)
      : null;
    const parentId =
      currentLevel.key === "pyq_subjects"
        ? existingSubject?.semester_id || currentParentId
        : currentParentId;
    if (
      creatingSubjectsAcrossColleges &&
      (!subjectFormUniversityId ||
        !subjectFormSemesterName ||
        !subjectFormBranchName)
    ) {
      setNotice("Choose a university, semester, and branch for this subject.");
      return;
    }
    if (levelIndex > 0 && !parentId && !creatingSubjectsAcrossColleges) {
      setNotice(
        `Select a ${LEVELS[levelIndex - 1].label.toLowerCase()} before managing ${currentLevel.label.toLowerCase()} records.`,
      );
      return;
    }
    setSaving(true);
    try {
      let saved;
      let subjectCreationSummary = null;
      if (creatingSubjectsAcrossColleges) {
        subjectCreationSummary = await createPyqSubjectsAcrossColleges({
          universityId: subjectFormUniversityId,
          branchName: subjectFormBranchName,
          semesterName: subjectFormSemesterName,
          name,
        });
        saved = subjectCreationSummary.created[0] || null;
      } else {
        saved = await savePyqMetadata(currentLevel.key, {
          id: editingId,
          name,
          sortOrder,
          parentId,
        });
      }
      const updatedHierarchy = await fetchPyqHierarchy();
      setHierarchy(updatedHierarchy);
      if (!editingId && currentLevel.key === "pyq_subjects") {
        const colleges = updatedHierarchy.pyq_colleges.filter(
          (college) => college.university_id === subjectFormUniversityId,
        );
        const collegeIds = new Set(colleges.map((college) => college.id));
        const matchingBranch = updatedHierarchy.pyq_branches.find(
          (branch) =>
            collegeIds.has(branch.college_id) &&
            branch.name === subjectFormBranchName,
        );
        const matchingSemester = updatedHierarchy.pyq_semesters.find(
          (semester) =>
            semester.branch_id === matchingBranch?.id &&
            semester.name === subjectFormSemesterName,
        );
        const matchingSubject = updatedHierarchy.pyq_subjects.find(
          (subject) =>
            subject.semester_id === matchingSemester?.id &&
            subject.name.trim().toLowerCase() === name.trim().toLowerCase(),
        );
        const matchingCollege = updatedHierarchy.pyq_colleges.find(
          (college) => college.id === matchingBranch?.college_id,
        );
        if (
          matchingCollege &&
          matchingBranch &&
          matchingSemester &&
          matchingSubject
        ) {
          setSelection({
            universityId: subjectFormUniversityId,
            collegeId: matchingCollege.id,
            branchId: matchingBranch.id,
            semesterId: matchingSemester.id,
            subjectId: matchingSubject.id,
          });
        }
      } else if (!editingId) {
        const nextSelection = {
          ...selection,
          [SELECTION_KEYS[levelIndex]]: saved.id,
        };
        for (let i = levelIndex + 1; i < SELECTION_KEYS.length; i += 1)
          nextSelection[SELECTION_KEYS[i]] = null;
        setSelection(nextSelection);
      }
      setEditingId(null);
      setEditorVisible(false);
      setName("");
      setNotice(
        subjectCreationSummary
          ? `Subject added to ${subjectCreationSummary.createdCount} matching semester(s); ${subjectCreationSummary.alreadyExistsCount} already had it.`
          : `${currentLevel.label} saved.`,
      );
    } catch (error) {
      setNotice(
        error.message || `Could not save ${currentLevel.label.toLowerCase()}.`,
      );
    } finally {
      setSaving(false);
    }
  };

  const removeMetadata = async (record) => {
    const remove = async () => {
      try {
        setSaving(true);
        await deletePyqMetadata(currentLevel.key, record.id);
        const updatedHierarchy = await fetchPyqHierarchy();
        setHierarchy(updatedHierarchy);
        if (selection[SELECTION_KEYS[levelIndex]] === record.id) {
          const nextSelection = { ...selection };
          for (let i = levelIndex; i < SELECTION_KEYS.length; i += 1)
            nextSelection[SELECTION_KEYS[i]] = null;
          setSelection(nextSelection);
          setPapers([]);
        }
        setNotice(`${currentLevel.label} and its descendants were deleted.`);
      } catch (error) {
        setNotice(
          error.message ||
            `Could not delete ${currentLevel.label.toLowerCase()}.`,
        );
      } finally {
        setSaving(false);
      }
    };
    if (Platform.OS === "web") {
      if (window.confirm(`Delete “${record.name}” and all nested records?`))
        await remove();
    } else {
      Alert.alert(
        "Delete record?",
        `“${record.name}” and all nested records will be deleted.`,
        [
          { text: "Cancel", style: "cancel" },
          { text: "Delete", style: "destructive", onPress: remove },
        ],
      );
    }
  };

  const moveRecord = async (record, direction) => {
    const index = currentItems.findIndex((item) => item.id === record.id);
    const otherIndex = index + direction;
    const other = currentItems[otherIndex];
    if (!other) return;
    try {
      setSaving(true);
      const reordered = [...currentItems];
      [reordered[index], reordered[otherIndex]] = [
        reordered[otherIndex],
        reordered[index],
      ];
      await Promise.all(
        reordered.map((item, nextIndex) =>
          setPyqSortOrder(currentLevel.key, item.id, nextIndex),
        ),
      );
      setHierarchy(await fetchPyqHierarchy());
    } catch (error) {
      setNotice(error.message || "Could not reorder records.");
    } finally {
      setSaving(false);
    }
  };

  const choosePdf = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: "application/pdf",
        multiple: false,
        copyToCacheDirectory: true,
      });
      if (!result.canceled && result.assets?.[0]) {
        const asset = result.assets[0];
        if (
          asset.mimeType !== "application/pdf" &&
          !asset.name?.toLowerCase().endsWith(".pdf")
        ) {
          setNotice("Choose a PDF file.");
          return;
        }
        setPickedPdf(asset);
        if (!paperTitle.trim())
          setPaperTitle(asset.name?.replace(/\.pdf$/i, "") || "");
        setNotice("");
      }
    } catch (error) {
      setNotice(error.message || "Could not select the PDF.");
    }
  };

  const submitPaper = async () => {
    if (!UPLOAD_SELECTION_KEYS.every((key) => uploadSelection[key])) {
      setNotice(
        "Select a university, branch, semester, and subject before uploading a paper.",
      );
      return;
    }
    if (!pickedPdf) {
      setNotice("Choose a PDF file before uploading.");
      return;
    }
    try {
      setSaving(true);
      await uploadPyqPaper({
        universityId: uploadSelection.universityId,
        branchId: uploadSelection.branchId,
        semesterId: uploadSelection.semesterId,
        subjectId: uploadSelection.subjectId,
        examYear,
        asset: pickedPdf,
        title: paperTitle,
      });
      const updatedHierarchy = await fetchPyqHierarchy();
      const equivalentSubjectIds = getEquivalentPyqSubjectIds(
        updatedHierarchy,
        uploadSelection,
      );
      const updatedPapers = await fetchPyqPapers({
        universityId: uploadSelection.universityId,
        subjectIds: equivalentSubjectIds,
      });
      setHierarchy(updatedHierarchy);
      setPapers(
        updatedPapers.filter((paper) =>
          equivalentSubjectIds.includes(paper.subject_id),
        ),
      );
      setPickedPdf(null);
      setNotice(
        `Paper for ${examYear} uploaded. ${updatedPapers.length} year(s) are now available for this subject.`,
      );
    } catch (error) {
      setNotice(
        error.message ||
          "PDF upload failed. Verify the Supabase bucket and admin policies.",
      );
    } finally {
      setSaving(false);
    }
  };

  const removePaper = async (paper) => {
    const remove = async () => {
      try {
        setSaving(true);
        await deletePyqPaper(paper);
        const subjectIds = getEquivalentPyqSubjectIds(
          hierarchy,
          uploadSelection,
        );
        const updatedPapers = await fetchPyqPapers({
          universityId: uploadSelection.universityId,
          subjectIds,
        });
        setPapers(
          updatedPapers.filter((row) => subjectIds.includes(row.subject_id)),
        );
        setNotice(`Paper for ${paper.exam_year} deleted.`);
      } catch (error) {
        setNotice(
          error.message || "Could not delete the PDF and paper record.",
        );
      } finally {
        setSaving(false);
      }
    };
    if (Platform.OS === "web") {
      if (
        window.confirm(`Delete the ${paper.exam_year} paper “${paper.title}”?`)
      )
        await remove();
    } else {
      Alert.alert(
        "Delete paper?",
        `The ${paper.exam_year} PDF and its record will be deleted.`,
        [
          { text: "Cancel", style: "cancel" },
          { text: "Delete", style: "destructive", onPress: remove },
        ],
      );
    }
  };

  if (!isAdmin) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: bgColor }]}>
        <View style={styles.header}>
          <TouchableOpacity
            onPress={() => navigation.goBack()}
            style={styles.backButton}
          >
            <Ionicons name="chevron-back" size={23} color={textColor} />
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: textColor }]}>
            Admin PYQ
          </Text>
          <View style={styles.backButton} />
        </View>
        <View style={styles.accessDenied}>
          <Ionicons
            name="shield-checkmark-outline"
            size={46}
            color={COLORS.error}
          />
          <Text style={[styles.sectionTitle, { color: textColor }]}>
            Administrator access required
          </Text>
          <Text style={[styles.helperText, { color: subtleColor }]}>
            This account does not have an administrator role in its Supabase
            profile.
          </Text>
        </View>
      </SafeAreaView>
    );
  }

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
            Admin PYQ
          </Text>
          <Text style={[styles.headerSubtitle, { color: subtleColor }]}>
            Manage the vault hierarchy and papers
          </Text>
        </View>
        <TouchableOpacity
          onPress={refreshAdminData}
          style={styles.backButton}
          accessibilityLabel="Refresh PYQ records"
        >
          <Ionicons name="refresh" size={20} color={COLORS.primary} />
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        {notice ? (
          <View style={[styles.notice, { borderColor: borderColor }]}>
            <Text style={[styles.noticeText, { color: textColor }]}>
              {notice}
            </Text>
          </View>
        ) : null}
        <View
          style={[styles.card, { backgroundColor: cardColor, borderColor }]}
        >
          <Text style={[styles.sectionTitle, { color: textColor }]}>
            Hierarchy context
          </Text>
          <Text style={[styles.helperText, { color: subtleColor }]}>
            Each child is saved with the selected parent ID. Select a parent
            before adding its children.
          </Text>
          {LEVELS.map((level, index) => {
            const selectedId = selection[SELECTION_KEYS[index]];
            const selectedRecord = (hierarchy[level.key] || []).find(
              (item) => item.id === selectedId,
            );
            const disabled = index > 0 && !selection[SELECTION_KEYS[index - 1]];
            return (
              <View key={level.key} style={styles.fieldGroup}>
                <Text style={[styles.label, { color: subtleColor }]}>
                  {level.label}
                </Text>
                <TouchableOpacity
                  disabled={disabled}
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
        </View>

        <View
          style={[styles.card, { backgroundColor: cardColor, borderColor }]}
        >
          <View style={styles.cardHeadingRow}>
            <View style={styles.headingTextGroup}>
              <Text style={[styles.sectionTitle, { color: textColor }]}>
                {currentLevel.label} records
              </Text>
              <Text style={[styles.helperText, { color: subtleColor }]}>
                {currentItems.length} item(s) · ordered by sort order
              </Text>
            </View>
            <TouchableOpacity
              style={[
                styles.smallPrimaryButton,
                levelIndex > 0 &&
                  levelIndex !== 4 &&
                  !currentParentId &&
                  styles.disabledControl,
              ]}
              onPress={openAddForm}
              disabled={levelIndex > 0 && levelIndex !== 4 && !currentParentId}
            >
              <Ionicons name="add" size={18} color={COLORS.white} />
              <Text style={styles.smallPrimaryText}>Add</Text>
            </TouchableOpacity>
          </View>
          <View style={styles.levelTabs}>
            {LEVELS.map((level, index) => (
              <TouchableOpacity
                key={level.key}
                style={[
                  styles.levelTab,
                  { borderColor },
                  levelIndex === index && styles.activeLevelTab,
                ]}
                onPress={() => {
                  setLevelIndex(index);
                  setEditingId(null);
                  setEditorVisible(false);
                  setName("");
                }}
              >
                <Text
                  style={[
                    styles.levelTabText,
                    {
                      color:
                        levelIndex === index ? COLORS.primary : subtleColor,
                    },
                  ]}
                >
                  {level.shortLabel}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
          {editorVisible && (
            <View
              style={[styles.editor, { backgroundColor: bgColor, borderColor }]}
            >
              <Text style={[styles.label, { color: subtleColor }]}>
                {editingId
                  ? `Rename ${currentLevel.label}`
                  : `New ${currentLevel.label}`}
              </Text>
              <TextInput
                style={[
                  styles.input,
                  { color: textColor, backgroundColor: cardColor, borderColor },
                ]}
                value={name}
                onChangeText={setName}
                placeholder={`${currentLevel.label} name`}
                placeholderTextColor={subtleColor}
              />
              {currentLevel.key === "pyq_subjects" &&
                [
                  {
                    label: "University",
                    id: subjectFormUniversityId,
                    options: hierarchy.pyq_universities || [],
                  },
                  {
                    label: "Semester",
                    id: subjectFormSemesterName,
                    options: subjectSemesterOptions,
                  },
                  {
                    label: "Branch",
                    id: subjectFormBranchName,
                    options: subjectFormBranches,
                  },
                ].map((field, index) => {
                  const value = field.options.find(
                    (option) => option.id === field.id,
                  );
                  const disabled =
                    index === 1
                      ? !subjectFormUniversityId
                      : index === 2
                        ? !subjectFormSemesterName
                        : false;
                  return (
                    <View key={`subject-parent-${field.label}`}>
                      <Text style={[styles.label, { color: subtleColor }]}>
                        {field.label}
                      </Text>
                      <TouchableOpacity
                        disabled={disabled}
                        style={[
                          styles.selectButton,
                          { backgroundColor: cardColor, borderColor },
                          disabled && styles.disabledControl,
                        ]}
                        onPress={() => setSubjectFormPickerLevel(index)}
                      >
                        <Text
                          style={[
                            styles.selectText,
                            { color: value ? textColor : subtleColor },
                          ]}
                          numberOfLines={1}
                        >
                          {value?.label ||
                            value?.name ||
                            `Choose ${field.label.toLowerCase()}`}
                        </Text>
                        <Ionicons
                          name="chevron-down"
                          size={18}
                          color={subtleColor}
                        />
                      </TouchableOpacity>
                    </View>
                  );
                })}
              {currentLevel.key !== "pyq_subjects" && (
                <>
                  <Text style={[styles.label, { color: subtleColor }]}>
                    Sort order
                  </Text>
                  <TextInput
                    style={[
                      styles.input,
                      {
                        color: textColor,
                        backgroundColor: cardColor,
                        borderColor,
                      },
                    ]}
                    value={sortOrder}
                    onChangeText={setSortOrder}
                    keyboardType="numeric"
                    placeholder="0"
                    placeholderTextColor={subtleColor}
                  />
                </>
              )}
              <View style={styles.formActions}>
                <TouchableOpacity
                  style={[styles.secondaryButton, { borderColor }]}
                  onPress={() => {
                    setEditingId(null);
                    setEditorVisible(false);
                    setName("");
                  }}
                >
                  <Text style={[styles.secondaryText, { color: textColor }]}>
                    Cancel
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.primaryButton}
                  onPress={saveMetadata}
                  disabled={saving}
                >
                  <Text style={styles.primaryText}>
                    {saving
                      ? "Saving…"
                      : editingId
                        ? "Save changes"
                        : "Create record"}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          )}
          {loading ? (
            <ActivityIndicator color={COLORS.primary} style={styles.loading} />
          ) : (
            currentItems.map((record, index) => (
              <View
                key={record.id}
                style={[styles.recordRow, { borderTopColor: borderColor }]}
              >
                <View style={styles.orderControls}>
                  <TouchableOpacity
                    disabled={index === 0 || saving}
                    onPress={() => moveRecord(record, -1)}
                    accessibilityLabel={`Move ${record.name} up`}
                  >
                    <Ionicons
                      name="chevron-up"
                      size={18}
                      color={index === 0 ? borderColor : subtleColor}
                    />
                  </TouchableOpacity>
                  <Text style={[styles.orderValue, { color: subtleColor }]}>
                    {record.sort_order ?? 0}
                  </Text>
                  <TouchableOpacity
                    disabled={index === currentItems.length - 1 || saving}
                    onPress={() => moveRecord(record, 1)}
                    accessibilityLabel={`Move ${record.name} down`}
                  >
                    <Ionicons
                      name="chevron-down"
                      size={18}
                      color={
                        index === currentItems.length - 1
                          ? borderColor
                          : subtleColor
                      }
                    />
                  </TouchableOpacity>
                </View>
                <Text
                  style={[styles.recordName, { color: textColor }]}
                  numberOfLines={2}
                >
                  {record.name}
                </Text>
                <TouchableOpacity
                  onPress={() => openEditForm(record)}
                  style={styles.iconButton}
                  accessibilityLabel={`Rename ${record.name}`}
                >
                  <Ionicons
                    name="create-outline"
                    size={19}
                    color={COLORS.primary}
                  />
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => removeMetadata(record)}
                  style={styles.iconButton}
                  accessibilityLabel={`Delete ${record.name}`}
                >
                  <Ionicons
                    name="trash-outline"
                    size={18}
                    color={COLORS.error}
                  />
                </TouchableOpacity>
              </View>
            ))
          )}
          {!loading && currentItems.length === 0 && (
            <Text style={[styles.emptyText, { color: subtleColor }]}>
              {levelIndex > 0 && !currentParentId
                ? `Select a ${LEVELS[levelIndex - 1].label.toLowerCase()} above to view records.`
                : `No ${currentLevel.label.toLowerCase()} records yet.`}
            </Text>
          )}
        </View>

        <View
          style={[styles.card, { backgroundColor: cardColor, borderColor }]}
        >
          <View style={styles.cardHeadingRow}>
            <View style={styles.headingTextGroup}>
              <Text style={[styles.sectionTitle, { color: textColor }]}>
                Upload / replace paper
              </Text>
              <Text style={[styles.helperText, { color: subtleColor }]}>
                Upload by University, Branch, Semester, and Subject. A paper is
                visible across colleges with the same course hierarchy.
              </Text>
            </View>
            <View style={styles.countBadge}>
              <Text style={styles.countText}>{papers.length} years</Text>
            </View>
          </View>
          {UPLOAD_LEVELS.map((level, index) => {
            const selectedId = uploadSelection[UPLOAD_SELECTION_KEYS[index]];
            const options = optionsForUploadLevel(index);
            const selected = options.find((option) => option.id === selectedId);
            const disabled =
              index > 0 && !uploadSelection[UPLOAD_SELECTION_KEYS[index - 1]];
            return (
              <View key={`upload-${level.key}`} style={styles.fieldGroup}>
                <Text style={[styles.label, { color: subtleColor }]}>
                  {level.label}
                </Text>
                <TouchableOpacity
                  disabled={disabled}
                  style={[
                    styles.selectButton,
                    { backgroundColor: bgColor, borderColor },
                    disabled && styles.disabledControl,
                  ]}
                  onPress={() => setUploadPickerLevel(index)}
                >
                  <Text
                    style={[
                      styles.selectText,
                      { color: selected ? textColor : subtleColor },
                    ]}
                    numberOfLines={1}
                  >
                    {selected?.label ||
                      selected?.name ||
                      `Select ${level.label.toLowerCase()}`}
                  </Text>
                  <Ionicons name="chevron-down" size={18} color={subtleColor} />
                </TouchableOpacity>
              </View>
            );
          })}
          <Text style={[styles.label, { color: subtleColor }]}>Exam year</Text>
          <TextInput
            style={[
              styles.input,
              { color: textColor, backgroundColor: bgColor, borderColor },
            ]}
            value={examYear}
            onChangeText={setExamYear}
            keyboardType="numeric"
            placeholder="2025"
            placeholderTextColor={subtleColor}
          />
          <Text style={[styles.label, { color: subtleColor }]}>
            Paper title (optional)
          </Text>
          <TextInput
            style={[
              styles.input,
              { color: textColor, backgroundColor: bgColor, borderColor },
            ]}
            value={paperTitle}
            onChangeText={setPaperTitle}
            placeholder="Question paper title"
            placeholderTextColor={subtleColor}
          />
          <TouchableOpacity
            style={[styles.fileButton, { borderColor }]}
            onPress={choosePdf}
          >
            <Ionicons
              name="document-attach-outline"
              size={19}
              color={COLORS.primary}
            />
            <Text
              style={[styles.fileButtonText, { color: textColor }]}
              numberOfLines={1}
            >
              {pickedPdf?.name || "Choose PDF"}
            </Text>
            <Ionicons
              name="folder-open-outline"
              size={18}
              color={subtleColor}
            />
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              styles.primaryButton,
              styles.uploadButton,
              saving && styles.disabledControl,
            ]}
            onPress={submitPaper}
            disabled={saving}
          >
            {saving ? (
              <ActivityIndicator color={COLORS.white} />
            ) : (
              <Ionicons
                name="cloud-upload-outline"
                size={19}
                color={COLORS.white}
              />
            )}
            <Text style={styles.primaryText}>
              {saving ? "Uploading…" : "Upload / Replace PDF"}
            </Text>
          </TouchableOpacity>
          <Text style={[styles.paperListCaption, { color: subtleColor }]}>
            Papers currently listed for this subject
          </Text>
          {papers.map((paper) => (
            <View
              key={paper.id}
              style={[styles.paperRow, { borderTopColor: borderColor }]}
            >
              <Ionicons
                name="document-text-outline"
                size={19}
                color={COLORS.primary}
              />
              <Text
                style={[styles.recordName, { color: textColor }]}
                numberOfLines={1}
              >
                {paper.exam_year} · {paper.title}
              </Text>
              <TouchableOpacity
                onPress={() => removePaper(paper)}
                style={styles.iconButton}
                disabled={saving}
                accessibilityLabel={`Delete ${paper.exam_year} paper`}
              >
                <Ionicons name="trash-outline" size={18} color={COLORS.error} />
              </TouchableOpacity>
            </View>
          ))}
        </View>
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
      {uploadPickerLevel !== null && (
        <SelectModal
          visible
          title={`Select ${UPLOAD_LEVELS[uploadPickerLevel].label}`}
          options={optionsForUploadLevel(uploadPickerLevel)}
          selectedId={uploadSelection[UPLOAD_SELECTION_KEYS[uploadPickerLevel]]}
          onClose={() => setUploadPickerLevel(null)}
          onSelect={(record) =>
            selectUploadHierarchy(uploadPickerLevel, record)
          }
          colors={colors}
        />
      )}
      {subjectFormPickerLevel !== null && (
        <SelectModal
          visible
          title={`Choose subject ${["university", "semester", "branch"][subjectFormPickerLevel]}`}
          options={subjectFormOptions(subjectFormPickerLevel)}
          selectedId={
            [
              subjectFormUniversityId,
              subjectFormSemesterName,
              subjectFormBranchName,
            ][subjectFormPickerLevel]
          }
          onClose={() => setSubjectFormPickerLevel(null)}
          onSelect={(record) =>
            selectSubjectFormRecord(subjectFormPickerLevel, record)
          }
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
  card: {
    borderWidth: 1,
    borderRadius: SIZES.radiusMd,
    padding: SPACING.md,
    marginBottom: SPACING.md,
  },
  cardHeadingRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: SPACING.sm,
  },
  headingTextGroup: { flex: 1, paddingRight: SPACING.sm },
  sectionTitle: { fontSize: 16, fontWeight: "800", marginBottom: 4 },
  helperText: { fontSize: 12, lineHeight: 18 },
  fieldGroup: { marginTop: SPACING.sm },
  label: {
    fontSize: 12,
    fontWeight: "700",
    marginBottom: 6,
    marginTop: SPACING.sm,
  },
  selectButton: {
    minHeight: 44,
    borderWidth: 1,
    borderRadius: SIZES.radiusSm,
    paddingHorizontal: SPACING.md,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  selectText: { flex: 1, fontSize: 14, marginRight: SPACING.sm },
  levelTabs: {
    flexDirection: "row",
    flexWrap: "wrap",
    marginTop: SPACING.sm,
    marginBottom: SPACING.sm,
  },
  levelTab: {
    borderWidth: 1,
    borderRadius: 18,
    paddingHorizontal: 10,
    paddingVertical: 7,
    marginRight: 6,
    marginBottom: 5,
  },
  activeLevelTab: {
    borderColor: COLORS.primary,
    backgroundColor: "rgba(59,130,246,0.10)",
  },
  levelTabText: { fontSize: 11, fontWeight: "700" },
  smallPrimaryButton: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.primary,
    borderRadius: SIZES.radiusSm,
    paddingVertical: 8,
    paddingHorizontal: 12,
  },
  smallPrimaryText: {
    color: COLORS.white,
    fontWeight: "700",
    marginLeft: 3,
    fontSize: 13,
  },
  editor: {
    borderWidth: 1,
    borderRadius: SIZES.radiusSm,
    padding: SPACING.sm,
    marginVertical: SPACING.sm,
  },
  input: {
    minHeight: 44,
    borderWidth: 1,
    borderRadius: SIZES.radiusSm,
    paddingHorizontal: SPACING.sm,
    fontSize: 14,
  },
  formActions: {
    flexDirection: "row",
    justifyContent: "flex-end",
    marginTop: SPACING.sm,
  },
  primaryButton: {
    minHeight: 44,
    backgroundColor: COLORS.primary,
    borderRadius: SIZES.radiusSm,
    paddingHorizontal: SPACING.md,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
  },
  primaryText: { color: COLORS.white, fontWeight: "700", marginLeft: 6 },
  secondaryButton: {
    minHeight: 42,
    borderWidth: 1,
    borderRadius: SIZES.radiusSm,
    paddingHorizontal: SPACING.md,
    justifyContent: "center",
    marginRight: SPACING.sm,
  },
  secondaryText: { fontWeight: "700" },
  recordRow: {
    minHeight: 52,
    borderTopWidth: 1,
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 6,
  },
  orderControls: { width: 36, alignItems: "center" },
  orderValue: { fontSize: 10, fontWeight: "700" },
  recordName: {
    flex: 1,
    fontSize: 13,
    fontWeight: "600",
    marginHorizontal: SPACING.sm,
  },
  iconButton: {
    width: 34,
    height: 36,
    alignItems: "center",
    justifyContent: "center",
  },
  emptyText: { paddingVertical: SPACING.md, textAlign: "center", fontSize: 13 },
  loading: { padding: SPACING.md },
  fileButton: {
    minHeight: 46,
    borderWidth: 1,
    borderRadius: SIZES.radiusSm,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: SPACING.sm,
    marginTop: SPACING.md,
  },
  fileButtonText: {
    flex: 1,
    marginHorizontal: SPACING.sm,
    fontSize: 13,
    fontWeight: "600",
  },
  uploadButton: { marginTop: SPACING.sm },
  countBadge: {
    backgroundColor: "rgba(59,130,246,0.12)",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 14,
  },
  countText: { color: COLORS.primary, fontWeight: "800", fontSize: 11 },
  paperListCaption: {
    fontSize: 12,
    fontWeight: "700",
    marginTop: SPACING.md,
    marginBottom: SPACING.xs,
  },
  paperRow: {
    borderTopWidth: 1,
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: SPACING.sm,
  },
  notice: {
    borderWidth: 1,
    borderRadius: SIZES.radiusSm,
    padding: SPACING.sm,
    marginBottom: SPACING.sm,
    backgroundColor: "rgba(59,130,246,0.08)",
  },
  noticeText: { fontSize: 13, lineHeight: 19 },
  disabledControl: { opacity: 0.45 },
  accessDenied: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: SPACING.xl,
  },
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
