
/* =====================================================
   MEU PORTAL — JAVASCRIPT PRINCIPAL
   Supabase + Agenda + Tarefas + Calendário
===================================================== */

const db = supabaseClient;

/* =====================================================
   1. ELEMENTOS E CONFIGURAÇÕES
===================================================== */

const $ = (selector) => document.querySelector(selector);

const pageTitles = {
    inicio: 'Visão geral',
    agenda: 'Agenda',
    tarefas: 'Tarefas',
    trabalho: 'Trabalho',
    trancas: 'Tranças'
};

let events = [];
let tasks = [];

let currentMonth = new Date().getMonth();
let currentYear = new Date().getFullYear();

let selectedDate = localDateString(new Date());
let currentUser = null;
let loading = false;


/* =====================================================
   2. FUNÇÕES AUXILIARES
===================================================== */

function localDateString(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');

    return `${year}-${month}-${day}`;
}

function escapeHTML(value) {
    return String(value ?? '').replace(/[&<>"']/g, char => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#039;'
    })[char]);
}

function formatDate(date) {
    if (!date) return '';

    const [year, month, day] = date.split('-');

    return `${day}/${month}/${year}`;
}

function formatTime(time) {
    return time ? String(time).slice(0, 5) : '';
}

function formatMonth(month, year) {
    const date = new Date(year, month, 1);

    return date.toLocaleDateString('pt-BR', {
        month: 'long',
        year: 'numeric'
    });
}

function showToast(message) {
    const toast = $('#toast');

    if (!toast) return;

    toast.textContent = message;
    toast.classList.add('show');

    clearTimeout(showToast.timer);

    showToast.timer = setTimeout(() => {
        toast.classList.remove('show');
    }, 2800);
}

function showError(error, prefix = 'Erro') {
    console.error(prefix, error);

    const message = error?.message || 'Ocorreu um erro inesperado.';

    showToast(`${prefix}: ${message}`);
}

function sortEvents(list) {
    return [...list].sort((a, b) => {
        const dateA = `${a.event_date} ${a.event_time || '00:00'}`;
        const dateB = `${b.event_date} ${b.event_time || '00:00'}`;

        return dateA.localeCompare(dateB);
    });
}


/* =====================================================
   3. LOGIN E AUTENTICAÇÃO
===================================================== */

function createLoginScreen() {
    if ($('#login-screen')) return;

    const login = document.createElement('div');

    login.id = 'login-screen';

    login.innerHTML = `
        <div class="login-card">
            <div class="login-icon">✦</div>

            <span class="login-subtitle">
                SEU ESPAÇO PESSOAL
            </span>

            <h1>Meu Portal</h1>

            <p class="login-description">
                Entre para organizar seus dias com leveza.
            </p>

            <form id="login-form">

                <div class="form-group">
                    <label for="login-email">E-mail</label>

                    <input
                        type="email"
                        id="login-email"
                        placeholder="Seu e-mail"
                        autocomplete="username"
                        required
                    >
                </div>

                <div class="form-group">
                    <label for="login-password">Senha</label>

                    <input
                        type="password"
                        id="login-password"
                        placeholder="Sua senha"
                        autocomplete="current-password"
                        required
                    >
                </div>

                <p id="login-error"></p>

                <button
                    class="primary-button"
                    id="login-button"
                    type="submit"
                >
                    Entrar no portal
                </button>

            </form>

            <p class="login-footer">
                Meu Portal · Organização pessoal ♡
            </p>
        </div>
    `;

    document.body.prepend(login);

    const style = document.createElement('style');

    style.textContent = `
        #login-screen {
            min-height: 100vh;
            display: flex;
            justify-content: center;
            align-items: center;
            padding: 25px;
            background: #f7f4fb;
        }

        .login-card {
            width: 100%;
            max-width: 410px;
            padding: 38px 30px;
            border-radius: 22px;
            background: white;
            box-shadow: 0 10px 40px rgba(83,62,119,.09);
            text-align: center;
        }

        .login-icon {
            width: 58px;
            height: 58px;
            margin: 0 auto 18px;
            display: grid;
            place-items: center;
            border-radius: 18px;
            background: #f2edfa;
            color: #8065b6;
            font-size: 30px;
        }

        .login-subtitle {
            font-size: 10px;
            font-weight: 700;
            letter-spacing: 1.5px;
            color: #8065b6;
        }

        .login-card h1 {
            margin: 8px 0;
            font-family: 'Playfair Display', serif;
            font-size: 32px;
            color: #59447f;
        }

        .login-description {
            margin-bottom: 27px;
            color: #958da1;
            font-size: 13px;
        }

        .login-card form {
            display: flex;
            flex-direction: column;
            gap: 17px;
            text-align: left;
        }

        .login-card .primary-button {
            width: 100%;
            margin-top: 5px;
        }

        #login-error {
            color: #d77b85;
            font-size: 12px;
            text-align: center;
        }

        .login-footer {
            margin-top: 25px;
            color: #aaa2b5;
            font-size: 11px;
        }

        .logout-button {
            border: 1px solid #eee9f4;
            border-radius: 10px;
            background: white;
            color: #8065b6;
            padding: 10px 14px;
            font-size: 12px;
        }

        .logout-button:hover {
            background: #f2edfa;
        }
    `;

    document.head.appendChild(style);

    login.querySelector('#login-form')
        .addEventListener('submit', loginUser);
}

