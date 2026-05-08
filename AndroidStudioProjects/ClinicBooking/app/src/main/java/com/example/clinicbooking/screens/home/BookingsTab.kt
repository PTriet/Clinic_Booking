package com.example.clinicbooking.screens.home

import android.widget.Toast
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material3.*
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.lifecycle.viewmodel.compose.viewModel
import androidx.navigation.NavHostController
import com.example.clinicbooking.model.Appointment
import com.example.clinicbooking.navigation.Screen
import com.example.clinicbooking.viewmodel.BookingsUiState
import com.example.clinicbooking.viewmodel.BookingsViewModel
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

@Composable
fun BookingsTab(
    navController: NavHostController,
    viewModel: BookingsViewModel = viewModel()
) {
    val state: BookingsUiState = viewModel.uiState
    val context = LocalContext.current

    LaunchedEffect(state.lastMessage) {
        state.lastMessage?.let {
            Toast.makeText(context, it, Toast.LENGTH_SHORT).show()
            viewModel.consumeMessage()
        }
    }

    val sortedAppointments = state.appointments.sortedByDescending { it.createdAt }

    Box(
        modifier = Modifier
            .fillMaxSize()
            .padding(16.dp)
    ) {
        when {
            state.isLoading -> {
                CircularProgressIndicator(modifier = Modifier.align(Alignment.Center))
            }

            state.error != null -> {
                Text(
                    text = state.error,
                    color = MaterialTheme.colorScheme.error,
                    modifier = Modifier.align(Alignment.Center)
                )
            }

            sortedAppointments.isEmpty() -> {
                Text(
                    text = "Bạn chưa có lịch hẹn nào. Hãy đặt lịch ở Trang chủ nhé!",
                    modifier = Modifier.align(Alignment.Center),
                    fontSize = 16.sp
                )
            }

            else -> {
                LazyColumn(
                    verticalArrangement = Arrangement.spacedBy(12.dp),
                    modifier = Modifier.fillMaxSize()
                ) {
                    items(sortedAppointments) { appt ->
                        AppointmentCard(
                            appointment = appt,
                            onRebook = {
                                navController.navigate(
                                    Screen.DoctorDetail.createRoute(
                                        doctorId = appt.doctorId,
                                        doctorName = appt.doctorName,
                                        specialty = appt.specialty,
                                        date = appt.date,
                                        time = appt.time
                                    )
                                )
                            }
                        )
                    }
                }
            }
        }
    }
}

@Composable
private fun StatusChip(status: String) {
    val label = status.trim().ifBlank { "Chờ xác nhận" }

    val (bg, fg) = when (label) {
        "Chờ xác nhận" -> MaterialTheme.colorScheme.surfaceVariant to MaterialTheme.colorScheme.onSurfaceVariant
        "Đã xác nhận" -> MaterialTheme.colorScheme.primaryContainer to MaterialTheme.colorScheme.onPrimaryContainer
        "Hoàn tất" -> MaterialTheme.colorScheme.tertiaryContainer to MaterialTheme.colorScheme.onTertiaryContainer
        "Đã hủy" -> MaterialTheme.colorScheme.errorContainer to MaterialTheme.colorScheme.onErrorContainer
        else -> MaterialTheme.colorScheme.surfaceVariant to MaterialTheme.colorScheme.onSurfaceVariant
    }

    AssistChip(
        onClick = {},
        label = { Text(label) },
        colors = AssistChipDefaults.assistChipColors(
            containerColor = bg,
            labelColor = fg
        )
    )
}

@Composable
fun AppointmentCard(
    appointment: Appointment,
    onRebook: () -> Unit
) {
    Card(
        modifier = Modifier.fillMaxWidth(),
        elevation = CardDefaults.cardElevation(defaultElevation = 2.dp),
        shape = MaterialTheme.shapes.medium
    ) {
        Column(
            modifier = Modifier.padding(16.dp),
            verticalArrangement = Arrangement.spacedBy(8.dp)
        ) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                verticalAlignment = Alignment.CenterVertically
            ) {
                Column(Modifier.weight(1f)) {
                    Text(
                        text = appointment.doctorName,
                        fontWeight = FontWeight.Bold,
                        fontSize = 18.sp
                    )
                    Text(text = appointment.specialty)
                }
                StatusChip(appointment.status)
            }

            Text(text = "Ngày: ${appointment.date}")
            Text(text = "Giờ: ${appointment.time}")

            Text(
                text = "Đặt lúc: ${formatDateTime(appointment.createdAt)}",
                fontSize = 12.sp,
                color = MaterialTheme.colorScheme.onSurfaceVariant
            )

            Spacer(modifier = Modifier.height(6.dp))

            // ✅ Chỉ còn 1 nút "Đặt lại" — full width cho đẹp
            OutlinedButton(
                onClick = onRebook,
                modifier = Modifier
                    .fillMaxWidth()
                    .height(44.dp),
                shape = MaterialTheme.shapes.medium
            ) {
                Text("Đặt lại", fontWeight = FontWeight.SemiBold)
            }
        }
    }
}

private fun formatDateTime(millis: Long): String {
    if (millis <= 0L) return "—"
    val sdf = SimpleDateFormat("dd/MM/yyyy HH:mm", Locale.getDefault())
    return sdf.format(Date(millis))
}