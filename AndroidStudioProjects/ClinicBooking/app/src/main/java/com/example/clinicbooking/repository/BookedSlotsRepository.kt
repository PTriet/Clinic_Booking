package com.example.clinicbooking.repository

import com.example.clinicbooking.data.api.ApiClient

object BookedSlotsRepository {

    suspend fun fetchBookedSlots(
        doctorId: String,
        dateIso: String
    ): Result<Set<String>> {
        return try {
            val res = ApiClient.api.getBookedSlots(doctorId, dateIso)
            if (!res.ok) return Result.failure(Exception(res.message ?: "Không tải được khung giờ đã đặt"))
            Result.success(res.booked.map { normalizeSlot(it) }.toSet())
        } catch (e: Exception) {
            Result.failure(e)
        }
    }

    private fun normalizeSlot(raw: String): String =
        raw.trim().replace("–", "-").replace("—", "-").replace(" ", "")
}