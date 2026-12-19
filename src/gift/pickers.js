import {
	getNickname,
} from "../core/utils.js";
import {
	hasPeer,
} from "../peer/presence.js";
import {
	GIFT_ACCEPT_SELECTOR,
	GIFT_ACTION_SELECTOR,
	GIFT_CLOSE_SELECTOR,
	GIFT_REJECT_SELECTOR,
	GIFT_ROW_ATTR,
	cloneJson,
	getCraftingCapacity,
	getWardrobeCapacity,
	giftState,
	selfMemberNumber,
} from "./base.js";
import {
	renderItemPreview,
} from "./preview.js";
import {
	sendGift,
} from "./send.js";
import {
	requestOnlineFriends,
} from "./transport.js";
import {
	applyGiftTheme,
	closeGiftConfirm,
	closeGiftPanel,
	closeGiftPicker,
	closeReceivedGiftPanel,
	ensureConfirm,
	ensurePicker,
	positionGiftPicker,
	removeReceivedGift,
	renderGiftPanel,
	renderReceivedPanel,
	setGiftStatus,
	updateGiftBadge,
} from "./ui.js";

export function pluginCharacters() {
	const list = Array.isArray(window.ChatRoomCharacter) ? window.ChatRoomCharacter : [];
	const self = selfMemberNumber();
	return list.filter((character) => {
		const member = Number(character?.MemberNumber) || 0;
		return member && member !== self && hasPeer(member);
	});
}

export function onGiftPanelClick(event) {
	const target = event.target instanceof Element ? event.target : null;
	if (!target) return;
	if (target.closest(GIFT_CLOSE_SELECTOR)) {
		closeGiftPanel();
		return;
	}
	if (giftState.giftSending) return;
	const action = target.closest(GIFT_ACTION_SELECTOR);
	if (!action) return;
	const value = action.getAttribute("data-gift-action");
	if (value === "target") openTargetPicker();
	else if (value === "online-friend") void openOnlineFriendPicker();
	else if (value === "outfit") openOutfitPicker("send");
	else if (value === "craft") openCraftPicker("send");
	else if (value === "send") sendGift();
}

export function openTargetPicker() {
	const characters = pluginCharacters();
	const items = characters.map((character) => {
		const name = getNickname(character);
		return {
			key: String(character.MemberNumber),
			label: name,
			detail: `#${character.MemberNumber}`,
			onSelect: () => {
				giftState.giftDraft.target = character;
				giftState.giftDraft.targetSource = "room";
				closeGiftPicker();
				renderGiftPanel();
				setGiftStatus("");
			},
		};
	});
	openPicker("选择角色", items, "暂无可选择的插件角色", "character", "send");
}

export async function openOnlineFriendPicker() {
	setGiftStatus("正在获取在线好友...");
	let friends;
	try {
		friends = await requestOnlineFriends();
	} catch (error) {
		console.warn("[FairyPost] online friend query failed", error);
		setGiftStatus("在线好友列表获取失败", true);
		return;
	}
	if (!giftState.giftPanel || giftState.giftPanel.hidden) return;
	setGiftStatus("");
	const items = friends.map((friend) => ({
		key: `online-${friend.MemberNumber}`,
		label: friend.Nickname,
		detail: `#${friend.MemberNumber}`,
		onSelect: () => {
			giftState.giftDraft.target = friend;
			giftState.giftDraft.targetSource = "online";
			renderGiftPanel();
			setGiftStatus("");
		},
	}));
	openPicker("在线好友", items, "暂无在线好友", "list", "send");
}

export function openOutfitPicker(mode, gift = null) {
	if (mode === "send") {
		const wardrobe = Array.isArray(window.Player?.Wardrobe) ? window.Player.Wardrobe : [];
		const names = Array.isArray(window.Player?.WardrobeCharacterNames)
			? window.Player.WardrobeCharacterNames
			: [];
		const items = [];
		const capacity = getWardrobeCapacity();
		for (let slot = 0; slot < capacity; slot++) {
			const outfit = wardrobe[slot];
			if (!outfit) continue;
			const name = names[slot] || `套装 ${slot + 1}`;
			const displayName = `${slot + 1}.${name}`;
			items.push({
				key: String(slot),
				label: displayName,
				detail: `衣柜位置 ${slot + 1}`,
				preview: { kind: "outfit", data: outfit, name: displayName },
				onSelect: () => {
					giftState.giftDraft.item = {
						kind: "outfit",
						data: cloneJson(outfit),
						name,
					};
					closeGiftPicker();
					renderGiftPanel();
					setGiftStatus("");
				},
			});
		}
		openPicker("选择衣柜套装", items, "衣柜中没有套装", "grid", "send");
		return;
	}
	const wardrobe = Array.isArray(window.Player?.Wardrobe) ? window.Player.Wardrobe : [];
	const names = Array.isArray(window.Player?.WardrobeCharacterNames)
		? window.Player.WardrobeCharacterNames
		: [];
	const size = getWardrobeCapacity();
	const items = [];
	for (let slot = 0; slot < size; slot++) {
		const occupied = Boolean(wardrobe[slot]);
		const name = names[slot] || "";
		const displayName = occupied
			? `${slot + 1}.${name || "套装"}`
			: `${slot + 1}.空位置`;
		items.push({
			key: String(slot),
			label: displayName,
			detail: occupied ? name || "已有套装" : "空位置",
			preview: occupied
				? { kind: "outfit", data: wardrobe[slot], name: displayName }
				: { kind: "none", name: displayName },
			onSelect: () => {
				closeGiftPicker();
				acceptGiftAt(gift, "outfit", slot, occupied, name || `套装 ${slot + 1}`);
			},
		});
	}
	openPicker("选择放入的衣柜位置", items, "没有可用的衣柜位置", "grid", "received");
}

