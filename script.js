let tasks = [];
let editingTaskId = null;
let currentSort = null;
let currentFilter = { type: 'all', value: null };

const addTaskBtn = document.getElementById('addTaskBtn');
const taskModal = document.getElementById('taskModal');
const closeModal = document.getElementById('closeModal');
const cancelBtn = document.getElementById('cancelBtn');
const taskForm = document.getElementById('taskForm');
const modalTitle = document.getElementById('modalTitle');

const inProgressList = document.getElementById('inProgressList');
const completedList = document.getElementById('completedList');
const overdueList = document.getElementById('overdueList');

const progressCount = document.getElementById('progressCount');
const completedCount = document.getElementById('completedCount');
const overdueCount = document.getElementById('overdueCount');
const searchInput = document.getElementById('searchInput');

const sortBtn = document.getElementById('sortBtn');
const filterBtn = document.getElementById('filterBtn');
const sortMenu = document.getElementById('sortMenu');
const filterMenu = document.getElementById('filterMenu');
const subjectFilterList = document.getElementById('subjectFilterList');

function loadTasks() {
    const savedTasks = localStorage.getItem('tasks');
    if (savedTasks) {
        tasks = JSON.parse(savedTasks);
        checkOverdueTasks();
    } else {
        tasks = [];
    }
    renderTasks();
}

function checkOverdueTasks() {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    let updated = false;
    tasks.forEach(task => {
        if (task.status !== 'completed') {
            const dueDate = new Date(task.dueDate);
            dueDate.setHours(0, 0, 0, 0);
            
            if (dueDate < today) {
                task.status = 'overdue';
                updated = true;
            }
        }
    });
    
    if (updated) {
        saveTasks();
    }
}

function saveTasks() {
    localStorage.setItem('tasks', JSON.stringify(tasks));
}

function saveTask(taskData) {
    if (editingTaskId) {
        const index = tasks.findIndex(t => t.id === editingTaskId);
        if (index !== -1) {
            tasks[index] = { ...tasks[index], ...taskData };
        }
        editingTaskId = null;
    } else {
        const newTask = {
            id: Date.now().toString(),
            ...taskData,
            createdAt: new Date().toISOString()
        };
        tasks.push(newTask);
    }
    saveTasks();
    checkOverdueTasks();
    renderTasks();
}

function deleteTask(taskId) {
    if (confirm('¿Estás seguro de que deseas eliminar esta tarea?')) {
        tasks = tasks.filter(t => t.id !== taskId);
        saveTasks();
        renderTasks();
    }
}

function completeTask(taskId) {
    const task = tasks.find(t => t.id === taskId);
    if (task) {
        task.status = 'completed';
        saveTasks();
        renderTasks();
    }
}

function editTask(taskId) {
    const task = tasks.find(t => t.id === taskId);
    if (!task) return;

    editingTaskId = taskId;
    modalTitle.textContent = 'Editar Tarea';

    document.getElementById('taskId').value = task.id;
    document.getElementById('taskTitle').value = task.title;
    document.getElementById('taskDescription').value = task.description;
    document.getElementById('taskSubject').value = task.subject;
    document.getElementById('taskDueDate').value = task.dueDate;
    document.getElementById('taskPriority').value = task.priority;
    document.getElementById('taskStatus').value = task.status;

    openModal();
}

function createTaskCard(task) {
    const card = document.createElement('div');
    card.className = 'task-card';
    card.setAttribute('data-id', task.id);

    const priorityClass = task.priority;
    const priorityText = task.priority === 'high' ? 'Alta' : task.priority === 'medium' ? 'Media' : 'Baja';

    const formattedDate = new Date(task.dueDate).toLocaleDateString('es-ES', { 
        day: '2-digit', 
        month: '2-digit', 
        year: 'numeric' 
    });

    const showCompleteBtn = task.status === 'in-progress';

    card.innerHTML = `
        <div class="task-header">
            <div class="task-badges">
                <span class="badge badge-priority ${priorityClass}">${priorityText}</span>
                <span class="badge badge-date">🕐 ${formattedDate}</span>
                <span class="badge badge-subject">${task.subject}</span>
            </div>
        </div>
        <h3 class="task-title">${task.title}</h3>
        <p class="task-description">${task.description}</p>
        <div class="task-footer">
            <div class="task-avatars">
                <div class="avatar" style="background: #FF6B6B;">A</div>
                <div class="avatar" style="background: #4ECDC4;">B</div>
                <div class="avatar" style="background: #FFD93D;">C</div>
            </div>
            <div class="task-actions">
                ${showCompleteBtn ? `<button class="action-btn btn-complete" onclick="completeTask('${task.id}')" title="Marcar como completada">✓</button>` : ''}
                <button class="action-btn btn-view" onclick="toggleDescription(this)" title="Ver más">👁</button>
                <button class="action-btn btn-edit" onclick="editTask('${task.id}')" title="Editar">✏️</button>
                <button class="action-btn btn-delete" onclick="deleteTask('${task.id}')" title="Eliminar">🗑️</button>
            </div>
        </div>
    `;

    return card;
}

function toggleDescription(button) {
    const card = button.closest('.task-card');
    const description = card.querySelector('.task-description');
    description.classList.toggle('expanded');
    button.textContent = description.classList.contains('expanded') ? '👁️' : '👁';
}

