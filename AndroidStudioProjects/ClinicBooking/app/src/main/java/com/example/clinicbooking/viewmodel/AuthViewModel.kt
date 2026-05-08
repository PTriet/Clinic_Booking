package com.example.clinicbooking.viewmodel

import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.example.clinicbooking.repository.AuthRepository
import com.example.clinicbooking.repository.UserRepository
import com.google.firebase.auth.FirebaseAuthInvalidCredentialsException
import com.google.firebase.auth.FirebaseAuthInvalidUserException
import com.google.firebase.auth.FirebaseAuthUserCollisionException
import kotlinx.coroutines.launch

data class LoginUiState(
    val email: String = "",
    val password: String = ""
)

data class RegisterUiState(
    val fullName: String = "",
    val email: String = "",
    val password: String = "",
    val confirmPassword: String = ""
)

class AuthViewModel : ViewModel() {

    private val repo = AuthRepository()

    var loginUiState by mutableStateOf(LoginUiState())
        private set

    var registerUiState by mutableStateOf(RegisterUiState())
        private set

    var isLoading by mutableStateOf(false)
        private set

    var loginError by mutableStateOf<String?>(null)
        private set

    var registerError by mutableStateOf<String?>(null)
        private set

    var loginSuccess by mutableStateOf(false)
        private set

    var registerSuccess by mutableStateOf(false)
        private set

    fun onLoginEmailChange(v: String) { loginUiState = loginUiState.copy(email = v) }
    fun onLoginPasswordChange(v: String) { loginUiState = loginUiState.copy(password = v) }

    fun onFullNameChange(v: String) { registerUiState = registerUiState.copy(fullName = v) }
    fun onRegisterEmailChange(v: String) { registerUiState = registerUiState.copy(email = v) }
    fun onRegisterPasswordChange(v: String) { registerUiState = registerUiState.copy(password = v) }
    fun onConfirmPasswordChange(v: String) { registerUiState = registerUiState.copy(confirmPassword = v) }

    fun consumeLoginSuccess() { loginSuccess = false }
    fun consumeRegisterSuccess() { registerSuccess = false }

    // ----- LOGIN (BẮT BUỘC VERIFY EMAIL) -----
    fun login() {
        if (loginUiState.email.isBlank() || loginUiState.password.isBlank()) {
            loginError = "Vui lòng nhập đầy đủ email và mật khẩu."
            return
        }

        viewModelScope.launch {
            isLoading = true
            loginError = null
            loginSuccess = false

            repo.login(loginUiState.email.trim(), loginUiState.password)
                .onSuccess { user ->
                    if (user == null) {
                        loginError = "Đăng nhập thất bại."
                        return@onSuccess
                    }

                    if (user.isEmailVerified) {
                        // ✅ tự tạo/bổ sung profile users/{uid} để bác sĩ search được
                        UserRepository.ensurePatientProfile().onFailure {
                            // không chặn login, chỉ log/debug nếu cần
                            // loginError = it.message
                        }
                        loginSuccess = true
                    } else {
                        loginError = "Vui lòng xác nhận email trước khi đăng nhập."
                        repo.logout()
                    }
                }
                .onFailure { e ->
                    loginError = when (e) {
                        is FirebaseAuthInvalidUserException -> "Email này chưa được đăng ký tài khoản."
                        is FirebaseAuthInvalidCredentialsException -> "Email hoặc mật khẩu không đúng."
                        else -> e.message ?: "Có lỗi xảy ra khi đăng nhập."
                    }
                }

            isLoading = false
        }
    }

    // ----- REGISTER -----
    fun register() {
        if (registerUiState.fullName.isBlank() ||
            registerUiState.email.isBlank() ||
            registerUiState.password.isBlank() ||
            registerUiState.password != registerUiState.confirmPassword
        ) {
            registerError = "Vui lòng nhập đầy đủ thông tin và đảm bảo hai mật khẩu khớp nhau."
            return
        }

        viewModelScope.launch {
            isLoading = true
            registerError = null
            registerSuccess = false

            repo.register(registerUiState.email.trim(), registerUiState.password)
                .onSuccess { user ->
                    if (user == null) {
                        registerError = "Không tạo được tài khoản."
                        return@onSuccess
                    }

                    repo.createUserProfile(
                        uid = user.uid,
                        fullName = registerUiState.fullName.trim(),
                        email = registerUiState.email.trim()
                    )

                    // ✅ bổ sung role/patientCode/nameLower nếu createUserProfile chưa có
                    UserRepository.ensurePatientProfile(fullNameHint = registerUiState.fullName.trim())

                    repo.sendVerifyEmail()
                    registerSuccess = true
                }
                .onFailure { e ->
                    registerError = when (e) {
                        is FirebaseAuthUserCollisionException -> "Email này đã được sử dụng cho tài khoản khác."
                        else -> e.message ?: "Có lỗi xảy ra khi đăng ký."
                    }
                }

            isLoading = false
        }
    }
}