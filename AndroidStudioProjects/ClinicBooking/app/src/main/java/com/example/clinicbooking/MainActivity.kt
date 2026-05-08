package com.example.clinicbooking

import android.content.Intent
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.ui.Modifier
import androidx.navigation.compose.rememberNavController
import androidx.compose.ui.platform.LocalContext
import com.example.clinicbooking.data.ThemePrefs
import com.example.clinicbooking.data.api.ApiClient
import com.example.clinicbooking.navigation.AppNavGraph
import com.example.clinicbooking.navigation.Screen
import com.example.clinicbooking.ui.theme.ClinicBookingTheme
import com.google.firebase.auth.FirebaseAuth
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.collectLatest
import kotlinx.coroutines.launch

class MainActivity : ComponentActivity() {

    private val deepLinkOobCode = MutableStateFlow<String?>(null)

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

//        ApiClient.init(this)

        deepLinkOobCode.value = extractOobCode(intent)

// MainActivity.kt (PHẦN setContent)

        setContent {
            val navController = rememberNavController()
            val context = LocalContext.current

            val themePrefs = remember(context) { ThemePrefs(context) }
            val isDarkMode by themePrefs.darkModeFlow.collectAsState(initial = false)
            val scope = rememberCoroutineScope()

            // 🔐 CHECK AUTH ĐÚNG CÁCH
            val currentUser = FirebaseAuth.getInstance().currentUser

            val startDestination =
                if (currentUser != null && currentUser.isEmailVerified) {
                    Screen.Home.createRoute("dashboard")
                } else {
                    Screen.Login.route
                }

            ClinicBookingTheme(darkTheme = isDarkMode) {

                // Deep link reset password
                LaunchedEffect(Unit) {
                    deepLinkOobCode.collectLatest { code ->
                        if (!code.isNullOrBlank()) {
                            navController.navigate(
                                Screen.ResetPassword.createRoute(code)
                            ) {
                                launchSingleTop = true
                            }
                            deepLinkOobCode.value = null
                        }
                    }
                }

                Surface(
                    modifier = Modifier.fillMaxSize(),
                    color = MaterialTheme.colorScheme.background
                ) {
                    AppNavGraph(
                        navController = navController,
                        startDestination = startDestination,
                        isDarkMode = isDarkMode,
                        onToggleDarkMode = { enabled ->
                            scope.launch { themePrefs.setDarkMode(enabled) }
                        }
                    )
                }
            }
        }    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        setIntent(intent)
        deepLinkOobCode.value = extractOobCode(intent)
    }

    private fun extractOobCode(intent: Intent?): String? {
        val data = intent?.data ?: return null
        val mode = data.getQueryParameter("mode")
        val oobCode = data.getQueryParameter("oobCode")
        return if (mode == "resetPassword" && !oobCode.isNullOrBlank()) oobCode else null
    }
}