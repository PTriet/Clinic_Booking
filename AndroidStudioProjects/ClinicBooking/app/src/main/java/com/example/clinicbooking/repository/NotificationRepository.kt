package com.example.clinicbooking.repository

import com.example.clinicbooking.model.NotificationItem
import com.google.firebase.auth.FirebaseAuth
import com.google.firebase.firestore.FirebaseFirestore
import com.google.firebase.firestore.ListenerRegistration
import com.google.firebase.firestore.Query
import kotlinx.coroutines.tasks.await

object NotificationsRepository {

    private val auth: FirebaseAuth = FirebaseAuth.getInstance()
    private val firestore: FirebaseFirestore = FirebaseFirestore.getInstance()

    private val notificationsCollection
        get() = firestore.collection("notifications")

    // ✅ helper: ép kiểu isRead cho mọi trường hợp (Boolean/String/Number/null)
    private fun parseIsRead(raw: Any?): Boolean {
        return when (raw) {
            is Boolean -> raw
            is String -> raw.equals("true", ignoreCase = true) || raw == "1"
            is Number -> raw.toInt() != 0
            else -> false
        }
    }

    suspend fun addNotification(title: String, message: String): Result<String> {
        val user = auth.currentUser ?: return Result.failure(Exception("Chưa đăng nhập"))
        return sendToUser(user.uid, title, message)
    }

    suspend fun sendToUser(userId: String, title: String, message: String): Result<String> {
        val data = hashMapOf(
            "userId" to userId,
            "title" to title,
            "message" to message,
            "createdAt" to System.currentTimeMillis(),
            "isRead" to false // ✅ luôn boolean
        )

        return try {
            val docRef = notificationsCollection.add(data).await()
            Result.success(docRef.id)
        } catch (e: Exception) {
            Result.failure(e)
        }
    }

    fun listenUserNotifications(
        onChange: (List<NotificationItem>) -> Unit,
        onError: (Throwable) -> Unit
    ): ListenerRegistration? {
        val user = auth.currentUser ?: return null

        return notificationsCollection
            .whereEqualTo("userId", user.uid)
            .orderBy("createdAt", Query.Direction.DESCENDING)
            .addSnapshotListener { snapshot, error ->
                if (error != null) {
                    onError(error)
                    return@addSnapshotListener
                }

                val list = snapshot?.documents?.map { doc ->
                    val isRead = parseIsRead(doc.get("isRead"))
                    NotificationItem(
                        id = doc.id,
                        title = doc.getString("title") ?: "",
                        message = doc.getString("message") ?: "",
                        createdAt = doc.getLong("createdAt") ?: 0L,
                        isRead = isRead
                    )
                } ?: emptyList()

                onChange(list)
            }
    }

    suspend fun fetchUserNotificationsOnce(): Result<List<NotificationItem>> {
        val user = auth.currentUser ?: return Result.failure(Exception("Chưa đăng nhập"))

        return try {
            val snap = notificationsCollection
                .whereEqualTo("userId", user.uid)
                .orderBy("createdAt", Query.Direction.DESCENDING)
                .get()
                .await()

            val list = snap.documents.map { doc ->
                val isRead = parseIsRead(doc.get("isRead"))
                NotificationItem(
                    id = doc.id,
                    title = doc.getString("title") ?: "",
                    message = doc.getString("message") ?: "",
                    createdAt = doc.getLong("createdAt") ?: 0L,
                    isRead = isRead
                )
            }

            Result.success(list)
        } catch (e: Exception) {
            Result.failure(e)
        }
    }

    suspend fun markAsRead(id: String): Result<Unit> {
        return try {
            notificationsCollection.document(id).update("isRead", true).await()
            Result.success(Unit)
        } catch (e: Exception) {
            Result.failure(e)
        }
    }

    suspend fun markAllAsRead(): Result<Unit> {
        val user = auth.currentUser ?: return Result.failure(Exception("Chưa đăng nhập"))

        return try {
            val snap = notificationsCollection
                .whereEqualTo("userId", user.uid)
                .get()
                .await()

            val batch = firestore.batch()
            snap.documents.forEach { doc ->
                batch.update(doc.reference, "isRead", true)
            }
            batch.commit().await()

            Result.success(Unit)
        } catch (e: Exception) {
            Result.failure(e)
        }
    }
}