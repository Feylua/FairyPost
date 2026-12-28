import {
	BUBBLE_LAUNCHER_ID,
	DEFAULT_BRUSH_WIDTH,
	DEFAULT_BRUSH_COLOR,
	DEFAULT_TEXT_SIZE,
} from "../constants.js";
import {
	bubble,
	getBubbleLauncher,
} from "./base.js";
import {
	loadBubbleBackground,
} from "./background.js";
import {
	closeBubblePanel,
	cleanupBubbleBoardContextMenu,
	ensureBubblePanel,
	positionBubblePanel,
} from "./panel.js";
import {
	markAllBubbleRemoteAway,
} from "./remote.js";
import {
	closeBubbleMenus,
	renderBubbleToolbarState,
	resetBubbleHeadDraft,
	updateBubbleSizeMeter,
} from "./ui.js";

export function setBubblePanelCloseOthers(callback) {
	bubble.closeOthers = typeof callback === "function" ? callback : null;
}

export function closeOtherPanelsForBubble() {
	try {
		bubble.closeOthers?.();
	} catch {

	}
}

export function bubbleIcon() {
	return `<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false">
	<path d="M4.2 5.2h15.6v10.4H9.6L4.2 19V5.2Z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/>
	<path d="M8 9.2h8M8 12.2h5.4" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
</svg>`;
}

export function createBubbleLauncher() {
	const button = document.createElement("button");
	button.type = "button";
	button.id = BUBBLE_LAUNCHER_ID;
	button.title = "FairyPost气泡";
	button.setAttribute("aria-label", "FairyPost气泡");
	button.setAttribute("aria-expanded", "false");
	button.innerHTML = bubbleIcon();
	button.addEventListener("click", (event) => {
		event.preventDefault();
		event.stopPropagation();
		toggleBubblePanel();
	});
	return button;
}

export function openBubblePanel() {
	closeOtherPanelsForBubble();
	const panel = ensureBubblePanel();
	if (!panel) return;
	resetBubbleHeadDraft();
	panel.hidden = false;
	getBubbleLauncher()?.setAttribute("aria-expanded", "true");
	closeBubbleMenus();
	renderBubbleToolbarState();
	updateBubbleSizeMeter();
	void loadBubbleBackground();
	positionBubblePanel();
	requestAnimationFrame(() => {
		if (bubble.panel && !bubble.panel.hidden) positionBubblePanel();
	});
}

export function toggleBubblePanel() {
	if (bubble.panel && !bubble.panel.hidden) closeBubblePanel();
	else openBubblePanel();
}

export function closeBubbleUi() {
	closeBubblePanel();
}

export function isBubblePanelOpen() {
	return Boolean(bubble.panel && !bubble.panel.hidden);
}

export function isBubbleUiTarget(target) {
	return Boolean(bubble.panel?.contains(target) || getBubbleLauncher()?.contains(target));
}

export function cleanupBubbleUi() {
	closeBubblePanel();
	cleanupBubbleBoardContextMenu();
	if (bubble.documentPointerHandler) {
		document.removeEventListener("pointerdown", bubble.documentPointerHandler, true);
		bubble.documentPointerHandler = null;
	}
	bubble.panel?.remove();
	if (bubble.statusTimer) {
		clearTimeout(bubble.statusTimer);
		bubble.statusTimer = null;
	}
	if (bubble.sizeTimer) {
		clearTimeout(bubble.sizeTimer);
		bubble.sizeTimer = null;
	}
	bubble.panel = null;
	bubble.canvas = null;
	bubble.ctx = null;
	bubble.preview = null;
	bubble.previewCtx = null;
	bubble.toolbar = null;
	bubble.stage = null;
	bubble.stageCtx = null;
	bubble.placementBar = null;
	bubble.placement = null;
	bubble.placementDrag = null;
	bubble.imageInput = null;
	bubble.history.length = 0;
	bubble.textEditor = null;
	bubble.tool = "brush";
	bubble.size = DEFAULT_BRUSH_WIDTH;
	bubble.color = DEFAULT_BRUSH_COLOR;
	bubble.textSize = DEFAULT_TEXT_SIZE;
	bubble.dirty = false;
	bubble.drawing = false;
	markAllBubbleRemoteAway();
}

export { handleBubblePacket, handleBubbleSettingsPacket, cleanupBubbleImageCache } from "./remote.js";
export { installBubbleHooks } from "./hooks.js";
export { closeBubblePanel, positionBubblePanelUi } from "./panel.js";
export { insertBubbleImageFromClipboard } from "./placement.js";
export { copyBubbleBoardToClipboard, undoBubble } from "./tools.js";