async function loginUser(event) {
    event.preventDefault();

    const email = $('#login-email').value.trim();
    const password = $('#login-password').value;

    const button = $('#login-button');
    const errorBox = $('#login-error');

    button.disabled = true;
    button.textContent = 'Entrando...';
    errorBox.textContent = '';

    try {
        const { error } = await db.auth.signInWithPassword({
            email,
            password
        });

        if (error) throw error;

    } catch (error) {
        errorBox.textContent = error.message || 'Não foi possível entrar.';
    } finally {
        button.disabled = false;
        button.textContent = 'Entrar no portal';
    }
}

function showLogin() {
    $('.app').style.display = 'none';
    $('#login-screen').style.display = 'flex';
}

function showPortal(user) {
    currentUser = user;

    $('#login-screen').style.display = 'none';
    $('.app').style.display = 'flex';

    createLogoutButton();
    updateToday();

    goToView('inicio');
}

function createLogoutButton() {
    if ($('#logout-button')) return;

    const button = document.createElement('button');

    button.id = 'logout-button';
    button.className = 'logout-button';
    button.type = 'button';
    button.textContent = 'Sair da conta';

    $('.topbar').appendChild(button);

    button.addEventListener('click', logoutUser);
}

async function logoutUser() {
    const confirmed = confirm('Deseja sair do Meu Portal?');

    if (!confirmed) return;

    const { error } = await db.auth.signOut();

    if (error) {
        showError(error, 'Erro ao sair');
        return;
    }

    events = [];
    tasks = [];
    currentUser = null;

    $('.app').style.display = 'none';
    $('#login-screen').style.display = 'flex';

    showToast('Você saiu da sua conta.');
}


/* =====================================================
   4. NAVEGAÇÃO
===================================================== */

function goToView(viewName) {
    if (!pageTitles[viewName]) return;

    document.querySelectorAll('.view').forEach(view => {
        view.classList.remove('active');
    });

    document.querySelectorAll('.nav-item').forEach(button => {
        button.classList.remove('active');
    });

    const selectedView = $(`#view-${viewName}`);

    if (selectedView) {
        selectedView.classList.add('active');
    }

    const navButton = $(`.nav-item[data-view="${viewName}"]`);

    if (navButton) {
        navButton.classList.add('active');
    }

    $('#page-title').textContent = pageTitles[viewName];

    if (viewName === 'trabalho') renderCategoryList('Trabalho');
    if (viewName === 'trancas') renderCategoryList('Tranças');
}

document.addEventListener('click', event => {
    const button = event.target.closest('[data-view]');

    if (!button) return;

    goToView(button.dataset.view);
});


/* =====================================================
   5. DATA ATUAL
===================================================== */

function updateToday() {
    const today = $('#today');

    if (!today) return;

    today.textContent = new Date().toLocaleDateString('pt-BR', {
        weekday: 'short',
        day: '2-digit',
        month: 'short',
        year: 'numeric'
    });
}


/* =====================================================
   6. CARREGAR DADOS DO SUPABASE
===================================================== */

async function loadData() {
    if (!currentUser || loading) return;

    loading = true;

    try {
        const [eventsResult, tasksResult] = await Promise.all([
            db.from('events')
                .select('*')
                .order('event_date', { ascending: true }),

            db.from('tasks')
                .select('*')
                .order('created_at', { ascending: false })
        ]);

        if (eventsResult.error) throw eventsResult.error;
        if (tasksResult.error) throw tasksResult.error;

        events = eventsResult.data || [];
        tasks = tasksResult.data || [];

        renderAll();

    } catch (error) {
        showError(error, 'Erro ao carregar os dados');
    } finally {
        loading = false;
    }
}

