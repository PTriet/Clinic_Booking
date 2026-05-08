import {
  doc,
  setDoc,
  getDoc,
  getDocs,
  collection,
  query,
  orderBy,
  deleteDoc,
  serverTimestamp,
} from "firebase/firestore";
import { db } from "./firebase";

export async function upsertDoctorB(payload) {
  const { doctorId, name, specialty, avatarUrl = "", userId = "", active = true } = payload;

  const id = String(doctorId || "").trim();
  if (!id) throw new Error("Doctor ID không được để trống (vd: 101).");
  if (!/^\d+$/.test(id)) throw new Error("Doctor ID chỉ được là số (vd: 101, 102).");

  if (!name || !name.trim()) throw new Error("Tên bác sĩ không được để trống.");
  if (!specialty || !specialty.trim()) throw new Error("Chuyên khoa không được để trống.");

  const ref = doc(db, "doctors", id);
  const snap = await getDoc(ref);

  if (!snap.exists()) {
    await setDoc(ref, {
      name: name.trim(),
      specialty: specialty.trim(),
      avatarUrl: String(avatarUrl || "").trim(),
      userId: String(userId || "").trim(),
      active: !!active,
      createdAt: serverTimestamp(),
    });
  } else {
    await setDoc(
      ref,
      {
        name: name.trim(),
        specialty: specialty.trim(),
        avatarUrl: String(avatarUrl || "").trim(),
        userId: String(userId || "").trim(),
        active: !!active,
      },
      { merge: true }
    );
  }

  return id;
}

export async function listDoctors() {
  const q = query(collection(db, "doctors"), orderBy("createdAt", "desc"));
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

export async function deleteDoctor(doctorId) {
  const id = String(doctorId || "").trim();
  if (!id) throw new Error("Thiếu doctorId");
  await deleteDoc(doc(db, "doctors", id));
}