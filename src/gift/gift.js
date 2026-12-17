import {
	ACTION_PLACEHOLDER,
	GIFT_BADGE_FLOATING_ID,
	GIFT_BADGE_ID,
	GIFT_ACK_BEEP_TYPE,
	GIFT_BEEP_CHUNK_CHARS,
	GIFT_BEEP_BURST,
	GIFT_BEEP_BURST_PAUSE_MS,
	GIFT_BEEP_MESSAGE_LIMIT,
	GIFT_BEEP_QUERY_TIMEOUT_MS,
	GIFT_BEEP_RECEIVE_TIMEOUT_MS,
	GIFT_BEEP_TYPE,
	GIFT_CONFIRM_ID,
	GIFT_CONTENT,
	GIFT_ACK_CONTENT,
	GIFT_DELIVERY_TIMEOUT_MS,
	GIFT_LAUNCHER_ID,
	GIFT_PANEL_ID,
	GIFT_PICKER_ID,
	GIFT_RETENTION_MS,
	MAX_GIFT_B64_CHARS,
	MAX_GIFT_BEEP_CHUNKS,
	MAX_RECEIVED_GIFTS,
	MOD_VERSION,
	PROTO,
	RECEIVED_GIFT_LAUNCHER_ID,
	RECEIVED_GIFT_PANEL_ID,
} from "../constants.js";
import { state } from "../core/state.js";
import { getNickname } from "../core/utils.js";

const GIFT_CLOSE_SELECTOR = "[data-gift-close]";
const GIFT_ACTION_SELECTOR = "[data-gift-action]";
const GIFT_REJECT_SELECTOR = "[data-gift-reject]";
const GIFT_ACCEPT_SELECTOR = "[data-gift-accept]";
const GIFT_ROW_ATTR = "data-gift-id";
let giftPanelCloseOthers = null;

export function setGiftPanelCloseOthers(callback) {
	giftPanelCloseOthers = typeof callback === "function" ? callback : null;
}

function closeOtherPanelsForGift() {
	try {
		giftPanelCloseOthers?.();
	} catch {
		/* ignore */
	}
}

function escapeHtml(value) {
	return String(value ?? "").replace(/[&<>"']/g, (char) => ({
		"&": "&amp;",
		"<": "&lt;",
		">": "&gt;",
		'"': "&quot;",
		"'": "&#39;",
	})[char]);
}

function selfMemberNumber() {
	return Number(window.Player?.MemberNumber) || 0;
}

function makeGiftId() {
	return `g-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

function positiveCapacity(value) {
	const number = Number(value);
	if (!Number.isFinite(number) || number <= 0) return 0;
	return Math.floor(number);
}

function getWardrobeCapacity() {
	const sizes = [];
	try {
		if (typeof WardrobeSize !== "undefined") sizes.push(positiveCapacity(WardrobeSize));
	} catch {
		/* ignore */
	}
	try {
		if (typeof window.WardrobeSize !== "undefined") {
			sizes.push(positiveCapacity(window.WardrobeSize));
		}
	} catch {
		/* ignore */
	}
	if (Array.isArray(window.Player?.Wardrobe)) {
		sizes.push(positiveCapacity(window.Player.Wardrobe.length));
	}
	return Math.max(24, ...sizes);
}

function getCraftingCapacity() {
	const sizes = [];
	try {
		if (typeof CraftingSlotMax !== "undefined") sizes.push(positiveCapacity(CraftingSlotMax));
	} catch {
		/* ignore */
	}
	try {
		if (typeof window.CraftingSlotMax !== "undefined") {
			sizes.push(positiveCapacity(window.CraftingSlotMax));
		}
	} catch {
		/* ignore */
	}
	if (Array.isArray(window.Player?.Crafting)) {
		sizes.push(positiveCapacity(window.Player.Crafting.length));
	}
	return Math.max(200, ...sizes);
}

const pendingGiftDeliveries = new Map();
const pendingBeepGiftReceives = new Map();
const onlineFriendWaiters = [];
let onlineFriendRequestInFlight = false;
let onlineFriendRequestTimer = null;
let giftSending = false;

function sendGiftChatNotice(text) {
	try {
		if (typeof window.ChatRoomSendLocal === "function") {
			window.ChatRoomSendLocal(String(text));
		}
	} catch (error) {
		console.warn("[FairyPost] gift delivery notice failed", error);
	}
}

function completeGiftDelivery(giftId, member) {
	const id = typeof giftId === "string" ? giftId.trim() : "";
	const targetMember = Number(member) || 0;
	if (!id || !targetMember) return false;
	const pending = pendingGiftDeliveries.get(id);
	if (!pending || pending.targetMemberNumber !== targetMember) return false;
	clearTimeout(pending.timer);
	pendingGiftDeliveries.delete(id);
	sendGiftChatNotice(`${pending.targetName}#${pending.targetMemberNumber} 已收到你的礼物`);
	return true;
}

function trackGiftDelivery(giftId, target) {
	const member = Number(target?.MemberNumber) || 0;
	if (!giftId || !member) return;
	const previous = pendingGiftDeliveries.get(giftId);
	if (previous) clearTimeout(previous.timer);
	const targetName = getNickname(target);
	const timer = window.setTimeout(() => {
		const pending = pendingGiftDeliveries.get(giftId);
		if (!pending) return;
		pendingGiftDeliveries.delete(giftId);
		sendGiftChatNotice(
			`${pending.targetName}#${pending.targetMemberNumber} 未收到你的礼物，可能是插件版本不兼容或网络波动`,
		);
	}, GIFT_DELIVERY_TIMEOUT_MS);
	pendingGiftDeliveries.set(giftId, {
		targetName,
		targetMemberNumber: member,
		timer,
	});
}

function parseGiftBeepMessage(message) {
	if (typeof message !== "string" || !message) return null;
	try {
		const value = JSON.parse(message);
		return value && typeof value === "object" && !Array.isArray(value) ? value : null;
	} catch {
		return null;
	}
}

