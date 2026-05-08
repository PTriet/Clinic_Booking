package com.example.clinicbooking.viewmodel

import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.example.clinicbooking.model.Doctor
import com.example.clinicbooking.repository.DoctorsRepository
import kotlinx.coroutines.launch

data class DashboardUiState(
    val services: List<String> = emptyList(),
    val selectedService: String? = null, // null = Tất cả
    val doctors: List<Doctor> = emptyList(),
    val isLoading: Boolean = true,
    val error: String? = null
)

class DashboardViewModel : ViewModel() {

    var uiState by mutableStateOf(
        DashboardUiState(
            services = emptyList(),
            selectedService = null,
            doctors = emptyList(),
            isLoading = true,
            error = null
        )
    )
        private set

    init {
        loadServices()
        loadDoctors(null)
    }

    fun loadServices() {
        viewModelScope.launch {
            DoctorsRepository.fetchSpecialties()
                .onSuccess { list ->
                    uiState = uiState.copy(services = list)
                }
                .onFailure {
                    // fail thì để trống, không làm crash UI
                    uiState = uiState.copy(services = emptyList())
                }
        }
    }

    fun selectService(service: String?) {
        uiState = uiState.copy(selectedService = service)
        loadDoctors(service)
    }

    private fun loadDoctors(service: String?) {
        uiState = uiState.copy(isLoading = true, error = null)

        viewModelScope.launch {
            DoctorsRepository.fetchDoctors(specialty = service)
                .onSuccess { list ->
                    uiState = uiState.copy(doctors = list, isLoading = false, error = null)
                }
                .onFailure { e ->
                    uiState = uiState.copy(
                        isLoading = false,
                        error = e.message ?: "Không tải được bác sĩ."
                    )
                }
        }
    }
}