let state = {
	tareas: [],
	filtro: 'all',
	buscar: '',
};

const $ = (s) => document.querySelector(s);
const $$ = (s) => document.querySelectorAll(s);

const form = $('#form-nueva-tarea');
const inputTarea = $('#input-tarea');
const lista = $('#lista-tareas');
const tpl = $('#tpl-tarea');
const btnsFiltro = $$('.filter [data-filter]');
const inputBuscar = $('#input-buscar');
const lblContador = $('#contador');
const btnBorrarCompletadas = $('#btn-borrar-tareas-completadas');
const btnReset = $('#btn-reset');

const STORAGE_KEY = 'todo-list:v1';

function loadFromStorage() {
	try {
		const raw = localStorage.getItem(STORAGE_KEY);
		if (!raw) return;
		const parsed = JSON.parse(raw);
		if (Array.isArray(parsed.tareas)) {
			// normaliza tipos por si hay herencias antiguas
			state.tareas = parsed.tareas.map((t) => ({
				...t,
				completed: Boolean(t.completed), // fuerza boolean
			}));
		}
		if (parsed.filtro) state.filtro = String(parsed.filtro).trim();
	} catch (e) {
		console.warn('No se pudo leer localStorage:', e);
	}
}

function saveToStorage() {
	localStorage.setItem(
		STORAGE_KEY,
		JSON.stringify({
			tareas: state.tareas,
			filtro: state.filtro,
		}),
	);
}

function addTarea(title) {
	const t = title.trim();
	if (!t) return;
	state.tareas.push({
		id: window.crypto.randomUUID(),
		title: t,
		completed: false,
		createdAt: Date.now(),
	});

	saveToStorage();
	render();
}

function toggleTarea(id) {
	const it = state.tareas.find((t) => t.id === id);
	if (!it) return;
	it.completed = Boolean(!it.completed);

	saveToStorage();
	render();
}

function deleteTarea(id) {
	state.tareas = state.tareas.filter((t) => t.id !== id);
	if (!it) return;
	it.title = title.trim();

	saveToStorage();
	render();
}

function updateTareaTitle(id, title) {
	const it = state.tareas.find((t) => t.id === id);
	if (!it) return;
	it.title = title.trim();

	saveToStorage();
	render();
}

function clearCompleted() {
	state.tareas = state.tareas.filter((t) => !t.completed);

	saveToStorage();
	render();
}

function resetAll() {
	state = { tareas: [], filtro: 'all', buscar: '' };

	saveToStorage();
	render();
}

function getVisibleTareas() {
	const term = (state.buscar || '').trim().toLowerCase();
	const filtro = (state.filtro || 'all').trim();
	return state.tareas.filter((t) => {
		const byFilter =
			filtro === 'all' ||
			(filtro === 'active' && !t.completed) ||
			(filtro === 'completed' && t.completed === true);

		const bySearch = !term || t.title.toLowerCase().includes(term);
		return byFilter && bySearch;
	});
}

function render() {
	btnsFiltro.forEach((b) => {
		b.classList.toggle(
			'active',
			b.dataset.filter === (state.filtro || 'all').trim(),
		);
	});

	lista.innerHTML = '';
	const visibles = getVisibleTareas();

	if (visibles.length === 0) {
		const li = document.createElement('li');
		li.className = 'item';
		li.innerHTML =
			'<span class = "title muted">Sin tareas. Puedes añadir la primera 👇</span>';
		lista.appendChild(li);
	} else {
		for (const t of visibles) {
			const node = tpl.content.firstElementChild.cloneNode(true);
			node.dataset.id = String(t.id);
			if (t.completed) node.classList.add('completed');

			const chk = node.querySelector('.chk');
			const titleSpan = node.querySelector('.title');

			chk.checked = t.completed;
			titleSpan.textContent = t.title;

			lista.appendChild(node);
		}
	}

	const total = state.tareas.length;
	const left = state.tareas.filter((t) => !t.completed).length;
	lblContador.textContent = `${left} pendientes · ${total} total`;

	inputBuscar.value = state.buscar ?? '';
}

form.addEventListener('click', (e) => {
	e.preventDefault();
	addTarea(inputTarea.value);
	inputTarea.value = '';
	inputTarea.focus();
});

lista.addEventListener('change', (e) => {
	if (!e.target.matches('.chk')) return;
	const item = e.target.closest('.item');
	if (!item) return;
	const id = item.dataset.id;

	toggleTarea(id);
});

lista.addEventListener('click', (e) => {
	const item = e.target.closest('.item');
	if (!item) return;
	const id = item.dataset.id;

	if (e.target.matches('.checkmark')) {
		// fallback si el usuario pulsa justo el cuadradito visual
		const chk = item.querySelector('.chk');
		chk.checked = !chk.checked;
		toggleTarea(id);
	} else if (e.target.matches('.delete')) {
		deleteTarea(id);
	} else if (e.target.matches('.edit')) {
		startEditing(item);
	}
});

function startEditing(item) {
	const titleSpan = item.querySelector('.title');
	item.classList.add('editing');
	titleSpan.contentEditable = 'true';
	titleSpan.focus();

	const range = document.createRange();
	range.selectNodeContents(titleSpan);
	range.collapse(false);
	const sel = window.getSelection();
	sel.removeAllRanges();
	sel.addRange(range);
}

lista.addEventListener('keydown', (e) => {
	if (!e.target.matches('.title[contentEditable="true"]')) return;
	const item = e.target.closest('.item');
	const id = item.dataset.id;

	if (e.key === 'Enter') {
		e.preventDefault();
		finishEditing(item, id);
	} else if (e.key === 'Escape') {
		e.preventDefault();
		cancelEditing(item);
	}
});

lista.addEventListener('focusout', (e) => {
	if (!e.target.matches('.title[contenteditable = "true"]')) return;
	const item = e.target.closest('.item');
	const id = item.dataset.id;

	finishEditing(item, id);
});

function finishEditing(item, id) {
	const titleSpan = item.querySelector('.title');
	const val = titleSpan.textContent.trim();
	titleSpan.contentEditable = 'false';
	item.classList.remove('editing');
	if (!val) {
		deleteTarea(id);
	} else {
		updateTareaTitle(id, val);
	}
}

function cancelEditing(item) {
	const id = item.dataset.id;
	const t = state.tareas.find((x) => x.id === id);
	const titleSpan = item.querySelector('.title');
	titleSpan.textContent = t?.title ?? '';
	titleSpan.contentEditable = 'false';
	item.classList.remove('editing');
}

btnsFiltro.forEach((btn) => {
	btn.addEventListener('click', () => {
		state.filtro = btn.dataset.filter;
		saveToStorage();
		render();
	});
});

inputBuscar.addEventListener('input', (e) => {
	state.buscar = e.target.value;
	render();
});

btnBorrarCompletadas.addEventListener('click', () => {
	clearCompleted();
});

btnReset.addEventListener('click', () => {
	if (confirm('Seguro que quieres borrar todo?')) resetAll();
});

// ---- Boot -----

loadFromStorage();
render();
