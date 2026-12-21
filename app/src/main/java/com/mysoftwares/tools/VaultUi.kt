package com.mysoftwares.tools

import android.content.ClipData
import android.content.ClipboardManager
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.os.PersistableBundle
import android.widget.Toast
import androidx.compose.animation.*
import androidx.compose.animation.core.tween
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.text.input.VisualTransformation
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp

private val Pill = RoundedCornerShape(50)

@Composable
fun LockScreen(onUnlock: () -> Unit) {
    var visible by remember { mutableStateOf(false) }
    LaunchedEffect(Unit) { visible = true }
    Box(Modifier.fillMaxSize().background(MaterialTheme.colorScheme.background), Alignment.Center) {
        AnimatedVisibility(visible, enter = fadeIn(tween(700)) + slideInVertically(tween(700)) { it / 12 }) {
            Column(horizontalAlignment = Alignment.CenterHorizontally) {
                Box(Modifier.size(120.dp).clip(CircleShape).background(MaterialTheme.colorScheme.primaryContainer), Alignment.Center) {
                    Icon(Icons.Default.Lock, null, Modifier.size(52.dp), tint = MaterialTheme.colorScheme.primary)
                }
                Spacer(Modifier.height(28.dp))
                Text("Tools", fontSize = 34.sp, fontWeight = FontWeight.Medium)
                Spacer(Modifier.height(6.dp))
                Text("Your vault is locked", color = MaterialTheme.colorScheme.onSurfaceVariant, fontSize = 17.sp)
                Spacer(Modifier.height(32.dp))
                Button(onUnlock, shape = Pill, contentPadding = PaddingValues(horizontal = 40.dp, vertical = 14.dp)) {
                    Text("Unlock", fontSize = 17.sp)
                }
            }
        }
    }
}

@Composable
fun VaultScreen(vm: VaultViewModel, onCheckUpdate: (Boolean) -> Unit, onBackup: () -> Unit) {
    var query by remember { mutableStateOf("") }
    var filter by remember { mutableStateOf<EntryType?>(null) }
    var editing by remember { mutableStateOf<Entry?>(null) }
    var adding by remember { mutableStateOf(false) }
    var menu by remember { mutableStateOf(false) }

    LaunchedEffect(Unit) { onCheckUpdate(false) } // silent update check on open

    val shown = vm.entries.filter {
        (filter == null || it.type == filter) &&
            (query.isBlank() || it.name.contains(query, true) || it.username.contains(query, true))
    }.sortedBy { it.name.lowercase() }

    val chipColors = FilterChipDefaults.filterChipColors(
        containerColor = MaterialTheme.colorScheme.surface,
        selectedContainerColor = MaterialTheme.colorScheme.primaryContainer,
        selectedLabelColor = MaterialTheme.colorScheme.onPrimaryContainer,
    )

    Scaffold(
        containerColor = MaterialTheme.colorScheme.background,
        floatingActionButton = {
            ExtendedFloatingActionButton(
                onClick = { adding = true }, shape = Pill,
                containerColor = MaterialTheme.colorScheme.primary, contentColor = MaterialTheme.colorScheme.onPrimary,
                elevation = FloatingActionButtonDefaults.elevation(2.dp),
            ) { Icon(Icons.Default.Add, null); Spacer(Modifier.width(8.dp)); Text("Add") }
        },
    ) { pad ->
        Column(Modifier.padding(pad).statusBarsPadding().padding(horizontal = 20.dp)) {
            Row(Modifier.padding(top = 20.dp, bottom = 16.dp), verticalAlignment = Alignment.CenterVertically) {
                Column(Modifier.weight(1f)) {
                    Text("Tools", fontSize = 36.sp, fontWeight = FontWeight.Medium)
                    Text("${vm.entries.size} saved", color = MaterialTheme.colorScheme.onSurfaceVariant, fontSize = 16.sp)
                }
                Box {
                    IconButton({ menu = true }, Modifier.clip(CircleShape).background(MaterialTheme.colorScheme.surface)) {
                        Icon(Icons.Default.MoreHoriz, "Menu")
                    }
                    DropdownMenu(menu, { menu = false }, shape = RoundedCornerShape(20.dp)) {
                        DropdownMenuItem(text = { Text("Backup & restore") }, onClick = { menu = false; onBackup() })
                        DropdownMenuItem(
                            text = { Text("Check for updates (v${BuildConfig.VERSION_NAME})") },
                            onClick = { menu = false; onCheckUpdate(true) })
                    }
                }
            }
            OutlinedTextField(
                query, { query = it }, Modifier.fillMaxWidth(), singleLine = true, shape = Pill,
                placeholder = { Text("Search") }, leadingIcon = { Icon(Icons.Default.Search, null) },
                colors = OutlinedTextFieldDefaults.colors(
                    focusedContainerColor = MaterialTheme.colorScheme.surface,
                    unfocusedContainerColor = MaterialTheme.colorScheme.surface,
                    focusedBorderColor = MaterialTheme.colorScheme.primary,
                    unfocusedBorderColor = androidx.compose.ui.graphics.Color.Transparent),
            )
            Row(Modifier.padding(vertical = 12.dp), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                FilterChip(filter == null, { filter = null }, { Text("All") }, shape = Pill, colors = chipColors, border = null)
                FilterChip(filter == EntryType.WEB, { filter = EntryType.WEB }, { Text("Websites") }, shape = Pill, colors = chipColors, border = null)
                FilterChip(filter == EntryType.BANK, { filter = EntryType.BANK }, { Text("Banking") }, shape = Pill, colors = chipColors, border = null)
            }
            if (shown.isEmpty()) {
                Column(Modifier.fillMaxWidth().padding(top = 72.dp), horizontalAlignment = Alignment.CenterHorizontally) {
                    Text("🔐", fontSize = 56.sp)
                    Spacer(Modifier.height(12.dp))
                    Text("Nothing here yet", fontSize = 20.sp)
                    Text("Tap Add to save a login or PIN", color = MaterialTheme.colorScheme.onSurfaceVariant)
                }
            }
            LazyColumn(verticalArrangement = Arrangement.spacedBy(12.dp), contentPadding = PaddingValues(bottom = 110.dp)) {
                items(shown, key = { it.id }) { EntryCard(it, Modifier.animateItem(), onEdit = { e -> editing = e }) }
            }
        }
    }

    if (adding || editing != null) {
        EntryDialog(editing, onDismiss = { adding = false; editing = null },
            onSave = { vm.upsert(it); adding = false; editing = null },
            onDelete = { editing?.let(vm::delete); editing = null })
    }
}

