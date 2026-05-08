package com.example.clinicbooking.screens.home

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.*
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.lifecycle.viewmodel.compose.viewModel
import androidx.navigation.NavHostController
import com.example.clinicbooking.model.Doctor
import com.example.clinicbooking.navigation.Screen
import com.example.clinicbooking.viewmodel.DashboardViewModel

@Composable
fun DashboardTab(
    navController: NavHostController,
    viewModel: DashboardViewModel = viewModel()
) {
    val state = viewModel.uiState
    val scrollState = rememberScrollState()

    Column(
        modifier = Modifier
            .fillMaxSize()
            .verticalScroll(scrollState)
            .padding(horizontal = 16.dp, vertical = 8.dp)
    ) {
        Text(
            text = "Các dịch vụ",
            fontSize = 18.sp,
            fontWeight = FontWeight.Bold,
            color = MaterialTheme.colorScheme.primary
        )

        Spacer(modifier = Modifier.height(8.dp))

        ServicesGrid(
            services = state.services,
            selectedService = state.selectedService,
            onSelectService = { viewModel.selectService(it) }
        )

        Spacer(modifier = Modifier.height(16.dp))

        Text(
            text = "Danh sách bác sĩ",
            fontSize = 18.sp,
            fontWeight = FontWeight.Bold,
            color = MaterialTheme.colorScheme.primary
        )
        Spacer(modifier = Modifier.height(8.dp))

        when {
            state.isLoading -> {
                Box(
                    Modifier
                        .fillMaxWidth()
                        .padding(16.dp),
                    contentAlignment = Alignment.Center
                ) { CircularProgressIndicator() }
            }

            state.error != null -> {
                Text(
                    text = state.error ?: "Không tải được bác sĩ.",
                    color = MaterialTheme.colorScheme.error
                )
            }

            state.doctors.isEmpty() -> {
                Text("Chưa có bác sĩ nào cho dịch vụ này.")
            }

            else -> {
                state.doctors.forEach { doctor ->
                    DoctorItemCard(doctor = doctor, navController = navController)
                    Spacer(modifier = Modifier.height(12.dp))
                }
            }
        }
    }
}

@Composable
fun ServicesGrid(
    services: List<String>,
    selectedService: String?,
    onSelectService: (String?) -> Unit
) {
    val display = listOf("Tất cả") + services

    Column {
        display.chunked(2).forEach { rowItems ->
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                rowItems.forEach { name ->
                    val isSelected = if (name == "Tất cả") selectedService == null else selectedService == name

                    ServiceCard(
                        text = name,
                        selected = isSelected,
                        modifier = Modifier
                            .weight(1f)
                            .height(90.dp),
                        onClick = {
                            if (name == "Tất cả") onSelectService(null)
                            else onSelectService(name)
                        }
                    )
                }

                if (rowItems.size == 1) {
                    Spacer(
                        modifier = Modifier
                            .weight(1f)
                            .height(90.dp)
                    )
                }
            }
            Spacer(modifier = Modifier.height(12.dp))
        }
    }
}

@Composable
fun ServiceCard(
    text: String,
    selected: Boolean,
    modifier: Modifier = Modifier,
    onClick: () -> Unit
) {
    val brush = if (selected) {
        Brush.verticalGradient(
            listOf(
                MaterialTheme.colorScheme.secondary.copy(alpha = 0.95f),
                MaterialTheme.colorScheme.secondary.copy(alpha = 0.65f)
            )
        )
    } else {
        Brush.verticalGradient(
            listOf(
                MaterialTheme.colorScheme.primary.copy(alpha = 0.9f),
                MaterialTheme.colorScheme.primary.copy(alpha = 0.6f)
            )
        )
    }

    Box(
        modifier = modifier
            .clip(RoundedCornerShape(16.dp))
            .background(brush = brush)
            .clickable { onClick() }
            .padding(12.dp),
        contentAlignment = Alignment.Center
    ) {
        Text(text = text, color = Color.White, fontWeight = FontWeight.SemiBold)
    }
}

@Composable
fun DoctorItemCard(
    doctor: Doctor,
    navController: NavHostController
) {
    Card(
        modifier = Modifier.fillMaxWidth(),
        shape = RoundedCornerShape(16.dp),
        elevation = CardDefaults.cardElevation(defaultElevation = 2.dp)
    ) {
        Row(
            modifier = Modifier.padding(12.dp),
            verticalAlignment = Alignment.CenterVertically
        ) {
            Box(
                modifier = Modifier
                    .size(56.dp)
                    .clip(CircleShape)
                    .background(MaterialTheme.colorScheme.primary.copy(alpha = 0.2f)),
                contentAlignment = Alignment.Center
            ) {
                Text(
                    text = doctor.name.firstOrNull()?.toString() ?: "?",
                    fontSize = 24.sp,
                    fontWeight = FontWeight.Bold,
                    color = MaterialTheme.colorScheme.primary
                )
            }

            Spacer(modifier = Modifier.width(12.dp))

            Column(Modifier.weight(1f)) {
                Text(
                    text = doctor.name,
                    fontWeight = FontWeight.Bold,
                    fontSize = 16.sp,
                    color = MaterialTheme.colorScheme.primary
                )
                Text(
                    text = doctor.specialty,
                    fontStyle = FontStyle.Italic,
                    fontSize = 13.sp
                )
            }

            Button(
                onClick = {
                    navController.navigate(
                        Screen.DoctorDetail.createRoute(
                            doctorId = doctor.id,
                            doctorName = doctor.name,
                            specialty = doctor.specialty
                        )
                    )
                },
                shape = RoundedCornerShape(20.dp),
                contentPadding = PaddingValues(horizontal = 16.dp, vertical = 6.dp)
            ) { Text("Thông tin") }
        }
    }
}