function renderTasks() {
    inProgressList.innerHTML = '';
    completedList.innerHTML = '';
    overdueList.innerHTML = '';

    let progressCounter = 0;
    let completedCounter = 0;
    let overdueCounter = 0;

    const searchTerm = searchInput.value.toLowerCase().trim();

    let filteredTasks = tasks.filter(task => {
        if (searchTerm === '') return true;
        return task.title.toLowerCase().includes(searchTerm) ||
               task.description.toLowerCase().includes(searchTerm) ||
               task.subject.toLowerCase().includes(searchTerm);
    });

    if (currentFilter.type === 'priority') {
        filteredTasks = filteredTasks.filter(task => task.priority === currentFilter.value);
    } else if (currentFilter.type === 'subject') {
        filteredTasks = filteredTasks.filter(task => task.subject === currentFilter.value);
    }

    if (currentSort === 'date-new') {
        filteredTasks.sort((a, b) => new Date(b.dueDate) - new Date(a.dueDate));
    } else if (currentSort === 'date-old') {
        filteredTasks.sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate));
    } else if (currentSort === 'priority-high') {
        const priorityOrder = { high: 3, medium: 2, low: 1 };
        filteredTasks.sort((a, b) => priorityOrder[b.priority] - priorityOrder[a.priority]);
    } else if (currentSort === 'priority-low') {
        const priorityOrder = { high: 3, medium: 2, low: 1 };
        filteredTasks.sort((a, b) => priorityOrder[a.priority] - priorityOrder[b.priority]);
    }

    filteredTasks.forEach(task => {
        const card = createTaskCard(task);

        if (task.status === 'in-progress') {
            inProgressList.appendChild(card);
            progressCounter++;
        } else if (task.status === 'completed') {
            completedList.appendChild(card);
            completedCounter++;
        } else if (task.status === 'overdue') {
            overdueList.appendChild(card);
            overdueCounter++;
        }
    });

    progressCount.textContent = progressCounter;
    completedCount.textContent = completedCounter;
    overdueCount.textContent = overdueCounter;

    if (filteredTasks.length === 0) {
        const emptyMessage = '<p style="color: #718096; text-align: center; padding: 20px;">No se encontraron tareas</p>';
        inProgressList.innerHTML = emptyMessage;
    }

    updateSubjectFilters();
}

function openModal() {
    taskModal.classList.add('active');
}

function closeModalFunc() {
    taskModal.classList.remove('active');
    taskForm.reset();
    editingTaskId = null;
    modalTitle.textContent = 'Nueva Tarea';
}

addTaskBtn.addEventListener('click', () => {
    editingTaskId = null;
    modalTitle.textContent = 'Nueva Tarea';
    taskForm.reset();
    openModal();
});

closeModal.addEventListener('click', closeModalFunc);
cancelBtn.addEventListener('click', closeModalFunc);

taskModal.addEventListener('click', (e) => {
    if (e.target === taskModal) {
        closeModalFunc();
    }
});

taskForm.addEventListener('submit', (e) => {
    e.preventDefault();

    const taskData = {
        title: document.getElementById('taskTitle').value,
        description: document.getElementById('taskDescription').value,
        subject: document.getElementById('taskSubject').value,
        dueDate: document.getElementById('taskDueDate').value,
        priority: document.getElementById('taskPriority').value,
        status: document.getElementById('taskStatus').value
    };

    saveTask(taskData);
    closeModalFunc();
});

searchInput.addEventListener('input', () => {
    renderTasks();
});

function updateSubjectFilters() {
    const subjects = [...new Set(tasks.map(task => task.subject))];
    subjectFilterList.innerHTML = '';
    
    subjects.forEach(subject => {
        const btn = document.createElement('button');
        btn.className = 'dropdown-item';
        btn.setAttribute('data-filter-type', 'subject');
        btn.setAttribute('data-filter-value', subject);
        btn.textContent = subject;
        btn.addEventListener('click', handleFilter);
        subjectFilterList.appendChild(btn);
    });
}

sortBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    sortMenu.classList.toggle('active');
    filterMenu.classList.remove('active');
});

filterBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    filterMenu.classList.toggle('active');
    sortMenu.classList.remove('active');
});

document.addEventListener('click', () => {
    sortMenu.classList.remove('active');
    filterMenu.classList.remove('active');
});

sortMenu.addEventListener('click', (e) => {
    e.stopPropagation();
});

filterMenu.addEventListener('click', (e) => {
    e.stopPropagation();
});

document.querySelectorAll('#sortMenu .dropdown-item').forEach(item => {
    item.addEventListener('click', () => {
        document.querySelectorAll('#sortMenu .dropdown-item').forEach(i => i.classList.remove('active'));
        item.classList.add('active');
        currentSort = item.getAttribute('data-sort');
        renderTasks();
        sortMenu.classList.remove('active');
    });
});

function handleFilter(e) {
    const filterType = e.target.getAttribute('data-filter-type');
    const filterValue = e.target.getAttribute('data-filter-value');
    
    document.querySelectorAll('#filterMenu .dropdown-item').forEach(i => i.classList.remove('active'));
    e.target.classList.add('active');
    
    if (filterType === 'all') {
        currentFilter = { type: 'all', value: null };
    } else {
        currentFilter = { type: filterType, value: filterValue };
    }
    
    renderTasks();
    filterMenu.classList.remove('active');
}

document.querySelectorAll('#filterMenu .dropdown-item').forEach(item => {
    item.addEventListener('click', handleFilter);
});

window.addEventListener('DOMContentLoaded', loadTasks);