import { Platform } from "react-native";
import { isSupabaseConfigured, supabase } from "../config/supabaseConfig";

export const PYQ_BUCKET = "pyq-pdfs";

const HIERARCHY_TABLES = [
  "pyq_universities",
  "pyq_colleges",
  "pyq_branches",
  "pyq_semesters",
  "pyq_subjects",
];

const PARENT_FIELDS = {
  pyq_universities: null,
  pyq_colleges: "university_id",
  pyq_branches: "college_id",
  pyq_semesters: "branch_id",
  pyq_subjects: "semester_id",
};

const requireClient = () => {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error(
      "Supabase is not configured. Set EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY.",
    );
  }
  return supabase;
};

const throwIfError = ({ data, error }) => {
  if (error) throw new Error(error.message || "Supabase request failed.");
  return data;
};

async function fetchAllRows(buildQuery, pageSize = 1000) {
  const rows = [];
  for (let offset = 0; ; offset += pageSize) {
    const { data, error } = await buildQuery().range(
      offset,
      offset + pageSize - 1,
    );
    const page = throwIfError({ data, error }) || [];
    rows.push(...page);
    if (page.length < pageSize) return rows;
  }
}

export async function fetchPyqHierarchy() {
  const client = requireClient();
  const rows = await Promise.all(
    HIERARCHY_TABLES.map(async (table) => {
      const pageSize = 1000;
      const allRows = [];
      for (let offset = 0; ; offset += pageSize) {
        const { data, error } = await client
          .from(table)
          .select("*")
          .order("sort_order", { ascending: true })
          .order("created_at", { ascending: true })
          .order("id", { ascending: true })
          .range(offset, offset + pageSize - 1);
        const page = throwIfError({ data, error }) || [];
        allRows.push(...page);
        if (page.length < pageSize) break;
      }
      return allRows;
    }),
  );
  return Object.fromEntries(
    HIERARCHY_TABLES.map((table, index) => [table, rows[index] || []]),
  );
}

export async function fetchPyqPapers({ universityId, subjectId, subjectIds }) {
  const matchingSubjectIds = [
    ...new Set(subjectIds || (subjectId ? [subjectId] : [])),
  ];
  if (!universityId || matchingSubjectIds.length === 0) {
    return [];
  }

  const client = requireClient();
  const { data, error } = await client
    .from("pyq_papers")
    .select("*")
    .eq("university_id", universityId)
    .in("subject_id", matchingSubjectIds)
    .order("exam_year", { ascending: false });
  return throwIfError({ data, error }) || [];
}

export function getEquivalentPyqSubjectIds(
  hierarchy,
  { universityId, branchId, semesterId, subjectId },
) {
  if (!universityId || !branchId || !semesterId || !subjectId) return [];
  const selectedBranch = (hierarchy.pyq_branches || []).find(
    (row) => row.id === branchId,
  );
  const selectedSemester = (hierarchy.pyq_semesters || []).find(
    (row) => row.id === semesterId,
  );
  const selectedSubject = (hierarchy.pyq_subjects || []).find(
    (row) => row.id === subjectId,
  );
  if (!selectedBranch || !selectedSemester || !selectedSubject) return [];

  const collegeIds = new Set(
    (hierarchy.pyq_colleges || [])
      .filter((college) => college.university_id === universityId)
      .map((college) => college.id),
  );
  const equivalentBranchIds = new Set(
    (hierarchy.pyq_branches || [])
      .filter(
        (branch) =>
          collegeIds.has(branch.college_id) &&
          branch.name === selectedBranch.name,
      )
      .map((branch) => branch.id),
  );
  const equivalentSemesterIds = new Set(
    (hierarchy.pyq_semesters || [])
      .filter(
        (semester) =>
          equivalentBranchIds.has(semester.branch_id) &&
          semester.name === selectedSemester.name,
      )
      .map((semester) => semester.id),
  );
  return (hierarchy.pyq_subjects || [])
    .filter(
      (subject) =>
        equivalentSemesterIds.has(subject.semester_id) &&
        subject.name === selectedSubject.name,
    )
    .map((subject) => subject.id);
}