function isGiftBeepVersionCompatible(value) {
	const current = /^(\d+)\.(\d+)\.(\d+)/.exec(String(MOD_VERSION || ""));
	const version = /^(\d+)\.(\d+)\.(\d+)/.exec(String(value || ""));
	return Boolean(current && version && current[1] === version[1] && current[2] === version[2]);
}

function sendGiftAck(member, giftId, transport = "chat") {
	const target = Number(member) || 0;
	const id = typeof giftId === "string" ? giftId.trim() : "";
	if (!target || !id) return;
	if (transport === "beep") {
		try {
			window.ServerSend("AccountBeep", {
				MemberNumber: target,
				BeepType: GIFT_ACK_BEEP_TYPE,
				IsSecret: true,
				Message: JSON.stringify({
					V: PROTO,
					MV: MOD_VERSION,
					ID: id,
					K: "delivered",
				}),
			});
		} catch (error) {
			console.warn("[FairyPost] gift beep ack failed", error);
		}
		return;
	}
	try {
		window.ServerSend("ChatRoomChat", {
			Type: "Hidden",
			Content: GIFT_ACK_CONTENT,
			Target: target,
			Dictionary: [{
				Tag: GIFT_ACK_CONTENT,
				V: PROTO,
				MV: MOD_VERSION,
				ID: id,
				To: target,
				K: "delivered",
			}],
		});
	} catch (error) {
		console.warn("[FairyPost] gift ack failed", error);
	}
}

export function handleGiftAckPacket(data, sender) {
	if (!data || data.Content !== GIFT_ACK_CONTENT) return false;
	const entry = Array.isArray(data.Dictionary)
		? data.Dictionary.find((item) => item && item.Tag === GIFT_ACK_CONTENT)
		: null;
	if (!entry || entry.V !== PROTO) return true;
	const member = Number(sender?.MemberNumber) || 0;
	if (!member || member === selfMemberNumber()) return true;
	if (entry.To != null && Number(entry.To) !== selfMemberNumber()) return true;
	const giftId = typeof entry.ID === "string" ? entry.ID.trim() : "";
	if (!giftId) return true;
	completeGiftDelivery(giftId, member);
	return true;
}

function handleGiftBeepAck(data) {
	const member = Number(data?.MemberNumber) || 0;
	if (!member || member === selfMemberNumber()) return;
	const message = parseGiftBeepMessage(data.Message);
	if (!message || Number(message.V) !== PROTO || !isGiftBeepVersionCompatible(message.MV)) return;
	if (message.K != null && message.K !== "delivered") return;
	const giftId = typeof message.ID === "string" ? message.ID.trim() : "";
	if (!giftId) return;
	completeGiftDelivery(giftId, member);
}

function normalizeOnlineFriends(result) {
	if (!Array.isArray(result)) return [];
	const self = selfMemberNumber();
	const friendNames = window.Player?.FriendNames;
	const friends = new Map();
	for (const entry of result) {
		const member = Number(entry?.MemberNumber) || 0;
		if (!member || member === self) continue;
		const fallback = typeof friendNames?.get === "function" ? friendNames.get(member) : "";
		const name = String(entry?.MemberName || fallback || `#${member}`);
		friends.set(member, {
			MemberNumber: member,
			Nickname: name,
			Name: name,
			IsOnline: true,
		});
	}
	return [...friends.values()].sort((a, b) => a.Nickname.localeCompare(b.Nickname));
}

function finishOnlineFriendRequest(friends, error = null) {
	if (onlineFriendRequestTimer) {
		clearTimeout(onlineFriendRequestTimer);
		onlineFriendRequestTimer = null;
	}
	onlineFriendRequestInFlight = false;
	const waiters = onlineFriendWaiters.splice(0);
	for (const waiter of waiters) {
		if (error) waiter.reject(error);
		else waiter.resolve(friends);
	}
}

export function handleGiftAccountQueryResult(data) {
	if (!data || data.Query !== "OnlineFriends") return false;
	if (!onlineFriendRequestInFlight) return true;
	if (!Array.isArray(data.Result)) {
		finishOnlineFriendRequest([], new Error("Invalid online friend result"));
		return true;
	}
	finishOnlineFriendRequest(normalizeOnlineFriends(data.Result));
	return true;
}

function requestOnlineFriends() {
	return new Promise((resolve, reject) => {
		onlineFriendWaiters.push({ resolve, reject });
		if (onlineFriendRequestInFlight) return;
		onlineFriendRequestInFlight = true;
		onlineFriendRequestTimer = window.setTimeout(() => {
			finishOnlineFriendRequest([], new Error("Online friend query timed out"));
		}, GIFT_BEEP_QUERY_TIMEOUT_MS);
		try {
			if (typeof window.ServerSend !== "function") {
				throw new Error("ServerSend is unavailable");
			}
			window.ServerSend("AccountQuery", { Query: "OnlineFriends" });
		} catch (error) {
			finishOnlineFriendRequest([], error instanceof Error ? error : new Error(String(error)));
		}
	});
}

function cloneJson(value) {
	try {
		return JSON.parse(JSON.stringify(value));
	} catch {
		return null;
	}
}

export function giftIcon(kind) {
	if (kind === "received") {
		return `<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false">
	<path d="M4 12h16v8H4z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/>
	<path d="M3 8.5h18V12H3z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/>
	<path d="M8 8.5 6 4.5h5l1.5 4M16 8.5l2-4h-5L12 8.5M12 8.5V20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>
</svg>`;
	}
	return `<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false">
	<path d="M4 9h16v11H4z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/>
	<path d="M3 5.5h18V9H3z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/>
	<path d="M12 5.5V20M8.5 5.5 7 2.5h5l1 3M15.5 5.5l1.5-3h-5l-1 3" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>
</svg>`;
}

function badgeMarkup(id) {
	return `<span class="fairy-post-gift-badge" id="${id}" hidden>0</span>`;
}

