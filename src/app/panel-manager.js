export function createPanelManager() {
	const panels = new Map();

	function each(callback) {
		for (const [key, panel] of panels) callback(key, panel);
	}

	return {
		register(key, panel) {
			if (typeof key !== "string" || !key) {
				throw new Error("Panel key must be a non-empty string");
			}
			if (!panel || typeof panel.close !== "function" || typeof panel.isOpen !== "function") {
				throw new Error(`Panel ${key} must provide close() and isOpen()`);
			}
			if (panels.has(key)) {
				throw new Error(`Duplicate panel: ${key}`);
			}
			panels.set(key, panel);
		},

		get(key) {
			return panels.get(key) || null;
		},

		isOpen(key) {
			return Boolean(panels.get(key)?.isOpen());
		},

		isAnyOpen() {
			for (const panel of panels.values()) {
				if (panel.isOpen()) return true;
			}
			return false;
		},

		isInsideAny(target) {
			for (const panel of panels.values()) {
				if (typeof panel.isTarget === "function" && panel.isTarget(target)) return true;
			}
			return false;
		},

		close(key) {
			panels.get(key)?.close();
		},

		closeAll(exceptKey = null) {
			each((key, panel) => {
				if (key !== exceptKey) panel.close();
			});
		},

		positionOpen() {
			each((key, panel) => {
				if (panel.isOpen()) panel.position?.();
			});
		},

		tickOpen() {
			each((key, panel) => {
				if (panel.isOpen()) panel.tick?.();
			});
		},

		dispose() {
			each((key, panel) => {
				panel.dispose?.();
			});
		},
	};
}
