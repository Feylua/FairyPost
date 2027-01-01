import {
	V2_TOOLBAR_ID,
	GIFT_BADGE_FLOATING_ID,
	GIFT_BADGE_ID,
	GIFT_CONFIRM_ID,
	GIFT_LAUNCHER_ID,
	GIFT_PANEL_ID,
	GIFT_PICKER_ID,
	MORE_LAUNCHER_ID,
	RECEIVED_GIFT_LAUNCHER_ID,
	RECEIVED_GIFT_PANEL_ID,
} from "../constants.js";
import {
	GIFT_ACCEPT_SELECTOR,
	GIFT_REJECT_SELECTOR,
	GIFT_ROW_ATTR,
	closeOtherPanelsForGift,
	giftState,
} from "./base.js";
import { uiPx } from "../core/utils.js";
import {
	onConfirmClick,
	onGiftPanelClick,
	onPickerClick,
	onReceivedPanelClick,
} from "./pickers.js";
import {
	renderItemPreview,
	renderTargetPreview,
} from "./preview.js";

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

export function badgeMarkup(id) {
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
	const count = giftState.receivedGifts.length;
	for (const id of [GIFT_BADGE_ID, GIFT_BADGE_FLOATING_ID]) {
		const badge = document.getElementById(id);
		if (!badge) continue;
		badge.textContent = String(count);
		badge.hidden = count <= 0;
	}
}

export function ensureGiftPanel() {
	if (giftState.giftPanel) return giftState.giftPanel;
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
	giftState.giftPanel = panel;
	return panel;
}

export function ensureReceivedPanel() {
	if (giftState.receivedGiftPanel) return giftState.receivedGiftPanel;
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
	giftState.receivedGiftPanel = panel;
	return panel;
}

export function ensurePicker() {
	if (giftState.giftPicker) return giftState.giftPicker;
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
	giftState.giftPicker = picker;
	return picker;
}

export function ensureConfirm() {
	if (giftState.giftConfirm) return giftState.giftConfirm;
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
	giftState.giftConfirm = modal;
	return modal;
}

export function applyGiftTheme(element) {
	if (element) element.classList.add("fairy-post-gift-floating");
}

export function getGiftAnchor(kind) {
	const usable = (element) => {
		if (!element || element.hidden) return false;
		const style = window.getComputedStyle(element);
		return style.display !== "none" && style.visibility !== "hidden";
	};
	const toolbar = document.getElementById(V2_TOOLBAR_ID);
	if (toolbar) {
		const button = toolbar.querySelector(`[data-v2-gift="${kind}"]`);
		if (usable(button)) return button;
		const moreButton = toolbar.querySelector("[data-v2-more]");
		if (usable(moreButton)) return moreButton;
		if (button) return button;
	}
	const launcher = document.getElementById(kind === "received" ? RECEIVED_GIFT_LAUNCHER_ID : GIFT_LAUNCHER_ID);
	if (usable(launcher)) return launcher;
	const moreLauncher = document.getElementById(MORE_LAUNCHER_ID);
	if (usable(moreLauncher)) return moreLauncher;
	return launcher;
}

export function positionGiftPanel(panel, kind) {
	if (!panel || panel.hidden) return;
	const button = getGiftAnchor(kind);
	if (!button) {
		panel.style.left = `${uiPx(8)}px`;
		panel.style.top = "auto";
		panel.style.bottom = `${uiPx(150)}px`;
		panel.style.transform = "none";
		return;
	}
	const rect = button.getBoundingClientRect();
	const panelWidth = panel.offsetWidth || uiPx(560);
	const left = rect.left + panelWidth > window.innerWidth
		? window.innerWidth - panelWidth - uiPx(20)
		: rect.left;
	const edge = uiPx(8);
	const bottom = Math.max(edge, window.innerHeight - rect.top + edge);
	panel.style.left = `${left}px`;
	panel.style.top = "auto";
	panel.style.bottom = `${bottom}px`;
	panel.style.transform = "none";
	const maxHeight = Math.max(uiPx(180), rect.top - uiPx(16));
	panel.style.maxHeight = `${kind === "received" ? Math.min(uiPx(420), maxHeight) : maxHeight}px`;
}

export function positionGiftPicker() {
	const picker = giftState.giftPicker;
	if (!picker || picker.hidden) return;
	const button = getGiftAnchor(giftState.giftPickerAnchor || "send");
	if (!button) {
		picker.style.left = `${uiPx(8)}px`;
		picker.style.top = "auto";
		picker.style.bottom = `${uiPx(150)}px`;
		return;
	}
	const rect = button.getBoundingClientRect();
	const pickerWidth = picker.offsetWidth || uiPx(620);
	const edge = uiPx(8);
	const left = Math.max(edge, Math.min(rect.left - pickerWidth / 3, window.innerWidth - pickerWidth - edge));
	const toolbar = document.getElementById("fairy-post-v2-toolbar");
	const toolbarTop = toolbar
		? toolbar.getBoundingClientRect().top
		: rect.top;
	const bottom = Math.max(0, window.innerHeight - toolbarTop);
	const available = Math.max(uiPx(180), toolbarTop - edge);
	picker.style.left = `${left}px`;
	picker.style.top = "auto";
	picker.style.bottom = `${bottom}px`;
	if (giftState.giftPickerLayout === "grid") {
		const height = Math.min(uiPx(420), available);
		picker.style.height = `${height}px`;
		picker.style.maxHeight = `${height}px`;
	} else {
		picker.style.height = "auto";
		const cap = uiPx(giftState.giftPickerLayout === "character" ? 320 : 360);
		picker.style.maxHeight = `${Math.min(cap, available)}px`;
	}
}

