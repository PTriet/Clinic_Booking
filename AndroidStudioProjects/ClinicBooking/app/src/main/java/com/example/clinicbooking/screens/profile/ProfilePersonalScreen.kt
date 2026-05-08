package com.example.clinicbooking.screens.profile

import androidx.compose.foundation.layout.*
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material3.*
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.lifecycle.viewmodel.compose.viewModel
import androidx.navigation.NavHostController
import com.example.clinicbooking.navigation.Screen
import com.example.clinicbooking.viewmodel.ProfileViewModel

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun ProfilePersonalScreen(
    navController: NavHostController,
    viewModel: ProfileViewModel = viewModel()
) {
    val state = viewModel.uiState

    LaunchedEffect(state.message) {
        if (state.message != null) viewModel.consumeMessage()
    }

    fun goBackToProfileTab() {
        navController.navigate(Screen.Home.createRoute("profile")) {
            popUpTo(Screen.Home.route) { inclusive = true }
            launchSingleTop = true
        }
    }

    Scaffold(
        topBar = {
            TopAppBar(
                title = { Text("Thông tin cá nhân") },
                navigationIcon = {
                    IconButton(onClick = { goBackToProfileTab() }) {
                        Icon(Icons.AutoMirrored.Filled.ArrowBack, contentDescription = "Back")
                    }
                }
            )
        }
    ) { padding ->
        Column(
            modifier = Modifier
                .padding(padding)
                .padding(16.dp),
            verticalArrangement = Arrangement.spacedBy(16.dp)
        ) {
            OutlinedTextField(
                value = state.editFullName,
                onValueChange = viewModel::onEditFullNameChange,
                label = { Text("Họ và tên") },
                modifier = Modifier.fillMaxWidth()
            )

            Text(text = "Email: ${state.email}")

            Button(
                onClick = { viewModel.saveProfile() },
                enabled = !state.isSavingProfile,
                modifier = Modifier.fillMaxWidth()
            ) {
                if (state.isSavingProfile) {
                    CircularProgressIndicator(
                        modifier = Modifier.size(18.dp),
                        strokeWidth = 2.dp
                    )
                    Spacer(Modifier.width(8.dp))
                }
                Text("Lưu thay đổi", fontWeight = FontWeight.Bold)
            }
        }
    }
}