function renderAll() {
    renderStats();
    renderEvents();
    renderUpcoming();
    renderTasks();
    renderCalendar();
    renderCategoryList('Trabalho');
    renderCategoryList('Tranças');
}


/* =====================================================
   7. INDICADORES DA PÁGINA INICIAL
===================================================== */

function renderStats() {
    const today = localDateString(new Date());

    const pendingTasks = tasks.filter(task => !task.done);

    const nextEvent = sortEvents(
        events.filter(event => event.event_date >= today)
    )[0];

    $('#stat-events').textContent = events.length;

    $('#stat-tasks').textContent = pendingTasks.length;

    $('#stat-next').textContent = nextEvent
        ? formatDate(nextEvent.event_date)
        : 'Nenhum';
}


/* =====================================================
   8. EXIBIR COMPROMISSOS
===================================================== */

function eventCard(event) {
    const category = event.category || 'Pessoal';

    const start = formatTime(event.event_time);
    const end = formatTime(event.event_end_time);

    const time = start
        ? `${start}${end ? ' às ' + end : ''}`
        : 'Horário não informado';

    return `
        <article
            class="event-item"
            data-category="${escapeHTML(category)}"
        >

            <div class="event-info">

                <h3>${escapeHTML(event.title)}</h3>

                <p>
                    📅 ${formatDate(event.event_date)}
                    · ${escapeHTML(time)}
                </p>

                ${event.person
                    ? `<p>📍 ${escapeHTML(event.person)}</p>`
                    : ''
                }

                ${event.notes
                    ? `<p>${escapeHTML(event.notes)}</p>`
                    : ''
                }

                <span
                    class="category"
                    data-category="${escapeHTML(category)}"
                >
                    ${escapeHTML(category)}
                </span>

            </div>

            <button
                class="delete-button"
                type="button"
                data-delete-event="${event.id}"
                aria-label="Excluir compromisso"
            >
                Excluir
            </button>

        </article>
    `;
}

function renderEvents() {
    const container = $('#event-list');

    const sorted = sortEvents(events);

    container.innerHTML = sorted.length
        ? sorted.map(eventCard).join('')
        : '<p class="empty-message">Nenhum compromisso cadastrado.</p>';
}

function renderUpcoming() {
    const container = $('#upcoming');

    const today = localDateString(new Date());

    const upcoming = sortEvents(
        events.filter(event => event.event_date >= today)
    ).slice(0, 5);

    container.innerHTML = upcoming.length
        ? upcoming.map(eventCard).join('')
        : '<p class="empty-message">Você não possui próximos compromissos.</p>';
}

function renderCategoryList(category) {
    const container = category === 'Trabalho'
        ? $('#work-list')
        : $('#braids-list');

    if (!container) return;

    const filtered = sortEvents(
        events.filter(event => event.category === category)
    );

    container.innerHTML = filtered.length
        ? filtered.map(eventCard).join('')
        : `<p class="empty-message">Nenhum compromisso de ${category.toLowerCase()} cadastrado.</p>`;
}


/* =====================================================
   9. CADASTRAR COMPROMISSO
===================================================== */

$('#event-form').addEventListener('submit', async event => {
    event.preventDefault();

    if (!currentUser) return;

    const form = event.currentTarget;
    const button = form.querySelector('button[type="submit"]');

    const data = {
        title: $('#event-title').value.trim(),
        category: $('#event-category').value,
        event_date: $('#event-date').value,
        event_time: $('#event-time').value || null,
        event_end_time: $('#event-end-time').value || null,
        person: $('#event-person').value.trim(),
        notes: $('#event-notes').value.trim()
    };

    if (!data.title || !data.event_date) {
        showToast('Preencha o título e a data.');
        return;
    }

    if (
        data.event_time &&
        data.event_end_time &&
        data.event_end_time < data.event_time
    ) {
        showToast('O horário final precisa ser posterior ao inicial.');
        return;
    }

    button.disabled = true;
    button.textContent = 'Salvando...';

    try {
        const { error } = await db.from('events').insert(data);

        if (error) throw error;

        form.reset();

        showToast('Compromisso cadastrado! 💜');

        await loadData();

    } catch (error) {
        showError(error, 'Erro ao salvar compromisso');
    } finally {
        button.disabled = false;
        button.textContent = '+ Salvar compromisso';
    }
});


