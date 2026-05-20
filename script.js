// script.js - Logique de l'application de gestion de tâches

// 1. Initialisation des variables
let tasks = [];
let lists = [];
let currentListId = null;

// Éléments du DOM (notre interface HTML)
const taskForm = document.getElementById('task-form');
const pendingTasksList = document.getElementById('pending-tasks');
const completedTasksList = document.getElementById('completed-tasks');
const dependencySelect = document.getElementById('task-dependency');
const pendingCount = document.getElementById('pending-count');
const completedCount = document.getElementById('completed-count');
const tabsContainer = document.getElementById('tabs-container');

// 2. Chargement des données au démarrage
function init() {
    const storedLists = localStorage.getItem('weddingLists');
    const storedCurrentListId = localStorage.getItem('weddingCurrentListId');
    const storedTasks = localStorage.getItem('weddingTasks');
    
    // Charger les listes
    if (storedLists) {
        lists = JSON.parse(storedLists);
    } else {
        lists = [
            { id: 1, name: "Général" }
        ];
    }
    
    // Charger l'ID de la liste active
    if (storedCurrentListId) {
        currentListId = parseInt(storedCurrentListId);
    } else {
        currentListId = lists[0].id;
    }

    // Charger les tâches
    if (storedTasks) {
        tasks = JSON.parse(storedTasks);
        
        // Migration : assigner un listId par défaut aux tâches orphelines
        let migrated = false;
        tasks.forEach(t => {
            if (!t.hasOwnProperty('listId')) {
                t.listId = lists[0].id;
                migrated = true;
            }
        });
        if (migrated) {
            saveTasks();
        }
    } else {
        // Tâches d'exemple pour commencer si c'est vide
        tasks = [
            { id: 1, listId: 1, title: "Définir la date du mariage", priority: "high", deadline: "", completed: true, dependsOn: "" },
            { id: 2, listId: 1, title: "Réserver le lieu", priority: "high", deadline: "", completed: false, dependsOn: 1 },
            { id: 3, listId: 1, title: "Choisir le traiteur", priority: "normal", deadline: "", completed: false, dependsOn: 2 }
        ];
        saveTasks();
    }
    
    renderTabs();
    renderTasks();
}

// 3. Sauvegarder les données
function saveTasks() {
    localStorage.setItem('weddingTasks', JSON.stringify(tasks));
    localStorage.setItem('weddingLists', JSON.stringify(lists));
    localStorage.setItem('weddingCurrentListId', currentListId.toString());
}

// Render Tabs
function renderTabs() {
    tabsContainer.innerHTML = '';
    
    lists.forEach(list => {
        const tabEl = document.createElement('div');
        tabEl.className = `tab ${list.id === currentListId ? 'active' : ''}`;
        
        const nameSpan = document.createElement('span');
        nameSpan.className = 'tab-name';
        nameSpan.textContent = list.name;
        tabEl.appendChild(nameSpan);
        
        tabEl.addEventListener('click', (e) => {
            if (e.target.classList.contains('tab-close-btn') || e.target.classList.contains('tab-rename-btn')) {
                return;
            }
            currentListId = list.id;
            saveTasks();
            renderTabs();
            renderTasks();
        });
        
        const renameBtn = document.createElement('button');
        renameBtn.className = 'tab-rename-btn';
        renameBtn.innerHTML = '✏️';
        renameBtn.title = 'Renommer';
        renameBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            const newName = prompt("Nouveau nom de la liste :", list.name);
            if (newName && newName.trim()) {
                list.name = newName.trim();
                saveTasks();
                renderTabs();
                renderTasks();
            }
        });
        tabEl.appendChild(renameBtn);
        
        if (lists.length > 1) {
            const closeBtn = document.createElement('button');
            closeBtn.className = 'tab-close-btn';
            closeBtn.innerHTML = '×';
            closeBtn.title = 'Supprimer';
            closeBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                const listTasksCount = tasks.filter(t => t.listId === list.id).length;
                let confirmMsg = `Supprimer la liste "${list.name}" ?`;
                if (listTasksCount > 0) {
                    confirmMsg += ` Elle contient ${listTasksCount} tâche(s) qui seront également perdues.`;
                }
                
                if (confirm(confirmMsg)) {
                    // Supprimer tâches de cette liste
                    tasks = tasks.filter(t => t.listId !== list.id);
                    // Supprimer la liste
                    lists = lists.filter(l => l.id !== list.id);
                    
                    if (currentListId === list.id) {
                        currentListId = lists[0].id;
                    }
                    
                    saveTasks();
                    renderTabs();
                    renderTasks();
                }
            });
            tabEl.appendChild(closeBtn);
        }
        
        tabsContainer.appendChild(tabEl);
    });
    
    const addListBtn = document.createElement('button');
    addListBtn.className = 'btn-add-list';
    addListBtn.innerHTML = '+ Nouvelle liste';
    addListBtn.addEventListener('click', () => {
        const name = prompt("Nom de la nouvelle liste :");
        if (name && name.trim()) {
            const newListId = Date.now();
            lists.push({
                id: newListId,
                name: name.trim()
            });
            currentListId = newListId;
            saveTasks();
            renderTabs();
            renderTasks();
        }
    });
    tabsContainer.appendChild(addListBtn);
}

