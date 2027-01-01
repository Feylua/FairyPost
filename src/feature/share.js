import {
	SHARE_GITHUB_TEXT,
	SHARE_MENU_ID,
	SHARE_TAMPERMONKEY_TEXT,
	SHARE_USERSCRIPTS_TEXT,
	MORE_LAUNCHER_ID,
	V2_TOOLBAR_ID,
} from "../constants.js";
import { uiPx } from "../core/utils.js";

export function createShareFeature(app) {
	let menuRoot = null;
	let toastTimer = null;

	function copyShareTextFallback(text) {
		try {
			const textarea = document.createElement("textarea");
			textarea.value = text;
			textarea.setAttribute("readonly", "");
			textarea.style.position = "fixed";
			textarea.style.left = "-9999px";
			textarea.style.top = "0";
			document.body.appendChild(textarea);
			textarea.select();
			const copied = document.execCommand("copy");
			textarea.remove();
			return copied;
		} catch {
			return false;
		}
	}

	async function copyShareLink(text) {
		let copied = false;
		try {
			if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
				await navigator.clipboard.writeText(text);
				copied = true;
			}
		} catch {

		}
		if (!copied) copied = copyShareTextFallback(text);
		showShareToast(copied ? "链接已复制到剪贴板" : "复制失败，请手动复制");
	}

	function getShareAnchor() {
		const usable = (element) => {
			if (!element || element.hidden) return false;
			const style = window.getComputedStyle(element);
			return style.display !== "none" && style.visibility !== "hidden";
		};
		if (!app.ui.isEmbedded()) {
			const launcher = app.ui.getLauncher("share");
			if (usable(launcher)) return launcher;
			const moreLauncher = document.getElementById(MORE_LAUNCHER_ID);
			if (usable(moreLauncher)) return moreLauncher;
			return launcher;
		}
		const button = document.querySelector(`#${V2_TOOLBAR_ID} [data-v2-share]`);
		if (usable(button)) return button;
		const moreButton = document.querySelector(`#${V2_TOOLBAR_ID} [data-v2-more]`);
		if (usable(moreButton)) return moreButton;
		return button;
	}

	function updateShareButtonState(expanded) {
		const v2ShareButton = document.querySelector(`#${V2_TOOLBAR_ID} [data-v2-share]`);
		if (v2ShareButton) v2ShareButton.setAttribute("aria-expanded", String(expanded));
		if (app.ui.getLauncher("share")) app.ui.getLauncher("share").setAttribute("aria-expanded", String(expanded));
	}

	function positionShareMenu(anchor = getShareAnchor()) {
		const menu = menuRoot;
		if (!menu || menu.hidden || !anchor) return;
		const rect = anchor.getBoundingClientRect();
		const width = menu.offsetWidth || uiPx(220);
		const height = menu.offsetHeight || uiPx(96);
		const edge = uiPx(8);
		const gap = uiPx(8);
		const left = Math.max(
			edge,
			Math.min(
				window.innerWidth - width - edge,
				rect.left + rect.width / 2 - width / 2
			)
		);
		let top = rect.top - height - gap;
		if (top < edge) top = Math.min(window.innerHeight - height - edge, rect.bottom + gap);
		menu.style.left = `${Math.round(left)}px`;
		menu.style.top = `${Math.max(edge, Math.round(top))}px`;
	}

	function ensureShareMenu() {
		if (menuRoot) return menuRoot;
		const menu = document.createElement("div");
		menu.id = SHARE_MENU_ID;
		menu.className = "fairy-post-share-menu";
		menu.setAttribute("role", "menu");
		menu.setAttribute("aria-label", "FairyPost 分享链接");
		menu.hidden = true;
		menu.innerHTML = `
	<button type="button" role="menuitem" data-share-link="github">Github链接</button>
	<button type="button" role="menuitem" data-share-link="tampermonkey">Tampermonkey安装链接</button>
	<button type="button" role="menuitem" data-share-link="userscripts">Userscripts安装链接</button>`;
		menu.addEventListener("click", (event) => {
			const target = event.target instanceof Element ? event.target : null;
			const option = target?.closest("[data-share-link]");
			if (!option) return;
			event.preventDefault();
			event.stopPropagation();
			const text = {
				github: SHARE_GITHUB_TEXT,
				tampermonkey: SHARE_TAMPERMONKEY_TEXT,
				userscripts: SHARE_USERSCRIPTS_TEXT,
			}[option.dataset.shareLink];
			if (!text) return;
			closeShareMenu();
			void copyShareLink(text);
		});
		document.body.appendChild(menu);
		menuRoot = menu;
		return menu;
	}

	function closeShareMenu() {
		if (!menuRoot) return;
		const menu = menuRoot;
		menu.hidden = true;
		updateShareButtonState(false);
	}

	function toggleShareMenu(anchor = getShareAnchor()) {
		const menu = ensureShareMenu();
		if (!menu.hidden) {
			closeShareMenu();
			return;
		}
		app.panels.closeAll("share");
		menu.hidden = false;
		updateShareButtonState(true);
		positionShareMenu(anchor);
		requestAnimationFrame(() => positionShareMenu(anchor));
	}

	function showShareToast(text) {
		let toast = document.getElementById("fairy-post-share-toast");
		if (!toast) {
			toast = document.createElement("div");
			toast.id = "fairy-post-share-toast";
			toast.hidden = true;
			document.body.appendChild(toast);
		}
		toast.textContent = text;
		toast.hidden = false;

		const anchor = getShareAnchor();
		if (anchor) {
			const rect = anchor.getBoundingClientRect();
			const edge = uiPx(8);
			const left = Math.max(
				edge,
				Math.min(
					window.innerWidth - toast.offsetWidth - edge,
					rect.left + rect.width / 2 - toast.offsetWidth / 2
				)
			);
			const top = Math.max(edge, rect.top - toast.offsetHeight - edge);
			toast.style.left = `${left}px`;
			toast.style.top = `${top}px`;
		}

		clearTimeout(toastTimer);
		toastTimer = setTimeout(() => {
			toast.hidden = true;
			toastTimer = null;
		}, 2000);
	}

	function hideShareToast() {
		clearTimeout(toastTimer);
		toastTimer = null;
		const toast = document.getElementById("fairy-post-share-toast");
		if (toast) toast.hidden = true;
	}

	function isOpen() {
		return Boolean(menuRoot && !menuRoot.hidden);
	}

	function isTarget(target) {
		return Boolean(
			app.ui.getLauncher("share")?.contains(target)
			|| menuRoot?.contains(target)
			|| (target instanceof Element && target.closest("[data-v2-share]"))
		);
	}

	function closeIfOutside(target) {
		if (!menuRoot || menuRoot.hidden) return;
		if (!isTarget(target)) closeShareMenu();
	}

	function cleanup() {
		clearTimeout(toastTimer);
		toastTimer = null;
		const toast = document.getElementById("fairy-post-share-toast");
		if (toast) toast.remove();
		menuRoot?.remove();
		menuRoot = null;
	}

	return {
		panel: {
			isOpen,
			close: closeShareMenu,
			position: () => positionShareMenu(),
			isTarget,
		},
		toggle: toggleShareMenu,
		close: closeShareMenu,
		isOpen,
		isTarget,
		closeIfOutside,
		hideToast: hideShareToast,
		cleanup,
	};
}
