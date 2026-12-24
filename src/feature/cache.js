import { CACHE_MODAL_ID } from "../constants.js";

export function createCacheFeature(app, cleanup) {
	let modalRoot = null;

	function createCacheModal() {
		if (modalRoot) return;

		const modal = document.createElement("div");
		modal.id = CACHE_MODAL_ID;
		modal.hidden = true;
		modal.innerHTML = `
	<div class="fairy-post-cache-box">
	<div class="fairy-post-cache-title">清除缓存</div>
	<div class="fairy-post-cache-message">是否清除所有超过2分钟前的涂鸦、语音、文件和收到的礼物，并清理其他角色的气泡图片缓存？</div>
	<div class="fairy-post-cache-actions">
		<button type="button" data-cache-action="cancel">取消</button>
		<button type="button" data-cache-action="confirm">确定</button>
	</div>
	</div>`;

		modal.addEventListener("click", (event) => {
			const target = event.target instanceof Element ? event.target : null;
			const button = target?.closest("[data-cache-action]");
			if (button) {
				if (button.dataset.cacheAction === "confirm") {
					confirmClearCache();
				} else {
					closeCacheModal();
				}
				return;
			}

			if (target === modal) closeCacheModal();
		});

		document.body.appendChild(modal);
		modalRoot = modal;
	}

	function openCacheModal() {
		createCacheModal();
		if (!modalRoot) return;

		app.ui.closeMenus();
		modalRoot.hidden = false;
		app.ui.getLauncher("cache")?.setAttribute("aria-expanded", "true");

		requestAnimationFrame(() => {
			const cancel = modalRoot?.querySelector('[data-cache-action="cancel"]');
			cancel?.focus();
		});
	}

	function closeCacheModal() {
		if (!modalRoot) return;
		modalRoot.hidden = true;
		app.ui.getLauncher("cache")?.setAttribute("aria-expanded", "false");
	}

	function confirmClearCache() {
		closeCacheModal();
		cleanup.clearOldMedia(2 * 60 * 1000);
		cleanup.purgeOldGifts();
		cleanup.cleanupBubbleImageCache();
	}

	function isOpen() {
		return Boolean(modalRoot && !modalRoot.hidden);
	}

	function dispose() {
		modalRoot?.remove();
		modalRoot = null;
	}

	return {
		open: openCacheModal,
		close: closeCacheModal,
		isOpen,
		cleanup: dispose,
	};
}
