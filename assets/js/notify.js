// assets/js/notify.js
let toasterEl;

function ensureToaster(position = 'bottom-right') {
	if (toasterEl) return toasterEl;
	toasterEl = document.createElement('div');
	toasterEl.className = `toaster ${position}`;
	toasterEl.setAttribute('aria-live', 'polite'); // accesible
	toasterEl.setAttribute('role', 'status');
	document.body.appendChild(toasterEl);
	return toasterEl;
}

/**
 * notify({
 *   message: "Texto ✅",
 *   type: "success" | "error" | "info" | "warning",
 *   duration: 3000,             // ms (0 = persistente)
 *   position: "bottom-right",   // top-right | top-left | bottom-right | bottom-left
 *   action: { label: "Deshacer", onClick: () => {} }
 * })
 */
export function notify(opts = {}) {
	const {
		message = '',
		type = 'info',
		duration = 3000,
		position = 'bottom-right',
		action,
	} = opts;

	const host = ensureToaster(position);
	const el = document.createElement('div');
	el.className = `toast ${type}`;

	const msg = document.createElement('div');
	msg.className = 'msg';
	msg.textContent = message;

	const right = document.createElement('div');
	right.className = 'actions';

	if (action?.label && typeof action.onClick === 'function') {
		const btn = document.createElement('button');
		btn.className = 'btn';
		btn.type = 'button';
		btn.textContent = action.label;
		btn.addEventListener('click', () => {
			try {
				action.onClick();
			} finally {
				dismiss();
			}
		});
		right.appendChild(btn);
	}

	// Botón cerrar (X)
	const close = document.createElement('button');
	close.className = 'btn';
	close.type = 'button';
	close.setAttribute('aria-label', 'Cerrar notificación');
	close.textContent = '✖';
	close.addEventListener('click', () => dismiss());
	right.appendChild(close);

	el.append(msg, right);
	host.appendChild(el);

	let timer;
	if (duration > 0) {
		timer = setTimeout(() => dismiss(), duration);
	}

	function dismiss() {
		clearTimeout(timer);
		el.style.opacity = '0';
		el.style.transform = 'translateY(6px)';
		setTimeout(() => el.remove(), 160);
	}

	return { dismiss };
}

// Azúcar sintáctico
export const toast = {
	success: (message, opts = {}) =>
		notify({ message, type: 'success', ...opts }),
	error: (message, opts = {}) => notify({ message, type: 'error', ...opts }),
	info: (message, opts = {}) => notify({ message, type: 'info', ...opts }),
	warning: (message, opts = {}) =>
		notify({ message, type: 'warning', ...opts }),
};
