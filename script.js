
document.addEventListener('DOMContentLoaded', () => {
    const habitForm = document.getElementById('habitForm');
    const habitInput = document.getElementById('habitInput');
    const habitList = document.getElementById('habitList');
    const historyList = document.getElementById('historyList');
    const currentDateEl = document.getElementById('currentDate');
    const progressBar = document.getElementById('progressBar');
    const searchInput = document.getElementById('searchInput');
    const emptyState = document.getElementById('habitEmptyState');
    const appMessage = document.getElementById('appMessage');

    const {
        filterHabits,
        getLocalDateKey
    } = window.HabitTrackerLogic;

    const STORAGE_KEY = 'habit_sys_data';
    const todayStr = getLocalDateKey();

    currentDateEl.textContent = new Date().toLocaleDateString(
        'ru-RU',
        { day: 'numeric', month: 'short' }
    );

    function showMessage(message, type = 'info') {
        appMessage.textContent = message;
        appMessage.dataset.type = type;
    }

    function createId() {
        if (window.crypto && typeof window.crypto.randomUUID === 'function') {
            return window.crypto.randomUUID();
        }

        return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
    }

    function createEmptyState() {
        return {
            lastDate: todayStr,
            habits: [],
            history: []
        };
    }

    function loadState() {
        try {
            const saved = JSON.parse(
                localStorage.getItem(STORAGE_KEY) || 'null'
            );

            if (!saved || typeof saved !== 'object') {
                return createEmptyState();
            }

            return {
                lastDate: typeof saved.lastDate === 'string'
                    ? saved.lastDate
                    : todayStr,

                habits: Array.isArray(saved.habits)
                    ? saved.habits
                        .filter(h => h && typeof h.name === 'string')
                        .map(h => ({
                            id: typeof h.id === 'string' ? h.id : createId(),
                            name: h.name.trim(),
                            done: Boolean(h.done)
                        }))
                        .filter(h => h.name.length > 0)
                    : [],

                history: Array.isArray(saved.history)
                    ? saved.history
                        .filter(day => day && typeof day.date === 'string')
                        .map(day => ({
                            date: day.date,
                            completedCount: Number(day.completedCount) || 0,
                            total: Number(day.total) || 0,
                            items: Array.isArray(day.items)
                                ? day.items.filter(item => typeof item === 'string')
                                : []
                        }))
                    : []
            };
        } catch (error) {
            showMessage(
                'Не удалось прочитать сохранённые данные. Будет создан новый список.',
                'error'
            );

            return createEmptyState();
        }
    }

    let state = loadState();

    function saveState(message = 'Изменения сохранены.') {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
            showMessage(message, 'success');
            return true;
        } catch (error) {
            showMessage(
                'Не удалось сохранить данные. Проверь доступ к localStorage.',
                'error'
            );
            return false;
        }
    }

    // Архивация при наступлении нового местного календарного дня.
    if (state.lastDate !== todayStr) {
        if (state.habits.length > 0) {
            const completed = state.habits
                .filter(h => h.done)
                .map(h => h.name);

            state.history.unshift({
                date: state.lastDate,
                completedCount: completed.length,
                total: state.habits.length,
                items: completed
            });
        }

        state.habits = [];
        state.lastDate = todayStr;
        saveState('Начался новый день. Список привычек обновлён.');
    }

    function createHabitElement(habit) {
        const li = document.createElement('li');
        li.className = `habit-item ${habit.done ? 'done' : ''}`;

        // Переключатель выполнения с поддержкой клавиатуры.
        const label = document.createElement('label');
        label.className = 'habit-toggle';

        const checkbox = document.createElement('input');
        checkbox.type = 'checkbox';
        checkbox.className = 'habit-checkbox';
        checkbox.checked = habit.done;
        checkbox.setAttribute(
            'aria-label',
            `Отметить привычку «${habit.name}» как выполненную`
        );

        const indicator = document.createElement('span');
        indicator.className = 'indicator';

        const name = document.createElement('span');
        name.className = 'habit-text';
        name.textContent = habit.name;

        checkbox.addEventListener('change', () => {
            habit.done = checkbox.checked;

            saveState(
                habit.done
                    ? 'Привычка отмечена выполненной.'
                    : 'Отметка о выполнении снята.'
            );

            updateUI();
        });

        label.append(checkbox, indicator, name);

        // Редактирование привычки.
        const editButton = document.createElement('button');
        editButton.type = 'button';
        editButton.className = 'edit-btn';
        editButton.textContent = 'ИЗМЕНИТЬ';
        editButton.setAttribute(
            'aria-label',
            `Изменить привычку «${habit.name}»`
        );

        editButton.addEventListener('click', () => {
            const newName = window.prompt(
                'Введите новое название привычки:',
                habit.name
            );

            if (newName === null) {
                return;
            }

            const cleanName = newName.trim();

            if (!cleanName) {
                showMessage(
                    'Название привычки не может быть пустым.',
                    'error'
                );
                return;
            }

            habit.name = cleanName;
            saveState('Название привычки изменено.');
            updateUI();
        });

        // Удаление с подтверждением.
        const deleteButton = document.createElement('button');
        deleteButton.type = 'button';
        deleteButton.className = 'delete-btn';
        deleteButton.textContent = '✕';
        deleteButton.setAttribute(
            'aria-label',
            `Удалить привычку «${habit.name}»`
        );

        deleteButton.addEventListener('click', () => {
            const confirmed = window.confirm(
                `Удалить привычку «${habit.name}»?`
            );

            if (!confirmed) {
                return;
            }

            state.habits = state.habits.filter(
                item => item.id !== habit.id
            );

            saveState('Привычка удалена.');
            updateUI();
        });

        li.append(label, editButton, deleteButton);

        return li;
    }

    function updateProgress() {
        const total = state.habits.length;
        const done = state.habits.filter(h => h.done).length;

        const percent = total === 0
            ? 0
            : Math.round((done / total) * 100);

        progressBar.style.width = `${percent}%`;
        progressBar.setAttribute('aria-valuenow', String(percent));
    }

    function updateEmptyState(filtered) {
        if (state.habits.length === 0) {
            emptyState.textContent =
                'Пока нет привычек. Добавь свою первую привычку выше.';
            emptyState.hidden = false;
            return;
        }

        if (filtered.length === 0) {
            emptyState.textContent =
                'Ничего не найдено. Попробуй изменить поисковый запрос.';
            emptyState.hidden = false;
            return;
        }

        emptyState.textContent = '';
        emptyState.hidden = true;
    }

    function renderHistory() {
        historyList.textContent = '';

        if (state.history.length === 0) {
            const empty = document.createElement('div');
            empty.className = 'history-text';
            empty.textContent =
                'Архив пуст. Здесь будут появляться отчёты за предыдущие дни.';

            historyList.appendChild(empty);
            return;
        }

        state.history.forEach(day => {
            const item = document.createElement('div');
            item.className = 'history-item';

            const date = document.createElement('div');
            date.className = 'history-date';
            date.textContent =
                `${day.date} — Выполнено ${day.completedCount} из ${day.total}`;

            const details = document.createElement('div');
            details.className = 'history-text';
            details.textContent = day.items.length
                ? day.items.join(', ')
                : 'Нет выполненных задач';

            item.append(date, details);
            historyList.appendChild(item);
        });
    }

    function updateUI() {
        habitList.textContent = '';

        const filtered = filterHabits(
            state.habits,
            searchInput.value
        );

        const sorted = [...filtered].sort(
            (a, b) => Number(a.done) - Number(b.done)
        );

        sorted.forEach(habit => {
            habitList.appendChild(createHabitElement(habit));
        });

        updateEmptyState(filtered);
        updateProgress();
        renderHistory();
    }

    habitForm.addEventListener('submit', event => {
        event.preventDefault();

        const name = habitInput.value.trim();

        if (!name) {
            showMessage(
                'Введи название привычки перед добавлением.',
                'error'
            );
            habitInput.focus();
            return;
        }

        state.habits.push({
            id: createId(),
            name,
            done: false
        });

        habitInput.value = '';
        searchInput.value = '';

        saveState('Новая привычка добавлена.');
        updateUI();
        habitInput.focus();
    });

    searchInput.addEventListener('input', updateUI);

    updateUI();
});