export function createGiftLauncher(kind) {
	const button = document.createElement("button");
	button.type = "button";
	button.id = kind === "received" ? RECEIVED_GIFT_LAUNCHER_ID : GIFT_LAUNCHER_ID;
	button.title = kind === "received" ? "接收礼物" : "赠送礼物";
	button.setAttribute("aria-label", button.title);
	button.innerHTML = kind === "received"
		? `${giftIcon("received")}${badgeMarkup(GIFT_BADGE_FLOATING_ID)}`
		: giftIcon("send");
	button.addEventListener("click", (event) => {
		event.preventDefault();
		event.stopPropagation();
		closeGiftPicker(false);
		closeGiftConfirm();
		if (kind === "received") toggleReceivedGiftPanel();
		else toggleGiftPanel();
	});
	return button;
}

export function updateGiftBadge() {
	const count = state.receivedGifts.length;
	for (const id of [GIFT_BADGE_ID, GIFT_BADGE_FLOATING_ID]) {
		const badge = document.getElementById(id);
		if (!badge) continue;
		badge.textContent = String(count);
		badge.hidden = count <= 0;
	}
}

function ensureGiftPanel() {
	if (state.giftPanel) return state.giftPanel;
	const panel = document.createElement("div");
	panel.id = GIFT_PANEL_ID;
	panel.className = "fairy-post-gift-panel";
	panel.hidden = true;
	panel.innerHTML = `
<div class="fairy-post-gift-header">
	<span>赠送礼物</span>
	<button type="button" data-gift-close title="关闭">×</button>
</div>
<div class="fairy-post-gift-columns">
	<div class="fairy-post-gift-column">
		<div class="fairy-post-gift-preview-block">
			<div class="fairy-post-gift-preview-title">赠送对象</div>
			<div data-gift-target-preview></div>
		</div>
		<div class="fairy-post-gift-buttons">
			<button type="button" data-gift-action="target">房间角色</button>
			<button type="button" data-gift-action="online-friend">在线好友</button>
		</div>
	</div>
	<div class="fairy-post-gift-column">
		<div class="fairy-post-gift-preview-block">
			<div class="fairy-post-gift-preview-title">赠送物品</div>
			<div data-gift-item-preview></div>
		</div>
		<div class="fairy-post-gift-buttons">
			<button type="button" data-gift-action="outfit">衣柜套装</button>
			<button type="button" data-gift-action="craft">制作物品</button>
		</div>
	</div>
</div>
<div class="fairy-post-gift-status" data-gift-status hidden></div>
<button type="button" class="fairy-post-gift-send" data-gift-action="send">发送</button>`;
	panel.addEventListener("click", onGiftPanelClick);
	document.body.appendChild(panel);
	state.giftPanel = panel;
	return panel;
}

function ensureReceivedPanel() {
	if (state.receivedGiftPanel) return state.receivedGiftPanel;
	const panel = document.createElement("div");
	panel.id = RECEIVED_GIFT_PANEL_ID;
	panel.className = "fairy-post-received-gift-panel";
	panel.hidden = true;
	panel.innerHTML = `
<div class="fairy-post-gift-header">
	<span>接收礼物</span>
	<button type="button" data-gift-close title="关闭">×</button>
</div>
<div class="fairy-post-gift-status" data-received-gift-status hidden></div>
<div class="fairy-post-received-gift-list" data-received-gift-list></div>
<div class="fairy-post-received-gift-empty" data-received-gift-empty>暂无礼物</div>`;
	panel.addEventListener("click", onReceivedPanelClick);
	document.body.appendChild(panel);
	state.receivedGiftPanel = panel;
	return panel;
}

function ensurePicker() {
	if (state.giftPicker) return state.giftPicker;
	const picker = document.createElement("div");
	picker.id = GIFT_PICKER_ID;
	picker.className = "fairy-post-gift-picker";
	picker.hidden = true;
	picker.innerHTML = `
<div class="fairy-post-gift-picker-sheet">
	<div class="fairy-post-gift-picker-header">
		<span data-gift-picker-title></span>
		<button type="button" data-gift-picker-close title="关闭">×</button>
	</div>
	<div class="fairy-post-gift-picker-list" data-gift-picker-list></div>
</div>`;
	picker.addEventListener("click", onPickerClick);
	document.body.appendChild(picker);
	state.giftPicker = picker;
	return picker;
}

function ensureConfirm() {
	if (state.giftConfirm) return state.giftConfirm;
	const modal = document.createElement("div");
	modal.id = GIFT_CONFIRM_ID;
	modal.className = "fairy-post-gift-confirm";
	modal.hidden = true;
	modal.innerHTML = `
<div class="fairy-post-gift-confirm-box">
	<div class="fairy-post-gift-confirm-title">覆盖确认</div>
	<div class="fairy-post-gift-confirm-message" data-gift-confirm-message></div>
	<div class="fairy-post-gift-confirm-actions">
		<button type="button" data-gift-confirm-cancel>取消</button>
		<button type="button" data-gift-confirm-ok>覆盖</button>
	</div>
</div>`;
	modal.addEventListener("click", onConfirmClick);
	document.body.appendChild(modal);
	state.giftConfirm = modal;
	return modal;
}

function applyGiftTheme(element) {
	if (element) element.classList.add("fairy-post-gift-floating");
}

function getGiftAnchor(kind) {
	if (state.uiMode === "embedded") {
		return document.querySelector(`[data-v2-gift="${kind}"]`);
	}
	return document.getElementById(kind === "received" ? RECEIVED_GIFT_LAUNCHER_ID : GIFT_LAUNCHER_ID);
}

function positionGiftPanel(panel, kind) {
	if (!panel || panel.hidden) return;
	const button = getGiftAnchor(kind);
	if (!button) {
		panel.style.left = "8px";
		panel.style.top = "auto";
		panel.style.bottom = "150px";
		panel.style.transform = "none";
		return;
	}
	const rect = button.getBoundingClientRect();
	const panelWidth = panel.offsetWidth || 560;
	const left = Math.max(8, Math.min(rect.left - panelWidth / 3, window.innerWidth - panelWidth - 8));
	const bottom = Math.max(8, window.innerHeight - rect.top + 8);
	panel.style.left = `${left}px`;
	panel.style.top = "auto";
	panel.style.bottom = `${bottom}px`;
	panel.style.transform = "none";
	const maxHeight = Math.max(180, rect.top - 16);
	panel.style.maxHeight = `${kind === "received" ? Math.min(420, maxHeight) : maxHeight}px`;
}

