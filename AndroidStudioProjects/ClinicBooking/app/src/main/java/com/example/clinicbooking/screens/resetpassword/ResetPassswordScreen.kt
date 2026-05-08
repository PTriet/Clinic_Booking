package com.example.clinicbooking.screens.resetpassword

import android.widget.Toast
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.ArrowBack
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.unit.dp
import androidx.lifecycle.viewmodel.compose.viewModel
import androidx.navigation.NavHostController
import com.example.clinicbooking.navigation.Screen
import com.example.clinicbooking.viewmodel.ResetPasswordViewModel

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun ResetPasswordScreen(
    navController: NavHostController,
    oobCode: String,
    viewModel: ResetPasswordViewModel = viewModel()
) {
    val ctx = LocalContext.current
    val state = viewModel.uiState

    //Nếu oobCode rỗng -> show lỗi luôn, không verify
    val invalidLink = oobCode.isBlank()

    LaunchedEffect(oobCode) {
        if (!invalidLink) {
            viewModel.verifyCode(oobCode)
        }
    }

    LaunchedEffect(state.success) {
        if (state.success) {
            Toast.makeText(
                ctx,
                "Đổi mật khẩu thành công. Vui lòng đăng nhập lại.",
                Toast.LENGTH_LONG
            ).show()

            navController.navigate(Screen.Login.route) {
                popUpTo(Screen.Login.route) { inclusive = true }
                launchSingleTop = true
            }
        }
    }

    Scaffold(
        topBar = {
            TopAppBar(
                title = { Text("Tạo mật khẩu mới") },
                navigationIcon = {
                    IconButton(onClick = { navController.popBackStack() }) {
                        Icon(Icons.Filled.ArrowBack, contentDescription = "Quay lại")
                    }
                }
            )
        }
    ) { inner ->
        Box(
            modifier = Modifier
                .fillMaxSize()
                .padding(inner)
                .padding(24.dp)
        ) {

            //Link không hợp lệ
            if (invalidLink) {
                Column(
                    modifier = Modifier.align(Alignment.Center),
                    horizontalAlignment = Alignment.CenterHorizontally,
                    verticalArrangement = Arrangement.spacedBy(12.dp)
                ) {
                    Text(
                        text = "Link đặt lại mật khẩu không hợp lệ hoặc đã hết hạn.",
                        color = MaterialTheme.colorScheme.error
                    )
                    Button(
                        onClick = {
                            navController.navigate(Screen.Login.route) {
                                popUpTo(Screen.Login.route) { inclusive = true }
                                launchSingleTop = true
                            }
                        }
                    ) {
                        Text("Quay về đăng nhập")
                    }
                }
                return@Box
            }

            //Đang verify code / đang submit
            if (state.isLoading) {
                CircularProgressIndicator(Modifier.align(Alignment.Center))
                return@Box
            }

            //Nếu verifyCode báo lỗi -> show lỗi + nút về login
            if (state.error != null && state.newPassword.isBlank() && state.confirmPassword.isBlank()) {
                Column(
                    modifier = Modifier.align(Alignment.Center),
                    horizontalAlignment = Alignment.CenterHorizontally,
                    verticalArrangement = Arrangement.spacedBy(12.dp)
                ) {
                    Text(
                        text = state.error ?: "Link không hợp lệ hoặc đã hết hạn.",
                        color = MaterialTheme.colorScheme.error
                    )
                    Button(
                        onClick = {
                            navController.navigate(Screen.Login.route) {
                                popUpTo(Screen.Login.route) { inclusive = true }
                                launchSingleTop = true
                            }
                        }
                    ) {
                        Text("Quay về đăng nhập")
                    }
                }
                return@Box
            }

            //Form nhập mật khẩu
            Column(
                modifier = Modifier.align(Alignment.Center),
                verticalArrangement = Arrangement.spacedBy(12.dp)
            ) {

                OutlinedTextField(
                    value = state.newPassword,
                    onValueChange = viewModel::onNewPasswordChange,
                    label = { Text("Mật khẩu mới") },
                    modifier = Modifier.fillMaxWidth(),
                    visualTransformation = PasswordVisualTransformation(),
                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Password),
                    singleLine = true
                )

                OutlinedTextField(
                    value = state.confirmPassword,
                    onValueChange = viewModel::onConfirmPasswordChange,
                    label = { Text("Nhập lại mật khẩu") },
                    modifier = Modifier.fillMaxWidth(),
                    visualTransformation = PasswordVisualTransformation(),
                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Password),
                    singleLine = true
                )

                // Lỗi validate (nhập không khớp, <6 ký tự, ...)
                state.error?.let {
                    Text(it, color = MaterialTheme.colorScheme.error)
                }

                Button(
                    onClick = { viewModel.submitNewPassword(oobCode) },
                    modifier = Modifier.fillMaxWidth(),
                    enabled = state.newPassword.isNotBlank() && state.confirmPassword.isNotBlank()
                ) {
                    Text("Xác nhận")
                }
            }
        }
    }
}