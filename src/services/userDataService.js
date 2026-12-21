import { Platform } from "react-native";
import { decode } from "base64-arraybuffer";
import { isSupabaseConfigured, supabase } from "../config/supabaseConfig";

const ATTENDANCE_PHOTO_BUCKET = "attendance-photos";

function requireSupabase() {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error(
      "Supabase is not configured. Set the EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY environment variables.",
    );
  }
  return supabase;
}

export async function appendUserActivity(userId, eventType, details = {}) {
  if (!userId) return;
  const { error } = await requireSupabase().from("user_activity_logs").insert({
    user_id: userId,
    event_type: eventType,
    details,
  });
  if (error) throw new Error(error.message || "Could not save user activity.");
}

export async function loadAttendanceLogs(userId) {
  if (!userId) return {};
  const client = requireSupabase();
  const { data, error } = await client
    .from("attendance_logs")
    .select(
      "user_id, attendance_date, status, marked_at, photo_path, latitude, longitude",
    )
    .eq("user_id", userId)
    .order("attendance_date", { ascending: false });
  if (error)
    throw new Error(error.message || "Could not load attendance logs.");

  const entries = await Promise.all(
    (data || []).map(async (row) => {
      let photo = null;
      if (row.photo_path) {
        const { data: signedUrl, error: signedUrlError } = await client.storage
          .from(ATTENDANCE_PHOTO_BUCKET)
          .createSignedUrl(row.photo_path, 60 * 60);
        if (!signedUrlError) photo = signedUrl?.signedUrl || null;
      }
      const markedAt = row.marked_at ? new Date(row.marked_at) : null;
      return [
        row.attendance_date,
        {
          status: row.status,
          timestamp:
            markedAt && !Number.isNaN(markedAt.getTime())
              ? markedAt.toLocaleTimeString()
              : "",
          markedAt: row.marked_at,
          photo,
          photoPath: row.photo_path,
          location:
            row.latitude != null && row.longitude != null
              ? {
                  latitude: Number(row.latitude),
                  longitude: Number(row.longitude),
                }
              : null,
        },
      ];
    }),
  );
  return Object.fromEntries(entries);
}

function getPhotoExtension(mimeType = "image/jpeg") {
  if (mimeType === "image/png") return "png";
  if (mimeType === "image/webp") return "webp";
  return "jpg";
}

async function getUploadBody(photo) {
  if (!photo) throw new Error("No attendance photo was selected.");
  if (photo.file) return photo.file;
  if (photo.blob) return photo.blob;
  if (typeof Blob !== "undefined" && photo instanceof Blob) return photo;

  const base64Value =
    photo.base64 ||
    (typeof photo === "string" && photo.startsWith("data:")
      ? photo.slice(photo.indexOf(",") + 1)
      : null);
  if (base64Value) {
    try {
      return decode(base64Value.replace(/^data:[^;]+;base64,/, ""));
    } catch (error) {
      throw new Error(
        `Could not decode attendance photo data: ${error.message}`,
      );
    }
  }

  const uri = typeof photo === "string" ? photo : photo.uri;
  if (!uri)
    throw new Error("The selected attendance photo has no readable URI.");

  let fetchError;
  try {
    const response = await fetch(uri);
    if (!response.ok) {
      throw new Error(`Photo URI returned HTTP ${response.status}.`);
    }
    if (Platform.OS === "web") return await response.blob();
    if (typeof response.arrayBuffer === "function")
      return await response.arrayBuffer();
    const blob = await response.blob();
    if (typeof blob.arrayBuffer === "function") return await blob.arrayBuffer();
    if (typeof blob.base64 === "string") return decode(blob.base64);
    throw new Error("The device response did not expose photo bytes.");
  } catch (error) {
    fetchError = error;
  }

  if (typeof photo !== "string" && photo.base64) {
    try {
      return decode(photo.base64.replace(/^data:[^;]+;base64,/, ""));
    } catch (error) {
      throw new Error(
        `Could not decode attendance photo data: ${error.message}`,
      );
    }
  }
  throw new Error(
    `Could not read the selected attendance photo: ${fetchError?.message || "unsupported photo URI"}`,
  );
}