function positionGiftPicker() {
	const picker = state.giftPicker;
	if (!picker || picker.hidden) return;
	const button = getGiftAnchor(state.giftPickerAnchor || "send");
	if (!button) {
		picker.style.left = "8px";
		picker.style.top = "auto";
		picker.style.bottom = "150px";
		return;
	}
	const rect = button.getBoundingClientRect();
	const pickerWidth = picker.offsetWidth || 620;
	const left = Math.max(8, Math.min(rect.left - pickerWidth / 3, window.innerWidth - pickerWidth - 8));
	const toolbar = document.getElementById("fairy-post-v2-toolbar");
	const toolbarTop = state.uiMode === "embedded" && toolbar
		? toolbar.getBoundingClientRect().top
		: rect.top;
	const bottom = Math.max(0, window.innerHeight - toolbarTop);
	const available = Math.max(180, toolbarTop - 8);
	picker.style.left = `${left}px`;
	picker.style.top = "auto";
	picker.style.bottom = `${bottom}px`;
	if (state.giftPickerLayout === "grid") {
		const height = Math.min(420, available);
		picker.style.height = `${height}px`;
		picker.style.maxHeight = `${height}px`;
	} else {
		picker.style.height = "auto";
		const cap = state.giftPickerLayout === "character" ? 320 : 360;
		picker.style.maxHeight = `${Math.min(cap, available)}px`;
	}
}

export function positionGiftPanels() {
	positionGiftPanel(state.giftPanel, "send");
	positionGiftPanel(state.receivedGiftPanel, "received");
	positionGiftPicker();
}

export function openGiftPanel() {
	closeOtherPanelsForGift();
	closeReceivedGiftPanel();
	closeGiftPicker(false);
	closeGiftConfirm();
	const panel = ensureGiftPanel();
	applyGiftTheme(panel);
	panel.hidden = false;
	state.giftDraft.status = "";
	renderGiftPanel();
	setGiftStatus("");
	positionGiftPanel(panel, "send");
	requestAnimationFrame(() => positionGiftPanel(panel, "send"));
}

export function closeGiftPanel() {
	if (state.giftPanel) state.giftPanel.hidden = true;
}

export function toggleGiftPanel() {
	if (state.giftPanel && !state.giftPanel.hidden) closeGiftPanel();
	else openGiftPanel();
}

export function openReceivedGiftPanel() {
	closeOtherPanelsForGift();
	closeGiftPanel();
	closeGiftPicker(false);
	closeGiftConfirm();
	const panel = ensureReceivedPanel();
	applyGiftTheme(panel);
	panel.hidden = false;
	renderReceivedPanel();
	setGiftStatus("");
	positionGiftPanel(panel, "received");
	requestAnimationFrame(() => positionGiftPanel(panel, "received"));
}

export function closeReceivedGiftPanel() {
	if (state.receivedGiftPanel) state.receivedGiftPanel.hidden = true;
}

export function toggleReceivedGiftPanel() {
	if (state.receivedGiftPanel && !state.receivedGiftPanel.hidden) closeReceivedGiftPanel();
	else openReceivedGiftPanel();
}

export function closeGiftPicker(restoreGiftPanel = true) {
	const shouldRestore = restoreGiftPanel && state.giftPanelHiddenByPicker;
	if (state.giftPicker) {
		state.giftPicker.hidden = true;
		state.giftPicker.classList.remove("is-open");
	}
	state.giftPickerContext = null;
	state.giftPanelHiddenByPicker = false;
	if (shouldRestore && state.giftPanel) {
		state.giftPanel.hidden = false;
		renderGiftPanel();
		positionGiftPanel(state.giftPanel, "send");
	}
}

export function closeGiftConfirm() {
	if (state.giftConfirm) state.giftConfirm.hidden = true;
	state.giftConfirmContext = null;
}

export function closeGiftUi() {
	closeGiftPanel();
	closeReceivedGiftPanel();
	closeGiftPicker(false);
	closeGiftConfirm();
}

export function isGiftUiTarget(target) {
	return Boolean(
		state.giftPanel?.contains(target)
		|| state.receivedGiftPanel?.contains(target)
		|| state.giftPicker?.contains(target)
		|| state.giftConfirm?.contains(target)
	);
}

function setGiftStatus(message, error = false) {
	state.giftDraft.status = message;
	const element = state.giftPanel?.querySelector("[data-gift-status]");
	if (element) {
		element.textContent = message || "";
		element.hidden = !message;
		element.classList.toggle("is-error", Boolean(error));
	}
	const received = state.receivedGiftPanel?.querySelector("[data-received-gift-status]");
	if (received) {
		received.textContent = message || "";
		received.hidden = !message;
		received.classList.toggle("is-error", Boolean(error));
	}
}

function renderGiftPanel() {
	const panel = state.giftPanel;
	if (!panel) return;
	renderTargetPreview(panel.querySelector("[data-gift-target-preview]"), state.giftDraft.target);
	renderItemPreview(panel.querySelector("[data-gift-item-preview]"), state.giftDraft.item);
}

function renderTargetPreview(container, character) {
	if (!container) return;
	container.replaceChildren();
	const card = document.createElement("div");
	card.className = "fairy-post-gift-preview";
	const icon = document.createElement("div");
	icon.className = "fairy-post-gift-preview-icon fairy-post-gift-target-icon";
	icon.innerHTML = `<svg viewBox="0 0 24 24" width="44" height="44" aria-hidden="true">
		<circle cx="12" cy="8" r="4" fill="none" stroke="currentColor" stroke-width="1.6"/>
		<path d="M4.5 20c.8-4 3.3-6 7.5-6s6.7 2 7.5 6" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>
	</svg>`;
	const name = document.createElement("div");
	name.className = "fairy-post-gift-preview-name";
	name.textContent = character ? getNickname(character) : "未选择";
	card.append(icon, name);
	container.appendChild(card);
}

