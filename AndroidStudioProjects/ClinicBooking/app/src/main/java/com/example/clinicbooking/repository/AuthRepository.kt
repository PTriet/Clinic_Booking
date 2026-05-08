package com.example.clinicbooking.repository

import android.net.Uri
import com.google.firebase.auth.EmailAuthProvider
import com.google.firebase.auth.FirebaseAuth
import com.google.firebase.auth.FirebaseUser
import com.google.firebase.auth.userProfileChangeRequest
import com.google.firebase.firestore.FirebaseFirestore
import com.google.firebase.firestore.SetOptions
import com.google.firebase.storage.FirebaseStorage
import kotlinx.coroutines.tasks.await
import java.util.zip.CRC32

data class UserProfile(
    val uid: String = "",
    val fullName: String = "",
    val email: String = "",
    val avatarUrl: String = "",
    val role: String = "patient",
    val patientCode: String = ""
)

class AuthRepository {

    private val auth: FirebaseAuth = FirebaseAuth.getInstance()
    private val firestore: FirebaseFirestore = FirebaseFirestore.getInstance()
    private val storage: FirebaseStorage = FirebaseStorage.getInstance()

    val currentUser: FirebaseUser?
        get() = auth.currentUser

    // ---------- LOGIN ----------
    suspend fun login(email: String, password: String): Result<FirebaseUser?> {
        return try {
            auth.signInWithEmailAndPassword(email.trim(), password).await()
            auth.currentUser?.reload()?.await()

            // ✅ login xong tự vá profile users/{uid} nếu thiếu field
            auth.currentUser?.let { ensureUserProfile(it) }

            Result.success(auth.currentUser)
        } catch (e: Exception) {
            Result.failure(e)
        }
    }

    // ---------- REGISTER ----------
    suspend fun register(email: String, password: String): Result<FirebaseUser?> {
        return try {
            auth.createUserWithEmailAndPassword(email.trim(), password).await()
            Result.success(auth.currentUser)
        } catch (e: Exception) {
            Result.failure(e)
        }
    }

    // ---------- VERIFY EMAIL ----------
    suspend fun sendVerifyEmail(): Result<Unit> {
        return try {
            auth.currentUser?.sendEmailVerification()?.await()
            Result.success(Unit)
        } catch (e: Exception) {
            Result.failure(e)
        }
    }

    // ---------- FORGOT PASSWORD ----------
    suspend fun sendPasswordResetEmail(email: String): Result<Unit> {
        return try {
            auth.sendPasswordResetEmail(email.trim()).await()
            Result.success(Unit)
        } catch (e: Exception) {
            Result.failure(e)
        }
    }

    suspend fun verifyPasswordResetCode(oobCode: String): Result<String> {
        return try {
            val email = auth.verifyPasswordResetCode(oobCode).await()
            Result.success(email)
        } catch (e: Exception) {
            Result.failure(e)
        }
    }

    suspend fun confirmPasswordReset(oobCode: String, newPassword: String): Result<Unit> {
        return try {
            auth.confirmPasswordReset(oobCode, newPassword).await()
            Result.success(Unit)
        } catch (e: Exception) {
            Result.failure(e)
        }
    }

    // ---------- LOGOUT ----------
    fun logout() {
        auth.signOut()
    }

    // ---------- FIRESTORE USER PROFILE ----------
    /**
     * Tạo profile users/{uid} đầy đủ để bác sĩ search theo:
     * - role / patientCode / nameLower / email / uid
     */
    suspend fun createUserProfile(uid: String, fullName: String, email: String): Result<Unit> {
        return try {
            val name = fullName.trim()
            val mail = email.trim()

            // set displayName cho FirebaseAuth luôn
            auth.currentUser?.let { user ->
                val req = userProfileChangeRequest { displayName = name }
                user.updateProfile(req).await()
            }

            val patientCode = generatePatientCodeFromUid(uid)

            val data: Map<String, Any> = mapOf(
                "uid" to uid,
                "fullName" to name,
                "nameLower" to name.lowercase(),
                "email" to mail,
                "avatarUrl" to "",
                "role" to "patient",
                "patientCode" to patientCode,
                "createdAt" to System.currentTimeMillis()
            )

            firestore.collection("users").document(uid).set(data).await()
            Result.success(Unit)
        } catch (e: Exception) {
            Result.failure(e)
        }
    }

