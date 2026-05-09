const taskGrid = document.getElementById("task-grid");
const taskForm = document.getElementById("task-form");
const taskIdInput = document.getElementById("task-id");
const titleInput = document.getElementById("title");
const descriptionInput = document.getElementById("description");
const priorityInput = document.getElementById("priority");
const statusInput = document.getElementById("status");
const resetButton = document.getElementById("reset-button");
const submitButton = document.getElementById("submit-button");
let taskStore = [];

function showNotification(message) {
    const box = document.getElementById("notification-box");
    if (!box) return;
    box.innerHTML = `<strong>Realtime</strong><p>${message}</p>`;
}

function updateAnalytics(analytics) {
    if (!document.getElementById("total-tasks")) return;
    document.getElementById("total-tasks").textContent = analytics.total_tasks;
    document.getElementById("completed-tasks").textContent = analytics.completed_tasks;
    document.getElementById("pending-tasks").textContent = analytics.pending_tasks;
    document.getElementById("completion-percentage").textContent = `${analytics.completion_percentage}%`;
    document.querySelector(".progress-ring").style.setProperty("--progress", analytics.completion_percentage);
}

function taskCardMarkup(task) {
    return `
        <article class="task-card priority-${task.priority.toLowerCase()}" data-id="${task.id}">
            <div class="task-topline">
                <span class="pill">${task.priority}</span>
                <span class="pill alt">${task.status}</span>
            </div>
            <h3>${task.title}</h3>
            <p>${task.description}</p>
            <footer>
                <small>${task.created_date}</small>
                <div class="task-actions">
                    <button type="button" onclick="editTaskById(${task.id})">Edit</button>
                    <button type="button" class="danger" onclick="deleteTask(${task.id})">Delete</button>
                </div>
            </footer>
        </article>
    `;
}

function renderTasks(tasks) {
    if (!taskGrid) return;
    taskStore = tasks;
    if (!tasks.length) {
        taskGrid.innerHTML = `
            <div class="empty-state" id="empty-state">
                <h3>No tasks yet</h3>
                <p>Create your first colorful milestone and it will appear here instantly.</p>
            </div>
        `;
        return;
    }
    taskGrid.innerHTML = tasks.map(taskCardMarkup).join("");
}

async function refreshTasks() {
    const response = await fetch("/api/tasks");
    const data = await response.json();
    renderTasks(data.tasks);
    updateAnalytics(data.analytics);
}

function resetForm() {
    taskIdInput.value = "";
    taskForm.reset();
    priorityInput.value = "Medium";
    statusInput.value = "Pending";
    submitButton.textContent = "Save Task";
}

window.editTask = function(task) {
    taskIdInput.value = task.id;
    titleInput.value = task.title;
    descriptionInput.value = task.description;
    priorityInput.value = task.priority;
    statusInput.value = task.status;
    submitButton.textContent = "Update Task";
    window.scrollTo({ top: 0, behavior: "smooth" });
};

window.editTaskById = function(taskId) {
    const task = taskStore.find((item) => item.id === taskId);
    if (task) {
        window.editTask(task);
    }
};

window.deleteTask = async function(taskId) {
    await fetch(`/api/tasks/${taskId}`, { method: "DELETE" });
    showNotification("Task removed successfully.");
    await refreshTasks();
};

if (resetButton) {
    resetButton.addEventListener("click", resetForm);
}

if (taskForm) {
    taskForm.addEventListener("submit", async (event) => {
        event.preventDefault();

        const payload = {
            title: titleInput.value,
            description: descriptionInput.value,
            priority: priorityInput.value,
            status: statusInput.value
        };

        const taskId = taskIdInput.value;
        const url = taskId ? `/api/tasks/${taskId}` : "/api/tasks";
        const method = taskId ? "PUT" : "POST";

        const response = await fetch(url, {
            method,
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload)
        });

        if (!response.ok) {
            const data = await response.json();
            showNotification(data.error || "Something went wrong.");
            return;
        }

        resetForm();
        showNotification(taskId ? "Task updated in real time." : "Task created and synced.");
        await refreshTasks();
    });
}

if (document.querySelector('[data-dashboard="true"]')) {
    const socket = io();
    socket.on("notification", (payload) => showNotification(payload.message));
    socket.on("task_updated", async (payload) => {
        showNotification(`Task ${payload.action}. Dashboard refreshed live.`);
        await refreshTasks();
        updateAnalytics(payload.analytics);
    });
}