// 4. Mettre à jour l'affichage
function renderTasks() {
    pendingTasksList.innerHTML = '';
    completedTasksList.innerHTML = '';
    dependencySelect.innerHTML = '<option value="">Aucune dépendance</option>';
    
    let pCount = 0;
    let cCount = 0;

    const currentTasks = tasks.filter(task => task.listId === currentListId);

    currentTasks.forEach(task => {
        // On ne propose en dépendance que les tâches de la liste courante non complétées
        if (!task.completed) {
            const option = document.createElement('option');
            option.value = task.id;
            option.textContent = task.title;
            dependencySelect.appendChild(option);
        }

        const taskEl = createTaskElement(task);

        if (task.completed) {
            completedTasksList.appendChild(taskEl);
            cCount++;
        } else {
            pendingTasksList.appendChild(taskEl);
            pCount++;
        }
    });

    pendingCount.textContent = pCount;
    completedCount.textContent = cCount;
    
    saveTasks();
}

// 5. Créer l'élément HTML pour une tâche
function createTaskElement(task) {
    const li = document.createElement('li');
    li.className = `task-item ${task.priority === 'high' ? 'priority-high' : ''} ${task.completed ? 'completed' : ''}`;
    
    // Vérifier les dépendances
    let isLocked = false;
    let dependencyName = "";
    if (task.dependsOn && !task.completed) {
        // Trouver la tâche dont on dépend
        const depTask = tasks.find(t => t.id == task.dependsOn);
        if (depTask && !depTask.completed) {
            isLocked = true;
            li.classList.add('locked');
            dependencyName = depTask.title;
        }
    }

    // Formatage de la date (si présente)
    let dateStr = "";
    if (task.deadline) {
        const dateObj = new Date(task.deadline);
        dateStr = dateObj.toLocaleDateString('fr-FR');
    }

    // Construire le contenu HTML de la tâche
    li.innerHTML = `
        <input type="checkbox" class="task-checkbox" ${task.completed ? 'checked' : ''} ${isLocked ? 'disabled' : ''}>
        <div class="task-content">
            <div class="task-title">
                ${task.title}
                ${task.priority === 'high' && !task.completed ? '<span class="task-badge badge-high">Pivoine (Urgent)</span>' : ''}
            </div>
            <div class="task-meta">
                ${dateStr ? `<span class="task-badge badge-deadline">📅 ${dateStr}</span>` : ''}
                ${isLocked ? `<span class="task-badge badge-dependency">🔒 Bloqué par : ${dependencyName}</span>` : ''}
            </div>
        </div>
        <button class="btn-delete" title="Supprimer la tâche">🗑️</button>
    `;

    // Ajouter les événements (clics)
    const checkbox = li.querySelector('.task-checkbox');
    checkbox.addEventListener('change', () => toggleTask(task.id));

    const deleteBtn = li.querySelector('.btn-delete');
    deleteBtn.addEventListener('click', () => deleteTask(task.id));

    return li;
}

// 6. Ajouter une nouvelle tâche
taskForm.addEventListener('submit', function(e) {
    e.preventDefault(); // Empêche la page de se recharger

    const titleInput = document.getElementById('task-title').value;
    const priorityInput = document.getElementById('task-priority').value;
    const deadlineInput = document.getElementById('task-deadline').value;
    const dependencyInput = document.getElementById('task-dependency').value;

    if (!titleInput.trim()) return; // Si le titre est vide

    const newTask = {
        id: Date.now(), // Génère un ID unique basé sur le temps
        listId: currentListId, // Assigne à la liste active
        title: titleInput,
        completed: false,
        priority: priorityInput,
        deadline: deadlineInput,
        dependsOn: dependencyInput ? parseInt(dependencyInput) : ""
    };

    tasks.push(newTask);
    
    // Réinitialiser le formulaire
    taskForm.reset();
    
    renderTasks();
});

// 7. Basculer l'état (terminé / en cours)
function toggleTask(id) {
    const taskIndex = tasks.findIndex(t => t.id === id);
    if (taskIndex > -1) {
        tasks[taskIndex].completed = !tasks[taskIndex].completed;
        
        // Si on dévalide une tâche, toutes les tâches qui en dépendent 
        // doivent être dévalidées aussi (optionnel, mais logique)
        if (!tasks[taskIndex].completed) {
             tasks.forEach(t => {
                 if (t.dependsOn == id) {
                     t.completed = false; // Force la dévalidation
                 }
             });
        }
        
        renderTasks();
    }
}

// 8. Supprimer une tâche
function deleteTask(id) {
    // Vérifier si d'autres tâches dépendent de celle-ci
    const isDependency = tasks.some(t => t.dependsOn == id);
    if (isDependency) {
        alert("Impossible de supprimer cette tâche car d'autres tâches en dépendent !");
        return;
    }

    if (confirm("Voulez-vous vraiment supprimer cette tâche ?")) {
        tasks = tasks.filter(t => t.id !== id);
        renderTasks();
    }
}

// Lancer l'application
init();
