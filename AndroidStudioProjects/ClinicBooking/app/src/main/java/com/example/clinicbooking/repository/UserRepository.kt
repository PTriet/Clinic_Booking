package com.example.clinicbooking.repository

import com.google.firebase.auth.FirebaseAuth
import com.google.firebase.firestore.FirebaseFirestore
import com.google.firebase.firestore.SetOptions
import kotlinx.coroutines.tasks.await
import java.util.Locale
import kotlin.random.Random

object UserRepository {
    private val auth = FirebaseAuth.getInstance()
    private val db = FirebaseFirestore.getInstance()

    // ✅ có fullNameHint ở đây
    suspend fun ensurePatientProfile(fullNameHint: String? = null): Result<Unit> {
        val user = auth.currentUser ?: return Result.failure(Exception("Chưa đăng nhập"))

        val uid = user.uid
        val email = (user.email ?: "").trim()
        val fullName = (fullNameHint ?: user.displayName ?: "").trim()

        val ref = db.collection("users").document(uid)

        return try {
            val snap = ref.get().await()

            if (!snap.exists()) {
                val data = hashMapOf(
                    "uid" to uid,
                    "email" to email,
                    "fullName" to fullName,
                    "nameLower" to fullName.lowercase(Locale.getDefault()),
                    "role" to "patient",
                    "patientCode" to generatePatientCode(),
                    "avatarUrl" to ""
                )
                ref.set(data).await()
                return Result.success(Unit)
            }

            val updates = hashMapOf<String, Any>()

            if ((snap.getString("uid") ?: "").isBlank()) updates["uid"] = uid
            if ((snap.getString("email") ?: "").isBlank() && email.isNotBlank()) updates["email"] = email

            val existedName = (snap.getString("fullName") ?: "").trim()
            if (existedName.isBlank() && fullName.isNotBlank()) updates["fullName"] = fullName

            val nameToUse = if (existedName.isNotBlank()) existedName else fullName
            if ((snap.getString("nameLower") ?: "").isBlank() && nameToUse.isNotBlank()) {
                updates["nameLower"] = nameToUse.lowercase(Locale.getDefault())
            }

            if ((snap.getString("role") ?: "").isBlank()) updates["role"] = "patient"
            if ((snap.getString("patientCode") ?: "").isBlank()) updates["patientCode"] = generatePatientCode()
            if (snap.get("avatarUrl") == null) updates["avatarUrl"] = ""

            if (updates.isNotEmpty()) {
                ref.set(updates, SetOptions.merge()).await()
            }

            Result.success(Unit)
        } catch (e: Exception) {
            Result.failure(e)
        }
    }

    private fun generatePatientCode(): String {
        val chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789"
        return (1..6).map { chars[Random.nextInt(chars.length)] }.joinToString("")
    }
}