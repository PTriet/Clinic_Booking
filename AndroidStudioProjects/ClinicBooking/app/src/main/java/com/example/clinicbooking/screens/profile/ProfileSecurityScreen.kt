package com.example.clinicbooking.screens.profile

import androidx.compose.foundation.layout.*
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material3.*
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
fun ProfileSecurityScreen(
    navController: NavHostController,
    viewModel: ProfileViewModel = viewModel()
) {
    val state = viewModel.uiState

    fun goBackToProfileTab() {
        navController.navigate(Screen.Home.createRoute("profile")) {
            popUpTo(Screen.Home.route) { inclusive = true }
            launchSingleTop = true
        }
    }

    Scaffold(
        topBar = {
            TopAppBar(
                title = { Text("Đăng nhập & bảo mật") },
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
            verticalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            OutlinedTextField(
                value = state.oldPassword,
                onValueChange = viewModel::onOldPasswordChange,
                label = { Text("Mật khẩu hiện tại") },
                modifier = Modifier.fillMaxWidth()
            )

            OutlinedTextField(
                value = state.newPassword,
                onValueChange = viewModel::onNewPasswordChange,
                label = { Text("Mật khẩu mới") },
                modifier = Modifier.fillMaxWidth()
            )

            OutlinedTextField(
                value = state.confirmPassword,
                onValueChange = viewModel::onConfirmPasswordChange,
                label = { Text("Nhập lại mật khẩu mới") },
                modifier = Modifier.fillMaxWidth()
            )

            Button(
                onClick = { viewModel.changePassword() },
                enabled = !state.isChangingPassword,
                modifier = Modifier.fillMaxWidth()
            ) {
                if (state.isChangingPassword) {
                    CircularProgressIndicator(
                        modifier = Modifier.size(18.dp),
                        strokeWidth = 2.dp
                    )
                    Spacer(Modifier.width(8.dp))
                }
                Text("Đổi mật khẩu", fontWeight = FontWeight.Bold)
            }
        }
    }
}