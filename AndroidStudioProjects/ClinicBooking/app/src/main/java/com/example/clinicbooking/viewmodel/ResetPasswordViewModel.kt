package com.example.clinicbooking.viewmodel

import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.example.clinicbooking.repository.AuthRepository
import kotlinx.coroutines.launch

class ResetPasswordViewModel : ViewModel() {

    private val repo = AuthRepository()

    var uiState by mutableStateOf(ResetPasswordUiState())
        private set

    fun onNewPasswordChange(v: String) {
        uiState = uiState.copy(newPassword = v, error = null)
    }

    fun onConfirmPasswordChange(v: String) {
        uiState = uiState.copy(confirmPassword = v, error = null)
    }

    fun verifyCode(oobCode: String) {
        viewModelScope.launch {
            uiState = uiState.copy(isLoading = true, error = null)

            repo.verifyPasswordResetCode(oobCode)
                .onSuccess {
                    uiState = uiState.copy(isLoading = false)
                }
                .onFailure { e ->
                    uiState = uiState.copy(
                        isLoading = false,
                        error = e.message ?: "Link không hợp lệ hoặc đã hết hạn."
                    )
                }
        }
    }

    fun submitNewPassword(oobCode: String) {
        val p1 = uiState.newPassword
        val p2 = uiState.confirmPassword

        if (p1.length < 6) {
            uiState = uiState.copy(error = "Mật khẩu phải từ 6 ký tự trở lên.")
            return
        }

        if (p1 != p2) {
            uiState = uiState.copy(error = "Mật khẩu nhập lại không khớp.")
            return
        }

        viewModelScope.launch {
            uiState = uiState.copy(isLoading = true, error = null)

            repo.confirmPasswordReset(oobCode, p1)
                .onSuccess {
                    uiState = uiState.copy(isLoading = false, success = true)
                }
                .onFailure { e ->
                    uiState = uiState.copy(
                        isLoading = false,
                        error = e.message ?: "Không đổi được mật khẩu."
                    )
                }
        }
    }
}