export async function savePyqMetadata(
  table,
  { id, name, sortOrder, parentId },
) {
  if (!HIERARCHY_TABLES.includes(table))
    throw new Error("Invalid PYQ metadata level.");
  const cleanName = String(name || "").trim();
  if (!cleanName) throw new Error("Enter a name before saving.");

  const record = {
    name: cleanName,
    sort_order: Number.isFinite(Number(sortOrder)) ? Number(sortOrder) : 0,
  };
  const parentField = PARENT_FIELDS[table];
  if (parentField) {
    if (!parentId)
      throw new Error("Select the parent record before saving this item.");
    record[parentField] = parentId;
  }

  const client = requireClient();
  const query = id
    ? client.from(table).update(record).eq("id", id)
    : client.from(table).insert(record);
  const { data, error } = await query.select().single();
  return throwIfError({ data, error });
}

export async function createPyqSubjectsAcrossColleges({
  universityId,
  branchName,
  semesterName,
  name,
}) {
  const cleanName = String(name || "").trim();
  const cleanBranchName = String(branchName || "").trim();
  const cleanSemesterName = String(semesterName || "").trim();
  if (!universityId || !cleanBranchName || !cleanSemesterName || !cleanName) {
    throw new Error(
      "Choose a university, semester, branch, and enter a subject name.",
    );
  }
  if (!/^Semester [1-8]$/.test(cleanSemesterName)) {
    throw new Error("Choose a semester from Semester 1 through Semester 8.");
  }

  const client = requireClient();
  const colleges = await fetchAllRows(() =>
    client.from("pyq_colleges").select("id").eq("university_id", universityId),
  );
  const collegeIds = (colleges || []).map((row) => row.id);
  if (collegeIds.length === 0)
    throw new Error("The selected university has no colleges yet.");

  const branches = await fetchAllRows(() =>
    client
      .from("pyq_branches")
      .select("id")
      .in("college_id", collegeIds)
      .eq("name", cleanBranchName),
  );
  const branchIds = (branches || []).map((row) => row.id);
  if (branchIds.length === 0)
    throw new Error("No colleges under this university have that branch.");

  const semesters = await fetchAllRows(() =>
    client
      .from("pyq_semesters")
      .select("id")
      .in("branch_id", branchIds)
      .eq("name", cleanSemesterName),
  );
  const semesterIds = [...new Set((semesters || []).map((row) => row.id))];
  if (semesterIds.length === 0)
    throw new Error(
      "No matching semester rows exist under that university and branch.",
    );

  const existingSubjects = await fetchAllRows(() =>
    client
      .from("pyq_subjects")
      .select("semester_id, name, sort_order")
      .in("semester_id", semesterIds),
  );

  const bySemester = new Map(semesterIds.map((id) => [id, []]));
  (existingSubjects || []).forEach((subject) => {
    if (bySemester.has(subject.semester_id))
      bySemester.get(subject.semester_id).push(subject);
  });
  const inserts = [];
  let alreadyExists = 0;
  bySemester.forEach((subjects, semesterId) => {
    if (
      subjects.some(
        (subject) =>
          subject.name.trim().toLocaleLowerCase() ===
          cleanName.toLocaleLowerCase(),
      )
    ) {
      alreadyExists += 1;
      return;
    }
    const maxSortOrder = subjects.reduce(
      (max, subject) => Math.max(max, Number(subject.sort_order) || 0),
      0,
    );
    inserts.push({
      semester_id: semesterId,
      name: cleanName,
      sort_order: maxSortOrder + 1,
    });
  });

  let created = [];
  if (inserts.length > 0) {
    const { data, error } = await client
      .from("pyq_subjects")
      .insert(inserts)
      .select();
    if (error)
      throw new Error(
        error.message ||
          "Could not create subjects for the matching semesters.",
      );
    created = data || [];
  }
  return {
    created,
    createdCount: created.length,
    alreadyExistsCount: alreadyExists,
    targetSemesterCount: semesterIds.length,
  };
}

export async function deletePyqMetadata(table, id) {
  if (!HIERARCHY_TABLES.includes(table) || !id)
    throw new Error("A valid PYQ item is required.");
  const { error } = await requireClient().from(table).delete().eq("id", id);
  if (error) throw new Error(error.message || "Could not delete the PYQ item.");
}

