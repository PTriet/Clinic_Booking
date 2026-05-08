package com.example.clinicbooking.screens.home

import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.CalendarMonth
import androidx.compose.material.icons.filled.Home
import androidx.compose.material.icons.filled.Notifications
import androidx.compose.material.icons.filled.Person
import androidx.compose.material3.Badge
import androidx.compose.material3.BadgedBox
import androidx.compose.material3.CenterAlignedTopAppBar
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.NavigationBar
import androidx.compose.material3.NavigationBarItem
import androidx.compose.material3.NavigationBarItemDefaults
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.material3.TopAppBarDefaults
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.sp
import androidx.lifecycle.viewmodel.compose.viewModel
import androidx.navigation.NavHostController
import com.example.clinicbooking.viewmodel.NotificationViewModel

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun HomeScreen(
    navController: NavHostController,
    initialTab: String = "dashboard",
    isDarkMode: Boolean = false,
    onToggleDarkMode: (Boolean) -> Unit = {}
) {
    fun tabFromString(tab: String): HomeTab = when (tab.lowercase()) {
        "dashboard" -> HomeTab.DASHBOARD
        "bookings" -> HomeTab.BOOKINGS
        "notifications" -> HomeTab.NOTIFICATIONS
        "profile" -> HomeTab.PROFILE
        else -> HomeTab.DASHBOARD
    }

    var selectedTab by rememberSaveable {
        mutableStateOf(tabFromString(initialTab))
    }

    val notiViewModel: NotificationViewModel = viewModel()
    val unreadCount = notiViewModel.uiState.unreadCount

    val topTitle = when (selectedTab) {
        HomeTab.DASHBOARD -> "Trang chủ"
        HomeTab.BOOKINGS -> "Lịch đã đặt"
        HomeTab.NOTIFICATIONS -> "Thông báo"
        HomeTab.PROFILE -> "Thông tin tài khoản"
    }

    Scaffold(
        topBar = {
            CenterAlignedTopAppBar(
                title = { Text(topTitle, fontSize = 20.sp, fontWeight = FontWeight.Bold) },
                colors = TopAppBarDefaults.centerAlignedTopAppBarColors(
                    containerColor = MaterialTheme.colorScheme.primary,
                    titleContentColor = MaterialTheme.colorScheme.onPrimary
                )
            )
        },
        bottomBar = {
            NavigationBar(containerColor = MaterialTheme.colorScheme.primary) {

                NavigationBarItem(
                    selected = selectedTab == HomeTab.DASHBOARD,
                    onClick = { selectedTab = HomeTab.DASHBOARD },
                    icon = { Icon(Icons.Filled.Home, contentDescription = "Trang chủ") },
                    label = { Text("Trang chủ") },
                    colors = navItemColors()
                )

                NavigationBarItem(
                    selected = selectedTab == HomeTab.BOOKINGS,
                    onClick = { selectedTab = HomeTab.BOOKINGS },
                    icon = { Icon(Icons.Filled.CalendarMonth, contentDescription = "Lịch đã đặt") },
                    label = { Text("Lịch đã đặt") },
                    colors = navItemColors()
                )

                NavigationBarItem(
                    selected = selectedTab == HomeTab.NOTIFICATIONS,
                    onClick = { selectedTab = HomeTab.NOTIFICATIONS },
                    icon = {
                        BadgedBox(
                            badge = {
                                if (unreadCount > 0) {
                                    Badge { Text(unreadCount.toString()) }
                                }
                            }
                        ) {
                            Icon(Icons.Filled.Notifications, contentDescription = "Thông báo")
                        }
                    },
                    label = { Text("Thông báo") },
                    colors = navItemColors()
                )

                NavigationBarItem(
                    selected = selectedTab == HomeTab.PROFILE,
                    onClick = { selectedTab = HomeTab.PROFILE },
                    icon = { Icon(Icons.Filled.Person, contentDescription = "Cá nhân") },
                    label = { Text("Cá nhân") },
                    colors = navItemColors()
                )
            }
        }
    ) { innerPadding ->
        Box(
            modifier = Modifier
                .fillMaxSize()
                .padding(innerPadding)
        ) {
            when (selectedTab) {
                HomeTab.DASHBOARD -> DashboardTab(navController)
                HomeTab.BOOKINGS -> BookingsTab(navController)
                HomeTab.NOTIFICATIONS -> NotificationsTab(viewModel = notiViewModel)
                HomeTab.PROFILE -> ProfileTab(
                    navController = navController,
                    isDarkMode = isDarkMode,
                    onToggleDarkMode = onToggleDarkMode
                )
            }
        }
    }
}

@Composable
private fun navItemColors() = NavigationBarItemDefaults.colors(
    selectedIconColor = MaterialTheme.colorScheme.onSurface,
    selectedTextColor = MaterialTheme.colorScheme.onSurface,
    unselectedIconColor = MaterialTheme.colorScheme.onPrimary,
    unselectedTextColor = MaterialTheme.colorScheme.onPrimary,
    indicatorColor = MaterialTheme.colorScheme.secondaryContainer
)