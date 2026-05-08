package com.example.clinicbooking.screens.home

import android.widget.Toast
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.filled.CalendarMonth
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.platform.LocalConfiguration
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.navigation.NavHostController
import com.example.clinicbooking.navigation.Screen
import com.example.clinicbooking.repository.BookedSlotsRepository
import com.example.clinicbooking.repository.BookingRepository
import com.example.clinicbooking.repository.DoctorScheduleRepository
import kotlinx.coroutines.launch
import java.text.SimpleDateFormat
import java.util.Calendar
import java.util.Date
import java.util.Locale

enum class SlotStatus { AVAILABLE, BOOKED, LOCKED }

data class TimeSlot(val label: String, val status: SlotStatus)

private val MORNING_SLOTS = listOf("08:00-09:00","09:00-10:00","10:00-11:00","11:00-12:00")
private val AFTERNOON_SLOTS = listOf("13:00-14:00","14:00-15:00","15:00-16:00","16:00-17:00")
private val ALL_SLOTS = MORNING_SLOTS + AFTERNOON_SLOTS

@OptIn(ExperimentalMaterial3Api::class, ExperimentalLayoutApi::class)
@Composable
fun DoctorDetailScreen(
    navController: NavHostController,
    suggestedDoctorId: String = "",
    suggestedDoctorName: String = "",
    suggestedSpecialty: String = "",
    suggestedDate: String = "",  // ISO yyyy-MM-dd
    suggestedTime: String = ""   // "08:00-09:00"
) {
    val context = LocalContext.current
    val scope = rememberCoroutineScope()

    val todayIso = remember { isoToday() }
    var selectedDateIso by remember {
        mutableStateOf(if (suggestedDate.isNotBlank()) suggestedDate else todayIso)
    }
    var openDatePicker by remember { mutableStateOf(false) }

    var scheduleLoading by remember { mutableStateOf(false) }
    var scheduleError by remember { mutableStateOf<String?>(null) }

    // dateIso -> allowedSlots(Set)
    var scheduleMap by remember { mutableStateOf<Map<String, Set<String>>>(emptyMap()) }

    val weekStartIso = remember(selectedDateIso) {
        DoctorScheduleRepository.startOfWeekMonday(selectedDateIso)
    }

    fun loadWeekSchedule() {
        if (suggestedDoctorId.isBlank()) return

        scope.launch {
            scheduleLoading = true
            scheduleError = null

            DoctorScheduleRepository.fetchWeekSlots(suggestedDoctorId, weekStartIso)
                .onSuccess { pairs ->
                    scheduleMap = pairs
                        .groupBy({ it.first }, { it.second })
                        .mapValues { (_, v) -> v.toSet() }
                }
                .onFailure { e ->
                    scheduleMap = emptyMap()
                    scheduleError = e.message ?: "Không tải được lịch làm việc của bác sĩ."
                }

            scheduleLoading = false
        }
    }

    LaunchedEffect(suggestedDoctorId, weekStartIso) {
        if (suggestedDoctorId.isNotBlank()) loadWeekSchedule()
    }

    val allowedSlotsForDay = remember(scheduleMap, selectedDateIso) {
        scheduleMap[selectedDateIso] ?: emptySet()
    }

    // =========================
    // ✅ BOOKED SLOTS (REST)
    // =========================
    var bookedLabels by remember { mutableStateOf(setOf<String>()) }
    var bookedLoading by remember { mutableStateOf(false) }

    fun loadBookedSlots() {
        if (suggestedDoctorId.isBlank()) return
        scope.launch {
            bookedLoading = true
            BookedSlotsRepository.fetchBookedSlots(suggestedDoctorId, selectedDateIso)
                .onSuccess { bookedLabels = it }
                .onFailure {
                    // nếu lỗi (network / server) thì thôi, để rỗng cho khỏi lock UI
                    bookedLabels = emptySet()
                }
            bookedLoading = false
        }
    }

    // load booked mỗi khi đổi bác sĩ hoặc đổi ngày
    LaunchedEffect(suggestedDoctorId, selectedDateIso) {
        loadBookedSlots()
    }

    val slots = remember(allowedSlotsForDay, bookedLabels, scheduleLoading, bookedLoading) {
        ALL_SLOTS.map { label ->
            val st = when {
                scheduleLoading || bookedLoading -> SlotStatus.LOCKED
                !allowedSlotsForDay.contains(label) -> SlotStatus.LOCKED
                bookedLabels.contains(label) -> SlotStatus.BOOKED
                else -> SlotStatus.AVAILABLE
            }
            TimeSlot(label, st)
        }
    }

    var selectedSlotLabel by remember {
        mutableStateOf(if (suggestedTime.isNotBlank()) suggestedTime else "")
    }

    LaunchedEffect(slots, selectedSlotLabel) {
        if (selectedSlotLabel.isBlank()) return@LaunchedEffect
        val st = slots.firstOrNull { it.label == selectedSlotLabel }?.status
        if (st != SlotStatus.AVAILABLE) selectedSlotLabel = ""
    }

    // ===== layout: tối ưu để dễ bấm =====
    val screenWidthDp = LocalConfiguration.current.screenWidthDp
    val columns = when {
        screenWidthDp < 360 -> 2
        screenWidthDp < 600 -> 3
        else -> 4
    }

    val spacingH = 10.dp
    val spacingV = 10.dp
    val horizontalPadding = 16.dp

    val itemWidth: Dp = remember(screenWidthDp, columns) {
        val screenW = screenWidthDp.dp
        val usable = screenW - horizontalPadding * 2 - spacingH * (columns - 1)
        usable / columns
    }

    fun onBook() {
        if (suggestedDoctorId.isBlank()) {
            Toast.makeText(context, "Thiếu doctorId.", Toast.LENGTH_SHORT).show()
            return
        }
        if (selectedSlotLabel.isBlank()) return

        scope.launch {
            val res = BookingRepository.createAppointment(
                doctorId = suggestedDoctorId,
                doctorName = suggestedDoctorName,
                specialty = suggestedSpecialty,
                date = selectedDateIso,
                time = selectedSlotLabel
            )

            if (res.isSuccess) {
                // ✅ reload booked để đổi màu ngay (dù sẽ navigate)
                loadBookedSlots()
                selectedSlotLabel = ""

                Toast.makeText(context, "Đặt lịch thành công, vui lòng chờ bác sĩ xác nhân!", Toast.LENGTH_SHORT).show()
                navController.navigate(Screen.Home.createRoute("bookings")) {
                    popUpTo(Screen.Home.route) { inclusive = true }
                    launchSingleTop = true
                }
            } else {
                Toast.makeText(
                    context,
                    res.exceptionOrNull()?.message ?: "Đặt lịch thất bại",
                    Toast.LENGTH_SHORT
                ).show()
            }
        }
    }

    // DatePicker
    val todayStartMillis = remember { startOfTodayMillis() }
    val datePickerState = rememberDatePickerState(
        initialSelectedDateMillis = maxOf(System.currentTimeMillis(), todayStartMillis),
        selectableDates = object : SelectableDates {
            override fun isSelectableDate(utcTimeMillis: Long): Boolean = utcTimeMillis >= todayStartMillis
        }
    )

    Scaffold(
        topBar = {
            CenterAlignedTopAppBar(
                title = { Text("Thông tin bác sĩ", fontWeight = FontWeight.Bold) },
                navigationIcon = {
                    IconButton(onClick = { navController.popBackStack() }) {
                        Icon(Icons.AutoMirrored.Filled.ArrowBack, contentDescription = "Back")
                    }
                }
            )
        },
        bottomBar = {
            Box(Modifier.fillMaxWidth().padding(16.dp)) {
                Button(
                    onClick = { onBook() },
                    enabled = selectedSlotLabel.isNotBlank(),
                    modifier = Modifier.fillMaxWidth().height(52.dp),
                    shape = RoundedCornerShape(28.dp)
                ) { Text("ĐẶT LỊCH HẸN", fontWeight = FontWeight.Bold) }
            }
        }
    ) { padding ->
        Column(
            modifier = Modifier.padding(padding).padding(16.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            Card(
                modifier = Modifier.fillMaxWidth(),
                elevation = CardDefaults.cardElevation(defaultElevation = 2.dp),
                shape = RoundedCornerShape(14.dp)
            ) {
                Column(Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                    Text(
                        text = if (suggestedDoctorName.isBlank()) "Bác sĩ" else suggestedDoctorName,
                        fontSize = 18.sp, fontWeight = FontWeight.Bold
                    )
                    Text("Chuyên khoa: ${if (suggestedSpecialty.isBlank()) "—" else suggestedSpecialty}")
                    Text("Phòng khám: Phòng khám Đa khoa XYZ")
                    Text("Bác sĩ chuyên khoa với hơn 15 năm kinh nghiệm.")
                }
            }

            if (scheduleError != null) {
                Text(scheduleError!!, color = MaterialTheme.colorScheme.error)
                TextButton(onClick = { loadWeekSchedule() }) { Text("Thử tải lại lịch") }
            }

            Text("Ngày khám", fontWeight = FontWeight.Bold)

            OutlinedTextField(
                value = selectedDateIso,
                onValueChange = {},
                readOnly = true,
                modifier = Modifier.fillMaxWidth(),
                trailingIcon = {
                    IconButton(onClick = { openDatePicker = true }) {
                        Icon(Icons.Filled.CalendarMonth, contentDescription = "Pick date")
                    }
                }
            )

            if (openDatePicker) {
                DatePickerDialog(
                    onDismissRequest = { openDatePicker = false },
                    confirmButton = {
                        TextButton(onClick = {
                            val millis = datePickerState.selectedDateMillis
                            if (millis != null && millis >= todayStartMillis) {
                                selectedDateIso = millisToIso(millis)
                                selectedSlotLabel = ""
                            }
                            openDatePicker = false
                        }) { Text("Xác nhận") }
                    },
                    dismissButton = { TextButton(onClick = { openDatePicker = false }) { Text("Hủy") } }
                ) { DatePicker(state = datePickerState) }
            }

            Row(
                Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(10.dp),
                verticalAlignment = Alignment.CenterVertically
            ) {
                LegendDot("Trống", SlotStatus.AVAILABLE)
                LegendDot("Đã đặt", SlotStatus.BOOKED)
                LegendDot("Khóa", SlotStatus.LOCKED)
            }

            Text("Khung giờ khám", fontWeight = FontWeight.Bold)

            FlowRow(
                modifier = Modifier.fillMaxWidth(),
                maxItemsInEachRow = columns,
                horizontalArrangement = Arrangement.spacedBy(spacingH),
                verticalArrangement = Arrangement.spacedBy(spacingV)
            ) {
                slots.forEach { slot ->
                    TimeSlotItem(
                        width = itemWidth,
                        slot = slot,
                        selected = (selectedSlotLabel == slot.label),
                        onClick = {
                            when (slot.status) {
                                SlotStatus.AVAILABLE -> {
                                    selectedSlotLabel = slot.label
                                }
                                SlotStatus.BOOKED -> {
                                    Toast.makeText(context, "Khung giờ này đã có người đặt", Toast.LENGTH_SHORT).show()
                                }
                                SlotStatus.LOCKED -> {
                                    Toast.makeText(context, "Khung giờ không khả dụng", Toast.LENGTH_SHORT).show()
                                }
                            }
                        }
                    )
                }
            }

            if (!scheduleLoading && allowedSlotsForDay.isEmpty()) {
                Text("Ngày này bác sĩ không có lịch làm việc.", color = MaterialTheme.colorScheme.error)
            }
        }
    }
}

@Composable
private fun LegendDot(label: String, status: SlotStatus) {
    val (color, textColor) = when (status) {
        SlotStatus.AVAILABLE -> MaterialTheme.colorScheme.primaryContainer to MaterialTheme.colorScheme.onPrimaryContainer
        SlotStatus.BOOKED -> MaterialTheme.colorScheme.surfaceVariant to MaterialTheme.colorScheme.onSurface
        SlotStatus.LOCKED -> MaterialTheme.colorScheme.tertiaryContainer to MaterialTheme.colorScheme.onTertiaryContainer
    }
    Row(verticalAlignment = Alignment.CenterVertically) {
        Box(Modifier.size(10.dp).clip(RoundedCornerShape(3.dp)).background(color))
        Spacer(Modifier.width(6.dp))
        Text(label, fontSize = 12.sp, color = textColor)
    }
}

@Composable
private fun TimeSlotItem(
    width: Dp,
    slot: TimeSlot,
    selected: Boolean,
    onClick: () -> Unit
) {
    val enabled = slot.status == SlotStatus.AVAILABLE || slot.status == SlotStatus.BOOKED

    val bg = when {
        selected -> MaterialTheme.colorScheme.primary
        slot.status == SlotStatus.AVAILABLE -> MaterialTheme.colorScheme.primaryContainer
        slot.status == SlotStatus.BOOKED -> MaterialTheme.colorScheme.surfaceVariant
        else -> MaterialTheme.colorScheme.tertiaryContainer
    }

    val borderStroke = if (selected) {
        BorderStroke(2.dp, MaterialTheme.colorScheme.primary)
    } else {
        BorderStroke(1.dp, MaterialTheme.colorScheme.outline.copy(alpha = 0.30f))
    }

    val textColor = when {
        selected -> MaterialTheme.colorScheme.onPrimary
        slot.status == SlotStatus.AVAILABLE -> MaterialTheme.colorScheme.onPrimaryContainer
        slot.status == SlotStatus.BOOKED -> MaterialTheme.colorScheme.onSurfaceVariant
        else -> MaterialTheme.colorScheme.onTertiaryContainer
    }

    Surface(
        modifier = Modifier
            .width(width)
            .height(52.dp)
            .clip(RoundedCornerShape(14.dp))
            .then(if (enabled) Modifier.clickable(onClick = onClick) else Modifier),
        color = bg,
        tonalElevation = 0.dp,
        shadowElevation = 0.dp,
        border = borderStroke
    ) {
        Box(
            contentAlignment = Alignment.Center,
            modifier = Modifier
                .fillMaxSize()
                .padding(horizontal = 10.dp)
        ) {
            Text(
                slot.label,
                fontWeight = FontWeight.SemiBold,
                color = textColor,
                fontSize = 13.sp
            )
        }
    }
}

// helpers
private fun isoToday(): String =
    SimpleDateFormat("yyyy-MM-dd", Locale.getDefault()).format(Date())

private fun millisToIso(millis: Long): String =
    SimpleDateFormat("yyyy-MM-dd", Locale.getDefault()).format(Date(millis))

private fun startOfTodayMillis(): Long =
    Calendar.getInstance().apply {
        set(Calendar.HOUR_OF_DAY, 0)
        set(Calendar.MINUTE, 0)
        set(Calendar.SECOND, 0)
        set(Calendar.MILLISECOND, 0)
    }.timeInMillis

private fun normalizeSlot(raw: String): String =
    raw.trim().replace("–", "-").replace("—", "-").replace(" ", "")