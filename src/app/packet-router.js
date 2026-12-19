export function createPacketRouter() {
	const routes = new Map();

	return {
		register(content, handler) {
			if (typeof content !== "string" || !content) {
				throw new Error("Packet router content must be a non-empty string");
			}
			if (typeof handler !== "function") {
				throw new Error(`Packet route for ${content} must be a function`);
			}
			if (routes.has(content)) {
				throw new Error(`Duplicate packet route: ${content}`);
			}
			routes.set(content, handler);
		},

		has(content) {
			return routes.has(content);
		},

		dispatch(content, data, sender) {
			const handler = routes.get(content);
			if (!handler) return false;
			handler(data, sender);
			return true;
		},
	};
}
