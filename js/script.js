// ====================================================
// ЛАБОРАТОРНЫЕ РАБОТЫ №5-11 + Бургер-меню (12)
// ====================================================

let allGames = []; // Глобальная переменная для хранения всех игр (для фильтрации)

document.addEventListener('DOMContentLoaded', function () {
    waitForFirebase();
    setupFormHandlers();
    setupAuthHandlers();
    setupLeaderboardHandlers();
    setupFilterHandlers(); 
    setupBurgerMenu(); // Для 12-й лабы
});

function waitForFirebase() {
    if (window.firebaseReady && window.db && window.auth) {
        loadGames(); 
        setTimeout(() => { loadLeaderboard(''); }, 500);
    } else {
        setTimeout(waitForFirebase, 100);
    }
}

// --- АУТЕНТИФИКАЦИЯ ---
function setupAuthHandlers() {
    const tabs = document.querySelectorAll('.auth-tab');
    tabs.forEach(function(tab) {
        tab.addEventListener('click', function() {
            tabs.forEach(t => t.classList.remove('active'));
            tab.classList.add('active');
            const tabName = tab.getAttribute('data-tab');
            document.querySelectorAll('.auth-form').forEach(f => f.classList.remove('active'));
            document.getElementById(tabName + '-form').classList.add('active');
        });
    });

    const registerForm = document.getElementById('register-form');
    if (registerForm) {
        registerForm.addEventListener('submit', async function(event) {
            event.preventDefault();
            const name = document.getElementById('register-name').value.trim();
            const email = document.getElementById('register-email').value.trim();
            const password = document.getElementById('register-password').value;
            try {
                const { createUserWithEmailAndPassword, updateProfile } = await import('https://www.gstatic.com/firebasejs/11.6.0/firebase-auth.js');
                const userCredential = await createUserWithEmailAndPassword(window.auth, email, password);
                await updateProfile(userCredential.user, { displayName: name });
                alert('🎉 Вы успешно зарегистрированы!');
                registerForm.reset();
            } catch (error) { handleAuthError(error); }
        });
    }

    const loginForm = document.getElementById('login-form');
    if (loginForm) {
        loginForm.addEventListener('submit', async function(event) {
            event.preventDefault();
            const email = document.getElementById('login-email').value.trim();
            const password = document.getElementById('login-password').value;
            try {
                const { signInWithEmailAndPassword } = await import('https://www.gstatic.com/firebasejs/11.6.0/firebase-auth.js');
                await signInWithEmailAndPassword(window.auth, email, password);
                alert('🎉 Вы успешно вошли!');
                loginForm.reset();
            } catch (error) { handleAuthError(error); }
        });
    }

    const logoutBtn = document.getElementById('logout-btn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', async function() {
            try {
                const { signOut } = await import('https://www.gstatic.com/firebasejs/11.6.0/firebase-auth.js');
                await signOut(window.auth);
                alert('Вы вышли из аккаунта');
            } catch (error) { console.error(error); }
        });
    }

    waitForAuth();
}

function waitForAuth() {
    if (window.firebaseReady && window.auth) { trackAuthState(); } else { setTimeout(waitForAuth, 100); }
}

async function trackAuthState() {
    const { onAuthStateChanged } = await import('https://www.gstatic.com/firebasejs/11.6.0/firebase-auth.js');
    onAuthStateChanged(window.auth, function(user) {
        const authForms = document.getElementById('auth-forms');
        const userInfo = document.getElementById('user-info');
        const addGameWrapper = document.getElementById('add-game-wrapper');

        if (user) {
            authForms.style.display = 'none';
            userInfo.style.display = 'block';
            document.getElementById('user-name').textContent = user.displayName || 'Пользователь';
            document.getElementById('user-email').textContent = user.email;
            if (addGameWrapper) addGameWrapper.style.display = 'block';
        } else {
            authForms.style.display = 'block';
            userInfo.style.display = 'none';
            if (addGameWrapper) addGameWrapper.style.display = 'none';
        }
    });
}

function handleAuthError(error) {
    switch (error.code) {
        case 'auth/email-already-in-use': alert('Этот email уже используется'); break;
        case 'auth/invalid-email': alert('Неверный формат email'); break;
        case 'auth/weak-password': alert('Пароль слишком простой (мин. 6 символов)'); break;
        case 'auth/user-not-found': alert('Пользователь не найден'); break;
        case 'auth/wrong-password': alert('Неверный пароль'); break;
        case 'auth/invalid-credential': alert('Неверный email или пароль'); break;
        default: alert('Ошибка: ' + error.message);
    }
}