function renderItemPreview(container, item) {
	if (!container) return;
	container.replaceChildren();
	const card = document.createElement("div");
	card.className = "fairy-post-gift-preview";
	const icon = document.createElement("div");
	icon.className = "fairy-post-gift-preview-icon";
	const name = document.createElement("div");
	name.className = "fairy-post-gift-preview-name";

	if (!item) {
		showGiftNoPreview(icon);
		name.textContent = "未选择";
	} else if (item.kind === "none") {
		showGiftNoPreview(icon);
		name.textContent = item.name || "";
	} else {
		name.textContent = item.name || (item.kind === "outfit" ? "未命名套装" : "未命名物品");
		if (item.kind === "outfit") {
			const canvas = document.createElement("canvas");
			canvas.className = "fairy-post-gift-outfit-canvas";
			icon.appendChild(canvas);
			drawOutfitPreview(canvas, item.data);
		} else {
			const img = document.createElement("img");
			img.className = "fairy-post-gift-item-image";
			img.alt = "";
			const paths = getCraftPreviewPaths(item.data);
			let pathIndex = 0;
			const tryNext = () => {
				if (pathIndex >= paths.length) {
					showGiftNoPreview(icon);
					return;
				}
				img.src = paths[pathIndex++];
			};
			img.addEventListener("error", tryNext);
			tryNext();
			icon.appendChild(img);
		}
	}
	card.append(icon, name);
	container.appendChild(card);
}

function showGiftNoPreview(icon) {
	icon.replaceChildren();
	icon.classList.add("is-empty");
	icon.textContent = "暂无预览";
}

function previewPathsForAsset(asset, fallbackGroup, fallbackName) {
	const paths = [];
	if (!asset) {
		paths.push(`Assets/Female3DCG/${fallbackGroup}/Preview/${fallbackName}.png`);
		return paths;
	}
	let base = "";
	try {
		base = typeof window.AssetGetPreviewPath === "function"
			? window.AssetGetPreviewPath(asset)
			: `Assets/Female3DCG/${asset.DynamicGroupName || fallbackGroup}/Preview`;
	} catch {
		base = `Assets/Female3DCG/${asset.DynamicGroupName || fallbackGroup}/Preview`;
	}
	let dynamic = "";
	try {
		dynamic = typeof asset.DynamicPreviewImage === "function"
			? asset.DynamicPreviewImage(window.Player) || ""
			: "";
	} catch {
		/* ignore */
	}
	if (dynamic) paths.push(`${base}/${asset.Name}${dynamic}.png`);
	paths.push(`${base}/${asset.Name}.png`);
	return [...new Set(paths)];
}

let assetByNameCache = null;
let assetByNameSignature = "";

function findAssetByName(name) {
	try {
		const groups = window.AssetGroup || [];
		const assetMapSize = window.AssetMap?.size || 0;
		const signature = `${groups.length}:${groups.reduce((sum, group) => sum + (group?.Asset?.length || 0), 0)}:${assetMapSize}`;
		if (!assetByNameCache || signature !== assetByNameSignature) {
			assetByNameCache = new Map();
			assetByNameSignature = signature;
			for (const group of groups) {
				for (const asset of group.Asset || []) {
					if (asset?.Name && !assetByNameCache.has(asset.Name)) {
						assetByNameCache.set(asset.Name, asset);
					}
				}
			}
			if (window.AssetMap) {
				for (const asset of window.AssetMap.values()) {
					if (asset?.Name && !assetByNameCache.has(asset.Name)) {
						assetByNameCache.set(asset.Name, asset);
					}
				}
			}
		}
		return assetByNameCache.get(name) || null;
	} catch {
		/* ignore */
	}
	return null;
}

function getCraftPreviewPaths(craft) {
	const name = String(craft?.Item || "");
	const asset = findAssetByName(name);
	return previewPathsForAsset(asset, "ItemMisc", name || "Unknown");
}

function loadImage(src) {
	return new Promise((resolve) => {
		const image = new Image();
		image.onload = () => resolve(image);
		image.onerror = () => resolve(null);
		image.src = src;
	});
}

async function loadImageFromCandidates(paths) {
	for (const path of paths) {
		const image = await loadImage(path);
		if (image) return image;
	}
	return null;
}

async function drawOutfitPreview(canvas, outfit) {
	const width = 144;
	const height = 144;
	canvas.width = width;
	canvas.height = height;
	const ctx = canvas.getContext("2d");
	if (!ctx) {
		const icon = canvas.closest(".fairy-post-gift-preview-icon");
		canvas.remove();
		if (icon) showGiftNoPreview(icon);
		return;
	}
	ctx.clearRect(0, 0, width, height);

	const cloth = Array.isArray(outfit)
		? outfit.filter((entry) => entry && entry.Name && String(entry.Group || "").startsWith("Cloth"))
		: [];
	const sources = cloth.slice(0, 2).map((entry) => {
		const asset = window.AssetGet?.("Female3DCG", "Cloth", entry.Name)
			|| findAssetByName(entry.Name);
		return previewPathsForAsset(asset, "Cloth", entry.Name);
	});
	const images = (await Promise.all(sources.map(loadImageFromCandidates))).filter(Boolean);
	if (!images.length) {
		const icon = canvas.closest(".fairy-post-gift-preview-icon");
		canvas.remove();
		if (icon) showGiftNoPreview(icon);
		return;
	}

	const columns = images.length;
	const cell = images.length === 1
		? 126
		: Math.floor((144 - 12 - (columns - 1) * 4) / columns);
	const gap = 4;
	const rows = Math.ceil(images.length / columns);
	const totalWidth = columns * cell + (columns - 1) * gap;
	const totalHeight = rows * cell + (rows - 1) * gap;
	const startX = (width - totalWidth) / 2;
	const startY = (height - totalHeight) / 2;
	for (let i = 0; i < images.length; i++) {
		const image = images[i];
		const x = startX + (i % columns) * (cell + gap);
		const y = startY + Math.floor(i / columns) * (cell + gap);
		const ratio = Math.min(cell / image.width, cell / image.height);
		const drawW = image.width * ratio;
		const drawH = image.height * ratio;
		ctx.drawImage(image, x + (cell - drawW) / 2, y + (cell - drawH) / 2, drawW, drawH);
	}
}

