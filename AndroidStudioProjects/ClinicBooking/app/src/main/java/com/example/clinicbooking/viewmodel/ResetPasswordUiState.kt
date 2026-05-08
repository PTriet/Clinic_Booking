package com.example.clinicbooking.viewmodel

data class ResetPasswordUiState(
    val newPassword: String = "",
    val confirmPassword: String = "",

    // loading cho cả verify link & submit mật khẩu
    val isLoading: Boolean = false,

    // lỗi chung (link sai, mật khẩu sai, submit fail...)
    val error: String? = null,

    // đổi mật khẩu thành công
    val success: Boolean = false
)
