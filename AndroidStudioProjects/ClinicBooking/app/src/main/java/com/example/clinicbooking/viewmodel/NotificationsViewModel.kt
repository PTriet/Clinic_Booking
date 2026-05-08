package com.example.clinicbooking.viewmodel

import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.example.clinicbooking.model.NotificationItem
import com.example.clinicbooking.repository.NotificationsRepository
import com.google.firebase.firestore.ListenerRegistration
import kotlinx.coroutines.launch

data class NotificationUiState(
    val isLoading: Boolean = true,
    val isRefreshing: Boolean = false,
    val error: String? = null,
    val notifications: List<NotificationItem> = emptyList(),
    val unreadCount: Int = 0
)

class NotificationViewModel : ViewModel() {

    var uiState by mutableStateOf(NotificationUiState())
        private set

    private var listener: ListenerRegistration? = null

    init {
        startListen()
    }

    private fun startListen() {
        uiState = uiState.copy(isLoading = true, error = null)

        listener?.remove()
        listener = NotificationsRepository.listenUserNotifications(
            onChange = { list ->
                val unread = list.count { !it.isRead }
                uiState = uiState.copy(
                    isLoading = false,
                    error = null,
                    notifications = list,
                    unreadCount = unread
                )
            },
            onError = { e ->
                uiState = uiState.copy(
                    isLoading = false,
                    error = e.message ?: "Không tải được thông báo."
                )
            }
        )

        if (listener == null) {
            uiState = uiState.copy(
                isLoading = false,
                error = "Chưa đăng nhập."
            )
        }
    }

    fun refresh() {
        viewModelScope.launch {
            uiState = uiState.copy(isRefreshing = true, error = null)
            val result = NotificationsRepository.fetchUserNotificationsOnce()
            result
                .onSuccess { list ->
                    uiState = uiState.copy(
                        isRefreshing = false,
                        error = null,
                        notifications = list,
                        unreadCount = list.count { !it.isRead }
                    )
                }
                .onFailure { e ->
                    uiState = uiState.copy(
                        isRefreshing = false,
                        error = e.message ?: "Không tải được thông báo."
                    )
                }
        }
    }

    fun markAsRead(id: String) {
        viewModelScope.launch {
            val r = NotificationsRepository.markAsRead(id)
            r.onFailure { e ->
                uiState = uiState.copy(error = e.message ?: "Không đánh dấu được.")
            }
        }
    }

    fun markAllAsRead() {
        viewModelScope.launch {
            val result = NotificationsRepository.markAllAsRead()
            result.onFailure { e ->
                uiState = uiState.copy(error = e.message ?: "Không đánh dấu tất cả được.")
            }
        }
    }

    override fun onCleared() {
        super.onCleared()
        listener?.remove()
    }
}