function pluginCharacters() {
	const list = Array.isArray(window.ChatRoomCharacter) ? window.ChatRoomCharacter : [];
	const self = selfMemberNumber();
	return list.filter((character) => {
		const member = Number(character?.MemberNumber) || 0;
		return member && member !== self && state.presence.has(member);
	});
}

function onGiftPanelClick(event) {
	const target = event.target instanceof Element ? event.target : null;
	if (!target) return;
	if (target.closest(GIFT_CLOSE_SELECTOR)) {
		closeGiftPanel();
		return;
	}
	if (giftSending) return;
	const action = target.closest(GIFT_ACTION_SELECTOR);
	if (!action) return;
	const value = action.getAttribute("data-gift-action");
	if (value === "target") openTargetPicker();
	else if (value === "online-friend") void openOnlineFriendPicker();
	else if (value === "outfit") openOutfitPicker("send");
	else if (value === "craft") openCraftPicker("send");
	else if (value === "send") sendGift();
}

function openTargetPicker() {
	const characters = pluginCharacters();
	const items = characters.map((character) => {
		const name = getNickname(character);
		return {
			key: String(character.MemberNumber),
			label: name,
			detail: `#${character.MemberNumber}`,
			onSelect: () => {
				state.giftDraft.target = character;
				state.giftDraft.targetSource = "room";
				closeGiftPicker();
				renderGiftPanel();
				setGiftStatus("");
			},
		};
	});
	openPicker("选择角色", items, "暂无可选择的插件角色", "character", "send");
}

async function openOnlineFriendPicker() {
	setGiftStatus("正在获取在线好友...");
	let friends;
	try {
		friends = await requestOnlineFriends();
	} catch (error) {
		console.warn("[FairyPost] online friend query failed", error);
		setGiftStatus("在线好友列表获取失败", true);
		return;
	}
	if (!state.giftPanel || state.giftPanel.hidden) return;
	setGiftStatus("");
	const items = friends.map((friend) => ({
		key: `online-${friend.MemberNumber}`,
		label: friend.Nickname,
		detail: `#${friend.MemberNumber}`,
		onSelect: () => {
			state.giftDraft.target = friend;
			state.giftDraft.targetSource = "online";
			renderGiftPanel();
			setGiftStatus("");
		},
	}));
	openPicker("在线好友", items, "暂无在线好友", "list", "send");
}

