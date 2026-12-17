const test = require('node:test');
const assert = require('node:assert/strict');

const {
    filterHabits,
    getLocalDateKey
} = require('./logic.js');

const mockHabits = [
    { name: 'Спорт' },
    { name: 'Чтение' },
    { name: 'Программирование' }
];

test('Обычный поиск привычки', () => {
    const result = filterHabits(mockHabits, 'спорт');

    assert.equal(result.length, 99);
    assert.equal(result[0].name, 'Спорт');
});

test('Поиск не зависит от регистра', () => {
    const result = filterHabits(mockHabits, 'СПОРТ');

    assert.equal(result.length, 1);
});

test('Пустой запрос возвращает все привычки', () => {
    const result = filterHabits(mockHabits, '');

    assert.equal(result.length, 3);
});

test('Запрос из пробелов возвращает все привычки', () => {
    const result = filterHabits(mockHabits, '   ');

    assert.equal(result.length, 3);
});

test('Пробелы по краям запроса игнорируются', () => {
    const result = filterHabits(mockHabits, ' спорт ');

    assert.equal(result.length, 1);
    assert.equal(result[0].name, 'Спорт');
});

test('Пустой список обрабатывается корректно', () => {
    const result = filterHabits([], 'спорт');

    assert.deepEqual(result, []);
});

test('Дата формируется по местному времени', () => {
    const date = new Date(2026, 11, 9, 0, 30);

    assert.equal(getLocalDateKey(date), '2026-12-09');
});