package com.example.clinicbooking.viewmodel

import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.example.clinicbooking.model.Appointment
import com.example.clinicbooking.repository.BookingRepository
import com.google.firebase.firestore.ListenerRegistration
import kotlinx.coroutines.launch
import java.text.SimpleDateFormat
import java.util.Locale

data class BookingsUiState(
    val appointments: List<Appointment> = emptyList(),
    val isLoading: Boolean = true,
    val error: String? = null,
    val lastMessage: String? = null
)

class BookingsViewModel : ViewModel() {

    var uiState by mutableStateOf(BookingsUiState())
        private set

    private var listener: ListenerRegistration? = null

    init {
        startListening()
    }

    private fun startListening() {
        uiState = uiState.copy(isLoading = true, error = null)

        listener = BookingRepository.listenUserAppointments(
            onChange = { list ->
                uiState = uiState.copy(
                    appointments = sortAppointmentsByDateTimeDesc(list),
                    isLoading = false,
                    error = null
                )
            },
            onError = { e ->
                uiState = uiState.copy(
                    isLoading = false,
                    error = e.message ?: "Không tải được danh sách lịch khám."
                )
            }
        )
    }

    private fun sortAppointmentsByDateTimeDesc(list: List<Appointment>): List<Appointment> {
        return list.sortedByDescending { appt ->
            parseApptMillis(appt.date, appt.time)
        }
    }

    private fun parseApptMillis(date: String, time: String): Long {
        val startTime = time.split("-").firstOrNull()?.trim().orEmpty()
        val raw = "$date $startTime"

        val f = SimpleDateFormat("yyyy-MM-dd HH:mm", Locale.getDefault())
        return try { f.parse(raw)?.time ?: 0L } catch (_: Exception) { 0L }
    }

    fun cancelAppointment(appointmentId: String) {
        viewModelScope.launch {
            val result: Result<Unit> = BookingRepository.cancelAppointment(appointmentId)

            result.fold(
                onSuccess = {
                    uiState = uiState.copy(lastMessage = "Đã hủy lịch hẹn.")
                },
                onFailure = { e ->
                    uiState = uiState.copy(
                        lastMessage = e.message ?: "Không hủy được lịch hẹn."
                    )
                }
            )
        }
    }

    fun consumeMessage() {
        uiState = uiState.copy(lastMessage = null)
    }

    override fun onCleared() {
        super.onCleared()
        listener?.remove()
    }
}