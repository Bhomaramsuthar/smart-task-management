const taskGrid = document.getElementById("task-grid");
const taskForm = document.getElementById("task-form");
const taskIdInput = document.getElementById("task-id");
const titleInput = document.getElementById("title");
const descriptionInput = document.getElementById("description");
const priorityInput = document.getElementById("priority");
const statusInput = document.getElementById("status");
const resetButton = document.getElementById("reset-button");
const submitButton = document.getElementById("submit-button");
const composerOverlay = document.getElementById("composer-overlay");
const composerCard = document.getElementById("composer-card");
const openComposerButton = document.getElementById("open-composer-button");
const closeComposerButton = document.getElementById("close-composer-button");
const composerModeLabel = document.getElementById("composer-mode-label");
const composerTitle = document.getElementById("composer-title");
let taskStore = [];
let expandedTaskId = null;
let renderVersion = 0;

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

function escapeHtml(value) {
    return String(value)
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;")
        .replaceAll("'", "&#39;");
}

function setComposerMode(mode) {
    if (composerModeLabel) {
        composerModeLabel.textContent = mode === "edit" ? "Edit Task" : "Create Task";
    }
    if (composerTitle) {
        composerTitle.textContent = mode === "edit" ? "Refine this mission" : "Add a fresh mission";
    }
    if (submitButton) {
        submitButton.textContent = mode === "edit" ? "Update Task" : "Save Task";
    }
}

function taskCardMarkup(task, index, options = {}) {
    const isExpanded = task.id === expandedTaskId;
    const highlightType = options.highlightTaskId === task.id ? options.highlightType : "";
    const animationClass = highlightType ? ` is-${highlightType}` : "";

    return `
        <article class="task-card priority-${task.priority.toLowerCase()}${isExpanded ? " is-expanded" : ""}${animationClass}" data-id="${task.id}" style="--stack-index: ${index};">
            <button class="task-vision" type="button" data-action="toggle" data-task-id="${task.id}" aria-expanded="${isExpanded}">
                <div class="task-vision-copy">
                    <div class="task-topline">
                        <span class="pill">${escapeHtml(task.priority)}</span>
                        <span class="pill alt">${escapeHtml(task.status)}</span>
                    </div>
                    <h3>${escapeHtml(task.title)}</h3>
                </div>
                <span class="task-chevron" aria-hidden="true">+</span>
            </button>
            <div class="task-detail">
                <p>${escapeHtml(task.description)}</p>
                <footer>
                    <small>${escapeHtml(task.created_date)}</small>
                    <div class="task-actions">
                        <button type="button" data-action="edit" data-task-id="${task.id}">Edit</button>
                        <button type="button" class="danger" data-action="delete" data-task-id="${task.id}">Delete</button>
                    </div>
                </footer>
            </div>
        </article>
    `;
}

function renderTasks(tasks, options = {}) {
    if (!taskGrid) return;

    taskStore = tasks;
    if (expandedTaskId && !tasks.some((task) => task.id === expandedTaskId)) {
        expandedTaskId = null;
    }

    if (!tasks.length) {
        taskGrid.innerHTML = `
            <div class="empty-state" id="empty-state">
                <h3>No tasks yet</h3>
                <p>Create your first colorful milestone and it will appear here instantly.</p>
            </div>
        `;
        taskGrid.classList.remove("is-loading");
        return;
    }

    taskGrid.innerHTML = tasks.map((task, index) => taskCardMarkup(task, index, options)).join("");
    taskGrid.classList.remove("is-loading");
    taskGrid.classList.add("is-reloaded");

    const currentRenderVersion = ++renderVersion;
    window.setTimeout(() => {
        if (renderVersion !== currentRenderVersion) return;
        taskGrid.classList.remove("is-reloaded");
        taskGrid.querySelectorAll(".task-card.is-created, .task-card.is-updated").forEach((card) => {
            card.classList.remove("is-created", "is-updated");
        });
    }, 900);
}

async function refreshTasks(options = {}) {
    if (taskGrid) {
        taskGrid.classList.add("is-loading");
    }

    const response = await fetch("/api/tasks");
    if (!response.ok) {
        taskGrid?.classList.remove("is-loading");
        showNotification("Could not refresh tasks.");
        return;
    }

    const data = await response.json();
    renderTasks(data.tasks, options);
    updateAnalytics(data.analytics);
}

function resetForm() {
    taskIdInput.value = "";
    taskForm.reset();
    setComposerMode("create");
    syncShifter("priority", "Medium");
    syncShifter("status", "Pending");
}

function setComposerOpen(isOpen) {
    if (!composerCard || !openComposerButton || !composerOverlay) return;

    composerCard.classList.toggle("is-open", isOpen);
    composerOverlay.classList.toggle("is-open", isOpen);
    openComposerButton.setAttribute("aria-expanded", String(isOpen));
    composerCard.setAttribute("aria-hidden", String(!isOpen));
    document.body.classList.toggle("composer-open", isOpen);
}

