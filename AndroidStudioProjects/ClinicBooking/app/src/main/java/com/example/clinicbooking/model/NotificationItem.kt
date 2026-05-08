package com.example.clinicbooking.model

data class NotificationItem(
    val id: String = "",
    val title: String = "",
    val message: String = "",
    val createdAt: Long = 0L,   // thời gian tạo (timestamp)
    val isRead: Boolean = false // sau này có thể dùng để đổi màu khi đã đọc
)