export function openCraftPicker(mode, gift = null) {
	const crafting = Array.isArray(window.Player?.Crafting) ? window.Player.Crafting : [];
	if (mode === "send") {
		const items = [];
		const capacity = getCraftingCapacity();
		for (let slot = 0; slot < capacity; slot++) {
			const craft = crafting[slot];
			if (!craft) continue;
			const name = craft.Name || craft.Item || `制作物品 ${slot + 1}`;
			const displayName = `${slot + 1}.${name}`;
			items.push({
				key: String(slot),
				label: displayName,
				detail: `制作栏位置 ${slot + 1}`,
				preview: { kind: "craft", data: craft, name: displayName },
				onSelect: () => {
					giftState.giftDraft.item = {
						kind: "craft",
						data: cloneJson(craft),
						name,
					};
					closeGiftPicker();
					renderGiftPanel();
					setGiftStatus("");
				},
			});
		}
		openPicker("选择制作物品", items, "制作栏中没有物品", "grid", "send");
		return;
	}
	const items = [];
	const size = getCraftingCapacity();
	for (let slot = 0; slot < size; slot++) {
		const craft = crafting[slot];
		const name = craft ? (craft.Name || craft.Item || `制作物品 ${slot + 1}`) : "";
		const displayName = craft ? `${slot + 1}.${name}` : `${slot + 1}.空位置`;
		items.push({
			key: String(slot),
			label: displayName,
			detail: craft ? name : "空位置",
			preview: craft
				? { kind: "craft", data: craft, name: displayName }
				: { kind: "none", name: displayName },
			onSelect: () => {
				closeGiftPicker();
				acceptGiftAt(gift, "craft", slot, Boolean(craft), name || `制作物品 ${slot + 1}`);
			},
		});
	}
	openPicker("选择放入的制作栏位置", items, "没有可用的制作栏位置", "grid", "received");
}

export function openPicker(title, items, emptyText, layout = "list", anchor = "send") {
	const picker = ensurePicker();
	applyGiftTheme(picker);
	giftState.giftPickerAnchor = anchor === "received" ? "received" : "send";
	giftState.giftPickerLayout = layout;
	picker.classList.toggle("is-character", layout === "character");
	picker.classList.toggle("is-list", layout === "list");
	picker.classList.toggle("is-grid", layout === "grid");
	if (giftState.giftPanel && !giftState.giftPanel.hidden) {
		giftState.giftPanel.hidden = true;
		giftState.giftPanelHiddenByPicker = true;
	}
	const titleElement = picker.querySelector("[data-gift-picker-title]");
	const list = picker.querySelector("[data-gift-picker-list]");
	if (titleElement) titleElement.textContent = title;
	if (list) {
		list.classList.toggle("is-grid", layout === "grid");
		list.replaceChildren();
		if (!items.length) {
			const empty = document.createElement("div");
			empty.className = "fairy-post-gift-picker-empty";
			empty.textContent = emptyText;
			list.appendChild(empty);
		} else {
			for (const item of items) {
				const button = document.createElement("button");
				button.type = "button";
				button.className = layout === "grid"
					? "fairy-post-gift-picker-cell"
					: "fairy-post-gift-picker-row";
				button.dataset.giftPickerKey = item.key;
				if (item.preview) {
					const preview = document.createElement("div");
					preview.className = "fairy-post-gift-picker-preview";
					renderItemPreview(preview, item.preview);
					button.appendChild(preview);
				}
				if (layout !== "grid") {
					const info = document.createElement("div");
					info.className = "fairy-post-gift-picker-info";
					const label = document.createElement("div");
					label.className = "fairy-post-gift-picker-label";
					label.textContent = item.label;
					const detail = document.createElement("div");
					detail.className = "fairy-post-gift-picker-detail";
					detail.textContent = item.detail || "";
					info.append(label, detail);
					button.appendChild(info);
				}
				button.addEventListener("click", () => {
					item.onSelect();
					closeGiftPicker();
				});
				list.appendChild(button);
			}
		}
	}
	picker.hidden = false;
	positionGiftPicker();
	requestAnimationFrame(() => {
		if (picker.hidden) return;
		picker.classList.add("is-open");
		positionGiftPicker();
	});
	giftState.giftPickerContext = { title, items, emptyText };
}

