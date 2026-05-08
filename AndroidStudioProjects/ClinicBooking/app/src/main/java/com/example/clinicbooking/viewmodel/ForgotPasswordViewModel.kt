package com.example.clinicbooking.viewmodel

import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.example.clinicbooking.repository.AuthRepository
import kotlinx.coroutines.launch

data class ForgotPasswordUiState(
    val email: String = "",
    val isLoading: Boolean = false,
    val error: String? = null,
    val successMessage: String? = null
)

class ForgotPasswordViewModel : ViewModel() {

    private val repo = AuthRepository()

    var uiState by mutableStateOf(ForgotPasswordUiState())
        private set

    fun onEmailChange(v: String) {
        uiState = uiState.copy(email = v, error = null, successMessage = null)
    }

    fun consumeMessage() {
        uiState = uiState.copy(successMessage = null)
    }

    fun sendResetEmail() {
        val email = uiState.email.trim()
        if (email.isBlank()) {
            uiState = uiState.copy(error = "Vui lòng nhập email.")
            return
        }

        viewModelScope.launch {
            uiState = uiState.copy(isLoading = true, error = null, successMessage = null)

            repo.sendPasswordResetEmail(email)
                .onSuccess {
                    uiState = uiState.copy(
                        isLoading = false,
                        successMessage = "Đã gửi email đặt lại mật khẩu tới $email. Vui lòng kiểm tra hộp thư (cả thư rác)."
                    )
                }
                .onFailure { e ->
                    uiState = uiState.copy(
                        isLoading = false,
                        error = e.message ?: "Không gửi được email đặt lại mật khẩu."
                    )
                }
        }
    }
}