export async function saveAttendanceLog(userId, date, record) {
  if (!userId || !date)
    throw new Error("A signed-in user and valid attendance date are required.");
  const client = requireSupabase();
  const photoAsset = record.photoAsset || record.photo;
  const hasPhoto = record.status === "present" && Boolean(photoAsset);
  const mimeType =
    typeof photoAsset === "object" && photoAsset?.mimeType
      ? photoAsset.mimeType
      : "image/jpeg";
  const photoExtension = getPhotoExtension(mimeType);
  const photoPath = hasPhoto ? `${userId}/${date}.${photoExtension}` : null;
  let photoWarning =
    record.photoWarning ||
    (record.status === "present" && !photoAsset
      ? "No photo was selected; attendance was saved without photo proof."
      : null);

  if (photoPath) {
    try {
      const body = await getUploadBody(photoAsset);
      const { error: uploadError } = await client.storage
        .from(ATTENDANCE_PHOTO_BUCKET)
        .upload(photoPath, body, {
          contentType: mimeType,
          upsert: true,
        });
      if (uploadError)
        throw new Error(uploadError.message || "Storage upload failed.");
    } catch (error) {
      // Photo proof is optional: still persist the present attendance record.
      photoWarning = error.message || "The photo could not be uploaded.";
      console.warn(
        "Attendance photo upload failed; saving the attendance without the photo:",
        photoWarning,
      );
    }
  }

  const row = {
    user_id: userId,
    attendance_date: date,
    status: record.status,
    marked_at: new Date().toISOString(),
    photo_path: photoWarning ? null : photoPath,
    latitude: record.location?.latitude ?? null,
    longitude: record.location?.longitude ?? null,
  };
  const { data, error } = await client
    .from("attendance_logs")
    .upsert(row, { onConflict: "user_id,attendance_date" })
    .select(
      "user_id, attendance_date, status, marked_at, photo_path, latitude, longitude",
    )
    .single();
  if (error)
    throw new Error(error.message || "Could not save attendance to Supabase.");

  if (!photoPath || photoWarning) {
    // No photo is stored for this record; remove any previous private photo.
    const { error: removeError } = await client.storage
      .from(ATTENDANCE_PHOTO_BUCKET)
      .remove(
        ["jpg", "jpeg", "png", "webp"].map(
          (extension) => `${userId}/${date}.${extension}`,
        ),
      );
    if (removeError)
      console.warn(
        "Attendance saved, but an older photo could not be removed:",
        removeError.message,
      );
  }

  let photo = null;
  if (data.photo_path) {
    const { data: signedUrl } = await client.storage
      .from(ATTENDANCE_PHOTO_BUCKET)
      .createSignedUrl(data.photo_path, 60 * 60);
    photo = signedUrl?.signedUrl || null;
  }
  try {
    await appendUserActivity(userId, "attendance_marked", {
      attendance_date: date,
      status: data.status,
    });
  } catch (activityError) {
    console.warn(
      "Attendance saved, but activity logging failed:",
      activityError.message,
    );
  }
  const markedAt = new Date(data.marked_at);
  return {
    status: data.status,
    timestamp: Number.isNaN(markedAt.getTime())
      ? ""
      : markedAt.toLocaleTimeString(),
    markedAt: data.marked_at,
    photo,
    photoPath: data.photo_path,
    photoWarning,
    location:
      data.latitude != null && data.longitude != null
        ? { latitude: Number(data.latitude), longitude: Number(data.longitude) }
        : null,
  };
}

export async function deleteAttendanceLog(userId, date) {
  if (!userId || !date)
    throw new Error("A signed-in user and attendance date are required.");
  const client = requireSupabase();
  const { data: existing, error: fetchError } = await client
    .from("attendance_logs")
    .select("photo_path")
    .eq("user_id", userId)
    .eq("attendance_date", date)
    .maybeSingle();
  if (fetchError)
    throw new Error(
      fetchError.message || "Could not find the attendance record.",
    );

  const { error } = await client
    .from("attendance_logs")
    .delete()
    .eq("user_id", userId)
    .eq("attendance_date", date);
  if (error)
    throw new Error(error.message || "Could not delete the attendance record.");

  if (existing?.photo_path) {
    const { error: storageError } = await client.storage
      .from(ATTENDANCE_PHOTO_BUCKET)
      .remove([existing.photo_path]);
    if (storageError)
      console.warn(
        "Attendance record deleted, but the private photo could not be removed:",
        storageError.message,
      );
  }
  try {
    await appendUserActivity(userId, "attendance_deleted", {
      attendance_date: date,
    });
  } catch (activityError) {
    console.warn(
      "Attendance deleted, but activity logging failed:",
      activityError.message,
    );
  }
}