function syncShifter(name, value) {
    const input = document.getElementById(name);
    const rail = document.querySelector(`[data-shifter="${name}"]`);
    if (!input || !rail) return;
    input.value = value;
    rail.querySelectorAll(".shift-chip").forEach((chip) => {
        chip.classList.toggle("active", chip.dataset.value === value);
    });
}

function setupShifters() {
    document.querySelectorAll(".option-scroller").forEach((rail) => {
        rail.addEventListener("click", (event) => {
            const chip = event.target.closest(".shift-chip");
            if (!chip) return;
            syncShifter(rail.dataset.shifter, chip.dataset.value);
        });
    });
}

function openComposer(mode) {
    setComposerMode(mode);
    setComposerOpen(true);
    window.setTimeout(() => titleInput?.focus(), 120);
}

function toggleTaskDetails(taskId) {
    expandedTaskId = expandedTaskId === taskId ? null : taskId;
    taskGrid?.querySelectorAll(".task-card").forEach((card) => {
        const isExpanded = Number(card.dataset.id) === expandedTaskId;
        card.classList.toggle("is-expanded", isExpanded);
        const toggleButton = card.querySelector(".task-vision");
        if (toggleButton) {
            toggleButton.setAttribute("aria-expanded", String(isExpanded));
        }
    });
}

async function animateTaskRemoval(taskId) {
    const card = taskGrid?.querySelector(`.task-card[data-id="${taskId}"]`);
    if (!card) return;

    card.classList.add("is-removing");
    await new Promise((resolve) => window.setTimeout(resolve, 280));
}

window.editTask = function(task) {
    taskIdInput.value = task.id;
    titleInput.value = task.title;
    descriptionInput.value = task.description;
    syncShifter("priority", task.priority);
    syncShifter("status", task.status);
    setComposerMode("edit");
    openComposer("edit");
    window.scrollTo({ top: 0, behavior: "smooth" });
};

window.editTaskById = function(taskId) {
    const task = taskStore.find((item) => item.id === taskId);
    if (task) {
        window.editTask(task);
    }
};

window.deleteTask = async function(taskId) {
    if (expandedTaskId === taskId) {
        expandedTaskId = null;
    }

    await animateTaskRemoval(taskId);
    const response = await fetch(`/api/tasks/${taskId}`, { method: "DELETE" });
    if (!response.ok) {
        showNotification("Could not delete the task.");
        await refreshTasks();
        return;
    }

    showNotification("Task removed successfully.");
    await refreshTasks({ highlightType: "reloaded" });
};

if (resetButton) {
    resetButton.addEventListener("click", resetForm);
}

if (taskGrid) {
    taskGrid.addEventListener("click", async (event) => {
        const button = event.target.closest("button[data-action]");
        if (!button) return;

        const taskId = Number(button.dataset.taskId);
        if (!taskId) return;

        if (button.dataset.action === "toggle") {
            toggleTaskDetails(taskId);
            return;
        }

        if (button.dataset.action === "edit") {
            window.editTaskById(taskId);
            return;
        }

        if (button.dataset.action === "delete") {
            await window.deleteTask(taskId);
        }
    });
}

if (openComposerButton) {
    openComposerButton.addEventListener("click", () => {
        resetForm();
        openComposer("create");
    });
}

if (closeComposerButton) {
    closeComposerButton.addEventListener("click", () => setComposerOpen(false));
}

if (composerOverlay) {
    composerOverlay.addEventListener("click", () => setComposerOpen(false));
}

window.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
        setComposerOpen(false);
    }
});

if (taskForm) {
    setupShifters();
    setComposerMode("create");
    syncShifter("priority", priorityInput?.value || "Medium");
    syncShifter("status", statusInput?.value || "Pending");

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

        const data = await response.json();
        const affectedTaskId = data.task?.id ?? (taskId ? Number(taskId) : null);

        resetForm();
        setComposerOpen(false);
        showNotification(taskId ? "Task updated in real time." : "Task created and synced.");
        expandedTaskId = taskId ? affectedTaskId : null;
        await refreshTasks({
            highlightTaskId: affectedTaskId,
            highlightType: taskId ? "updated" : "created",
        });
    });
}

if (document.querySelector('[data-dashboard="true"]')) {
    if (typeof io === "function") {
        const socket = io();
        socket.on("notification", (payload) => showNotification(payload.message));
        socket.on("task_updated", async (payload) => {
            if (payload.action === "deleted" && expandedTaskId === payload.task?.id) {
                expandedTaskId = null;
            }
            if (payload.action === "updated") {
                expandedTaskId = payload.task?.id ?? expandedTaskId;
            }
            showNotification(`Task ${payload.action}. Dashboard refreshed live.`);
            await refreshTasks({
                highlightTaskId: payload.task?.id ?? null,
                highlightType: payload.action === "created" || payload.action === "updated" ? payload.action : "reloaded",
            });
            updateAnalytics(payload.analytics);
        });
    } else {
        showNotification("Live updates are unavailable right now, but all task actions still work.");
    }
}
