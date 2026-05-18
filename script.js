// script.js - Logique de l'application de gestion de tâches

// 1. Initialisation des variables
let tasks = [];

// Éléments du DOM (notre interface HTML)
const taskForm = document.getElementById('task-form');
const pendingTasksList = document.getElementById('pending-tasks');
const completedTasksList = document.getElementById('completed-tasks');
const dependencySelect = document.getElementById('task-dependency');
const pendingCount = document.getElementById('pending-count');
const completedCount = document.getElementById('completed-count');

// 2. Chargement des données au démarrage
function init() {
    // Essayer de récupérer les tâches depuis le LocalStorage (mémoire du navigateur)
    const storedTasks = localStorage.getItem('weddingTasks');
    if (storedTasks) {
        tasks = JSON.parse(storedTasks);
    } else {
        // Tâches d'exemple pour commencer si c'est vide
        tasks = [
            { id: 1, title: "Définir la date du mariage", priority: "high", deadline: "", completed: true, dependsOn: "" },
            { id: 2, title: "Réserver le lieu", priority: "high", deadline: "", completed: false, dependsOn: 1 },
            { id: 3, title: "Choisir le traiteur", priority: "normal", deadline: "", completed: false, dependsOn: 2 }
        ];
    }
    
    renderTasks();
}

// 3. Sauvegarder les données
function saveTasks() {
    localStorage.setItem('weddingTasks', JSON.stringify(tasks));
}

// 4. Mettre à jour l'affichage
function renderTasks() {
    // Vider les listes actuelles
    pendingTasksList.innerHTML = '';
    completedTasksList.innerHTML = '';
    
    // Vider et remplir le sélecteur de dépendances
    dependencySelect.innerHTML = '<option value="">Aucune dépendance</option>';
    
    let pCount = 0;
    let cCount = 0;

    tasks.forEach(task => {
        // Ajouter la tâche au menu déroulant des dépendances
        // (on ne peut dépendre que d'une tâche non terminée pour la logique de base)
        const option = document.createElement('option');
        option.value = task.id;
        option.textContent = task.title;
        dependencySelect.appendChild(option);

        // Créer l'élément HTML de la tâche
        const taskEl = createTaskElement(task);

        if (task.completed) {
            completedTasksList.appendChild(taskEl);
            cCount++;
        } else {
            pendingTasksList.appendChild(taskEl);
            pCount++;
        }
    });

    // Mettre à jour les compteurs
    pendingCount.textContent = pCount;
    completedCount.textContent = cCount;
    
    // Sauvegarder après chaque modification d'affichage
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
