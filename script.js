// ============================
// CaloriQ — Smart Calorie Tracker
// Pure JavaScript with localStorage
// ============================

(function () {
    'use strict';

    // ============================
    // State & Constants
    // ============================
    const STORAGE_KEYS = {
        ENTRIES: 'caloriq_entries',
        SETTINGS: 'caloriq_settings',
    };

    const DEFAULT_SETTINGS = {
        calorieGoal: 2000,
        userName: '',
    };

    let currentDate = getTodayString();
    let settings = loadSettings();

    // ============================
    // Utility Functions
    // ============================
    function getTodayString() {
        return formatDateKey(new Date());
    }

    function formatDateKey(date) {
        const y = date.getFullYear();
        const m = String(date.getMonth() + 1).padStart(2, '0');
        const d = String(date.getDate()).padStart(2, '0');
        return `${y}-${m}-${d}`;
    }

    function parseDate(dateStr) {
        const [y, m, d] = dateStr.split('-').map(Number);
        return new Date(y, m - 1, d);
    }

    function formatDisplayDate(dateStr) {
        const today = getTodayString();
        const yesterday = (() => {
            const d = new Date();
            d.setDate(d.getDate() - 1);
            return formatDateKey(d);
        })();
        const tomorrow = (() => {
            const d = new Date();
            d.setDate(d.getDate() + 1);
            return formatDateKey(d);
        })();

        if (dateStr === today) return 'Today';
        if (dateStr === yesterday) return 'Yesterday';
        if (dateStr === tomorrow) return 'Tomorrow';

        const date = parseDate(dateStr);
        const options = { weekday: 'short', month: 'short', day: 'numeric' };
        return date.toLocaleDateString('en-US', options);
    }

    function generateId() {
        return Date.now().toString(36) + Math.random().toString(36).substr(2, 5);
    }

    // ============================
    // LocalStorage Operations
    // ============================
    function loadSettings() {
        try {
            const saved = localStorage.getItem(STORAGE_KEYS.SETTINGS);
            return saved ? { ...DEFAULT_SETTINGS, ...JSON.parse(saved) } : { ...DEFAULT_SETTINGS };
        } catch {
            return { ...DEFAULT_SETTINGS };
        }
    }

    function saveSettings() {
        localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(settings));
    }

    function loadAllEntries() {
        try {
            const saved = localStorage.getItem(STORAGE_KEYS.ENTRIES);
            return saved ? JSON.parse(saved) : {};
        } catch {
            return {};
        }
    }

    function saveAllEntries(entries) {
        localStorage.setItem(STORAGE_KEYS.ENTRIES, JSON.stringify(entries));
    }

    function getEntriesForDate(dateStr) {
        const all = loadAllEntries();
        return all[dateStr] || [];
    }

    function addEntry(dateStr, entry) {
        const all = loadAllEntries();
        if (!all[dateStr]) all[dateStr] = [];
        all[dateStr].push(entry);
        saveAllEntries(all);
    }

    function removeEntry(dateStr, entryId) {
        const all = loadAllEntries();
        if (all[dateStr]) {
            all[dateStr] = all[dateStr].filter(e => e.id !== entryId);
            if (all[dateStr].length === 0) delete all[dateStr];
            saveAllEntries(all);
        }
    }

    function clearAllData() {
        localStorage.removeItem(STORAGE_KEYS.ENTRIES);
        localStorage.removeItem(STORAGE_KEYS.SETTINGS);
        settings = { ...DEFAULT_SETTINGS };
    }

    // ============================
    // DOM References
    // ============================
    const DOM = {
        // Header
        dateDisplay: document.getElementById('date-display'),
        prevDayBtn: document.getElementById('prev-day-btn'),
        nextDayBtn: document.getElementById('next-day-btn'),
        settingsBtn: document.getElementById('settings-btn'),

        // Progress
        progressRingFill: document.getElementById('progress-ring-fill'),
        caloriesConsumed: document.getElementById('calories-consumed'),
        caloriesGoalDisplay: document.getElementById('calories-goal-display'),
        remainingValue: document.getElementById('remaining-value'),
        burnedValue: document.getElementById('burned-value'),
        entriesValue: document.getElementById('entries-value'),

        // Quick Add
        addEntryBtn: document.getElementById('add-entry-btn'),
        addExerciseBtn: document.getElementById('add-exercise-btn'),

        // Meal entries containers
        breakfastEntries: document.getElementById('breakfast-entries'),
        lunchEntries: document.getElementById('lunch-entries'),
        dinnerEntries: document.getElementById('dinner-entries'),
        snacksEntries: document.getElementById('snacks-entries'),
        exerciseEntries: document.getElementById('exercise-entries'),

        // Meal calorie labels
        breakfastCalories: document.getElementById('breakfast-calories'),
        lunchCalories: document.getElementById('lunch-calories'),
        dinnerCalories: document.getElementById('dinner-calories'),
        snacksCalories: document.getElementById('snacks-calories'),
        exerciseCalories: document.getElementById('exercise-calories'),

        // Weekly
        weeklyChart: document.getElementById('weekly-chart'),

        // Food Modal
        foodModalOverlay: document.getElementById('food-modal-overlay'),
        foodModalClose: document.getElementById('food-modal-close'),
        foodForm: document.getElementById('food-form'),
        foodName: document.getElementById('food-name'),
        foodCalories: document.getElementById('food-calories'),
        foodServing: document.getElementById('food-serving'),
        foodProtein: document.getElementById('food-protein'),
        foodCarbs: document.getElementById('food-carbs'),
        foodFat: document.getElementById('food-fat'),
        mealTypeSelector: document.getElementById('meal-type-selector'),

        // Exercise Modal
        exerciseModalOverlay: document.getElementById('exercise-modal-overlay'),
        exerciseModalClose: document.getElementById('exercise-modal-close'),
        exerciseForm: document.getElementById('exercise-form'),
        exerciseName: document.getElementById('exercise-name'),
        exerciseCaloriesInput: document.getElementById('exercise-calories'),
        exerciseDuration: document.getElementById('exercise-duration'),

        // Settings Modal
        settingsModalOverlay: document.getElementById('settings-modal-overlay'),
        settingsModalClose: document.getElementById('settings-modal-close'),
        settingsForm: document.getElementById('settings-form'),
        calorieGoalInput: document.getElementById('calorie-goal'),
        userNameInput: document.getElementById('user-name'),
        clearDataBtn: document.getElementById('clear-data-btn'),

        // Toast
        toast: document.getElementById('toast'),
        toastIcon: document.getElementById('toast-icon'),
        toastMessage: document.getElementById('toast-message'),
    };

    // ============================
    // Progress Ring
    // ============================
    const RING_CIRCUMFERENCE = 2 * Math.PI * 95; // r=95

    function updateProgressRing(consumed, goal) {
        const pct = Math.min(consumed / goal, 1);
        const offset = RING_CIRCUMFERENCE - (pct * RING_CIRCUMFERENCE);
        DOM.progressRingFill.style.strokeDasharray = RING_CIRCUMFERENCE;
        DOM.progressRingFill.style.strokeDashoffset = offset;
    }

    // ============================
    // Animated Counter
    // ============================
    function animateCounter(element, targetValue, duration = 600) {
        const start = parseInt(element.textContent) || 0;
        const diff = targetValue - start;
        if (diff === 0) return;

        const startTime = performance.now();
        function step(now) {
            const elapsed = now - startTime;
            const progress = Math.min(elapsed / duration, 1);
            // Ease out cubic
            const eased = 1 - Math.pow(1 - progress, 3);
            element.textContent = Math.round(start + diff * eased);
            if (progress < 1) requestAnimationFrame(step);
        }
        requestAnimationFrame(step);
    }

    // ============================
    // Render UI
    // ============================
    function renderAll() {
        renderDateDisplay();
        renderProgress();
        renderMeals();
        renderWeeklyChart();
    }

    function renderDateDisplay() {
        DOM.dateDisplay.textContent = formatDisplayDate(currentDate);
    }

    function renderProgress() {
        const entries = getEntriesForDate(currentDate);
        const foodEntries = entries.filter(e => e.type !== 'exercise');
        const exerciseEntries = entries.filter(e => e.type === 'exercise');

        const consumed = foodEntries.reduce((sum, e) => sum + (e.calories || 0), 0);
        const burned = exerciseEntries.reduce((sum, e) => sum + (e.calories || 0), 0);
        const remaining = Math.max(0, settings.calorieGoal - consumed + burned);

        animateCounter(DOM.caloriesConsumed, consumed);
        DOM.caloriesGoalDisplay.textContent = settings.calorieGoal;
        animateCounter(DOM.remainingValue, remaining);
        animateCounter(DOM.burnedValue, burned);
        animateCounter(DOM.entriesValue, entries.length);

        updateProgressRing(consumed, settings.calorieGoal);
    }

    function renderMeals() {
        const entries = getEntriesForDate(currentDate);
        const meals = {
            breakfast: entries.filter(e => e.meal === 'breakfast'),
            lunch: entries.filter(e => e.meal === 'lunch'),
            dinner: entries.filter(e => e.meal === 'dinner'),
            snacks: entries.filter(e => e.meal === 'snacks'),
            exercise: entries.filter(e => e.type === 'exercise'),
        };

        renderMealGroup(DOM.breakfastEntries, DOM.breakfastCalories, meals.breakfast);
        renderMealGroup(DOM.lunchEntries, DOM.lunchCalories, meals.lunch);
        renderMealGroup(DOM.dinnerEntries, DOM.dinnerCalories, meals.dinner);
        renderMealGroup(DOM.snacksEntries, DOM.snacksCalories, meals.snacks);
        renderMealGroup(DOM.exerciseEntries, DOM.exerciseCalories, meals.exercise, true);
    }

    function renderMealGroup(container, calorieLabel, entries, isExercise = false) {
        const total = entries.reduce((sum, e) => sum + (e.calories || 0), 0);
        calorieLabel.textContent = `${total} kcal`;

        if (entries.length === 0) {
            container.innerHTML = `
                <div class="empty-meal">
                    <span>${isExercise ? 'No exercises logged' : 'No entries yet'}</span>
                </div>
            `;
            return;
        }

        container.innerHTML = entries.map(entry => {
            const macroTags = [];
            if (entry.protein) macroTags.push(`<span class="entry-macro-tag protein">P: ${entry.protein}g</span>`);
            if (entry.carbs) macroTags.push(`<span class="entry-macro-tag carbs">C: ${entry.carbs}g</span>`);
            if (entry.fat) macroTags.push(`<span class="entry-macro-tag fat">F: ${entry.fat}g</span>`);

            const metaParts = [];
            if (entry.serving) metaParts.push(entry.serving);
            if (entry.duration) metaParts.push(`${entry.duration} min`);

            return `
                <div class="entry-item ${isExercise ? 'exercise-entry' : ''}" data-id="${entry.id}">
                    <div class="entry-info">
                        <span class="entry-name">${escapeHtml(entry.name)}</span>
                        <div class="entry-meta">
                            ${metaParts.length ? `<span>${escapeHtml(metaParts.join(' · '))}</span>` : ''}
                            ${macroTags.join('')}
                        </div>
                    </div>
                    <div class="entry-right">
                        <span class="entry-calories">${entry.calories} kcal</span>
                        <button class="entry-delete-btn" data-entry-id="${entry.id}" aria-label="Delete entry">
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>
                        </button>
                    </div>
                </div>
            `;
        }).join('');
    }

    function escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    // ============================
    // Weekly Chart
    // ============================
    function renderWeeklyChart() {
        const today = new Date();
        const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
        const todayStr = getTodayString();

        // Get last 7 days
        const days = [];
        for (let i = 6; i >= 0; i--) {
            const d = new Date(today);
            d.setDate(d.getDate() - i);
            days.push({
                date: formatDateKey(d),
                label: dayNames[d.getDay()],
            });
        }

        // Get max calories for scaling
        let maxCal = settings.calorieGoal;
        days.forEach(day => {
            const entries = getEntriesForDate(day.date);
            const consumed = entries.filter(e => e.type !== 'exercise').reduce((s, e) => s + (e.calories || 0), 0);
            if (consumed > maxCal) maxCal = consumed;
        });

        DOM.weeklyChart.innerHTML = days.map(day => {
            const entries = getEntriesForDate(day.date);
            const consumed = entries.filter(e => e.type !== 'exercise').reduce((s, e) => s + (e.calories || 0), 0);
            const heightPct = maxCal > 0 ? (consumed / maxCal) * 100 : 0;
            const isToday = day.date === todayStr;
            const isOverGoal = consumed > settings.calorieGoal;

            return `
                <div class="chart-day">
                    <div class="chart-bar-container">
                        <div class="chart-bar ${isToday ? 'today' : ''} ${isOverGoal ? 'over-goal' : ''}"
                             style="height: ${Math.max(heightPct, 3)}%">
                            <span class="chart-bar-tooltip">${consumed} kcal</span>
                        </div>
                    </div>
                    <span class="chart-label ${isToday ? 'today-label' : ''}">${day.label}</span>
                </div>
            `;
        }).join('');
    }

    // ============================
    // Modal Helpers
    // ============================
    function openModal(overlay) {
        overlay.classList.add('active');
        document.body.style.overflow = 'hidden';
        // Focus first input
        setTimeout(() => {
            const firstInput = overlay.querySelector('input');
            if (firstInput) firstInput.focus();
        }, 300);
    }

    function closeModal(overlay) {
        overlay.classList.remove('active');
        document.body.style.overflow = '';
    }

    function getSelectedMealType() {
        const active = DOM.mealTypeSelector.querySelector('.meal-type-btn.active');
        return active ? active.dataset.meal : 'breakfast';
    }

    // ============================
    // Toast
    // ============================
    let toastTimeout = null;

    function showToast(message, type = 'success') {
        DOM.toastMessage.textContent = message;
        DOM.toastIcon.textContent = type === 'success' ? '✓' : type === 'error' ? '✕' : 'ℹ';
        DOM.toastIcon.style.background = type === 'success'
            ? 'linear-gradient(135deg, #06D6A0, #4CC9F0)'
            : type === 'error'
                ? 'linear-gradient(135deg, #EF476F, #F72585)'
                : 'linear-gradient(135deg, #7B2FF7, #4CC9F0)';

        if (toastTimeout) clearTimeout(toastTimeout);

        DOM.toast.classList.add('show');
        toastTimeout = setTimeout(() => {
            DOM.toast.classList.remove('show');
        }, 2500);
    }

    // ============================
    // Event Handlers
    // ============================

    // Date Navigation
    DOM.prevDayBtn.addEventListener('click', () => {
        const d = parseDate(currentDate);
        d.setDate(d.getDate() - 1);
        currentDate = formatDateKey(d);
        renderAll();
    });

    DOM.nextDayBtn.addEventListener('click', () => {
        const d = parseDate(currentDate);
        d.setDate(d.getDate() + 1);
        currentDate = formatDateKey(d);
        renderAll();
    });

    DOM.dateDisplay.addEventListener('click', () => {
        currentDate = getTodayString();
        renderAll();
    });

    // Open Modals
    DOM.addEntryBtn.addEventListener('click', () => openModal(DOM.foodModalOverlay));
    DOM.addExerciseBtn.addEventListener('click', () => openModal(DOM.exerciseModalOverlay));
    DOM.settingsBtn.addEventListener('click', () => {
        DOM.calorieGoalInput.value = settings.calorieGoal;
        DOM.userNameInput.value = settings.userName;
        openModal(DOM.settingsModalOverlay);
    });

    // Close Modals
    DOM.foodModalClose.addEventListener('click', () => closeModal(DOM.foodModalOverlay));
    DOM.exerciseModalClose.addEventListener('click', () => closeModal(DOM.exerciseModalOverlay));
    DOM.settingsModalClose.addEventListener('click', () => closeModal(DOM.settingsModalOverlay));

    // Close on overlay click
    [DOM.foodModalOverlay, DOM.exerciseModalOverlay, DOM.settingsModalOverlay].forEach(overlay => {
        overlay.addEventListener('click', (e) => {
            if (e.target === overlay) closeModal(overlay);
        });
    });

    // Close on Escape
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            [DOM.foodModalOverlay, DOM.exerciseModalOverlay, DOM.settingsModalOverlay].forEach(closeModal);
        }
    });

    // Meal Type Selector
    DOM.mealTypeSelector.addEventListener('click', (e) => {
        const btn = e.target.closest('.meal-type-btn');
        if (!btn) return;
        DOM.mealTypeSelector.querySelectorAll('.meal-type-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
    });

    // Food Form Submit
    DOM.foodForm.addEventListener('submit', (e) => {
        e.preventDefault();

        const name = DOM.foodName.value.trim();
        const calories = parseInt(DOM.foodCalories.value) || 0;
        const serving = DOM.foodServing.value.trim();
        const protein = parseFloat(DOM.foodProtein.value) || 0;
        const carbs = parseFloat(DOM.foodCarbs.value) || 0;
        const fat = parseFloat(DOM.foodFat.value) || 0;
        const meal = getSelectedMealType();

        if (!name || calories <= 0) {
            showToast('Please enter a valid name and calories', 'error');
            return;
        }

        const entry = {
            id: generateId(),
            type: 'food',
            name,
            calories,
            serving: serving || null,
            protein: protein || null,
            carbs: carbs || null,
            fat: fat || null,
            meal,
            timestamp: Date.now(),
        };

        addEntry(currentDate, entry);
        closeModal(DOM.foodModalOverlay);
        DOM.foodForm.reset();
        // Reset meal type to breakfast
        DOM.mealTypeSelector.querySelectorAll('.meal-type-btn').forEach(b => b.classList.remove('active'));
        DOM.mealTypeSelector.querySelector('[data-meal="breakfast"]').classList.add('active');
        renderAll();
        showToast(`${name} added — ${calories} kcal`);
    });

    // Exercise Form Submit
    DOM.exerciseForm.addEventListener('submit', (e) => {
        e.preventDefault();

        const name = DOM.exerciseName.value.trim();
        const calories = parseInt(DOM.exerciseCaloriesInput.value) || 0;
        const duration = parseInt(DOM.exerciseDuration.value) || 0;

        if (!name || calories <= 0) {
            showToast('Please enter a valid name and calories', 'error');
            return;
        }

        const entry = {
            id: generateId(),
            type: 'exercise',
            name,
            calories,
            duration: duration || null,
            timestamp: Date.now(),
        };

        addEntry(currentDate, entry);
        closeModal(DOM.exerciseModalOverlay);
        DOM.exerciseForm.reset();
        renderAll();
        showToast(`${name} logged — ${calories} kcal burned 🔥`);
    });

    // Settings Form Submit
    DOM.settingsForm.addEventListener('submit', (e) => {
        e.preventDefault();

        const goal = parseInt(DOM.calorieGoalInput.value) || 2000;
        const name = DOM.userNameInput.value.trim();

        settings.calorieGoal = Math.max(500, Math.min(10000, goal));
        settings.userName = name;
        saveSettings();

        closeModal(DOM.settingsModalOverlay);
        renderAll();
        showToast('Settings saved!');
    });

    // Clear All Data
    DOM.clearDataBtn.addEventListener('click', () => {
        if (confirm('Are you sure you want to clear all data? This cannot be undone.')) {
            clearAllData();
            closeModal(DOM.settingsModalOverlay);
            renderAll();
            showToast('All data cleared', 'info');
        }
    });

    // Delete Entry (Event Delegation)
    document.querySelector('.meals-section').addEventListener('click', (e) => {
        const deleteBtn = e.target.closest('.entry-delete-btn');
        if (!deleteBtn) return;

        const entryId = deleteBtn.dataset.entryId;
        const entryItem = deleteBtn.closest('.entry-item');

        // Animate out
        entryItem.style.transition = 'all 0.3s ease';
        entryItem.style.opacity = '0';
        entryItem.style.transform = 'translateX(20px)';

        setTimeout(() => {
            removeEntry(currentDate, entryId);
            renderAll();
            showToast('Entry removed');
        }, 300);
    });

    // ============================
    // Initialize
    // ============================
    function init() {
        renderAll();
    }

    init();
})();