    /**
     * ✅ Vá profile nếu user đã tồn tại nhưng thiếu field
     * - Không query toàn bộ users
     * - Chỉ set/merge những field còn thiếu
     */
    private suspend fun ensureUserProfile(user: FirebaseUser) {
        val uid = user.uid
        val ref = firestore.collection("users").document(uid)
        val snap = ref.get().await()

        val displayName = (user.displayName ?: "").trim()
        val email = (user.email ?: "").trim()

        val patientCode = generatePatientCodeFromUid(uid)

        // CHƯA CÓ DOC -> tạo mới tối thiểu
        if (!snap.exists()) {
            val nameForSave = if (displayName.isNotBlank()) displayName else "Người dùng"

            val data: Map<String, Any> = mapOf(
                "uid" to uid,
                "fullName" to nameForSave,
                "nameLower" to nameForSave.lowercase(),
                "email" to email,
                "avatarUrl" to "",
                "role" to "patient",
                "patientCode" to patientCode,
                "createdAt" to System.currentTimeMillis()
            )

            ref.set(data).await()
            return
        }

        // CÓ DOC -> merge field còn thiếu
        // ✅ chú ý: snap.data là PROPERTY, không phải data()
        val old: Map<String, Any> = snap.data ?: emptyMap<String, Any>()

        val fullNameFS = (old["fullName"] as? String).orEmpty().trim()
        val emailFS = (old["email"] as? String).orEmpty().trim()
        val roleFS = (old["role"] as? String).orEmpty().trim()
        val patientCodeFS = (old["patientCode"] as? String).orEmpty().trim()
        val nameLowerFS = (old["nameLower"] as? String).orEmpty().trim()

        val updates = mutableMapOf<String, Any>()

        // fullName nếu thiếu
        if (fullNameFS.isBlank() && displayName.isNotBlank()) {
            updates["fullName"] = displayName
            updates["nameLower"] = displayName.lowercase()
        }

        // email nếu thiếu
        if (emailFS.isBlank() && email.isNotBlank()) {
            updates["email"] = email
        }

        // role nếu thiếu
        if (roleFS.isBlank()) updates["role"] = "patient"

        // patientCode nếu thiếu
        if (patientCodeFS.isBlank()) updates["patientCode"] = patientCode

        // nameLower nếu thiếu nhưng có fullName
        val finalName = (updates["fullName"] as? String)?.trim().orEmpty()
            .ifBlank { fullNameFS }
        if (nameLowerFS.isBlank() && finalName.isNotBlank()) {
            updates["nameLower"] = finalName.lowercase()
        }

        if (updates.isNotEmpty()) {
            // ✅ dùng merge để tránh lỗi overload update(map)
            ref.set(updates, SetOptions.merge()).await()
        }
    }

    suspend fun getUserProfile(uid: String): Result<UserProfile> {
        return try {
            val doc = firestore.collection("users").document(uid).get().await()
            if (doc.exists()) {
                Result.success(
                    UserProfile(
                        uid = uid,
                        fullName = doc.getString("fullName") ?: "",
                        email = doc.getString("email") ?: "",
                        avatarUrl = doc.getString("avatarUrl") ?: "",
                        role = doc.getString("role") ?: "patient",
                        patientCode = doc.getString("patientCode") ?: ""
                    )
                )
            } else {
                Result.failure(Exception("Không tìm thấy thông tin người dùng"))
            }
        } catch (e: Exception) {
            Result.failure(e)
        }
    }

    // Update họ tên (cập nhật Firestore + displayName + nameLower)
    suspend fun updateFullName(uid: String, fullName: String): Result<Unit> {
        return try {
            val name = fullName.trim()

            firestore.collection("users")
                .document(uid)
                .set(
                    mapOf(
                        "fullName" to name,
                        "nameLower" to name.lowercase()
                    ),
                    SetOptions.merge()
                )
                .await()

            auth.currentUser?.let { u ->
                val req = userProfileChangeRequest { displayName = name }
                u.updateProfile(req).await()
            }

            Result.success(Unit)
        } catch (e: Exception) {
            Result.failure(e)
        }
    }

    // Upload avatar + lưu URL vào Firestore
    suspend fun uploadAvatarAndSaveUrl(uid: String, fileUri: Uri): Result<String> {
        return try {
            val ref = storage.reference.child("avatars/$uid.jpg")
            ref.putFile(fileUri).await()
            val url = ref.downloadUrl.await().toString()

            firestore.collection("users").document(uid)
                .set(mapOf("avatarUrl" to url), SetOptions.merge())
                .await()

            Result.success(url)
        } catch (e: Exception) {
            Result.failure(e)
        }
    }

    // Đổi mật khẩu trong app: reauthenticate + updatePassword
    suspend fun changePassword(oldPassword: String, newPassword: String): Result<Unit> {
        val user = auth.currentUser ?: return Result.failure(Exception("Chưa đăng nhập"))
        val email = user.email ?: return Result.failure(Exception("Không lấy được email tài khoản."))

        return try {
            val credential = EmailAuthProvider.getCredential(email, oldPassword)
            user.reauthenticate(credential).await()
            user.updatePassword(newPassword).await()
            Result.success(Unit)
        } catch (e: Exception) {
            Result.failure(e)
        }
    }

    /**
     * PatientCode ngắn 6 ký tự, sinh từ UID (không cần đọc DB)
     * => backend search theo patientCode được ngay
     */
    private fun generatePatientCodeFromUid(uid: String, len: Int = 6): String {
        val crc = CRC32()
        crc.update(uid.toByteArray())
        val v = crc.value // Long
        val base36 = java.lang.Long.toString(v, 36).uppercase() // 0-9A-Z
        return base36.padStart(len, '0').takeLast(len)
    }
}