export async function setPyqSortOrder(table, id, sortOrder) {
  if (!HIERARCHY_TABLES.includes(table) || !id)
    throw new Error("A valid PYQ item is required.");
  const { data, error } = await requireClient()
    .from(table)
    .update({ sort_order: Number(sortOrder) || 0 })
    .eq("id", id)
    .select()
    .single();
  return throwIfError({ data, error });
}

export async function uploadPyqPaper({
  universityId,
  collegeId = null,
  branchId,
  semesterId,
  subjectId,
  examYear,
  asset,
  title,
}) {
  if (![universityId, branchId, semesterId, subjectId].every(Boolean)) {
    throw new Error(
      "Select a university, branch, semester, and subject before uploading.",
    );
  }
  const year = Number(examYear);
  if (!Number.isInteger(year) || year < 1900 || year > 2200) {
    throw new Error("Enter a valid exam year.");
  }
  if (!asset?.uri && !asset?.file)
    throw new Error("Choose a PDF file to upload.");
  const originalName = asset.name || "question-paper.pdf";
  if (
    asset.mimeType !== "application/pdf" &&
    !originalName.toLowerCase().endsWith(".pdf")
  ) {
    throw new Error("Only PDF files can be uploaded.");
  }

  const client = requireClient();
  const {
    data: { user: uploader },
  } = await client.auth.getUser();
  const storagePath = `${universityId}/${branchId}/${semesterId}/${subjectId}/${year}.pdf`;
  let body;
  try {
    if (asset.file) {
      body = asset.file;
    } else {
      const response = await fetch(asset.uri);
      if (!response.ok) throw new Error("Could not read the selected PDF.");
      body =
        Platform.OS === "web"
          ? await response.blob()
          : await response.arrayBuffer();
    }
  } catch (error) {
    throw new Error(error.message || "Could not read the selected PDF.");
  }

  const { error: uploadError } = await client.storage
    .from(PYQ_BUCKET)
    .upload(storagePath, body, {
      contentType: "application/pdf",
      upsert: true,
    });
  if (uploadError)
    throw new Error(
      uploadError.message ||
        "PDF upload failed. Check administrator access and bucket policies.",
    );

  const { data: publicUrlData } = client.storage
    .from(PYQ_BUCKET)
    .getPublicUrl(storagePath);
  const record = {
    university_id: universityId,
    college_id: collegeId,
    branch_id: branchId,
    semester_id: semesterId,
    subject_id: subjectId,
    exam_year: year,
    title:
      String(title || originalName.replace(/\.pdf$/i, "")).trim() ||
      `Question Paper ${year}`,
    file_name: originalName,
    storage_path: storagePath,
    storage_bucket: PYQ_BUCKET,
    file_url: publicUrlData.publicUrl,
    file_size: Number.isFinite(Number(asset.size)) ? Number(asset.size) : null,
    uploaded_by: uploader?.id || null,
  };

  const { data, error } = await client
    .from("pyq_papers")
    .upsert(record, { onConflict: "subject_id,exam_year" })
    .select()
    .single();
  return throwIfError({ data, error });
}

export async function deletePyqPaper(paper) {
  if (!paper?.id) throw new Error("A valid paper is required.");
  const client = requireClient();
  const { error: rowError } = await client
    .from("pyq_papers")
    .delete()
    .eq("id", paper.id);
  if (rowError)
    throw new Error(rowError.message || "Could not delete the paper record.");
  if (paper.storage_path) {
    const { error: storageError } = await client.storage
      .from(paper.storage_bucket || "papers")
      .remove([paper.storage_path]);
    if (storageError)
      throw new Error(
        `Paper record deleted, but the stored PDF could not be removed: ${storageError.message}`,
      );
  }
}

export function subscribeToPyqChanges(onChange) {
  const client = requireClient();
  const channel = client.channel("pyq-vault-live-updates");
  let refreshTimer = null;
  const scheduleRefresh = () => {
    if (refreshTimer) clearTimeout(refreshTimer);
    refreshTimer = setTimeout(() => {
      refreshTimer = null;
      onChange();
    }, 120);
  };
  [...HIERARCHY_TABLES, "pyq_papers"].forEach((table) => {
    channel.on(
      "postgres_changes",
      { event: "*", schema: "public", table },
      scheduleRefresh,
    );
  });
  channel.subscribe();
  return () => {
    if (refreshTimer) clearTimeout(refreshTimer);
    client.removeChannel(channel);
  };
}
