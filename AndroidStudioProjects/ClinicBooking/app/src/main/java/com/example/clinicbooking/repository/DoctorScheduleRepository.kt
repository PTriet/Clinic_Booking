package com.example.clinicbooking.repository

import com.example.clinicbooking.data.api.ApiClient
import java.text.SimpleDateFormat
import java.util.Calendar
import java.util.Locale

object DoctorScheduleRepository {

    suspend fun fetchWeekSlots(
        doctorId: String,
        weekStartIso: String // yyyy-MM-dd (Monday)
    ): Result<List<Pair<String, String>>> {
        return try {
            val res = ApiClient.api.getDoctorWeekSchedule(doctorId, weekStartIso)

            val pairs: List<Pair<String, String>> = res.items.map { item ->
                item.date to normalizeSlot(item.slot)
            }

            Result.success(pairs)
        } catch (e: Exception) {
            Result.failure(Exception("Không gọi được lịch làm việc: ${e.message}"))
        }
    }

    fun startOfWeekMonday(dateIso: String): String {
        val fmt = SimpleDateFormat("yyyy-MM-dd", Locale.getDefault())
        val parsed = fmt.parse(dateIso) ?: return dateIso

        val cal = Calendar.getInstance().apply { time = parsed }

        val day = cal.get(Calendar.DAY_OF_WEEK)
        val diffToMonday = when (day) {
            Calendar.SUNDAY -> -6
            else -> Calendar.MONDAY - day
        }

        cal.add(Calendar.DAY_OF_MONTH, diffToMonday)
        return fmt.format(cal.time)
    }

    private fun normalizeSlot(raw: String): String {
        return raw.trim()
            .replace("–", "-")
            .replace("—", "-")
            .replace(" ", "")
    }
}