// --- ЛОГИКА ИГР ---
async function loadGames() {
    // Показываем скелетоны перед загрузкой (Самостоятельная работа 12 лабы)
    showSkeletons(); 
    
    try {
        const { collection, getDocs } = await import('https://www.gstatic.com/firebasejs/11.6.0/firebase-firestore.js');
        const querySnapshot = await getDocs(collection(window.db, 'games'));
        allGames = []; 
        querySnapshot.forEach((doc) => allGames.push({ id: doc.id, ...doc.data() }));
        applyFilters(); 
    } catch (error) { 
        console.error('❌ Ошибка при загрузке игр:', error); 
        document.getElementById('games-container').innerHTML = '<p>Ошибка загрузки</p>';
    }
}

function renderGames(games) {
    const container = document.getElementById('games-container');
    container.innerHTML = '';
    if (games.length === 0) {
        container.innerHTML = '<p style="text-align:center; width:100%;">Ничего не найдено по вашему запросу.</p>';
        return;
    }
    games.forEach(function (game) {
        const card = document.createElement('div');
        card.className = 'game-card';
        card.setAttribute('data-id', game.id); 
        const imageSrc = game.imageUrl ? game.imageUrl : 'https://via.placeholder.com/280x150?text=No+Image';
        const dateHtml = game.releaseDate ? `<p class="game-date">📅 Дата выхода: ${game.releaseDate}</p>` : '';
        card.innerHTML = `
            <img src="${imageSrc}" alt="${game.title}" class="game-image">
            <h3 class="game-title">${game.title}</h3>
            <p class="game-short">Жанр: ${game.genre}</p>
            <p class="game-rating">⭐ Рейтинг: ${game.rating}/10</p>
            ${dateHtml}
            <div class="card-actions">
                <button class="edit-btn" data-id="${game.id}">Изменить</button>
                <button class="delete-btn" data-id="${game.id}">Удалить</button>
            </div>
        `;
        container.appendChild(card);
    });
    attachCardHandlers(); 
}

function attachCardHandlers() {
    document.querySelectorAll('.delete-btn').forEach(btn => btn.addEventListener('click', () => deleteGame(btn.getAttribute('data-id'))));
    document.querySelectorAll('.edit-btn').forEach(btn => btn.addEventListener('click', () => openEditModal(btn.getAttribute('data-id'))));
}

async function deleteGame(id) {
    if (!confirm('Вы уверены, что хотите удалить эту игру?')) return;
    try {
        const { doc, deleteDoc } = await import('https://www.gstatic.com/firebasejs/11.6.0/firebase-firestore.js');
        await deleteDoc(doc(window.db, 'games', id));
        const cardToRemove = document.querySelector(`.game-card[data-id="${id}"]`);
        if (cardToRemove) {
            cardToRemove.style.transition = 'opacity 0.3s, transform 0.3s';
            cardToRemove.style.opacity = '0';
            cardToRemove.style.transform = 'scale(0.8)';
            setTimeout(() => cardToRemove.remove(), 300);
        }
        allGames = allGames.filter(g => g.id !== id);
        applyFilters();
    } catch (error) { alert('Ошибка при удалении: ' + error.message); }
}

async function openEditModal(id) {
    try {
        const { doc, getDoc } = await import('https://www.gstatic.com/firebasejs/11.6.0/firebase-firestore.js');
        const docSnap = await getDoc(doc(window.db, 'games', id));
        if (!docSnap.exists()) return alert('Игра не найдена');
        const game = docSnap.data();
        document.getElementById('edit-id').value = id;
        document.getElementById('edit-title').value = game.title || '';
        document.getElementById('edit-genre').value = game.genre || '';
        document.getElementById('edit-rating').value = game.rating || 0;
        document.getElementById('edit-imageUrl').value = game.imageUrl || '';
        document.getElementById('edit-modal').classList.add('active');
    } catch (error) { alert('Ошибка загрузки данных: ' + error.message); }
}

