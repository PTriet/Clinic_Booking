package com.example.clinicbooking.data.api

import retrofit2.http.Body
import retrofit2.http.GET
import retrofit2.http.POST
import retrofit2.http.Path
import retrofit2.http.Query

// =====================
// DTOs
// =====================

data class DoctorDto(
    val id: String = "",
    val name: String = "",
    val specialty: String = "",
    val avatarUrl: String = ""
)

data class WeekScheduleResponse(
    val weekStart: String = "",
    val items: List<ScheduleItemDto> = emptyList()
)

data class ScheduleItemDto(
    val date: String = "",
    val slot: String = ""
)

data class BookedSlotsResponse(
    val ok: Boolean = false,
    val doctorId: String = "",
    val date: String = "",
    val booked: List<String> = emptyList(),
    val message: String? = null
)

// ✅ NEW: Specialties
data class SpecialtiesResponse(
    val ok: Boolean = false,
    val items: List<String> = emptyList(),
    val message: String? = null
)

// ✅ Create Appointment (REST)
data class CreateAppointmentBody(
    val doctorId: String,
    val doctorName: String,
    val specialty: String,
    val date: String,
    val time: String
)

data class CreateAppointmentResponse(
    val ok: Boolean = false,
    val id: String = "",
    val message: String? = null
)

// =====================
// API
// =====================

interface ClinicApi {

    // ✅ doctors list (optionally filter by specialty)
    @GET("api/public/doctors")
    suspend fun getDoctors(
        @Query("specialty") specialty: String? = null
    ): List<DoctorDto>

    // ✅ NEW: get specialties
    @GET("api/public/specialties")
    suspend fun getSpecialties(): SpecialtiesResponse

    @GET("api/public/doctors/{doctorId}/week-schedule")
    suspend fun getDoctorWeekSchedule(
        @Path("doctorId") doctorId: String,
        @Query("weekStart") weekStart: String
    ): WeekScheduleResponse

    // ✅ NEW: lấy các slot đã đặt của bác sĩ theo ngày
    @GET("api/public/booked-slots")
    suspend fun getBookedSlots(
        @Query("doctorId") doctorId: String,
        @Query("date") date: String
    ): BookedSlotsResponse

    @POST("api/patient/appointments")
    suspend fun createAppointment(
        @Body body: CreateAppointmentBody
    ): CreateAppointmentResponse
}