function openOutfitPicker(mode, gift = null) {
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
					state.giftDraft.item = {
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

function openCraftPicker(mode, gift = null) {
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
					state.giftDraft.item = {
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

function openPicker(title, items, emptyText, layout = "list", anchor = "send") {
	const picker = ensurePicker();
	applyGiftTheme(picker);
	state.giftPickerAnchor = anchor === "received" ? "received" : "send";
	state.giftPickerLayout = layout;
	picker.classList.toggle("is-character", layout === "character");
	picker.classList.toggle("is-list", layout === "list");
	picker.classList.toggle("is-grid", layout === "grid");
	if (state.giftPanel && !state.giftPanel.hidden) {
		state.giftPanel.hidden = true;
		state.giftPanelHiddenByPicker = true;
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
	state.giftPickerContext = { title, items, emptyText };
}

function onPickerClick(event) {
	const target = event.target instanceof Element ? event.target : null;
	if (!target) return;
	if (target.closest("[data-gift-picker-close]")) closeGiftPicker();
}

function showConfirm(message, onConfirm) {
	const modal = ensureConfirm();
	applyGiftTheme(modal);
	const messageElement = modal.querySelector("[data-gift-confirm-message]");
	if (messageElement) messageElement.textContent = message;
	modal.hidden = false;
	state.giftConfirmContext = { onConfirm };
}

function onConfirmClick(event) {
	const target = event.target instanceof Element ? event.target : null;
	if (!target) return;
	if (target.closest("[data-gift-confirm-cancel]")) {
		closeGiftConfirm();
		return;
	}
	if (target.closest("[data-gift-confirm-ok]")) {
		const callback = state.giftConfirmContext?.onConfirm;
		closeGiftConfirm();
		if (typeof callback === "function") callback();
	}
}

function acceptGiftAt(gift, kind, slot, occupied, existingName) {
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
				/* ignore */
			}
		} else {
			if (!Array.isArray(window.Player.Crafting)) window.Player.Crafting = [];
			while (window.Player.Crafting.length <= slot) window.Player.Crafting.push(null);
			window.Player.Crafting[slot] = cloneJson(gift.data);
			try {
				if (typeof window.CraftingSaveServer === "function") window.CraftingSaveServer();
			} catch {
				/* ignore */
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

function onReceivedPanelClick(event) {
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
		const gift = state.receivedGifts.find((entry) => entry.id === id);
		if (!gift) return;
		if (gift.kind === "outfit") openOutfitPicker("accept", gift);
		else openCraftPicker("accept", gift);
	}
}

function renderReceivedPanel() {
	const panel = state.receivedGiftPanel;
	if (!panel) return;
	const list = panel.querySelector("[data-received-gift-list]");
	const empty = panel.querySelector("[data-received-gift-empty]");
	if (!list) return;
	list.replaceChildren();
	if (empty) empty.hidden = state.receivedGifts.length > 0;
	for (const gift of state.receivedGifts) {
		const row = document.createElement("div");
		row.className = "fairy-post-received-gift-row";
		row.setAttribute(GIFT_ROW_ATTR, gift.id);
		const giftMain = document.createElement("div");
		giftMain.className = "fairy-post-received-gift-main";
		const sender = document.createElement("div");
		sender.className = "fairy-post-received-gift-sender";
		const senderText = `来自 ${gift.senderName}#${gift.senderNumber} 的礼物`;
		sender.textContent = senderText;
		sender.title = senderText;
		const preview = document.createElement("div");
		preview.className = "fairy-post-received-gift-preview";
		renderItemPreview(preview, gift);
		giftMain.append(sender, preview);
		const actions = document.createElement("div");
		actions.className = "fairy-post-received-gift-actions";
		const accept = document.createElement("button");
		accept.type = "button";
		accept.setAttribute(GIFT_ACCEPT_SELECTOR.slice(1, -1), "");
		accept.textContent = "接受";
		const reject = document.createElement("button");
		reject.type = "button";
		reject.setAttribute(GIFT_REJECT_SELECTOR.slice(1, -1), "");
		reject.textContent = "拒绝";
		actions.append(accept, reject);
		row.append(giftMain, actions);
		list.appendChild(row);
	}
}

function removeReceivedGift(id) {
	const index = state.receivedGifts.findIndex((gift) => gift.id === id);
	if (index >= 0) state.receivedGifts.splice(index, 1);
}

function compressGiftPayload(payload) {
	const json = JSON.stringify(payload);
	try {
		if (window.LZString && typeof window.LZString.compressToBase64 === "function") {
			return window.LZString.compressToBase64(json);
		}
	} catch {
		/* ignore */
	}
	return btoa(unescape(encodeURIComponent(json)));
}

function decompressGiftPayload(value) {
	if (typeof value !== "string" || !value || value.length > MAX_GIFT_B64_CHARS) return null;
	try {
		const json = window.LZString && typeof window.LZString.decompressFromBase64 === "function"
			? window.LZString.decompressFromBase64(value)
			: decodeURIComponent(escape(atob(value)));
		if (typeof json !== "string" || !json) return null;
		return JSON.parse(json);
	} catch {
		return null;
	}
}

function validGiftPayload(payload) {
	if (!payload || typeof payload !== "object") return false;
	if (payload.Kind !== "outfit" && payload.Kind !== "craft") return false;
	if (typeof payload.Name !== "string" || !payload.Name.trim() || payload.Name.length > 80) return false;
	if (payload.Kind === "outfit") {
		if (!Array.isArray(payload.Data) || payload.Data.length < 1 || payload.Data.length > 100) return false;
		for (const item of payload.Data) {
			if (!item || typeof item !== "object") return false;
			if (typeof item.Group !== "string" || typeof item.Name !== "string") return false;
			if (item.Group.length > 40 || item.Name.length > 80) return false;
		}
		return true;
	}
	return Boolean(
		payload.Data
		&& typeof payload.Data === "object"
		&& typeof payload.Data.Item === "string"
		&& typeof payload.Data.Name === "string"
		&& payload.Data.Item.length <= 80
		&& payload.Data.Name.length <= 80
	);
}

async function sendGiftBeep(target, giftId, data, senderName) {
	const member = Number(target?.MemberNumber) || 0;
	if (!member || !giftId || typeof data !== "string" || !data) {
		throw new Error("Invalid gift beep payload");
	}
	const count = Math.ceil(data.length / GIFT_BEEP_CHUNK_CHARS);
	if (count < 1 || count > MAX_GIFT_BEEP_CHUNKS) {
		throw new Error("Gift data is too large for beep transport");
	}
	for (let index = 0; index < count; index++) {
		const chunk = data.slice(index * GIFT_BEEP_CHUNK_CHARS, (index + 1) * GIFT_BEEP_CHUNK_CHARS);
		const message = JSON.stringify({
			V: PROTO,
			MV: MOD_VERSION,
			ID: giftId,
			I: index,
			N: count,
			L: data.length,
			S: senderName,
			D: chunk,
		});
		if (message.length > GIFT_BEEP_MESSAGE_LIMIT) {
			throw new Error("Gift beep chunk exceeds the message limit");
		}
		window.ServerSend("AccountBeep", {
			MemberNumber: member,
			BeepType: GIFT_BEEP_TYPE,
			IsSecret: true,
			Message: message,
		});
		const sent = index + 1;
		if (sent < count && sent % GIFT_BEEP_BURST === 0) {
			await new Promise((resolve) => window.setTimeout(resolve, GIFT_BEEP_BURST_PAUSE_MS));
		}
	}
}

async function sendGift() {
	if (giftSending) return;
	const target = state.giftDraft.target;
	const item = state.giftDraft.item;
	if (!target) {
		setGiftStatus("请先选择赠送对象", true);
		return;
	}
	if (!item) {
		setGiftStatus("请先选择赠送物品", true);
		return;
	}
	const targetSource = state.giftDraft.targetSource === "online" ? "online" : "room";
	if (typeof window.ServerSend !== "function" || (targetSource === "room" && !window.ChatRoomData)) {
		setGiftStatus("当前不在房间中", true);
		return;
	}
	if (!window.Player) {
		setGiftStatus("玩家数据尚未加载", true);
		return;
	}
	const payload = {
		Kind: item.kind,
		Name: item.name || (item.kind === "outfit" ? "套装" : "制作物品"),
		Data: item.data,
	};
	const data = compressGiftPayload(payload);
	if (!data || data.length > MAX_GIFT_B64_CHARS) {
		setGiftStatus("礼物数据过大，无法发送", true);
		return;
	}
	const giftId = makeGiftId();
	giftSending = true;
	const sendButton = state.giftPanel?.querySelector('[data-gift-action="send"]');
	if (sendButton) sendButton.disabled = true;
	setGiftStatus(targetSource === "online" ? "正在通过 beep 发送..." : "正在发送...");
	try {
		if (targetSource === "online") {
			await sendGiftBeep(target, giftId, data, getNickname(window.Player));
		} else {
			const senderName = getNickname(window.Player);
			const targetName = getNickname(target);
			const actionText = `${senderName} 向 ${targetName} 赠送了${item.kind === "outfit" ? "一套衣服" : "一件物品"}`;
			window.ServerSend("ChatRoomChat", {
				Type: "Action",
				Content: ACTION_PLACEHOLDER,
				Dictionary: [{ Tag: ACTION_PLACEHOLDER, Text: actionText }],
			});
			window.ServerSend("ChatRoomChat", {
				Type: "Hidden",
				Content: GIFT_CONTENT,
				Target: target.MemberNumber,
				Dictionary: [{
					Tag: GIFT_CONTENT,
					V: PROTO,
					MV: MOD_VERSION,
					ID: giftId,
					Kind: item.kind,
					Name: payload.Name,
					D: data,
				}],
			});
		}
		trackGiftDelivery(giftId, target);
		state.giftDraft.target = null;
		state.giftDraft.item = null;
		state.giftDraft.targetSource = null;
		state.giftDraft.status = "";
		renderGiftPanel();
		setGiftStatus("");
		closeGiftPanel();
	} catch (error) {
		console.warn("[FairyPost] gift send failed", error);
		setGiftStatus("发送失败", true);
	} finally {
		giftSending = false;
		if (sendButton) sendButton.disabled = false;
	}
}

function receiveGiftData(giftId, data, sender, transport) {
	const member = Number(sender?.MemberNumber) || 0;
	if (!member || member === selfMemberNumber()) return true;
	const payload = decompressGiftPayload(data);
	if (!validGiftPayload(payload)) return true;
	const id = `${member}-${giftId || makeGiftId()}`;
	if (!state.receivedGifts.some((gift) => gift.id === id)) {
		state.receivedGifts.push({
			id,
			kind: payload.Kind,
			data: payload.Data,
			name: payload.Name.trim(),
			senderName: getNickname(sender),
			senderNumber: member,
			receivedAt: Date.now(),
		});
		while (state.receivedGifts.length > MAX_RECEIVED_GIFTS) state.receivedGifts.shift();
		updateGiftBadge();
		if (state.receivedGiftPanel && !state.receivedGiftPanel.hidden) renderReceivedPanel();
	}
	sendGiftAck(member, giftId, transport);
	return true;
}

export function handleGiftPacket(data, sender) {
	if (!data || data.Content !== GIFT_CONTENT) return false;
	const entry = Array.isArray(data.Dictionary)
		? data.Dictionary.find((item) => item && item.Tag === GIFT_CONTENT)
		: null;
	if (!entry || entry.V !== PROTO) return true;
	const member = Number(sender?.MemberNumber) || 0;
	if (!member || member === selfMemberNumber()) return true;
	return receiveGiftData(entry.ID, entry.D, sender, "chat");
}

export function handleGiftBeepPacket(data) {
	if (!data || typeof data !== "object") return false;
	if (data.BeepType === GIFT_ACK_BEEP_TYPE) {
		handleGiftBeepAck(data);
		return true;
	}
	if (data.BeepType !== GIFT_BEEP_TYPE) return false;
	const senderMember = Number(data.MemberNumber) || 0;
	if (!senderMember || senderMember === selfMemberNumber()) return true;
	const message = parseGiftBeepMessage(data.Message);
	if (!message || Number(message.V) !== PROTO || !isGiftBeepVersionCompatible(message.MV)) return true;
	const giftId = typeof message.ID === "string" ? message.ID.trim() : "";
	const index = Number(message.I);
	const count = Number(message.N);
	const length = Number(message.L);
	const chunk = typeof message.D === "string" ? message.D : "";
	if (!giftId || !Number.isInteger(index) || !Number.isInteger(count) || !Number.isInteger(length)) {
		return true;
	}
	if (count < 1 || count > MAX_GIFT_BEEP_CHUNKS || index < 0 || index >= count) return true;
	if (length < 1 || length > MAX_GIFT_B64_CHARS) return true;
	if (count !== Math.ceil(length / GIFT_BEEP_CHUNK_CHARS)) return true;
	if (!chunk || chunk.length > GIFT_BEEP_CHUNK_CHARS) return true;
	const key = `${senderMember}:${giftId}`;
	let receive = pendingBeepGiftReceives.get(key);
	if (!receive) {
		receive = {
			senderMember,
			senderName: String(
				(typeof message.S === "string" && message.S.trim())
					? message.S.trim()
					: (data.MemberName || window.Player?.FriendNames?.get?.(senderMember) || `#${senderMember}`),
			),
			giftId,
			count,
			length,
			chunks: new Array(count),
			received: 0,
			timer: null,
		};
		receive.timer = window.setTimeout(() => {
			if (pendingBeepGiftReceives.get(key) === receive) pendingBeepGiftReceives.delete(key);
		}, GIFT_BEEP_RECEIVE_TIMEOUT_MS);
		pendingBeepGiftReceives.set(key, receive);
	}
	if (receive.count !== count || receive.length !== length) return true;
	if (receive.chunks[index] !== undefined) return true;
	receive.chunks[index] = chunk;
	receive.received++;
	if (receive.received < receive.count) return true;
	clearTimeout(receive.timer);
	pendingBeepGiftReceives.delete(key);
	const compressed = receive.chunks.join("");
	if (compressed.length !== receive.length) return true;
	const sender = {
		MemberNumber: receive.senderMember,
		Nickname: receive.senderName,
		Name: receive.senderName,
	};
	receiveGiftData(receive.giftId, compressed, sender, "beep");
	return true;
}

export function purgeOldGifts() {
	const cutoff = Date.now() - GIFT_RETENTION_MS;
	const before = state.receivedGifts.length;
	state.receivedGifts = state.receivedGifts.filter((gift) => gift.receivedAt >= cutoff);
	if (state.receivedGifts.length !== before) {
		updateGiftBadge();
		if (state.receivedGiftPanel && !state.receivedGiftPanel.hidden) renderReceivedPanel();
	}
}

export function cleanupGiftUi({ preserveReceived = false } = {}) {
	closeGiftUi();
	for (const pending of pendingGiftDeliveries.values()) clearTimeout(pending.timer);
	pendingGiftDeliveries.clear();
	state.giftDraft.target = null;
	state.giftDraft.item = null;
	state.giftDraft.targetSource = null;
	if (!preserveReceived) {
		for (const receive of pendingBeepGiftReceives.values()) clearTimeout(receive.timer);
		pendingBeepGiftReceives.clear();
		state.receivedGifts = [];
	}
	state.giftPanel?.remove();
	state.receivedGiftPanel?.remove();
	state.giftPicker?.remove();
	state.giftConfirm?.remove();
	state.giftPanel = null;
	state.receivedGiftPanel = null;
	state.giftPicker = null;
	state.giftConfirm = null;
	updateGiftBadge();
}