function setupFormHandlers() {
    const addForm = document.getElementById('add-game-form');
    if (addForm) {
        addForm.addEventListener('submit', async function(event) {
            event.preventDefault();
            const title = document.getElementById('title').value.trim();
            const genre = document.getElementById('genre').value.trim();
            const rating = parseFloat(document.getElementById('rating').value);
            const imageUrl = document.getElementById('imageUrl').value.trim();
            const releaseDate = document.getElementById('releaseDate').value;
            if (!title || !genre || isNaN(rating)) return alert('⚠️ Заполните обязательные поля!');

            try {
                const { collection, addDoc } = await import('https://www.gstatic.com/firebasejs/11.6.0/firebase-firestore.js');
                await addDoc(collection(window.db, 'games'), {
                    title, genre, rating, imageUrl: imageUrl || 'https://via.placeholder.com/280x150', releaseDate
                });
                addForm.reset();
                alert('🎉 Игра успешно добавлена!');
                loadGames(); 
            } catch (error) { alert('Ошибка при добавлении: ' + error.message); }
        });
    }

    const editForm = document.getElementById('edit-form');
    const modal = document.getElementById('edit-modal');
    const cancelBtn = document.getElementById('cancel-edit');

    if (editForm) {
        editForm.addEventListener('submit', async function(event) {
            event.preventDefault();
            const id = document.getElementById('edit-id').value;
            const title = document.getElementById('edit-title').value.trim();
            const genre = document.getElementById('edit-genre').value.trim();
            const rating = parseFloat(document.getElementById('edit-rating').value);
            const imageUrl = document.getElementById('edit-imageUrl').value.trim();
            if (!title || !genre || isNaN(rating)) return alert('Заполните обязательные поля!');

            try {
                const { doc, updateDoc } = await import('https://www.gstatic.com/firebasejs/11.6.0/firebase-firestore.js');
                await updateDoc(doc(window.db, 'games', id), { title, genre, rating, imageUrl });
                alert('🎉 Игра успешно обновлена!');
                modal.classList.remove('active');
                editForm.reset();
                loadGames(); 
            } catch (error) { alert('Ошибка при обновлении: ' + error.message); }
        });
    }

    if (cancelBtn) cancelBtn.addEventListener('click', () => { modal.classList.remove('active'); editForm.reset(); });
    if (modal) modal.addEventListener('click', (e) => { if (e.target === modal) { modal.classList.remove('active'); editForm.reset(); } });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && modal.classList.contains('active')) { modal.classList.remove('active'); editForm.reset(); } });
}

// --- ФИЛЬТРАЦИЯ (ЛАБА 11) ---
function setupFilterHandlers() {
    const searchInput = document.getElementById('search-input');
    const genreFilter = document.getElementById('genre-filter');
    const ratingFilter = document.getElementById('rating-filter');
    const sortFilter = document.getElementById('sort-filter');
    const resetBtn = document.getElementById('reset-filters');

    if (searchInput) searchInput.addEventListener('input', applyFilters);
    if (genreFilter) genreFilter.addEventListener('change', applyFilters);
    if (ratingFilter) ratingFilter.addEventListener('input', applyFilters);
    if (sortFilter) sortFilter.addEventListener('change', applyFilters);

    if (resetBtn) {
        resetBtn.addEventListener('click', function() {
            document.getElementById('search-input').value = '';
            document.getElementById('genre-filter').value = '';
            document.getElementById('rating-filter').value = '';
            document.getElementById('sort-filter').value = 'default';
            applyFilters();
        });
    }
}

function applyFilters() {
    const searchText = document.getElementById('search-input')?.value.toLowerCase().trim() || '';
    const genreFilter = document.getElementById('genre-filter')?.value || '';
    const ratingFilter = parseFloat(document.getElementById('rating-filter')?.value) || 0;
    const sortFilter = document.getElementById('sort-filter')?.value || 'default';

    let filtered = [...allGames];

    if (searchText) {
        filtered = filtered.filter(g => 
            (g.title && g.title.toLowerCase().includes(searchText)) || 
            (g.genre && g.genre.toLowerCase().includes(searchText))
        );
    }

    if (genreFilter) { filtered = filtered.filter(g => g.genre === genreFilter); }
    if (ratingFilter > 0) { filtered = filtered.filter(g => parseFloat(g.rating) >= ratingFilter); }

    switch (sortFilter) {
        case 'rating-desc': filtered.sort((a, b) => parseFloat(b.rating) - parseFloat(a.rating)); break;
        case 'rating-asc': filtered.sort((a, b) => parseFloat(a.rating) - parseFloat(b.rating)); break;
        case 'title-asc': filtered.sort((a, b) => a.title.localeCompare(b.title)); break;
        case 'title-desc': filtered.sort((a, b) => b.title.localeCompare(a.title)); break;
    }

    const countEl = document.getElementById('results-count');
    if (countEl) countEl.textContent = `Найдено: ${filtered.length}`;
    renderGames(filtered);
}

