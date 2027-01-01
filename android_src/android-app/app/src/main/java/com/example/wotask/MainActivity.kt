package com.example.wotask

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.style.TextDecoration
import androidx.compose.ui.unit.dp
import com.google.gson.Gson
import com.google.gson.reflect.TypeToken
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.RequestBody.Companion.toRequestBody

private val RoseQuartzScheme = lightColorScheme(
  primary = Color(0xFFB76E79),
  onPrimary = Color(0xFFFFFFFF),
  secondary = Color(0xFFD98891),
  onSecondary = Color(0xFF35191E),
  tertiary = Color(0xFF8F5360),
  background = Color(0xFFFFF8F8),
  onBackground = Color(0xFF493136),
  surface = Color(0xFFFFFBFB),
  onSurface = Color(0xFF493136),
  surfaceVariant = Color(0xFFF5E3E4),
  onSurfaceVariant = Color(0xFF624A4F),
  outline = Color(0xFFD8B7BB)
)

data class Task(
  val id: String,
  val title: String,
  val completed: Boolean,
  val createdAt: String,
  val updatedAt: String
)

class MainActivity : ComponentActivity() {
  private val client = OkHttpClient()
  private val gson = Gson()
  private val baseUrl = "http://10.0.2.2:3000/api"

  override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(savedInstanceState)
    setContent {
      MaterialTheme(colorScheme = RoseQuartzScheme) {
        Surface(modifier = Modifier.fillMaxSize(), color = MaterialTheme.colorScheme.background) {
          TaskScreen()
        }
      }
    }
  }

  @Composable
  private fun TaskScreen() {
    var tasks by remember { mutableStateOf<List<Task>>(emptyList()) }
    var title by remember { mutableStateOf("") }
    var connected by remember { mutableStateOf(false) }
    val scope = rememberCoroutineScope()

    suspend fun loadTasks() {
      val result = withContext(Dispatchers.IO) {
        val request = Request.Builder().url("$baseUrl/tasks").build()
        client.newCall(request).execute().use { response ->
          if (response.isSuccessful) {
            val type = object : TypeToken<List<Task>>() {}.type
            gson.fromJson<List<Task>>(response.body?.string(), type)
          } else emptyList()
        }
      }
      tasks = result
      connected = true
    }

    LaunchedEffect(Unit) {
      while (true) {
        try { loadTasks() } catch (_: Exception) { connected = false }
        delay(3000)
      }
    }

    fun createTask() {
      val taskTitle = title.trim()
      if (taskTitle.isEmpty()) return
      title = ""
      scope.launch(Dispatchers.IO) {
        val body = gson.toJson(mapOf("title" to taskTitle)).toRequestBody("application/json".toMediaType())
        client.newCall(Request.Builder().url("$baseUrl/tasks").post(body).build()).execute().use { response ->
          check(response.isSuccessful) { "Could not add task: HTTP ${response.code}" }
        }
        loadTasks()
      }
    }

    fun updateTask(task: Task, newTitle: String = task.title, completed: Boolean = task.completed) {
      scope.launch(Dispatchers.IO) {
        val body = gson.toJson(mapOf("title" to newTitle, "completed" to completed))
          .toRequestBody("application/json".toMediaType())
        client.newCall(Request.Builder().url("$baseUrl/tasks/${task.id}").put(body).build()).execute().close()
        loadTasks()
      }
    }

    fun deleteTask(task: Task) {
      scope.launch(Dispatchers.IO) {
        client.newCall(Request.Builder().url("$baseUrl/tasks/${task.id}").delete().build()).execute().close()
        loadTasks()
      }
    }

    Column(Modifier.fillMaxSize().padding(24.dp)) {
      Text("WOTask", style = MaterialTheme.typography.headlineLarge)
      Text(if (connected) "Server connected" else "Server offline", style = MaterialTheme.typography.bodySmall)
      Spacer(Modifier.height(16.dp))
      Row(verticalAlignment = Alignment.CenterVertically) {
        OutlinedTextField(
          value = title,
          onValueChange = { title = it },
          label = { Text("What needs to be done?") },
          modifier = Modifier.weight(1f)
        )
        Spacer(Modifier.width(8.dp))
        Button(onClick = ::createTask) { Text("Add") }
      }
      Spacer(Modifier.height(16.dp))
      LazyColumn(verticalArrangement = Arrangement.spacedBy(8.dp)) {
        items(tasks, key = { it.id }) { task ->
          Card(Modifier.fillMaxWidth()) {
            Row(Modifier.padding(8.dp), verticalAlignment = Alignment.CenterVertically) {
              Checkbox(task.completed, onCheckedChange = { updateTask(task, completed = it) })
              OutlinedTextField(
                value = task.title,
                onValueChange = { updateTask(task, newTitle = it) },
                modifier = Modifier.weight(1f),
                textStyle = LocalTextStyle.current.copy(
                  textDecoration = if (task.completed) TextDecoration.LineThrough else TextDecoration.None
                )
              )
              TextButton(onClick = { deleteTask(task) }) { Text("Delete") }
            }
          }
        }
      }
    }
  }
}
