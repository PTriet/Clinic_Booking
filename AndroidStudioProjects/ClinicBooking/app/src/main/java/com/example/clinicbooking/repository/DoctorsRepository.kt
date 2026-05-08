package com.example.clinicbooking.repository

import com.example.clinicbooking.data.api.ApiClient
import com.example.clinicbooking.model.Doctor

object DoctorsRepository {

    // ✅ lấy tất cả hoặc lọc theo chuyên khoa
    suspend fun fetchDoctors(specialty: String? = null): Result<List<Doctor>> {
        return try {
            val res = ApiClient.api.getDoctors(specialty = specialty)
            val list = res.map {
                Doctor(
                    id = it.id,
                    name = it.name,
                    specialty = it.specialty,
                    avatarUrl = it.avatarUrl
                )
            }
            Result.success(list)
        } catch (e: Exception) {
            Result.failure(Exception("Không gọi được API /doctors: ${e.message}"))
        }
    }

    // ✅ lấy danh sách dịch vụ (specialties)
    suspend fun fetchSpecialties(): Result<List<String>> {
        return try {
            val res = ApiClient.api.getSpecialties()
            Result.success(res.items)
        } catch (e: Exception) {
            Result.failure(Exception("Không gọi được API /specialties: ${e.message}"))
        }
    }
}