// --- ЛИДЕРБОРД (ЛАБА 9) ---
function setupLeaderboardHandlers() {
    const scoreForm = document.getElementById('score-form');
    if (scoreForm) {
        scoreForm.addEventListener('submit', async function(event) {
            event.preventDefault();
            const playerName = document.getElementById('player-name').value.trim();
            const score = parseInt(document.getElementById('player-score').value);
            const gameTitle = document.getElementById('game-title').value;

            if (!playerName || isNaN(score) || !gameTitle) {
                alert('⚠️ Заполните все поля!');
                return;
            }

            try {
                const { collection, addDoc } = await import('https://www.gstatic.com/firebasejs/11.6.0/firebase-firestore.js');
                await addDoc(collection(window.db, 'scores'), {
                    playerName: playerName,
                    score: score,
                    gameTitle: gameTitle,
                    createdAt: new Date()
                });
                alert('🎉 Рекорд успешно добавлен!');
                scoreForm.reset();
                const currentFilter = document.getElementById('leaderboard-game-filter').value;
                loadLeaderboard(currentFilter);
            } catch (error) { alert('Ошибка добавления рекорда: ' + error.message); }
        });
    }

    const gameFilter = document.getElementById('leaderboard-game-filter');
    if (gameFilter) {
        gameFilter.addEventListener('change', function() { loadLeaderboard(this.value); });
    }
}

async function loadLeaderboard(gameFilter) {
    const tbody = document.getElementById('leaderboard-body');
    if (!tbody) return;
    tbody.innerHTML = '<tr><td colspan="4" style="text-align: center;">Загрузка...</td></tr>';

    try {
        const { collection, query, orderBy, limit, where, getDocs } = await import('https://www.gstatic.com/firebasejs/11.6.0/firebase-firestore.js');
        let q;
        if (gameFilter) {
            q = query(collection(window.db, 'scores'), where('gameTitle', '==', gameFilter), orderBy('score', 'desc'), limit(10));
        } else {
            q = query(collection(window.db, 'scores'), orderBy('score', 'desc'), limit(10));
        }
        const querySnapshot = await getDocs(q);
        const scores = [];
        querySnapshot.forEach(function(doc) { scores.push(doc.data()); });
        renderLeaderboard(scores);
    } catch (error) {
        console.error('Ошибка лидерборда:', error);
        tbody.innerHTML = `<tr><td colspan="4" style="text-align: center; color: #e74c3c; padding: 20px;">Ошибка загрузки: ${error.message}</td></tr>`;
    }
}

function renderLeaderboard(scores) {
    const tbody = document.getElementById('leaderboard-body');
    if (scores.length === 0) {
        tbody.innerHTML = '<tr><td colspan="4" style="text-align: center;">Пока нет рекордов</td></tr>';
        return;
    }
    const medals = ['🥇', '🥈', '🥉'];
    tbody.innerHTML = '';
    scores.forEach(function(score, index) {
        const tr = document.createElement('tr');
        const place = index < 3 ? medals[index] + ' ' + (index + 1) : index + 1;
        tr.innerHTML = `
            <td><strong>${place}</strong></td>
            <td>${score.playerName}</td>
            <td><strong>${score.score.toLocaleString('ru-RU')}</strong></td>
            <td>${score.gameTitle}</td>
        `;
        tbody.appendChild(tr);
    });
}

// --- БУРГЕР-МЕНЮ И SKELETON (ЛАБА 12) ---
function setupBurgerMenu() {
    const burgerToggle = document.getElementById('burger-toggle');
    const navItems = document.querySelectorAll('.main-nav a');

    if (burgerToggle) {
        navItems.forEach(item => {
            item.addEventListener('click', () => {
                burgerToggle.checked = false; // Снимаем галочку при клике на ссылку
            });
        });
    }
}

function showSkeletons(count = 3) {
    const container = document.getElementById('games-container');
    if (!container) return;
    container.innerHTML = ''; 
    
    for (let i = 0; i < count; i++) {
        const skeleton = document.createElement('div');
        skeleton.className = 'skeleton-card';
        skeleton.innerHTML = `
            <div class="skeleton skeleton-image"></div>
            <div class="skeleton skeleton-title"></div>
            <div class="skeleton skeleton-text"></div>
            <div class="skeleton skeleton-text"></div>
        `;
        container.appendChild(skeleton);
    }
}