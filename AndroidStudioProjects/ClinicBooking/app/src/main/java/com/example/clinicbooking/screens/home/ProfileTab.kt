package com.example.clinicbooking.screens.home

import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.Logout
import androidx.compose.material.icons.filled.ChevronRight
import androidx.compose.material.icons.filled.DarkMode
import androidx.compose.material.icons.filled.Info
import androidx.compose.material.icons.filled.Lock
import androidx.compose.material3.*
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.lifecycle.viewmodel.compose.viewModel
import androidx.navigation.NavHostController
import com.example.clinicbooking.navigation.Screen
import com.example.clinicbooking.viewmodel.ProfileViewModel

@Composable
fun ProfileTab(
    navController: NavHostController,
    viewModel: ProfileViewModel = viewModel(),
    isDarkMode: Boolean,
    onToggleDarkMode: (Boolean) -> Unit
) {
    val state = viewModel.uiState

    when {
        state.isLoading -> {
            Box(
                modifier = Modifier.fillMaxSize(),
                contentAlignment = Alignment.Center
            ) {
                CircularProgressIndicator()
            }
        }

        state.error != null -> {
            Box(
                modifier = Modifier.fillMaxSize(),
                contentAlignment = Alignment.Center
            ) {
                Text(
                    text = state.error ?: "Không tải được thông tin tài khoản.",
                    color = MaterialTheme.colorScheme.error
                )
            }
        }

        else -> {
            Column(
                modifier = Modifier
                    .fillMaxSize()
                    .padding(16.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp)
            ) {

                // ===== Thông tin người dùng =====
                Card(
                    modifier = Modifier.fillMaxWidth(),
                    elevation = CardDefaults.cardElevation(defaultElevation = 2.dp)
                ) {
                    Column(
                        modifier = Modifier.padding(16.dp),
                        verticalArrangement = Arrangement.spacedBy(6.dp)
                    ) {
                        Text(
                            text = state.fullName.ifBlank { "Người dùng" },
                            style = MaterialTheme.typography.titleLarge,
                            fontWeight = FontWeight.Bold
                        )
                        Text(
                            text = state.email,
                            style = MaterialTheme.typography.bodyMedium
                        )
                    }
                }

                // ===== Menu =====
                Card(modifier = Modifier.fillMaxWidth()) {
                    Column {
                        ListItem(
                            leadingContent = {
                                Icon(Icons.Filled.Info, contentDescription = null)
                            },
                            headlineContent = { Text("Thông tin cá nhân") },
                            trailingContent = {
                                Icon(Icons.Filled.ChevronRight, contentDescription = null)
                            },
                            modifier = Modifier
                                .fillMaxWidth()
                                .clickable {
                                    navController.navigate(Screen.ProfilePersonal.route)
                                }
                        )

                        HorizontalDivider()

                        ListItem(
                            leadingContent = {
                                Icon(Icons.Filled.Lock, contentDescription = null)
                            },
                            headlineContent = { Text("Đăng nhập & bảo mật") },
                            trailingContent = {
                                Icon(Icons.Filled.ChevronRight, contentDescription = null)
                            },
                            modifier = Modifier
                                .fillMaxWidth()
                                .clickable {
                                    navController.navigate(Screen.ProfileSecurity.route)
                                }
                        )
                    }
                }

                // ===== Dark mode =====
                Card(modifier = Modifier.fillMaxWidth()) {
                    ListItem(
                        leadingContent = {
                            Icon(Icons.Filled.DarkMode, contentDescription = null)
                        },
                        headlineContent = { Text("Chế độ tối") },
                        trailingContent = {
                            Switch(
                                checked = isDarkMode,
                                onCheckedChange = onToggleDarkMode
                            )
                        }
                    )
                }

                Spacer(modifier = Modifier.weight(1f))

                // ===== Logout =====
                Button(
                    onClick = {
                        viewModel.logout()

                        navController.navigate(Screen.Login.route) {
                            popUpTo(0) { inclusive = true }
                            launchSingleTop = true
                        }
                    },
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(50.dp),
                    colors = ButtonDefaults.buttonColors(
                        containerColor = MaterialTheme.colorScheme.error
                    )
                ) {
                    Icon(Icons.AutoMirrored.Filled.Logout, contentDescription = null)
                    Spacer(modifier = Modifier.width(8.dp))
                    Text(
                        text = "Đăng xuất",
                        fontWeight = FontWeight.Bold,
                        color = MaterialTheme.colorScheme.onError
                    )
                }
            }
        }
    }
}