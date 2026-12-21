package com.mysoftwares.tools

import androidx.compose.foundation.background
import androidx.compose.ui.draw.clip
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import java.text.DateFormat
import java.util.Date


@Composable
private fun BigCard(emoji: String, title: String, body: String, onClick: () -> Unit) {
    Column(
        Modifier.fillMaxWidth().clip(RoundedCornerShape(32.dp)).background(MaterialTheme.colorScheme.surface).clickable(onClick = onClick).padding(24.dp)
    ) {
        Text("$emoji  $title", fontSize = 26.sp, color = MaterialTheme.colorScheme.onBackground)
        Spacer(Modifier.height(8.dp))
        Text(body, fontSize = 18.sp, color = MaterialTheme.colorScheme.onSurfaceVariant, lineHeight = 26.sp)
    }
}

/** First-run screen: start empty or restore an existing backup file. */
@Composable
fun WelcomeScreen(onStartFresh: () -> Unit, onRestore: () -> Unit) = Column(
    Modifier.fillMaxSize().background(MaterialTheme.colorScheme.background).verticalScroll(rememberScrollState()).statusBarsPadding().padding(24.dp)
) {
    Spacer(Modifier.height(48.dp))
    Text("Welcome 👋", fontSize = 42.sp, fontWeight = FontWeight.Medium, color = MaterialTheme.colorScheme.onBackground)
    Spacer(Modifier.height(20.dp))
    Text("Your passwords and PINs, encrypted on this phone. How would you like to begin?",
        fontSize = 20.sp, color = MaterialTheme.colorScheme.onSurfaceVariant, lineHeight = 30.sp)
    Spacer(Modifier.height(36.dp))
    BigCard("✨", "Start fresh", "New vault: add your website logins and banking PINs.", onStartFresh)
    Spacer(Modifier.height(16.dp))
    BigCard("♻️", "Restore from backup",
        "Pick your backup file (e.g. tools-backup.tlb on Google Drive) and enter its backup password. " +
            "Every saved login and PIN comes back.", onRestore)
    Spacer(Modifier.height(20.dp))
    Text("Backups are encrypted with the password you set when you made them.", fontSize = 15.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
}

/** Backup & restore settings screen. */
@Composable
fun BackupScreen(
    folderName: String?, lastBackup: Long, count: Int,
    onChooseFolder: () -> Unit, onBackupNow: () -> Unit, onRestore: () -> Unit, onBack: () -> Unit,
) = Column(
    Modifier.fillMaxSize().background(MaterialTheme.colorScheme.background).verticalScroll(rememberScrollState()).statusBarsPadding().padding(24.dp)
) {
    TextButton(onBack) { Text("← Back") }
    Spacer(Modifier.height(8.dp))
    Text("Backup & restore", fontSize = 34.sp, fontWeight = FontWeight.Medium, color = MaterialTheme.colorScheme.onBackground)
    Spacer(Modifier.height(12.dp))
    Text("$count saved item${if (count == 1) "" else "s"}", fontSize = 18.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
    Spacer(Modifier.height(28.dp))
    BigCard("📁", "Backup folder",
        (folderName?.let { "Saving to: $it" } ?: "No folder chosen yet.") +
            "\nTap to choose. In the picker open the ☰ menu and select Google Drive, then pick or create a folder.",
        onChooseFolder)
    Spacer(Modifier.height(16.dp))
    BigCard("☁️", "Back up now",
        if (folderName == null) "Choose a folder first."
        else "Saves an encrypted ${Backup.FILE_NAME} into that folder." +
            (if (lastBackup > 0) "\nLast backup: ${DateFormat.getDateTimeInstance().format(Date(lastBackup))}" else ""),
        onBackupNow)
    Spacer(Modifier.height(16.dp))
    BigCard("♻️", "Restore from backup",
        "Pick a backup file. Items are merged into your vault; nothing is deleted.", onRestore)
}

/** Asks for the backup password. [confirm] = true when creating a backup. */
@Composable
fun PasswordDialog(confirm: Boolean, onCancel: () -> Unit, onOk: (String) -> Unit) {
    var pw by remember { mutableStateOf("") }
    var pw2 by remember { mutableStateOf("") }
    val ok = pw.length >= 6 && (!confirm || pw == pw2)
    AlertDialog(
        onDismissRequest = onCancel,
        title = { Text(if (confirm) "Set backup password" else "Backup password") },
        text = {
            Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                if (confirm) Text("You need this password to restore. If you forget it, the backup cannot be opened.")
                OutlinedTextField(pw, { pw = it }, label = { Text("Password (min 6)") }, singleLine = true,
                    visualTransformation = PasswordVisualTransformation())
                if (confirm) OutlinedTextField(pw2, { pw2 = it }, label = { Text("Repeat password") }, singleLine = true,
                    visualTransformation = PasswordVisualTransformation())
            }
        },
        confirmButton = { TextButton({ onOk(pw) }, enabled = ok) { Text("OK") } },
        dismissButton = { TextButton(onCancel) { Text("Cancel") } },
    )
}
