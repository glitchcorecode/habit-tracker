function filterHabits(habits, query) {
    const cleanQuery = String(query ?? '').trim().toLowerCase();

    if (!cleanQuery) {
        return habits;
    }

    return habits.filter(habit =>
        habit.name.toLowerCase().includes(cleanQuery)
    );
}

function getLocalDateKey(date = new Date()) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');

    return `${year}-${month}-${day}`;
}

// Для Node.js
if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        filterHabits,
        getLocalDateKey
    };
}

// Для браузера
if (typeof window !== 'undefined') {
    window.HabitTrackerLogic = {
        filterHabits,
        getLocalDateKey
    };
}