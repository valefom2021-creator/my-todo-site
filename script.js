const taskForm = document.querySelector('.task-entry');
const taskInput = document.querySelector('#new-task');
const taskDate = document.querySelector('#task-date');
const taskPriority = document.querySelector('#task-priority');
const filterDate = document.querySelector('#filter-date');
const showAll = document.querySelector('#show-all');
const taskList = document.querySelector('.task-list');
const taskTemplate = document.querySelector('#task-template');
const emptyDay = document.querySelector('.empty-day');
const storageKey = 'my-todo-site.tasks';
const defaultPriority = 'medium';
const priorityLabels = {
  high: 'Высокий',
  medium: 'Средний',
  low: 'Низкий',
};
const tasks = new Map();
let nextTaskId = 1;

const dateFormatter = new Intl.DateTimeFormat('ru-RU', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
});

function saveTasks() {
  try {
    localStorage.setItem(storageKey, JSON.stringify(Array.from(tasks.values())));
  } catch (error) {
    console.warn('Не удалось сохранить задачи.', error);
  }
}

function loadTasks() {
  let savedTasks;
  try {
    savedTasks = JSON.parse(localStorage.getItem(storageKey));
  } catch (error) {
    console.warn('Не удалось загрузить задачи.', error);
    return;
  }

  if (!Array.isArray(savedTasks)) {
    return;
  }

  for (const task of savedTasks) {
    if (!Number.isSafeInteger(task?.id) || task.id < 1 ||
        typeof task.text !== 'string' || tasks.has(task.id)) {
      continue;
    }

    const date = typeof task.date === 'string' && !Number.isNaN(Date.parse(task.date))
      ? task.date
      : '';
    const priority = Object.hasOwn(priorityLabels, task.priority) ? task.priority : defaultPriority;
    const restoredTask = {
      id: task.id,
      text: task.text,
      date,
      completed: task.completed === true,
      priority,
    };
    tasks.set(restoredTask.id, restoredTask);
    nextTaskId = Math.max(nextTaskId, restoredTask.id + 1);
    appendTask(restoredTask);
  }
}

function updateVisibleTasks() {
  const selectedDate = filterDate.value;
  let visibleCount = 0;

  for (const item of taskList.children) {
    const task = tasks.get(Number(item.dataset.taskId));
    item.hidden = Boolean(selectedDate && task.date !== selectedDate);
    if (!item.hidden) {
      visibleCount += 1;
    }
  }

  const isEmptyDay = Boolean(selectedDate && visibleCount === 0);
  emptyDay.textContent = isEmptyDay
    ? `На ${dateFormatter.format(new Date(selectedDate))} задач нет.`
    : '';
  emptyDay.hidden = !isEmptyDay;
}

filterDate.addEventListener('change', updateVisibleTasks);
showAll.addEventListener('click', () => {
  filterDate.value = '';
  updateVisibleTasks();
});

function appendTask(task) {
  const item = taskTemplate.content.firstElementChild.cloneNode(true);
  const checkbox = item.querySelector('input');
  const title = item.querySelector('.task-title');
  const priority = item.querySelector('.task-priority');
  const date = item.querySelector('time');
  const deleteButton = item.querySelector('.delete-task');

  item.dataset.taskId = task.id;
  title.textContent = task.text;
  const priorityLabel = `Приоритет — ${priorityLabels[task.priority]}`;
  priority.dataset.priority = task.priority;
  priority.title = priorityLabel;
  priority.setAttribute('aria-label', priorityLabel);
  checkbox.checked = task.completed;
  deleteButton.setAttribute('aria-label', `Удалить задачу «${task.text}»`);

  if (task.date) {
    date.dateTime = task.date;
    date.textContent = dateFormatter.format(new Date(task.date));
    date.hidden = false;
  }

  checkbox.addEventListener('change', () => {
    task.completed = checkbox.checked;
    saveTasks();
  });
  deleteButton.addEventListener('click', () => {
    const visibleItems = Array.from(taskList.querySelectorAll('li:not([hidden])'));
    const index = visibleItems.indexOf(item);
    const nextItem = visibleItems[index + 1] ?? visibleItems[index - 1];
    tasks.delete(task.id);
    item.remove();
    saveTasks();
    updateVisibleTasks();
    (nextItem?.querySelector('.delete-task') ?? taskInput).focus();
  });

  taskList.append(item);
}

taskForm.addEventListener('submit', (event) => {
  event.preventDefault();

  const text = taskInput.value.trim();
  if (!text) {
    taskInput.focus();
    return;
  }

  const task = {
    id: nextTaskId,
    text,
    date: taskDate.value,
    completed: false,
    priority: taskPriority.value,
  };
  nextTaskId += 1;
  tasks.set(task.id, task);
  appendTask(task);
  saveTasks();

  if (filterDate.value && filterDate.value !== task.date) {
    filterDate.value = task.date;
  }
  updateVisibleTasks();

  taskInput.value = '';
  taskPriority.value = defaultPriority;
  taskInput.focus();
});

loadTasks();
updateVisibleTasks();