/* =====================================================
   10. EXCLUIR COMPROMISSO
===================================================== */

document.addEventListener('click', async event => {
    const button = event.target.closest('[data-delete-event]');

    if (!button) return;

    const id = button.dataset.deleteEvent;

    if (!confirm('Deseja excluir este compromisso?')) return;

    button.disabled = true;

    try {
        const { error } = await db
            .from('events')
            .delete()
            .eq('id', id);

        if (error) throw error;

        showToast('Compromisso excluído.');

        await loadData();

    } catch (error) {
        showError(error, 'Erro ao excluir compromisso');
        button.disabled = false;
    }
});


/* =====================================================
   11. TAREFAS
===================================================== */

function renderTasks() {
    const container = $('#task-list');

    if (!tasks.length) {
        container.innerHTML = `
            <p class="empty-message">
                Nenhuma tarefa cadastrada.
            </p>
        `;
        return;
    }

    container.innerHTML = tasks.map(task => `
        <div class="task-item ${task.done ? 'completed' : ''}">

            <input
                type="checkbox"
                data-toggle-task="${task.id}"
                ${task.done ? 'checked' : ''}
                aria-label="Concluir tarefa"
            >

            <span>${escapeHTML(task.title)}</span>

            <button
                class="delete-button"
                type="button"
                data-delete-task="${task.id}"
            >
                Excluir
            </button>

        </div>
    `).join('');
}


/* =====================================================
   12. CADASTRAR TAREFA
===================================================== */

$('#task-form').addEventListener('submit', async event => {
    event.preventDefault();

    if (!currentUser) return;

    const title = $('#task-title').value.trim();

    if (!title) return;

    const button = event.currentTarget.querySelector(
        'button[type="submit"]'
    );

    button.disabled = true;
    button.textContent = 'Adicionando...';

    try {
        const { error } = await db.from('tasks').insert({
            title,
            done: false
        });

        if (error) throw error;

        event.currentTarget.reset();

        showToast('Tarefa adicionada!');

        await loadData();

    } catch (error) {
        showError(error, 'Erro ao adicionar tarefa');
    } finally {
        button.disabled = false;
        button.textContent = '+ Adicionar tarefa';
    }
});


/* =====================================================
   13. CONCLUIR TAREFA
===================================================== */

document.addEventListener('change', async event => {
    const checkbox = event.target.closest('[data-toggle-task]');

    if (!checkbox) return;

    const id = checkbox.dataset.toggleTask;

    checkbox.disabled = true;

    try {
        const { error } = await db
            .from('tasks')
            .update({
                done: checkbox.checked
            })
            .eq('id', id);

        if (error) throw error;

        await loadData();

    } catch (error) {
        showError(error, 'Erro ao atualizar tarefa');
        await loadData();
    }
});


/* =====================================================
   14. EXCLUIR TAREFA
===================================================== */

document.addEventListener('click', async event => {
    const button = event.target.closest('[data-delete-task]');

    if (!button) return;

    const id = button.dataset.deleteTask;

    if (!confirm('Deseja excluir esta tarefa?')) return;

    button.disabled = true;

    try {
        const { error } = await db
            .from('tasks')
            .delete()
            .eq('id', id);

        if (error) throw error;

        showToast('Tarefa excluída.');

        await loadData();

    } catch (error) {
        showError(error, 'Erro ao excluir tarefa');
        button.disabled = false;
    }
});


/* =====================================================
   15. CRIAR ÁREA DO CALENDÁRIO
===================================================== */

