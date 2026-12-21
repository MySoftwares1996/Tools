package com.mysoftwares.tools

import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.*
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.dp

private val Light = lightColorScheme(
    primary = Color(0xFF6C7AE0), onPrimary = Color.White,
    primaryContainer = Color(0xFFE4E7FB), onPrimaryContainer = Color(0xFF2B3270),
    secondaryContainer = Color(0xFFE9ECFA), onSecondaryContainer = Color(0xFF2B3270),
    background = Color(0xFFF4F5FB), onBackground = Color(0xFF1B1F33),
    surface = Color.White, onSurface = Color(0xFF1B1F33),
    surfaceVariant = Color(0xFFEEF0FA), onSurfaceVariant = Color(0xFF7A7F99),
    outline = Color(0xFFDADDF0), error = Color(0xFFD96C7B),
)

private val Dark = darkColorScheme(
    primary = Color(0xFF9AA5F5), onPrimary = Color(0xFF14183A),
    primaryContainer = Color(0xFF2B3050), onPrimaryContainer = Color(0xFFDDE1FF),
    secondaryContainer = Color(0xFF252839), onSecondaryContainer = Color(0xFFDDE1FF),
    background = Color(0xFF12141F), onBackground = Color(0xFFE8EAF6),
    surface = Color(0xFF1C1F2E), onSurface = Color(0xFFE8EAF6),
    surfaceVariant = Color(0xFF252839), onSurfaceVariant = Color(0xFF9CA1BD),
    outline = Color(0xFF3A3E55), error = Color(0xFFF0929F),
)

private val SoftShapes = Shapes(
    extraSmall = RoundedCornerShape(12.dp), small = RoundedCornerShape(16.dp),
    medium = RoundedCornerShape(20.dp), large = RoundedCornerShape(28.dp),
    extraLarge = RoundedCornerShape(36.dp),
)

@Composable
fun SoftTheme(content: @Composable () -> Unit) = MaterialTheme(
    colorScheme = if (isSystemInDarkTheme()) Dark else Light,
    shapes = SoftShapes,
    content = content,
)

@Composable
fun softFieldColors() = OutlinedTextFieldDefaults.colors(
    focusedContainerColor = MaterialTheme.colorScheme.surfaceVariant,
    unfocusedContainerColor = MaterialTheme.colorScheme.surfaceVariant,
    focusedBorderColor = MaterialTheme.colorScheme.primary,
    unfocusedBorderColor = Color.Transparent,
)