export function onPickerClick(event) {
	const target = event.target instanceof Element ? event.target : null;
	if (!target) return;
	if (target.closest("[data-gift-picker-close]")) closeGiftPicker();
}

export function showConfirm(message, onConfirm) {
	const modal = ensureConfirm();
	applyGiftTheme(modal);
	const messageElement = modal.querySelector("[data-gift-confirm-message]");
	if (messageElement) messageElement.textContent = message;
	modal.hidden = false;
	giftState.giftConfirmContext = { onConfirm };
}

export function onConfirmClick(event) {
	const target = event.target instanceof Element ? event.target : null;
	if (!target) return;
	if (target.closest("[data-gift-confirm-cancel]")) {
		closeGiftConfirm();
		return;
	}
	if (target.closest("[data-gift-confirm-ok]")) {
		const callback = giftState.giftConfirmContext?.onConfirm;
		closeGiftConfirm();
		if (typeof callback === "function") callback();
	}
}

export function onReceivedPanelClick(event) {
	const target = event.target instanceof Element ? event.target : null;
	if (!target) return;
	if (target.closest(GIFT_CLOSE_SELECTOR)) {
		closeReceivedGiftPanel();
		return;
	}
	const reject = target.closest(GIFT_REJECT_SELECTOR);
	if (reject) {
		const row = reject.closest(`[${GIFT_ROW_ATTR}]`);
		const id = row?.getAttribute(GIFT_ROW_ATTR);
		if (id) {
			removeReceivedGift(id);
			renderReceivedPanel();
			updateGiftBadge();
		}
		return;
	}
	const accept = target.closest(GIFT_ACCEPT_SELECTOR);
	if (accept) {
		const row = accept.closest(`[${GIFT_ROW_ATTR}]`);
		const id = row?.getAttribute(GIFT_ROW_ATTR);
		const gift = giftState.receivedGifts.find((entry) => entry.id === id);
		if (!gift) return;
		if (gift.kind === "outfit") openOutfitPicker("accept", gift);
		else openCraftPicker("accept", gift);
	}
}

export function acceptGiftAt(gift, kind, slot, occupied, existingName) {
	if (!gift || !window.Player) return;
	const perform = () => {
		if (kind === "outfit") {
			if (!Array.isArray(window.Player.Wardrobe)) window.Player.Wardrobe = [];
			if (!Array.isArray(window.Player.WardrobeCharacterNames)) window.Player.WardrobeCharacterNames = [];
			if (typeof window.WardrobeFixLength === "function") window.WardrobeFixLength();
			while (window.Player.Wardrobe.length <= slot) window.Player.Wardrobe.push(null);
			while (window.Player.WardrobeCharacterNames.length <= slot) window.Player.WardrobeCharacterNames.push("");
			window.Player.Wardrobe[slot] = cloneJson(gift.data);
			window.Player.WardrobeCharacterNames[slot] = gift.name || `礼物 ${slot + 1}`;
			try {
				if (window.ServerAccountUpdate && typeof window.CharacterCompressWardrobe === "function") {
					window.ServerAccountUpdate.QueueData({
						Wardrobe: window.CharacterCompressWardrobe(window.Player.Wardrobe),
						WardrobeCharacterNames: window.Player.WardrobeCharacterNames,
					});
				}
			} catch {

			}
		} else {
			if (!Array.isArray(window.Player.Crafting)) window.Player.Crafting = [];
			while (window.Player.Crafting.length <= slot) window.Player.Crafting.push(null);
			window.Player.Crafting[slot] = cloneJson(gift.data);
			try {
				if (typeof window.CraftingSaveServer === "function") window.CraftingSaveServer();
			} catch {

			}
		}
		removeReceivedGift(gift.id);
		renderReceivedPanel();
		updateGiftBadge();
		setGiftStatus(kind === "outfit"
			? `已放入衣柜位置 ${slot + 1}`
			: `已放入制作栏位置 ${slot + 1}`);
	};
	if (occupied) {
		showConfirm(
			`位置 ${slot + 1}${existingName ? `（${existingName}）` : ""}已有内容，确定覆盖吗？`,
			perform,
		);
	} else {
		perform();
	}
}
