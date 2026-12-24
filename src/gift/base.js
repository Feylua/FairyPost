export const GIFT_CLOSE_SELECTOR = "[data-gift-close]";
export const GIFT_ACTION_SELECTOR = "[data-gift-action]";
export const GIFT_REJECT_SELECTOR = "[data-gift-reject]";
export const GIFT_ACCEPT_SELECTOR = "[data-gift-accept]";
export const GIFT_ROW_ATTR = "data-gift-id";

export const giftState = {
	giftPanelCloseOthers: null,
	pendingGiftDeliveries: new Map(),
	pendingBeepGiftReceives: new Map(),
	onlineFriendWaiters: [],
	onlineFriendRequestInFlight: false,
	onlineFriendRequestTimer: null,
	giftSending: false,
	assetByNameCache: null,
	assetByNameSignature: "",
	giftPanel: null,
	receivedGiftPanel: null,
	giftPicker: null,
	giftConfirm: null,
	receivedGifts: [],
	giftDraft: {
		target: null,
		item: null,
		status: "",
		targetSource: null,
	},
	giftPanelHiddenByPicker: false,
	giftPickerAnchor: "send",
	giftPickerLayout: "list",
	giftPickerContext: null,
	giftConfirmContext: null,
	giftPickerMode: null,
};

export function setGiftPanelCloseOthers(callback) {
	giftState.giftPanelCloseOthers = typeof callback === "function" ? callback : null;
}

export function closeOtherPanelsForGift() {
	try {
		giftState.giftPanelCloseOthers?.();
	} catch {

	}
}

export function escapeHtml(value) {
	return String(value ?? "").replace(/[&<>"']/g, (char) => ({
		"&": "&amp;",
		"<": "&lt;",
		">": "&gt;",
		'"': "&quot;",
		"'": "&#39;",
	})[char]);
}

export function selfMemberNumber() {
	return Number(window.Player?.MemberNumber) || 0;
}

export function makeGiftId() {
	return `g-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

export function positiveCapacity(value) {
	const number = Number(value);
	if (!Number.isFinite(number) || number <= 0) return 0;
	return Math.floor(number);
}

export function getWardrobeCapacity() {
	const sizes = [];
	try {
		if (typeof WardrobeSize !== "undefined") sizes.push(positiveCapacity(WardrobeSize));
	} catch {

	}
	try {
		if (typeof window.WardrobeSize !== "undefined") {
			sizes.push(positiveCapacity(window.WardrobeSize));
		}
	} catch {

	}
	if (Array.isArray(window.Player?.Wardrobe)) {
		sizes.push(positiveCapacity(window.Player.Wardrobe.length));
	}
	return Math.max(24, ...sizes);
}

export function getCraftingCapacity() {
	const sizes = [];
	try {
		if (typeof CraftingSlotMax !== "undefined") sizes.push(positiveCapacity(CraftingSlotMax));
	} catch {

	}
	try {
		if (typeof window.CraftingSlotMax !== "undefined") {
			sizes.push(positiveCapacity(window.CraftingSlotMax));
		}
	} catch {

	}
	if (Array.isArray(window.Player?.Crafting)) {
		sizes.push(positiveCapacity(window.Player.Crafting.length));
	}
	return Math.max(200, ...sizes);
}

export function cloneJson(value) {
	try {
		return JSON.parse(JSON.stringify(value));
	} catch {
		return null;
	}
}
