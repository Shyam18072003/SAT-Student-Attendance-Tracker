import { Platform } from "react-native";
import { auth } from "../config/firebaseConfig";
import { isSupabaseConfigured, supabase } from "../config/supabaseConfig";

export const PYQ_BUCKET = "papers";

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

export async function fetchPyqHierarchy() {
  const client = requireClient();
  const results = await Promise.all(
    HIERARCHY_TABLES.map((table) =>
      client
        .from(table)
        .select("*")
        .order("sort_order", { ascending: true })
        .order("created_at", { ascending: true }),
    ),
  );
  const rows = results.map(throwIfError);
  return Object.fromEntries(
    HIERARCHY_TABLES.map((table, index) => [table, rows[index] || []]),
  );
}

export async function fetchPyqPapers({
  universityId,
  collegeId,
  branchId,
  semesterId,
  subjectId,
}) {
  if (
    ![universityId, collegeId, branchId, semesterId, subjectId].every(Boolean)
  ) {
    return [];
  }

  const client = requireClient();
  const { data, error } = await client
    .from("pyq_papers")
    .select("*")
    .eq("subject_id", subjectId)
    .eq("university_id", universityId)
    .eq("college_id", collegeId)
    .eq("branch_id", branchId)
    .eq("semester_id", semesterId)
    .order("exam_year", { ascending: false });
  return throwIfError({ data, error }) || [];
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
  collegeId,
  branchId,
  semesterId,
  subjectId,
  examYear,
  asset,
  title,
}) {
  if (
    ![universityId, collegeId, branchId, semesterId, subjectId].every(Boolean)
  ) {
    throw new Error(
      "Select a university, college, branch, semester, and subject before uploading.",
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
  const storagePath = `${universityId}/${collegeId}/${branchId}/${semesterId}/${subjectId}/${year}.pdf`;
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
    file_url: publicUrlData.publicUrl,
    file_size: Number.isFinite(Number(asset.size)) ? Number(asset.size) : null,
    uploaded_by: auth.currentUser?.uid || null,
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
      .from(PYQ_BUCKET)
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
  [...HIERARCHY_TABLES, "pyq_papers"].forEach((table) => {
    channel.on(
      "postgres_changes",
      { event: "*", schema: "public", table },
      onChange,
    );
  });
  channel.subscribe();
  return () => {
    client.removeChannel(channel);
  };
}
