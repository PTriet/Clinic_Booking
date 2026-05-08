package com.example.clinicbooking.repository

import com.example.clinicbooking.data.api.ApiClient
import com.example.clinicbooking.data.api.CreateAppointmentBody
import com.example.clinicbooking.model.Appointment
import com.google.firebase.auth.FirebaseAuth
import com.google.firebase.firestore.FirebaseFirestore
import com.google.firebase.firestore.ListenerRegistration
import com.google.firebase.firestore.Query
import kotlinx.coroutines.tasks.await

object BookingRepository {

    private val auth: FirebaseAuth = FirebaseAuth.getInstance()
    private val firestore: FirebaseFirestore = FirebaseFirestore.getInstance()

    private val appointmentsCollection
        get() = firestore.collection("appointments")

    /**
     * ✅ Tạo lịch: REST API
     * Backend tự:
     * - check trùng slot
     * - lấy doctorUid từ doctors/{doctorId}
     * - lấy patient info từ users/{uid}
     * - tạo appointment
     * - tạo notification (server)
     */
    suspend fun createAppointment(
        doctorId: String,
        doctorName: String,
        specialty: String,
        date: String,
        time: String
    ): Result<Unit> {
        auth.currentUser ?: return Result.failure(Exception("Chưa đăng nhập"))

        return try {
            val res = ApiClient.api.createAppointment(
                CreateAppointmentBody(
                    doctorId = doctorId,
                    doctorName = doctorName,
                    specialty = specialty,
                    date = date,
                    time = time
                )
            )

            if (!res.ok) {
                return Result.failure(Exception(res.message ?: "Đặt lịch thất bại"))
            }

            // ✅ Không cần addNotification ở client nữa vì backend đã tạo notification
            Result.success(Unit)
        } catch (e: Exception) {
            Result.failure(e)
        }
    }

    /**
     * ✅ nghe lịch hẹn của user (Firestore)
     * Nếu rules chặn đọc appointments => phải làm REST list sau.
     */
    fun listenUserAppointments(
        onChange: (List<Appointment>) -> Unit,
        onError: (Throwable) -> Unit
    ): ListenerRegistration? {
        val user = auth.currentUser ?: return null

        return appointmentsCollection
            .whereEqualTo("userId", user.uid)
            .orderBy("createdAt", Query.Direction.DESCENDING)
            .addSnapshotListener { snapshot, error ->
                if (error != null) {
                    onError(error)
                    return@addSnapshotListener
                }

                val list = snapshot?.documents?.map { doc ->
                    Appointment(
                        id = doc.id,
                        userId = doc.getString("userId") ?: "",
                        doctorId = doc.getString("doctorId") ?: "",
                        doctorName = doc.getString("doctorName") ?: "",
                        specialty = doc.getString("specialty") ?: "",
                        date = doc.getString("date") ?: "",
                        time = doc.getString("time") ?: "",
                        status = doc.getString("status") ?: "Chờ xác nhận",
                        createdAt = doc.getLong("createdAt") ?: 0L
                    )
                } ?: emptyList()

                onChange(list)
            }
    }

    /**
     * ✅ Huỷ lịch (Firestore)
     * Nếu rules chặn update appointments thì runtime sẽ fail,
     * nhưng hàm vẫn tồn tại để ViewModel build được.
     */
    suspend fun cancelAppointment(appointmentId: String): Result<Unit> {
        val user = auth.currentUser ?: return Result.failure(Exception("Chưa đăng nhập"))

        return try {
            val docRef = appointmentsCollection.document(appointmentId)
            val snapshot = docRef.get().await()

            if ((snapshot.getString("userId") ?: "") != user.uid) {
                return Result.failure(Exception("Bạn không có quyền hủy lịch này."))
            }

            val doctorName = snapshot.getString("doctorName") ?: "bác sĩ"
            val date = snapshot.getString("date") ?: ""
            val time = snapshot.getString("time") ?: ""

            docRef.update("status", "Đã hủy").await()

            // (tuỳ) nếu rules cho tạo notifications thì giữ, còn không thì bỏ
            // NotificationsRepository.addNotification(
            //     title = "Hủy lịch khám",
            //     message = "Bạn đã hủy lịch với $doctorName vào $date ($time)."
            // )

            Result.success(Unit)
        } catch (e: Exception) {
            Result.failure(e)
        }
    }
}