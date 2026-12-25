export function trimHistory(history, limit) {
	if (!Array.isArray(history)) return history;
	if (limit == null || !Number.isFinite(Number(limit))) return history;
	const max = Math.max(0, Math.floor(Number(limit)));
	if (history.length > max) {
		history.splice(0, history.length - max);
	}
	return history;
}

export function formatUndoButtonText(count, limit) {
	const steps = Math.max(0, Math.floor(Number(count) || 0));
	if (limit == null || !Number.isFinite(Number(limit))) {
		return `撤销 ${steps > 99 ? "99+" : steps}`;
	}
	return `撤销 ${steps}/${Number(limit)}`;
}
