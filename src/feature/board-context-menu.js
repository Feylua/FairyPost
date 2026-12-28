import { FOLDER_ICON, FOLDER_MENU_ICON } from "../peer/icon.js";

export function createBoardContextMenu({ pluginId, contextType, copy, paste }) {
	let menuApi = null;

	function invoke(action) {
		try {
			void Promise.resolve(action()).catch((error) => {
				console.warn("[FairyPost] board context menu action failed", error);
			});
		} catch (error) {
			console.warn("[FairyPost] board context menu action failed", error);
		}
	}

	function install() {
		if (menuApi) return true;
		if (!window.ContextualMenu || typeof window.ContextualMenu.registerPlugin !== "function") {
			return false;
		}
		try {
			const api = window.ContextualMenu.registerPlugin(pluginId, "FairyPost");
			if (!api) return false;
			api.registerItems(contextType, () => [
				{
					type: "button",
					label: "复制",
					icon: FOLDER_MENU_ICON || FOLDER_ICON,
					callback: () => invoke(copy),
				},
				{
					type: "button",
					label: "粘贴",
					icon: FOLDER_MENU_ICON || FOLDER_ICON,
					callback: () => invoke(paste),
				},
			]);
			menuApi = api;
			return true;
		} catch (error) {
			console.warn("[FairyPost] board contextual menu registration failed", error);
			return false;
		}
	}

	function show(event) {
		if (!install()) return false;
		if (!window.ContextualMenu || typeof window.ContextualMenu.show !== "function") {
			return false;
		}
		try {
			return Boolean(window.ContextualMenu.show(contextType, {}, { event }));
		} catch (error) {
			console.warn("[FairyPost] board contextual menu show failed", error);
			return false;
		}
	}

	function cleanup() {
		try {
			menuApi?.unload?.();
		} catch (error) {
			console.warn("[FairyPost] board contextual menu unload failed", error);
		}
		menuApi = null;
	}

	return { install, show, cleanup };
}