@Composable
fun EntryCard(e: Entry, modifier: Modifier = Modifier, onEdit: (Entry) -> Unit) {
    val ctx = LocalContext.current
    var open by remember { mutableStateOf(false) }
    var show by remember { mutableStateOf(false) }
    val web = e.type == EntryType.WEB
    Card(
        modifier.fillMaxWidth().animateContentSize(tween(300)),
        shape = RoundedCornerShape(28.dp),
        colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
        elevation = CardDefaults.cardElevation(1.dp),
    ) {
        Column(Modifier.clickable { open = !open; if (!open) show = false }.padding(18.dp)) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Box(Modifier.size(48.dp).clip(CircleShape).background(MaterialTheme.colorScheme.primaryContainer), Alignment.Center) {
                    Icon(if (web) Icons.Default.Language else Icons.Default.AccountBalance, null,
                        tint = MaterialTheme.colorScheme.primary)
                }
                Spacer(Modifier.width(14.dp))
                Column(Modifier.weight(1f)) {
                    Text(e.name, fontSize = 18.sp, fontWeight = FontWeight.Medium)
                    Text(if (web) e.username.ifBlank { "Website" } else "Login PIN",
                        color = MaterialTheme.colorScheme.onSurfaceVariant, fontSize = 14.sp)
                }
                IconButton({ onEdit(e) }) { Icon(Icons.Default.Edit, "Edit", tint = MaterialTheme.colorScheme.onSurfaceVariant) }
            }
            AnimatedVisibility(open, enter = fadeIn(tween(300)) + expandVertically(), exit = fadeOut(tween(200)) + shrinkVertically()) {
                Column(Modifier.padding(top = 14.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    if (web && e.link.isNotBlank()) FieldRow("Portal", e.link, false) {
                        IconButton({
                            val u = if ("://" in e.link) e.link else "https://${e.link}"
                            runCatching { ctx.startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(u))) }
                        }) { Icon(Icons.Default.OpenInBrowser, "Open") }
                    }
                    if (web) FieldRow("Username", e.username, false) {
                        IconButton({ copy(ctx, "Username", e.username, false) }) { Icon(Icons.Default.ContentCopy, "Copy") }
                    }
                    FieldRow(if (web) "Password" else "PIN", if (show) e.secret else "•".repeat(e.secret.length.coerceIn(4, 12)), false) {
                        IconButton({ show = !show }) {
                            Icon(if (show) Icons.Default.VisibilityOff else Icons.Default.Visibility, "Show")
                        }
                        IconButton({ copy(ctx, if (web) "Password" else "PIN", e.secret, true) }) {
                            Icon(Icons.Default.ContentCopy, "Copy")
                        }
                    }
                }
            }
        }
    }
}

