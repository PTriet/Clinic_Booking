package com.example.clinicbooking.navigation

import android.net.Uri
import androidx.compose.runtime.Composable
import androidx.navigation.NavHostController
import androidx.navigation.NavType
import androidx.navigation.compose.NavHost
import androidx.navigation.compose.composable
import androidx.navigation.navArgument
import com.example.clinicbooking.screens.forgotpassword.ForgotPasswordScreen
import com.example.clinicbooking.screens.home.DoctorDetailScreen
import com.example.clinicbooking.screens.home.HomeScreen
import com.example.clinicbooking.screens.login.LoginScreen
import com.example.clinicbooking.screens.profile.ProfilePersonalScreen
import com.example.clinicbooking.screens.profile.ProfileSecurityScreen
import com.example.clinicbooking.screens.register.RegisterScreen
import com.example.clinicbooking.screens.resetpassword.ResetPasswordScreen

sealed class Screen(val route: String) {

    object Login : Screen("login")
    object Register : Screen("register")

    object Home : Screen("home?tab={tab}") {
        fun createRoute(tab: String = "dashboard"): String {
            return "home?tab=${Uri.encode(tab)}"
        }
    }

    object DoctorDetail : Screen(
        "doctor_detail?doctorId={doctorId}&doctorName={doctorName}&specialty={specialty}&date={date}&time={time}"
    ) {
        fun createRoute(
            doctorId: String,
            doctorName: String,
            specialty: String,
            date: String = "",
            time: String = ""
        ): String {
            return "doctor_detail?" +
                    "doctorId=${Uri.encode(doctorId)}&" +
                    "doctorName=${Uri.encode(doctorName)}&" +
                    "specialty=${Uri.encode(specialty)}&" +
                    "date=${Uri.encode(date)}&" +
                    "time=${Uri.encode(time)}"
        }
    }

    object ForgotPassword : Screen("forgot_password")

    object ResetPassword : Screen("reset_password?oobCode={oobCode}") {
        fun createRoute(oobCode: String) =
            "reset_password?oobCode=${Uri.encode(oobCode)}"
    }

    object ProfilePersonal : Screen("profile_personal")
    object ProfileSecurity : Screen("profile_security")
}

@Composable
fun AppNavGraph(
    navController: NavHostController,
    startDestination: String,
    isDarkMode: Boolean,
    onToggleDarkMode: (Boolean) -> Unit
) {
    NavHost(
        navController = navController,
        startDestination = startDestination
    ) {

        composable(Screen.Login.route) {
            LoginScreen(navController)
        }

        composable(Screen.Register.route) {
            RegisterScreen(navController)
        }

        composable(
            route = Screen.Home.route,
            arguments = listOf(
                navArgument("tab") {
                    type = NavType.StringType
                    defaultValue = "dashboard"
                }
            )
        ) { backStackEntry ->
            val tab = backStackEntry.arguments?.getString("tab") ?: "dashboard"

            HomeScreen(
                navController = navController,
                initialTab = tab,
                isDarkMode = isDarkMode,
                onToggleDarkMode = onToggleDarkMode
            )
        }

        composable(
            route = Screen.DoctorDetail.route,
            arguments = listOf(
                navArgument("doctorId") { type = NavType.StringType; defaultValue = "" },
                navArgument("doctorName") { type = NavType.StringType; defaultValue = "" },
                navArgument("specialty") { type = NavType.StringType; defaultValue = "" },
                navArgument("date") { type = NavType.StringType; defaultValue = "" },
                navArgument("time") { type = NavType.StringType; defaultValue = "" }
            )
        ) { backStackEntry ->
            DoctorDetailScreen(
                navController = navController,
                suggestedDoctorId = backStackEntry.arguments?.getString("doctorId").orEmpty(),
                suggestedDoctorName = backStackEntry.arguments?.getString("doctorName").orEmpty(),
                suggestedSpecialty = backStackEntry.arguments?.getString("specialty").orEmpty(),
                suggestedDate = backStackEntry.arguments?.getString("date").orEmpty(),
                suggestedTime = backStackEntry.arguments?.getString("time").orEmpty()
            )
        }

        composable(Screen.ForgotPassword.route) {
            ForgotPasswordScreen(navController)
        }

        composable(Screen.ResetPassword.route) { backStackEntry ->
            val oobCode =
                backStackEntry.arguments?.getString("oobCode").orEmpty()

            ResetPasswordScreen(
                navController = navController,
                oobCode = oobCode
            )
        }

        composable(Screen.ProfilePersonal.route) {
            ProfilePersonalScreen(navController)
        }

        composable(Screen.ProfileSecurity.route) {
            ProfileSecurityScreen(navController)
        }
    }
}