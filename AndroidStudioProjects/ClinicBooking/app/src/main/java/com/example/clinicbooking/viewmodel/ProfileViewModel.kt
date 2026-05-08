package com.example.clinicbooking.viewmodel

import android.net.Uri
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.example.clinicbooking.repository.AuthRepository
import com.example.clinicbooking.repository.UserProfile
import kotlinx.coroutines.launch

data class ProfileUiState(
    val fullName: String = "",
    val email: String = "",
    val avatarUrl: String = "",

    val editFullName: String = "",

    val oldPassword: String = "",
    val newPassword: String = "",
    val confirmPassword: String = "",

    val isLoading: Boolean = true,
    val isSavingProfile: Boolean = false,
    val isChangingPassword: Boolean = false,
    val isUploadingAvatar: Boolean = false,

    val error: String? = null,
    val message: String? = null
)

class ProfileViewModel : ViewModel() {

    private val repo = AuthRepository()

    var uiState by mutableStateOf(ProfileUiState())
        private set

    init {
        loadUserProfile()
    }

    private fun loadUserProfile() {
        val user = repo.currentUser
        if (user == null) {
            repo.logout()
            uiState = uiState.copy(
                isLoading = false,
                error = "Phiên đăng nhập đã hết hạn"
            )
            return
        }

        viewModelScope.launch {
            uiState = uiState.copy(isLoading = true, error = null)

            val result = repo.getUserProfile(user.uid)
            result
                .onSuccess { profile ->
                    uiState = uiState.copy(
                        fullName = profile.fullName,
                        email = profile.email,
                        avatarUrl = profile.avatarUrl,
                        editFullName = profile.fullName,
                        isLoading = false
                    )
                }
                .onFailure { e ->
                    // 🔥 User không tồn tại trên Firestore
                    repo.logout()
                    uiState = uiState.copy(
                        error = "Tài khoản không tồn tại",
                        isLoading = false
                    )
                }
        }
    }
    fun onEditFullNameChange(v: String) {
        uiState = uiState.copy(editFullName = v)
    }

    fun saveProfile() {
        val user = repo.currentUser ?: run {
            uiState = uiState.copy(message = "Chưa đăng nhập.")
            return
        }

        val name = uiState.editFullName.trim()
        if (name.isBlank()) {
            uiState = uiState.copy(message = "Họ tên không được để trống.")
            return
        }

        viewModelScope.launch {
            uiState = uiState.copy(isSavingProfile = true, error = null)

            val result = repo.updateFullName(user.uid, name)
            result
                .onSuccess {
                    uiState = uiState.copy(
                        fullName = name,
                        isSavingProfile = false,
                        message = "Đã cập nhật họ tên."
                    )
                }
                .onFailure { e ->
                    uiState = uiState.copy(
                        isSavingProfile = false,
                        error = e.message ?: "Không cập nhật được."
                    )
                }
        }
    }

    fun onOldPasswordChange(v: String) {
        uiState = uiState.copy(oldPassword = v)
    }

    fun onNewPasswordChange(v: String) {
        uiState = uiState.copy(newPassword = v)
    }

    fun onConfirmPasswordChange(v: String) {
        uiState = uiState.copy(confirmPassword = v)
    }

    fun changePassword() {
        val oldPw = uiState.oldPassword
        val newPw = uiState.newPassword
        val confirm = uiState.confirmPassword

        if (oldPw.isBlank() || newPw.isBlank() || confirm.isBlank()) {
            uiState = uiState.copy(message = "Vui lòng nhập đủ mật khẩu cũ/mới/nhập lại.")
            return
        }
        if (newPw.length < 6) {
            uiState = uiState.copy(message = "Mật khẩu mới phải từ 6 ký tự trở lên.")
            return
        }
        if (newPw != confirm) {
            uiState = uiState.copy(message = "Mật khẩu nhập lại không khớp.")
            return
        }

        viewModelScope.launch {
            uiState = uiState.copy(isChangingPassword = true, error = null)

            val result = repo.changePassword(oldPw, newPw)
            result
                .onSuccess {
                    uiState = uiState.copy(
                        isChangingPassword = false,
                        oldPassword = "",
                        newPassword = "",
                        confirmPassword = "",
                        message = "Đổi mật khẩu thành công."
                    )
                }
                .onFailure { e ->
                    uiState = uiState.copy(
                        isChangingPassword = false,
                        error = e.message ?: "Không đổi được mật khẩu."
                    )
                }
        }
    }

    fun uploadAvatar(uri: Uri) {
        val user = repo.currentUser ?: run {
            uiState = uiState.copy(message = "Chưa đăng nhập.")
            return
        }

        viewModelScope.launch {
            uiState = uiState.copy(isUploadingAvatar = true, error = null)

            val result = repo.uploadAvatarAndSaveUrl(user.uid, uri)
            result
                .onSuccess { url ->
                    uiState = uiState.copy(
                        avatarUrl = url,
                        isUploadingAvatar = false,
                        message = "Đã cập nhật avatar."
                    )
                }
                .onFailure { e ->
                    uiState = uiState.copy(
                        isUploadingAvatar = false,
                        error = e.message ?: "Upload avatar thất bại."
                    )
                }
        }
    }

    fun consumeMessage() {
        uiState = uiState.copy(message = null)
    }

    fun logout() {
        repo.logout()
    }
}