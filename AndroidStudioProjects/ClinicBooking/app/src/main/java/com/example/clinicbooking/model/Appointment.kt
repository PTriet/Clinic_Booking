package com.example.clinicbooking.model

data class Appointment(
    val id: String = "",
    val userId: String = "",

    val doctorId: String = "",
    val doctorName: String = "",
    val specialty: String = "",

    val date: String = "",
    val time: String = "",

    val status: String = "Đã xác nhận",
    val createdAt: Long = 0L
)