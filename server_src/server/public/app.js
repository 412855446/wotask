const form = document.querySelector("#task-form");
const input = document.querySelector("#task-input");
const list = document.querySelector("#tasks");
const status = document.querySelector("#status");
const count = document.querySelector("#count");
const updated = document.querySelector("#updated");

async function api(path, options = {}) {
  const response = await fetch(path, { ...options, headers: { "Content-Type": "application/json", ...(options.headers || {}) } });
  if (!response.ok) throw new Error((await response.json()).error || "Request failed");
  return response.status === 204 ? null : response.json();
}

function escapeHtml(value) {
  const node = document.createElement("div");
  node.textContent = value;
  return node.innerHTML;
}

async function load() {
  try {
    const tasks = await api("/api/tasks");
    status.textContent = "Server connected";
    status.style.color = "#8f5360";
    count.textContent = `${tasks.filter(task => !task.completed).length} remaining`;
    updated.textContent = `Synced ${new Date().toLocaleTimeString()}`;
    list.innerHTML = tasks.map(task => `
      <li class="${task.completed ? "completed" : ""}" data-id="${task.id}">
        <input class="check" type="checkbox" ${task.completed ? "checked" : ""} aria-label="Complete task">
        <input class="title" value="${escapeHtml(task.title)}" aria-label="Task title">
        <button class="delete" type="button" aria-label="Delete task">Delete</button>
      </li>`).join("");
  } catch {
    status.textContent = "Server offline";
    status.style.color = "#a34d5b";
  }
}

form.addEventListener("submit", async event => {
  event.preventDefault();
  try {
    await api("/api/tasks", { method: "POST", body: JSON.stringify({ title: input.value }) });
    input.value = "";
    await load();
  } catch (error) { alert(error.message); }
});

list.addEventListener("change", async event => {
  const row = event.target.closest("li");
  if (!row) return;
  if (event.target.classList.contains("check"))
    await api(`/api/tasks/${row.dataset.id}`, { method: "PUT", body: JSON.stringify({ completed: event.target.checked }) });
  if (event.target.classList.contains("title"))
    await api(`/api/tasks/${row.dataset.id}`, { method: "PUT", body: JSON.stringify({ title: event.target.value }) });
  await load();
});

list.addEventListener("click", async event => {
  if (!event.target.classList.contains("delete")) return;
  const row = event.target.closest("li");
  await api(`/api/tasks/${row.dataset.id}`, { method: "DELETE" });
  await load();
});

setInterval(load, 3000);
load();
