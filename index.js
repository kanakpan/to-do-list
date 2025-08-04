document.addEventListener("DOMContentLoaded", () => {
  let editTarget = null;
  let draggedItem = null;

  // Auto-resize textarea
  function resizeTextarea() {
    const textarea = document.getElementById("taskInput");
    if (!textarea) {
      console.warn("Textarea not found for resizing.");
      return;
    }
    textarea.style.height = "auto"; // Reset height
    textarea.style.height = `${Math.min(Math.max(textarea.scrollHeight, 40), 150)}px`; // Respect min/max height
  }

  const textarea = document.getElementById("taskInput");
  if (textarea) {
    textarea.addEventListener("input", resizeTextarea);
  } else {
    console.warn("Textarea element not found on page load.");
  }

  // Format datetime for display
  function formatDateTime(dateTimeStr) {
    if (!dateTimeStr || dateTimeStr === 'No due date') return 'No due date';
    const date = new Date(dateTimeStr);
    if (isNaN(date.getTime())) return 'No due date'; // Handle invalid dates
    return date.toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
      hour12: true
    });
  }

  // Add Task or Update Task
  window.addTask = function () {
    const titleInput = document.getElementById("taskTitle");
    const input = document.getElementById("taskInput");
    const priority = document.getElementById("priority").value;
    const dueDateTime = document.getElementById("dueDateTime").value;
    const taskTitle = titleInput.value.trim();
    const taskText = input.value.trim();

    if (!taskTitle || !taskText) {
      alert("Please enter both a task title and description.");
      return;
    }

    if (editTarget) {
      editTarget.querySelector(".task-title").innerText = taskTitle;
      editTarget.querySelector(".task-text").innerText = taskText;
      editTarget.querySelector(".due-date").innerText = formatDateTime(dueDateTime);
      editTarget.querySelector(".priority-tag").innerText = priority.toUpperCase();
      editTarget.className = priority;
      document.getElementById("mainBtn").innerText = "Add Task";
      editTarget = null;
    } else {
      const li = document.createElement("li");
      li.className = priority;
      li.setAttribute("draggable", true);

      li.innerHTML = `
        <div class="top-row">
          <div>
            <span class="task-title" onclick="toggleComplete(this)">${taskTitle}</span>
            <span class="task-text" onclick="toggleComplete(this)">${taskText}</span>
          </div>
          <div>
            <button class="edit-btn" onclick="editTask(this)"><i class="fas fa-edit"></i></button>
            <button class="delete-btn" onclick="deleteTask(this)"><i class="fa-solid fa-trash"></i></button>
          </div>
        </div>
        <div class="bottom-row">
          <span class="priority-tag">${priority.toUpperCase()}</span>
          <span class="due-date">${formatDateTime(dueDateTime)}</span>
        </div>
      `;

      li.addEventListener('dragstart', () => {
        draggedItem = li;
        setTimeout(() => li.style.display = 'none', 0);
      });

      li.addEventListener('dragend', () => {
        draggedItem = null;
        li.style.display = '';
      });

      li.addEventListener('dragover', e => e.preventDefault());
      li.addEventListener('dragenter', () => li.classList.add('drag-over'));
      li.addEventListener('dragleave', () => li.classList.remove('drag-over'));
      li.addEventListener('drop', () => {
        li.classList.remove('drag-over');
        if (draggedItem !== li) {
          li.parentElement.insertBefore(draggedItem, li);
          saveTasksToLocalStorage();
        }
      });

      document.getElementById("taskList").appendChild(li);
    }

    titleInput.value = "";
    input.value = "";
    document.getElementById("priority").value = "low";
    document.getElementById("dueDateTime").value = "";
    saveTasksToLocalStorage();
    resizeTextarea();
  };

  // Toggle task completion
  window.toggleComplete = function (span) {
    const li = span.closest("li");
    const title = li.querySelector(".task-title");
    const text = li.querySelector(".task-text");
    title.classList.toggle("completed");
    text.classList.toggle("completed");
    saveTasksToLocalStorage();
  };

  // Delete task
  window.deleteTask = function (button) {
    const li = button.closest("li");
    li.remove();
    saveTasksToLocalStorage();
  };

  // Edit task
  window.editTask = function (button) {
    const li = button.closest("li");
    const taskTitle = li.querySelector(".task-title").innerText;
    const taskText = li.querySelector(".task-text").innerText;
    const priority = li.className;
    const dueDateTime = li.querySelector(".due-date").innerText;

    document.getElementById("taskTitle").value = taskTitle;
    document.getElementById("taskInput").value = taskText;
    document.getElementById("priority").value = priority;
    document.getElementById("dueDateTime").value = dueDateTime !== 'No due date' && !isNaN(new Date(dueDateTime).getTime()) ? new Date(dueDateTime).toISOString().slice(0, 16) : '';
    document.getElementById("mainBtn").innerText = "Update Task";
    editTarget = li;
    resizeTextarea();
  };

  // Filter tasks
  window.filterTasks = function () {
    const searchValue = document.getElementById("searchInput").value.toLowerCase();
    const tasks = document.querySelectorAll("#taskList li");

    tasks.forEach(task => {
      const title = task.querySelector(".task-title").innerText.toLowerCase();
      const text = task.querySelector(".task-text").innerText.toLowerCase();
      const priority = task.className.toLowerCase();
      const dueDate = task.querySelector(".due-date").innerText.toLowerCase();

      const match = title.includes(searchValue) || text.includes(searchValue) || priority.includes(searchValue) || dueDate.includes(searchValue);
      task.style.display = match ? "" : "none";
    });
  };

  // Sort by priority
  window.sortByPriority = function () {
    const list = document.getElementById("taskList");
    const tasks = Array.from(list.children);
    const priorityOrder = { high: 1, medium: 2, low: 3 };

    tasks.sort((a, b) => priorityOrder[a.className] - priorityOrder[b.className]);
    tasks.forEach(task => list.appendChild(task));
    saveTasksToLocalStorage();
  };

  // Sort by due date and time
  window.sortByDueDate = function () {
    const list = document.getElementById("taskList");
    const tasks = Array.from(list.children);

    tasks.sort((a, b) => {
      const aDate = new Date(a.querySelector(".due-date").innerText || '9999-12-31');
      const bDate = new Date(b.querySelector(".due-date").innerText || '9999-12-31');
      return aDate - bDate;
    });

    tasks.forEach(task => list.appendChild(task));
    saveTasksToLocalStorage();
  };

  // Keyboard shortcuts
  document.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && e.target.tagName !== "TEXTAREA") {
      addTask();
    } else if (e.ctrlKey && e.key === "f") {
      document.getElementById("searchInput").focus();
      e.preventDefault();
    }
  });

  // Save tasks to local storage
  function saveTasksToLocalStorage() {
    const tasks = Array.from(document.querySelectorAll('#taskList li')).map(task => ({
      title: task.querySelector('.task-title').innerText,
      text: task.querySelector('.task-text').innerText,
      priority: task.className,
      dueDateTime: task.querySelector('.due-date').innerText,
      completed: task.querySelector('.task-title').classList.contains('completed')
    }));
    localStorage.setItem('todoTasks', JSON.stringify(tasks));
  }

  // Load tasks from local storage
  function loadTasksFromLocalStorage() {
    const saved = localStorage.getItem('todoTasks');
    if (!saved) return;
    const tasks = JSON.parse(saved);
    tasks.forEach(({ title, text, priority, dueDateTime, completed }) => {
      document.getElementById("taskTitle").value = title;
      document.getElementById("taskInput").value = text;
      document.getElementById("priority").value = priority;
      document.getElementById("dueDateTime").value = dueDateTime !== 'No due date' && !isNaN(new Date(dueDateTime).getTime()) ? new Date(dueDateTime).toISOString().slice(0, 16) : '';
      addTask();
      if (completed) {
        const tasks = document.querySelectorAll("#taskList li");
        tasks[tasks.length - 1].querySelector(".task-title").classList.add("completed");
        tasks[tasks.length - 1].querySelector(".task-text").classList.add("completed");
      }
    });
    resizeTextarea();
  }

  // Wait until THREE and VANTA are ready
  function initVantaWhenReady() {
    if (typeof window.THREE === 'undefined' || typeof VANTA === 'undefined') {
      console.warn("Three.js or Vanta.js not loaded yet. Retrying in 100ms...");
      setTimeout(initVantaWhenReady, 100);
      return;
    }
    try {
      console.log("Initializing Vanta.js...");
      VANTA.NET({
        el: "#vanta-bg",
      mouseControls: true,
      touchControls: true,
      gyroControls: false,
      backgroundColor: 0x222222,
      color: 0xff8820,
      points: 8.0,
      maxDistance: 18.0,
      spacing: 15.0
      });
      console.log("Vanta.js initialized successfully.");
    } catch (error) {
      console.error("Vanta.js initialization failed:", error);
      document.body.style.background = '#222222';
    }
  }

  initVantaWhenReady();
  loadTasksFromLocalStorage();
  resizeTextarea();
});