export function positionGiftPanels() {
	positionGiftPanel(giftState.giftPanel, "send");
	positionGiftPanel(giftState.receivedGiftPanel, "received");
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
	giftState.giftDraft.status = "";
	renderGiftPanel();
	setGiftStatus("");
	positionGiftPanel(panel, "send");
	requestAnimationFrame(() => positionGiftPanel(panel, "send"));
}

export function closeGiftPanel() {
	if (giftState.giftPanel) giftState.giftPanel.hidden = true;
}

export function toggleGiftPanel() {
	if (giftState.giftPanel && !giftState.giftPanel.hidden) closeGiftPanel();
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
	if (giftState.receivedGiftPanel) giftState.receivedGiftPanel.hidden = true;
}

export function toggleReceivedGiftPanel() {
	if (giftState.receivedGiftPanel && !giftState.receivedGiftPanel.hidden) closeReceivedGiftPanel();
	else openReceivedGiftPanel();
}

export function closeGiftPicker(restoreGiftPanel = true) {
	const shouldRestore = restoreGiftPanel && giftState.giftPanelHiddenByPicker;
	if (giftState.giftPicker) {
		giftState.giftPicker.hidden = true;
		giftState.giftPicker.classList.remove("is-open");
	}
	giftState.giftPickerContext = null;
	giftState.giftPanelHiddenByPicker = false;
	if (shouldRestore && giftState.giftPanel) {
		giftState.giftPanel.hidden = false;
		renderGiftPanel();
		positionGiftPanel(giftState.giftPanel, "send");
	}
}

export function closeGiftConfirm() {
	if (giftState.giftConfirm) giftState.giftConfirm.hidden = true;
	giftState.giftConfirmContext = null;
}

export function closeGiftUi() {
	closeGiftPanel();
	closeReceivedGiftPanel();
	closeGiftPicker(false);
	closeGiftConfirm();
}

export function isGiftUiTarget(target) {
	return Boolean(
		giftState.giftPanel?.contains(target)
		|| giftState.receivedGiftPanel?.contains(target)
		|| giftState.giftPicker?.contains(target)
		|| giftState.giftConfirm?.contains(target)
	);
}

export function setGiftStatus(message, error = false) {
	giftState.giftDraft.status = message;
	const element = giftState.giftPanel?.querySelector("[data-gift-status]");
	if (element) {
		element.textContent = message || "";
		element.hidden = !message;
		element.classList.toggle("is-error", Boolean(error));
	}
	const received = giftState.receivedGiftPanel?.querySelector("[data-received-gift-status]");
	if (received) {
		received.textContent = message || "";
		received.hidden = !message;
		received.classList.toggle("is-error", Boolean(error));
	}
}

export function renderGiftPanel() {
	const panel = giftState.giftPanel;
	if (!panel) return;
	renderTargetPreview(panel.querySelector("[data-gift-target-preview]"), giftState.giftDraft.target);
	renderItemPreview(panel.querySelector("[data-gift-item-preview]"), giftState.giftDraft.item);
}

export function renderReceivedPanel() {
	const panel = giftState.receivedGiftPanel;
	if (!panel) return;
	const list = panel.querySelector("[data-received-gift-list]");
	const empty = panel.querySelector("[data-received-gift-empty]");
	if (!list) return;
	list.replaceChildren();
	if (empty) empty.hidden = giftState.receivedGifts.length > 0;
	for (const gift of giftState.receivedGifts) {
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

export function removeReceivedGift(id) {
	const index = giftState.receivedGifts.findIndex((gift) => gift.id === id);
	if (index >= 0) giftState.receivedGifts.splice(index, 1);
}

export function isGiftSendPanelOpen() {
	return Boolean(giftState.giftPanel && !giftState.giftPanel.hidden);
}

export function isGiftReceivedPanelOpen() {
	return Boolean(giftState.receivedGiftPanel && !giftState.receivedGiftPanel.hidden);
}

export function isGiftUiOpen() {
	return Boolean(
		(giftState.giftPanel && !giftState.giftPanel.hidden)
		|| (giftState.receivedGiftPanel && !giftState.receivedGiftPanel.hidden)
		|| (giftState.giftPicker && !giftState.giftPicker.hidden)
		|| (giftState.giftConfirm && !giftState.giftConfirm.hidden)
	);
}

export function escapeGiftUi() {
	if (giftState.giftConfirm && !giftState.giftConfirm.hidden) {
		closeGiftConfirm();
		return true;
	}
	if (giftState.giftPicker && !giftState.giftPicker.hidden) {
		closeGiftPicker();
		return true;
	}
	if (giftState.giftPanel && !giftState.giftPanel.hidden) {
		closeGiftPanel();
		return true;
	}
	if (giftState.receivedGiftPanel && !giftState.receivedGiftPanel.hidden) {
		closeReceivedGiftPanel();
		return true;
	}
	return false;
}