@Composable
private fun FieldRow(label: String, value: String, @Suppress("UNUSED_PARAMETER") masked: Boolean, actions: @Composable RowScope.() -> Unit) {
    Row(
        Modifier.fillMaxWidth().clip(RoundedCornerShape(18.dp)).background(MaterialTheme.colorScheme.surfaceVariant)
            .padding(start = 16.dp, top = 4.dp, bottom = 4.dp, end = 4.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Column(Modifier.weight(1f).padding(vertical = 6.dp)) {
            Text(label, fontSize = 12.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
            Text(value, fontSize = 16.sp, maxLines = 1)
        }
        actions()
    }
}

private fun copy(ctx: Context, label: String, value: String, sensitive: Boolean) {
    val cm = ctx.getSystemService(Context.CLIPBOARD_SERVICE) as ClipboardManager
    val clip = ClipData.newPlainText(label, value)
    if (sensitive && Build.VERSION.SDK_INT >= 33)
        clip.description.extras = PersistableBundle().apply { putBoolean("android.content.extra.IS_SENSITIVE", true) }
    cm.setPrimaryClip(clip)
    Toast.makeText(ctx, "$label copied", Toast.LENGTH_SHORT).show()
}

@Composable
fun EntryDialog(existing: Entry?, onDismiss: () -> Unit, onSave: (Entry) -> Unit, onDelete: () -> Unit) {
    var type by remember { mutableStateOf(existing?.type ?: EntryType.WEB) }
    var name by remember { mutableStateOf(existing?.name ?: "") }
    var link by remember { mutableStateOf(existing?.link ?: "") }
    var user by remember { mutableStateOf(existing?.username ?: "") }
    var secret by remember { mutableStateOf(existing?.secret ?: "") }
    val web = type == EntryType.WEB
    val chipColors = FilterChipDefaults.filterChipColors(
        containerColor = MaterialTheme.colorScheme.surfaceVariant,
        selectedContainerColor = MaterialTheme.colorScheme.primaryContainer)
    val fieldShape = RoundedCornerShape(18.dp)

    AlertDialog(
        onDismissRequest = onDismiss,
        shape = RoundedCornerShape(32.dp),
        containerColor = MaterialTheme.colorScheme.surface,
        title = { Text(if (existing == null) "Add new" else "Edit", fontWeight = FontWeight.Medium) },
        text = {
            Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    FilterChip(web, { type = EntryType.WEB }, { Text("Website") }, shape = Pill, colors = chipColors, border = null)
                    FilterChip(!web, { type = EntryType.BANK }, { Text("Mobile banking") }, shape = Pill, colors = chipColors, border = null)
                }
                OutlinedTextField(name, { name = it }, label = { Text(if (web) "Website / app name" else "Banking name") },
                    singleLine = true, shape = fieldShape, colors = softFieldColors())
                if (web) {
                    OutlinedTextField(link, { link = it }, label = { Text("Portal link") }, singleLine = true,
                        shape = fieldShape, colors = softFieldColors())
                    OutlinedTextField(user, { user = it }, label = { Text("Username") }, singleLine = true,
                        shape = fieldShape, colors = softFieldColors())
                    OutlinedTextField(secret, { secret = it }, label = { Text("Password") }, singleLine = true,
                        visualTransformation = PasswordVisualTransformation(), shape = fieldShape, colors = softFieldColors())
                } else {
                    OutlinedTextField(secret, { secret = it }, label = { Text("Login PIN") }, singleLine = true,
                        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.NumberPassword),
                        visualTransformation = PasswordVisualTransformation(), shape = fieldShape, colors = softFieldColors())
                }
            }
        },
        confirmButton = {
            Button(enabled = name.isNotBlank() && secret.isNotBlank(), shape = Pill, onClick = {
                onSave(Entry(existing?.id ?: java.util.UUID.randomUUID().toString(), type, name.trim(),
                    if (web) link.trim() else "", if (web) user.trim() else "", secret))
            }) { Text("Save") }
        },
        dismissButton = {
            Row {
                if (existing != null) TextButton(onDelete) { Text("Delete", color = MaterialTheme.colorScheme.error) }
                TextButton(onDismiss) { Text("Cancel") }
            }
        },
    )
}
