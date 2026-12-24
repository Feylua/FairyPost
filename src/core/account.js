export function currentMoney() {
	return Math.max(0, Math.floor(Number(window.Player?.Money) || 0));
}

export function changeMoney(delta) {
	const amount = Math.trunc(Number(delta) || 0);
	if (!amount || !window.Player) return;

	if (amount < 0 && typeof window.CharacterChangeMoney === "function") {
		window.CharacterChangeMoney(window.Player, amount);
		return;
	}

	window.Player.Money = Math.max(0, currentMoney() + amount);
	if (typeof window.ServerPlayerSync === "function") window.ServerPlayerSync();
}