function createCalendar() {
    if ($('#calendar-container')) return;

    const stats = $('.stats');

    if (!stats) return;

    const container = document.createElement('div');

    container.id = 'calendar-container';
    container.className = 'calendar-card';

    container.innerHTML = `
        <div class="calendar-header">

            <button type="button" id="calendar-prev"
                aria-label="Mês anterior">‹</button>

            <h2 id="calendar-title"></h2>

            <button type="button" id="calendar-next"
                aria-label="Próximo mês">›</button>

        </div>

        <div class="calendar-grid" id="calendar-grid"></div>

        <div class="calendar-legend">

            <span>
                <i class="dot-purple"></i>
                Pessoal e Tranças
            </span>

            <span>
                <i class="dot-blue"></i>
                Trabalho
            </span>

        </div>

        <h3 class="selected-day-heading" id="selected-day-heading"></h3>

        <div id="selected-day-events"></div>
    `;

    stats.insertAdjacentElement('afterend', container);

    $('#calendar-prev').addEventListener('click', () => {
        currentMonth--;

        if (currentMonth < 0) {
            currentMonth = 11;
            currentYear--;
        }

        renderCalendar();
    });

    $('#calendar-next').addEventListener('click', () => {
        currentMonth++;

        if (currentMonth > 11) {
            currentMonth = 0;
            currentYear++;
        }

        renderCalendar();
    });

    $('#calendar-grid').addEventListener('click', event => {
        const dayButton = event.target.closest('[data-calendar-date]');

        if (!dayButton) return;

        selectedDate = dayButton.dataset.calendarDate;

        renderCalendar();
    });
}


/* =====================================================
   16. CALENDÁRIO MENSAL
===================================================== */

function renderCalendar() {
    createCalendar();

    const grid = $('#calendar-grid');

    if (!grid) return;

    $('#calendar-title').textContent = formatMonth(
        currentMonth,
        currentYear
    );

    const weekdays = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

    const firstDay = new Date(currentYear, currentMonth, 1).getDay();

    const totalDays = new Date(
        currentYear,
        currentMonth + 1,
        0
    ).getDate();

    const today = localDateString(new Date());

    let html = weekdays.map(day => `
        <div class="calendar-weekday">${day}</div>
    `).join('');

    for (let i = 0; i < firstDay; i++) {
        html += '<div class="calendar-empty"></div>';
    }

    for (let day = 1; day <= totalDays; day++) {
        const date = localDateString(
            new Date(currentYear, currentMonth, day)
        );

        const dayEvents = events.filter(
            event => event.event_date === date
        );

        const hasWork = dayEvents.some(
            event => event.category === 'Trabalho'
        );

        const hasOther = dayEvents.some(
            event => event.category !== 'Trabalho'
        );

        const dots = `
            <span class="calendar-day-dots">
                ${hasOther ? '<i class="dot-purple"></i>' : ''}
                ${hasWork ? '<i class="dot-blue"></i>' : ''}
            </span>
        `;

        const classes = [
            'calendar-day',
            date === today ? 'today' : '',
            date === selectedDate ? 'selected' : ''
        ].filter(Boolean).join(' ');

        html += `
            <button
                type="button"
                class="${classes}"
                data-calendar-date="${date}"
                aria-label="${day} de ${formatMonth(currentMonth, currentYear)}"
            >
                <span>${day}</span>
                ${dots}
            </button>
        `;
    }

    grid.innerHTML = html;

    renderSelectedDay();
}


/* =====================================================
   17. COMPROMISSOS DO DIA SELECIONADO
===================================================== */

function renderSelectedDay() {
    const heading = $('#selected-day-heading');
    const container = $('#selected-day-events');

    if (!heading || !container) return;

    heading.textContent = `Compromissos de ${formatDate(selectedDate)}`;

    const dayEvents = sortEvents(
        events.filter(event => event.event_date === selectedDate)
    );

    container.innerHTML = dayEvents.length
        ? dayEvents.map(eventCard).join('')
        : '<p class="empty-message">Nenhum compromisso neste dia.</p>';
}


/* =====================================================
   18. INICIALIZAÇÃO
===================================================== */

async function initializePortal() {
    if (!db) {
        throw new Error('A conexão com o Supabase não foi encontrada.');
    }

    createLoginScreen();

    $('.app').style.display = 'none';

    db.auth.onAuthStateChange((event, session) => {
        if (event === 'SIGNED_IN' && session?.user) {
            showPortal(session.user);
            loadData();
        }

        if (event === 'SIGNED_OUT') {
            currentUser = null;
            events = [];
            tasks = [];
            showLogin();
        }
    });

    const { data, error } = await db.auth.getSession();

    if (error) throw error;

    if (data.session?.user) {
        showPortal(data.session.user);
        await loadData();
    } else {
        showLogin();
    }
}


/* =====================================================
   19. INICIAR O PORTAL
===================================================== */

document.addEventListener('DOMContentLoaded', () => {
    initializePortal().catch(error => {
        console.error('Falha ao iniciar o portal:', error);

        const loginError = $('#login-error');

        if (loginError) {
            loginError.textContent =
                'Não foi possível iniciar. Confira a configuração do Supabase.';
        }
    });
});
