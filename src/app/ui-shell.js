import {
	BUBBLE_LAUNCHER_ID,
	CACHE_LAUNCHER_ID,
	EMOJI_LAUNCHER_ID,
	FILE_LAUNCHER_ID,
	GIFT_LAUNCHER_ID,
	LAUNCHER_ID,
	MORE_BUTTON_ID,
	MORE_LAUNCHER_ID,
	MORE_MENU_ID,
	RECEIVED_GIFT_LAUNCHER_ID,
	RED_PACKET_LAUNCHER_ID,
	SCRATCH_CARD_LAUNCHER_ID,
	SHARE_LAUNCHER_ID,
	STYLE_ID,
	TOGGLE_LAUNCHER_ID,
	UI_SWITCH_LAUNCHER_ID,
	V2_TOOLBAR_ID,
	VOICE_LAUNCHER_ID,
	USE_V2_UI,
} from "../constants.js";
import { FUNCTION_ICONS } from "../core/function-icons.js";
import {
	getDefaultUiMode,
	getFairyPostSettings,
	subscribeFairyPostSettings,
} from "../core/settings.js";
import { uiPx } from "../core/utils.js";
import css from "../ui/styles/index.js";

const shellState = {
	toggleLauncher: null,
	buttonsCollapsed: false,
	uiMode: USE_V2_UI ? "embedded" : "floating",
	floatingOffset: { x: 0, y: 0 },
	floatingBase: null,
	floatingDrag: null,
	suppressFloatingClick: false,
	uiSwitchLauncher: null,
	launcher: null,
	emojiLauncher: null,
	bubbleLauncher: null,
	v2Toolbar: null,
	v2Buttons: new Map(),
	v2FunctionButtons: new Map(),
	v2MoreButton: null,
	v2MoreMenu: null,
	functionVisibility: null,
	moreLauncher: null,
	fileLauncher: null,
	voiceLauncher: null,
	redPacketLauncher: null,
	scratchCardLauncher: null,
	cacheLauncher: null,
	giftLauncher: null,
	receivedGiftLauncher: null,
	shareLauncher: null,
	style: null,
};

export function createUiShell({ panels, features, isActive, resetTick }) {
	let unsubscribeSettings = null;
	let defaultUiModeApplied = false;

	function applyDefaultUiMode() {
		if (defaultUiModeApplied) return;
		// The mod can boot before login; wait until the chat room data exists.
		if (!window.ChatRoomData) return;
		defaultUiModeApplied = true;
		const defaultMode = getDefaultUiMode();
		shellState.uiMode = defaultMode === "floating" ? "floating" : "embedded";
		shellState.buttonsCollapsed = false;
	}

	function isMoreMenuOpen() {
		return Boolean(shellState.v2MoreMenu && !shellState.v2MoreMenu.hidden);
	}

	function isElementVisible(element) {
		if (!element || element.hidden) return false;
		const style = window.getComputedStyle(element);
		return style.display !== "none" && style.visibility !== "hidden";
	}

	function getMoreButton() {
		if (shellState.uiMode === "embedded") {
			const button = shellState.v2MoreButton;
			return button && !button.hidden ? button : null;
		}
		return isElementVisible(shellState.moreLauncher) ? shellState.moreLauncher : null;
	}

	function setMoreExpanded(expanded) {
		const value = expanded ? "true" : "false";
		shellState.v2MoreButton?.setAttribute("aria-expanded", value);
		shellState.moreLauncher?.setAttribute("aria-expanded", value);
	}

	function applyFunctionVisibility() {
		const visibility = shellState.functionVisibility || getFairyPostSettings().functionIcons;
		shellState.functionVisibility = visibility;
		let hiddenCount = 0;
		for (const item of FUNCTION_ICONS) {
			const hidden = visibility[item.key] === false;
			if (hidden) hiddenCount += 1;
			const button = shellState.v2FunctionButtons.get(item.key);
			if (button) button.hidden = hidden;
		}
		if (shellState.v2MoreButton) {
			shellState.v2MoreButton.hidden = hiddenCount === 0;
		}
		if (shellState.uiMode === "floating") {
			applyLauncherVisibility();
		}
		const menu = shellState.v2MoreMenu;
		if (menu) {
			if (hiddenCount === 0) {
				closeMoreMenu();
			} else if (!menu.hidden) {
				renderMoreMenu();
				positionMoreMenu();
			}
		}
		updateV2ToolbarState();
		panels.positionOpen();
	}

	function ensureMoreMenu() {
		if (shellState.v2MoreMenu) return shellState.v2MoreMenu;
		const menu = document.createElement("div");
		menu.id = MORE_MENU_ID;
		menu.className = "fairy-post-more-menu";
		menu.setAttribute("role", "menu");
		menu.setAttribute("aria-label", "更多功能");
		menu.hidden = true;
		menu.addEventListener("click", onMoreMenuClick);
		document.body.appendChild(menu);
		shellState.v2MoreMenu = menu;
		return menu;
	}

	function renderMoreMenu() {
		const menu = ensureMoreMenu();
		const visibility = shellState.functionVisibility || getFairyPostSettings().functionIcons;
		const hiddenItems = FUNCTION_ICONS.filter((item) => visibility[item.key] === false);
		menu.replaceChildren();
		for (const item of hiddenItems) {
			const button = document.createElement("button");
			button.type = "button";
			button.setAttribute("role", "menuitem");
			button.dataset.moreFunction = item.key;
			button.textContent = item.label;
			menu.appendChild(button);
		}
		return hiddenItems.length;
	}

	function positionMoreMenu() {
		const menu = shellState.v2MoreMenu;
		const anchor = getMoreButton();
		if (!menu || menu.hidden || !anchor) return;
		const rect = anchor.getBoundingClientRect();
		const width = menu.offsetWidth || uiPx(160);
		const height = menu.offsetHeight || uiPx(40);
		const edge = uiPx(8);
		const gap = uiPx(8);
		const left = Math.max(
			edge,
			Math.min(
				window.innerWidth - width - edge,
				rect.left + rect.width / 2 - width / 2,
			),
		);
		let top = rect.top - height - gap;
		if (top < edge) top = Math.min(window.innerHeight - height - edge, rect.bottom + gap);
		menu.style.left = `${Math.round(left)}px`;
		menu.style.top = `${Math.max(edge, Math.round(top))}px`;
	}

	function openMoreMenu() {
		if (!getMoreButton()) return;
		const hiddenCount = renderMoreMenu();
		if (!hiddenCount) {
			closeMoreMenu();
			return;
		}
		panels.closeAll("more");
		features.cache.close();
		const menu = ensureMoreMenu();
		menu.hidden = false;
		setMoreExpanded(true);
		updateV2ToolbarState();
		positionMoreMenu();
		requestAnimationFrame(() => {
			if (shellState.v2MoreMenu && !shellState.v2MoreMenu.hidden) positionMoreMenu();
		});
	}

	function closeMoreMenu() {
		if (shellState.v2MoreMenu) shellState.v2MoreMenu.hidden = true;
		setMoreExpanded(false);
		if (shellState.v2Toolbar) updateV2ToolbarState();
	}

	function toggleMoreMenu() {
		if (isMoreMenuOpen()) closeMoreMenu();
		else openMoreMenu();
	}

	function onMoreMenuClick(event) {
		const target = event.target instanceof Element ? event.target : null;
		const item = target?.closest("[data-more-function]");
		if (!item) return;
		event.preventDefault();
		event.stopPropagation();
		const key = item.dataset.moreFunction;
		closeMoreMenu();
		openFunctionFromMore(key);
	}

	function openFunctionFromMore(key) {
		if (!key) return;
		if (key === "share") {
			features.share.toggle(getMoreButton());
		} else if (key === "gift" || key === "receivedGift") {
			panels.closeAll("gift");
			features.cache.close();
			features.gift.closePicker(false);
			features.gift.closeConfirm();
			if (key === "receivedGift") features.gift.toggleReceived();
			else features.gift.toggle();
		} else {
			features.gift.close();
			if (features.cache.isOpen()) features.cache.close();
			if (key === "emoji") features.emoji.toggle();
			else if (key === "bubble") features.bubble.toggle();
			else if (key === "doodle") features.doodle.toggle();
			else if (key === "file") features.file.toggle();
			else if (key === "voice") features.voice.toggle();
			else if (key === "redpacket") features.redPacket.toggle();
			else if (key === "scratchcard") features.scratchCard.toggle();
		}
		updateV2ToolbarState();
	}

	const morePanel = {
		isOpen: isMoreMenuOpen,
		close: closeMoreMenu,
		position: positionMoreMenu,
		isTarget: (target) => Boolean(shellState.v2MoreMenu?.contains(target)),
	};

	function scratchCardIcon() {
		return `<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false">
	<rect x="3" y="5.5" width="18" height="13" rx="2.5" fill="none" stroke="currentColor" stroke-width="1.7"/>
	<path d="M7 9.8h6M7 12.5h4" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
	<circle cx="17" cy="12" r="2.6" fill="none" stroke="#ffd166" stroke-width="1.5" stroke-dasharray="1.5 1.5"/>
	</svg>`;
	}

	function injectStyle() {

		let style = document.getElementById(STYLE_ID);
		if (!style) {
			style = document.createElement("style");
			style.id = STYLE_ID;
			document.head.appendChild(style);
		}
		style.textContent = css;
		shellState.style = style;
	}

	function ensureLauncher() {
		if (!isActive()) return;
		applyDefaultUiMode();
		if (shellState.uiMode === "embedded") {
			ensureV2Toolbar();
			return;
		}
		const chatDiv = document.getElementById("chat-room-div");
		const chatLog = document.getElementById("TextAreaChatLog");
		const input = document.getElementById("InputChat");

		if (!window.ChatRoomData || !chatDiv || !chatLog || !input) {
			if (shellState.uiMode === "floating") return;
			features.voice.close();
			removeLauncher();
			return;
		}

		const inputRect = input.getBoundingClientRect();

		if (inputRect.width <= 0 || inputRect.height <= 0) {
			if (shellState.uiMode === "floating") return;
			panels.closeAll();
			for (const button of [shellState.toggleLauncher, shellState.emojiLauncher, shellState.bubbleLauncher, shellState.launcher, shellState.fileLauncher, shellState.voiceLauncher, shellState.redPacketLauncher, shellState.scratchCardLauncher, shellState.cacheLauncher, shellState.giftLauncher, shellState.receivedGiftLauncher, shellState.shareLauncher, shellState.uiSwitchLauncher]) {
				if (button) {
					button.style.display = "none";
					button.style.visibility = "hidden";
				}
			}
			return;
		}

		let toggleLauncher = document.getElementById(TOGGLE_LAUNCHER_ID);
		if (!toggleLauncher) {
			toggleLauncher = createToggleLauncher();
			document.body.appendChild(toggleLauncher);
		}
		shellState.toggleLauncher = toggleLauncher;

		let launcher = document.getElementById(LAUNCHER_ID);
		if (!launcher) {
			launcher = createLauncher();

			document.body.appendChild(launcher);
		}
		shellState.launcher = launcher;

		let emojiLauncher = document.getElementById(EMOJI_LAUNCHER_ID);
		if (!emojiLauncher) {
			emojiLauncher = createEmojiLauncher();
			document.body.appendChild(emojiLauncher);
		}
		shellState.emojiLauncher = emojiLauncher;

		let bubbleLauncher = document.getElementById(BUBBLE_LAUNCHER_ID);
		if (!bubbleLauncher) {
			bubbleLauncher = features.bubble.createLauncher();
			document.body.appendChild(bubbleLauncher);
		}
		shellState.bubbleLauncher = bubbleLauncher;

		let fileLauncher = document.getElementById(FILE_LAUNCHER_ID);
		if (!fileLauncher) {
			fileLauncher = createFileLauncher();
			document.body.appendChild(fileLauncher);
		}
		shellState.fileLauncher = fileLauncher;

		let voiceLauncher = document.getElementById(VOICE_LAUNCHER_ID);
		if (!voiceLauncher) {
			voiceLauncher = createVoiceLauncher();
			document.body.appendChild(voiceLauncher);
		}
		shellState.voiceLauncher = voiceLauncher;

		let redPacketLauncher = document.getElementById(RED_PACKET_LAUNCHER_ID);
		if (!redPacketLauncher) {
			redPacketLauncher = createRedPacketLauncher();
			document.body.appendChild(redPacketLauncher);
		}
		shellState.redPacketLauncher = redPacketLauncher;

		let scratchCardLauncher = document.getElementById(SCRATCH_CARD_LAUNCHER_ID);
		if (!scratchCardLauncher) {
			scratchCardLauncher = createScratchCardLauncher();
			document.body.appendChild(scratchCardLauncher);
		}
		shellState.scratchCardLauncher = scratchCardLauncher;

		let cacheLauncher = document.getElementById(CACHE_LAUNCHER_ID);
		if (!cacheLauncher) {
			cacheLauncher = createCacheLauncher();
			document.body.appendChild(cacheLauncher);
		}
		shellState.cacheLauncher = cacheLauncher;

		let giftLauncher = document.getElementById(GIFT_LAUNCHER_ID);
		if (!giftLauncher) {
			giftLauncher = features.gift.createLauncher("send");
			document.body.appendChild(giftLauncher);
		}
		shellState.giftLauncher = giftLauncher;

		let receivedGiftLauncher = document.getElementById(RECEIVED_GIFT_LAUNCHER_ID);
		if (!receivedGiftLauncher) {
			receivedGiftLauncher = features.gift.createLauncher("received");
			document.body.appendChild(receivedGiftLauncher);
		}
		shellState.receivedGiftLauncher = receivedGiftLauncher;

		let shareLauncher = document.getElementById(SHARE_LAUNCHER_ID);
		if (!shareLauncher) {
			shareLauncher = createShareLauncher();
			document.body.appendChild(shareLauncher);
		}
		shellState.shareLauncher = shareLauncher;

		let moreLauncher = document.getElementById(MORE_LAUNCHER_ID);
		if (!moreLauncher) {
			moreLauncher = createMoreLauncher();
			document.body.appendChild(moreLauncher);
		}
		shellState.moreLauncher = moreLauncher;

		let uiSwitchLauncher = document.getElementById(UI_SWITCH_LAUNCHER_ID);
		if (!uiSwitchLauncher) {
			uiSwitchLauncher = createUiSwitchLauncher();
			document.body.appendChild(uiSwitchLauncher);
		}
		shellState.uiSwitchLauncher = uiSwitchLauncher;

		const left = inputRect.left + uiPx(4);
		const top = inputRect.top - uiPx(34) - uiPx(6);
		shellState.floatingBase = { left, top };
		positionFloatingLaunchers();

		for (const button of [toggleLauncher, emojiLauncher, bubbleLauncher, launcher, fileLauncher, voiceLauncher, redPacketLauncher, scratchCardLauncher, cacheLauncher, giftLauncher, receivedGiftLauncher, shareLauncher, moreLauncher, uiSwitchLauncher]) {
			installFloatingDrag(button);
		}

		applyLauncherVisibility();
		features.gift.updateBadge();
	}

	function getFloatingFunctionButtons() {
		return [
			["emoji", shellState.emojiLauncher],
			["bubble", shellState.bubbleLauncher],
			["doodle", shellState.launcher],
			["file", shellState.fileLauncher],
			["voice", shellState.voiceLauncher],
			["redpacket", shellState.redPacketLauncher],
			["scratchcard", shellState.scratchCardLauncher],
			["gift", shellState.giftLauncher],
			["receivedGift", shellState.receivedGiftLauncher],
			["share", shellState.shareLauncher],
		];
	}

	function setFloatingButtonVisibility(button, visible) {
		if (!button) return;
		button.style.display = visible ? "flex" : "none";
		button.style.visibility = visible ? "visible" : "hidden";
	}

	function getFloatingLauncherWidth() {
		const visibility = shellState.functionVisibility || getFairyPostSettings().functionIcons;
		let count = 0;
		for (const [key, button] of getFloatingFunctionButtons()) {
			if (button && visibility[key] !== false) count += 1;
		}
		const hiddenCount = FUNCTION_ICONS.filter((item) => visibility[item.key] === false).length;
		if (hiddenCount > 0 && shellState.moreLauncher) count += 1;
		count += 2;
		return count > 0 ? uiPx(38 * count - 4) : 0;
	}

	function applyLauncherVisibility() {
		const show = !shellState.buttonsCollapsed;
		const visibility = shellState.functionVisibility || getFairyPostSettings().functionIcons;
		shellState.functionVisibility = visibility;
		const hiddenCount = FUNCTION_ICONS.filter((item) => visibility[item.key] === false).length;
		if (!show) features.share.close();
		for (const [key, button] of getFloatingFunctionButtons()) {
			setFloatingButtonVisibility(button, show && visibility[key] !== false);
		}
		setFloatingButtonVisibility(shellState.cacheLauncher, show);
		setFloatingButtonVisibility(shellState.moreLauncher, show && hiddenCount > 0);
		setFloatingButtonVisibility(shellState.uiSwitchLauncher, show);
		if (shellState.toggleLauncher) {
			setFloatingButtonVisibility(shellState.toggleLauncher, true);
			shellState.toggleLauncher.classList.toggle("collapsed", shellState.buttonsCollapsed);
			shellState.toggleLauncher.setAttribute("aria-expanded", show ? "true" : "false");
			shellState.toggleLauncher.title = show ? "收起按钮和面板" : "展开按钮和面板";
		}
		positionFloatingLaunchers();
	}

	function toggleLauncherBar() {
		shellState.buttonsCollapsed = !shellState.buttonsCollapsed;
		if (shellState.buttonsCollapsed) {
			panels.closeAll();
			features.cache.close();
			features.doodle.closeMenus();
		}
		applyLauncherVisibility();
	}

	function removeLauncher() {
		closeMoreMenu();
		shellState.v2MoreMenu?.remove();
		shellState.v2MoreMenu = null;
		shellState.v2Toolbar?.remove();
		shellState.v2Toolbar = null;
		shellState.v2Buttons.clear();
		shellState.v2FunctionButtons.clear();
		shellState.v2MoreButton = null;
		shellState.toggleLauncher?.remove();
		shellState.emojiLauncher?.remove();
		shellState.bubbleLauncher?.remove();
		shellState.uiSwitchLauncher?.remove();
		shellState.giftLauncher?.remove();
		shellState.receivedGiftLauncher?.remove();
		shellState.shareLauncher?.remove();
		shellState.moreLauncher?.remove();
		shellState.launcher?.remove();
		shellState.fileLauncher?.remove();
		shellState.voiceLauncher?.remove();
		shellState.redPacketLauncher?.remove();
		shellState.scratchCardLauncher?.remove();
		shellState.cacheLauncher?.remove();
		shellState.toggleLauncher = null;
		shellState.emojiLauncher = null;
		shellState.bubbleLauncher = null;
		shellState.uiSwitchLauncher = null;
		shellState.giftLauncher = null;
		shellState.receivedGiftLauncher = null;
		shellState.shareLauncher = null;
		shellState.moreLauncher = null;
		shellState.launcher = null;
		shellState.fileLauncher = null;
		shellState.voiceLauncher = null;
		shellState.redPacketLauncher = null;
		shellState.scratchCardLauncher = null;
		shellState.cacheLauncher = null;
	}

	function removeLegacyLaunchers() {
		for (const id of [EMOJI_LAUNCHER_ID, BUBBLE_LAUNCHER_ID, LAUNCHER_ID, FILE_LAUNCHER_ID, VOICE_LAUNCHER_ID, RED_PACKET_LAUNCHER_ID, SCRATCH_CARD_LAUNCHER_ID, GIFT_LAUNCHER_ID, RECEIVED_GIFT_LAUNCHER_ID, SHARE_LAUNCHER_ID, MORE_LAUNCHER_ID, UI_SWITCH_LAUNCHER_ID, CACHE_LAUNCHER_ID, TOGGLE_LAUNCHER_ID]) {
			const element = document.getElementById(id);
			if (element) element.remove();
		}
		shellState.toggleLauncher = null;
		shellState.emojiLauncher = null;
		shellState.bubbleLauncher = null;
		shellState.uiSwitchLauncher = null;
		shellState.giftLauncher = null;
		shellState.receivedGiftLauncher = null;
		shellState.shareLauncher = null;
		shellState.moreLauncher = null;
		shellState.launcher = null;
		shellState.fileLauncher = null;
		shellState.voiceLauncher = null;
		shellState.redPacketLauncher = null;
		shellState.scratchCardLauncher = null;
		shellState.cacheLauncher = null;
	}

	function createUiSwitchLauncher() {
		injectStyle();
		const button = document.createElement("button");
		button.type = "button";
		button.id = UI_SWITCH_LAUNCHER_ID;
		button.title = "切换到嵌入UI";
		button.setAttribute("aria-label", "切换到嵌入UI");
		button.innerHTML = `
	<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false">
	<path d="M4 7h12M13 4l3 3-3 3M20 17H8M11 14l-3 3 3 3" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>
	</svg>`;
		button.addEventListener("click", (event) => {
			event.preventDefault();
			event.stopPropagation();
			switchUiMode("embedded");
		});
		return button;
	}

	function createMoreLauncher() {
		injectStyle();
		const button = document.createElement("button");
		button.type = "button";
		button.id = MORE_LAUNCHER_ID;
		button.title = "更多功能";
		button.setAttribute("aria-label", "更多功能");
		button.setAttribute("aria-haspopup", "menu");
		button.setAttribute("aria-expanded", "false");
		button.innerHTML = `
	<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false">
	<circle cx="5" cy="12" r="1.8" fill="currentColor" stroke="none"/>
	<circle cx="12" cy="12" r="1.8" fill="currentColor" stroke="none"/>
	<circle cx="19" cy="12" r="1.8" fill="currentColor" stroke="none"/>
	</svg>`;
		button.addEventListener("click", (event) => {
			event.preventDefault();
			event.stopPropagation();
			toggleMoreMenu();
		});
		return button;
	}

	function positionFloatingLaunchers() {
		const base = shellState.floatingBase;
		if (!base) return;
		const ox = shellState.floatingOffset.x;
		const oy = shellState.floatingOffset.y;
		const visibility = shellState.functionVisibility || getFairyPostSettings().functionIcons;
		const hiddenCount = FUNCTION_ICONS.filter((item) => visibility[item.key] === false).length;
		const spacing = uiPx(38);
		const items = [[shellState.toggleLauncher, -spacing]];
		let offset = 0;
		for (const [key, button] of getFloatingFunctionButtons()) {
			if (!button || visibility[key] === false) continue;
			items.push([button, offset]);
			offset += spacing;
		}
		if (hiddenCount > 0 && shellState.moreLauncher) {
			items.push([shellState.moreLauncher, offset]);
			offset += spacing;
		}
		for (const button of [shellState.cacheLauncher, shellState.uiSwitchLauncher]) {
			if (!button) continue;
			items.push([button, offset]);
			offset += spacing;
		}
		for (const [button, offset] of items) {
			if (!button) continue;
			button.style.left = `${Math.max(0, base.left + offset + ox)}px`;
			button.style.top = `${Math.max(0, base.top + oy)}px`;
		}
	}

	function installFloatingDrag(button) {
		if (!button || button.dataset.fairyPostDrag === "1") return;
		button.dataset.fairyPostDrag = "1";

		button.addEventListener("pointerdown", (event) => {
			if (event.pointerType === "mouse" && event.button !== 0) return;
			shellState.floatingDrag = {
				startX: event.clientX,
				startY: event.clientY,
				originX: shellState.floatingOffset.x,
				originY: shellState.floatingOffset.y,
				moved: false,
				pointerId: event.pointerId,
			};
			try {
				button.setPointerCapture(event.pointerId);
			} catch {

			}
		});

		button.addEventListener("pointermove", (event) => {
			const drag = shellState.floatingDrag;
			if (!drag || drag.pointerId !== event.pointerId) return;
			const dx = event.clientX - drag.startX;
			const dy = event.clientY - drag.startY;
			if (!drag.moved && Math.hypot(dx, dy) < 4) return;
			if (!drag.moved) {
				drag.moved = true;
				panels.closeAll("gift");
				features.cache.close();
			}
			event.preventDefault();
			event.stopPropagation();

			const base = shellState.floatingBase;
			if (!base) return;
			const edge = uiPx(4);
			const minX = edge - (base.left - uiPx(38));
			const maxX = window.innerWidth - edge - (base.left + getFloatingLauncherWidth());
			const minY = edge - base.top;
			const maxY = window.innerHeight - edge - (base.top + uiPx(34));
			shellState.floatingOffset.x = Math.max(minX, Math.min(maxX, drag.originX + dx));
			shellState.floatingOffset.y = Math.max(minY, Math.min(maxY, drag.originY + dy));
			positionFloatingLaunchers();
		});

		const finishDrag = (event) => {
			const drag = shellState.floatingDrag;
			if (!drag || drag.pointerId !== event.pointerId) return;
			if (drag.moved) {
				shellState.suppressFloatingClick = true;
				setTimeout(() => {
					shellState.suppressFloatingClick = false;
				}, 300);
			}
			shellState.floatingDrag = null;
			try {
				button.releasePointerCapture(event.pointerId);
			} catch {

			}
		};
		button.addEventListener("pointerup", finishDrag);
		button.addEventListener("pointercancel", finishDrag);
		button.addEventListener("click", (event) => {
			if (!shellState.suppressFloatingClick) return;
			event.preventDefault();
			event.stopImmediatePropagation();
			shellState.suppressFloatingClick = false;
		}, true);
	}

	function switchUiMode(mode) {
		const target = mode === "floating" ? "floating" : "embedded";
		if (shellState.uiMode === target) return;
		panels.closeAll();
		features.cache.close();
		features.doodle.closeMenus();
		features.share.close();

		removeLauncher();
		shellState.uiMode = target;
		shellState.floatingDrag = null;
		shellState.suppressFloatingClick = false;
		if (target === "floating") shellState.buttonsCollapsed = false;
		resetTick();
		ensureLauncher();

		requestChatLogResize();
	}

	function requestChatLogResize() {
		requestAnimationFrame(() => {
			const input = document.getElementById("InputChat");
			if (input && typeof ChatRoomInputResize === "function") {
				try {
					ChatRoomInputResize(input);
				} catch {

				}
			}
		});
	}

	function createV2Toolbar() {
		injectStyle();
		const toolbar = document.createElement("div");
		toolbar.id = V2_TOOLBAR_ID;
		toolbar.className = "fairy-post-v2-toolbar";
		toolbar.setAttribute("role", "toolbar");
		toolbar.setAttribute("aria-label", "FairyPost 工具栏");
		toolbar.innerHTML = `
	<button type="button" data-v2-panel="emoji" data-v2-function="emoji" title="表情包" aria-label="表情包">
	<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false">
		<circle cx="12" cy="12" r="8.8" fill="none" stroke="currentColor" stroke-width="1.7"/>
		<circle cx="8.7" cy="10.2" r="1.1" fill="currentColor"/>
		<circle cx="15.3" cy="10.2" r="1.1" fill="currentColor"/>
		<path d="M8 14.2c1.2 1.5 2.5 2.2 4 2.2s2.8-.7 4-2.2" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>
	</svg>
	</button>
	<button type="button" data-v2-panel="bubble" data-v2-function="bubble" title="FairyPost气泡" aria-label="FairyPost气泡">
	${features.bubble.icon()}
	</button>
	<button type="button" data-v2-panel="doodle" data-v2-function="doodle" title="FairyPost 涂鸦板" aria-label="FairyPost 涂鸦板">
	<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false">
		<path d="M12 2.8a9.2 9.2 0 1 0 0 18.4c1.1 0 2-.9 2-2 0-.5-.2-.9-.5-1.2-.3-.4-.5-.8-.5-1.3 0-1.1.9-2 2-2h1.6a5.4 5.4 0 0 0 5.4-5.4C22 5.5 17.5 2.8 12 2.8Z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/>
		<circle cx="7.4" cy="10.2" r="1.4" fill="#ff5d5d" stroke="none"/>
		<circle cx="10.2" cy="6.8" r="1.4" fill="#ffd166" stroke="none"/>
		<circle cx="14.4" cy="7.2" r="1.4" fill="#4cd964" stroke="none"/>
		<circle cx="17.2" cy="10.8" r="1.4" fill="#5b9dff" stroke="none"/>
	</svg>
	</button>
	<button type="button" data-v2-panel="file" data-v2-function="file" title="FairyPost 文件传输" aria-label="FairyPost 文件传输">
	<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false">
		<path d="M3.2 6.4h6.2l1.7 2h9.7v9.2a1.8 1.8 0 0 1-1.8 1.8H3.2a1.8 1.8 0 0 1-1.8-1.8V8.2a1.8 1.8 0 0 1 1.8-1.8Z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/>
		<path d="M1.8 9.4h18.2" fill="none" stroke="currentColor" stroke-width="1.4" opacity="0.75"/>
		<path d="M13.5 12.1v4.2M11.4 14.2h4.2" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>
	</svg>
	</button>
	<button type="button" data-v2-panel="voice" data-v2-function="voice" title="FairyPost 语音" aria-label="FairyPost 语音">
	<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false">
		<rect x="9" y="3" width="6" height="10" rx="3" fill="none" stroke="currentColor" stroke-width="1.7"/>
		<path d="M6.5 11a5.5 5.5 0 0 0 11 0M12 16.5v3M8.5 20h7" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>
		<path d="M12 5.5v4" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
	</svg>
	</button>
	<button type="button" data-v2-panel="redpacket" data-v2-function="redpacket" title="FairyPost 红包" aria-label="FairyPost 红包">
	<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false">
		<rect x="3.5" y="5" width="17" height="14" rx="2" fill="none" stroke="currentColor" stroke-width="1.7"/>
		<path d="m4.5 6.2 7.5 5.8 7.5-5.8" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/>
		<path d="M8 13.2h8M9.5 16h5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>
	</svg>
	</button>
	<button type="button" data-v2-panel="scratchcard" data-v2-function="scratchcard" title="FairyPost刮刮卡" aria-label="FairyPost刮刮卡">
	${scratchCardIcon()}
	</button>
	<button type="button" data-v2-gift="send" data-v2-function="gift" title="赠送礼物" aria-label="赠送礼物">
	${features.gift.icon("send")}
	</button>
	<button type="button" data-v2-gift="received" data-v2-function="receivedGift" title="接收礼物" aria-label="接收礼物">
	${features.gift.icon("received")}
	<span class="fairy-post-gift-badge" id="fairy-post-received-gift-badge" hidden>0</span>
	</button>
	<button type="button" data-v2-share data-v2-function="share" title="分享FairyPost" aria-label="分享FairyPost" aria-haspopup="menu" aria-expanded="false">
	<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false">
		<path d="M10.2 13.8a4.2 4.2 0 0 0 5.9 0l2.8-2.8a4.2 4.2 0 0 0-5.9-5.9l-1.5 1.5" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>
		<path d="M13.8 10.2a4.2 4.2 0 0 0-5.9 0l-2.8 2.8a4.2 4.2 0 0 0 5.9 5.9l1.5-1.5" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>
	</svg>
	</button>
	<button type="button" data-v2-more id="${MORE_BUTTON_ID}" title="更多功能" aria-label="更多功能" aria-haspopup="menu" aria-expanded="false" hidden>
	<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false">
		<circle cx="5" cy="12" r="1.8" fill="currentColor" stroke="none"/>
		<circle cx="12" cy="12" r="1.8" fill="currentColor" stroke="none"/>
		<circle cx="19" cy="12" r="1.8" fill="currentColor" stroke="none"/>
	</svg>
	</button>
	<button type="button" data-v2-panel="cache" title="清除缓存" aria-label="清除缓存">
	<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false">
		<path d="M4 7.2h16M9.2 7.2V4.8h5.6v2.4M6.6 7.2l1 12.1h8.8l1-12.1" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round"/>
		<path d="M10 10.4v5.6M14 10.4v5.6" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
	</svg>
	</button>
	<button type="button" data-v2-switch="floating" title="切换到悬浮UI" aria-label="切换到悬浮UI">
	<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false">
		<path d="M4 7h12M13 4l3 3-3 3M20 17H8M11 14l-3 3 3 3" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>
	</svg>
	</button>`;

		toolbar.addEventListener("click", (event) => {
			const target = event.target instanceof Element ? event.target : null;
			const moreButton = target?.closest("[data-v2-more]");
			if (moreButton) {
				event.preventDefault();
				event.stopPropagation();
				toggleMoreMenu();
				return;
			}
			closeMoreMenu();
			const giftButton = target?.closest("[data-v2-gift]");
			if (giftButton) {
				event.preventDefault();
				event.stopPropagation();
				panels.closeAll("gift");
				features.cache.close();
				features.gift.closePicker(false);
				features.gift.closeConfirm();
				if (giftButton.dataset.v2Gift === "received") features.gift.toggleReceived();
				else features.gift.toggle();
				updateV2ToolbarState();
				return;
			}
			const shareButton = target?.closest("[data-v2-share]");
			if (shareButton) {
				event.preventDefault();
				event.stopPropagation();
				features.share.toggle(shareButton);
				return;
			}
			const switchButton = target?.closest("[data-v2-switch]");
			if (switchButton) {
				event.preventDefault();
				event.stopPropagation();
				switchUiMode("floating");
				return;
			}
			const button = target?.closest("[data-v2-panel]");
			if (!button) return;
			event.preventDefault();
			event.stopPropagation();
			features.gift.close();
			const panel = button.dataset.v2Panel;
			if (panel !== "cache" && features.cache.isOpen()) {
				features.cache.close();
			}
			if (panel === "doodle") {
				features.doodle.toggle();
			} else if (panel === "emoji") {
				features.emoji.toggle();
			} else if (panel === "bubble") {
				features.bubble.toggle();
			} else if (panel === "file") {
				features.file.toggle();
			} else if (panel === "voice") {
				features.voice.toggle();
			} else if (panel === "redpacket") {
				features.redPacket.toggle();
			} else if (panel === "scratchcard") {
				features.scratchCard.toggle();
			} else if (panel === "cache") {
				features.doodle.close();
				features.file.close();
				features.voice.close();
				features.redPacket.close();
				features.scratchCard.close();
				if (features.cache.isOpen()) features.cache.close();
				else features.cache.open();
			}
			updateV2ToolbarState();
		});

		shellState.v2Buttons.clear();
		for (const button of toolbar.querySelectorAll("[data-v2-panel]")) {
			shellState.v2Buttons.set(button.dataset.v2Panel, button);
		}
		shellState.v2FunctionButtons.clear();
		for (const button of toolbar.querySelectorAll("[data-v2-function]")) {
			shellState.v2FunctionButtons.set(button.dataset.v2Function, button);
		}
		shellState.v2MoreButton = toolbar.querySelector(`#${MORE_BUTTON_ID}`);
		applyFunctionVisibility();
		return toolbar;
	}

	function updateV2ToolbarState() {
		if (!shellState.v2Toolbar) return;
		const states = {
			doodle: panels.isOpen("doodle"),
			emoji: panels.isOpen("emoji"),
			bubble: panels.isOpen("bubble"),
			file: panels.isOpen("file"),
			voice: panels.isOpen("voice"),
			redpacket: panels.isOpen("redpacket"),
			scratchcard: panels.isOpen("scratchcard"),
			cache: features.cache.isOpen(),
		};
		for (const [name, button] of shellState.v2Buttons) {
			const active = Boolean(states[name]);
			button.classList.toggle("is-active", active);
			button.setAttribute("aria-pressed", active ? "true" : "false");
		}
		if (shellState.v2MoreButton) {
			const active = isMoreMenuOpen();
			shellState.v2MoreButton.classList.toggle("is-active", active);
			shellState.v2MoreButton.setAttribute("aria-pressed", active ? "true" : "false");
			shellState.v2MoreButton.setAttribute("aria-expanded", active ? "true" : "false");
		}
		for (const button of shellState.v2Toolbar.querySelectorAll("[data-v2-gift]")) {
			const active = button.dataset.v2Gift === "received"
				? features.gift.isReceivedOpen()
				: features.gift.isSendOpen();
			button.classList.toggle("is-active", active);
		}
	}

	function getV2Button(key) {
		return shellState.v2Buttons.get(key) || null;
	}

	function getLauncher(key) {
		switch (key) {
			case "doodle":
				return shellState.launcher;
			case "emoji":
				return shellState.emojiLauncher;
			case "bubble":
				return shellState.bubbleLauncher;
			case "file":
				return shellState.fileLauncher;
			case "voice":
				return shellState.voiceLauncher;
			case "redpacket":
				return shellState.redPacketLauncher;
			case "scratchcard":
				return shellState.scratchCardLauncher;
			case "gift":
				return shellState.giftLauncher;
			case "received-gift":
				return shellState.receivedGiftLauncher;
			case "share":
				return shellState.shareLauncher;
			case "cache":
				return shellState.cacheLauncher;
			default:
				return null;
		}
	}

	function getPanelAnchor(key) {
		if (shellState.uiMode === "embedded") {
			const button = getV2Button(key);
			if (button && !button.hidden) return button;
			return getMoreButton();
		}
		const launcher = getLauncher(key);
		if (isElementVisible(launcher)) return launcher;
		return getMoreButton() || launcher;
	}

	function hideV2Ui() {
		if (shellState.v2Toolbar) shellState.v2Toolbar.hidden = true;
		panels.closeAll();
		features.cache.close();
	}

	function ensureV2Toolbar() {
		if (!isActive()) return;
		const chatDiv = document.getElementById("chat-room-div");
		const chatLog = document.getElementById("TextAreaChatLog");
		const input = document.getElementById("InputChat");
		const wrapper = document.getElementById("chat-room-wrapper");
		const visible = Boolean(window.ChatRoomData && chatDiv && chatLog && input && wrapper)
			&& !wrapper.hasAttribute("hidden")
			&& !chatDiv.hasAttribute("hidden")
			&& !chatLog.hasAttribute("hidden");

		if (!visible) {
			hideV2Ui();
			return;
		}

		const inputRect = input.getBoundingClientRect();
		if (inputRect.width <= 0 || inputRect.height <= 0) {
			hideV2Ui();
			return;
		}

		removeLegacyLaunchers();

		let toolbar = shellState.v2Toolbar || document.getElementById(V2_TOOLBAR_ID);
		let changed = false;
		if (!toolbar) {
			toolbar = createV2Toolbar();
			shellState.v2Toolbar = toolbar;
			changed = true;
		} else if (shellState.v2Toolbar !== toolbar) {
			shellState.v2Toolbar = toolbar;
			if (!shellState.v2Buttons.size) {
				shellState.v2Buttons.clear();
				for (const button of toolbar.querySelectorAll("[data-v2-panel]")) {
					shellState.v2Buttons.set(button.dataset.v2Panel, button);
				}
			}
			if (!shellState.v2FunctionButtons.size) {
				shellState.v2FunctionButtons.clear();
				for (const button of toolbar.querySelectorAll("[data-v2-function]")) {
					shellState.v2FunctionButtons.set(button.dataset.v2Function, button);
				}
				shellState.v2MoreButton = toolbar.querySelector(`#${MORE_BUTTON_ID}`);
				applyFunctionVisibility();
			}
		}

		const bot = document.getElementById("chat-room-bot");
		if (bot) {
			if (toolbar.parentElement !== chatDiv || toolbar.nextElementSibling !== bot) {
				chatDiv.insertBefore(toolbar, bot);
				changed = true;
			}
		} else if (toolbar.parentElement !== chatDiv) {
			chatDiv.appendChild(toolbar);
			changed = true;
		}

		if (toolbar.hidden) {
			toolbar.hidden = false;
			changed = true;
		}
		if (changed) requestChatLogResize();
		updateV2ToolbarState();
		features.gift.updateBadge();
		features.gift.position();
		features.emoji.panel.position?.();
		features.bubble.position();
	}

	function createToggleLauncher() {
		injectStyle();
		const button = document.createElement("button");
		button.type = "button";
		button.id = TOGGLE_LAUNCHER_ID;
		button.title = "收起按钮和面板";
		button.setAttribute("aria-label", "收起或展开 FairyPost 按钮");
		button.setAttribute("aria-expanded", "true");
		button.innerHTML = `
	<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false">
	<path d="M16.5 5.5 8 12l8.5 6.5Z" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/>
	<path d="M5.5 5.5v13" fill="none" stroke="#5b9dff" stroke-width="1.7" stroke-linecap="round"/>
	</svg>`;
		button.addEventListener("click", (event) => {
			event.preventDefault();
			event.stopPropagation();
			toggleLauncherBar();
		});
		return button;
	}

	function createEmojiLauncher() {
		injectStyle();
		const button = document.createElement("button");
		button.type = "button";
		button.id = EMOJI_LAUNCHER_ID;
		button.title = "表情包";
		button.setAttribute("aria-label", "表情包");
		button.setAttribute("aria-expanded", "false");
		button.innerHTML = `
	<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false">
	<circle cx="12" cy="12" r="8.8" fill="none" stroke="currentColor" stroke-width="1.7"/>
	<circle cx="8.7" cy="10.2" r="1.1" fill="currentColor"/>
	<circle cx="15.3" cy="10.2" r="1.1" fill="currentColor"/>
	<path d="M8 14.2c1.2 1.5 2.5 2.2 4 2.2s2.8-.7 4-2.2" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>
	</svg>`;
		button.addEventListener("click", (event) => {
			event.preventDefault();
			event.stopPropagation();
			features.emoji.toggle();
		});
		return button;
	}

	function createShareLauncher() {
		injectStyle();
		const button = document.createElement("button");
		button.type = "button";
		button.id = SHARE_LAUNCHER_ID;
		button.title = "分享FairyPost";
		button.setAttribute("aria-label", "分享FairyPost");
		button.setAttribute("aria-haspopup", "menu");
		button.setAttribute("aria-expanded", "false");
		button.innerHTML = `
	<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false">
	<path d="M10.2 13.8a4.2 4.2 0 0 0 5.9 0l2.8-2.8a4.2 4.2 0 0 0-5.9-5.9l-1.5 1.5" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>
	<path d="M13.8 10.2a4.2 4.2 0 0 0-5.9 0l-2.8 2.8a4.2 4.2 0 0 0 5.9 5.9l1.5-1.5" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>
	</svg>`;
		button.addEventListener("click", (event) => {
			event.preventDefault();
			event.stopPropagation();
			features.share.toggle(button);
		});
		return button;
	}

	function createLauncher() {
		injectStyle();
		const button = document.createElement("button");
		button.type = "button";
		button.id = LAUNCHER_ID;
		button.title = "FairyPost 涂鸦板";
		button.setAttribute("aria-label", "FairyPost 涂鸦板");
		button.setAttribute("aria-expanded", "false");
		button.innerHTML = `
	<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false">
	<path d="M12 2.8a9.2 9.2 0 1 0 0 18.4c1.1 0 2-.9 2-2 0-.5-.2-.9-.5-1.2-.3-.4-.5-.8-.5-1.3 0-1.1.9-2 2-2h1.6a5.4 5.4 0 0 0 5.4-5.4C22 5.5 17.5 2.8 12 2.8Z"
		fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/>
	<circle cx="7.4" cy="10.2" r="1.4" fill="#ff5d5d"/>
	<circle cx="10.2" cy="6.8" r="1.4" fill="#ffd166"/>
	<circle cx="14.4" cy="7.2" r="1.4" fill="#4cd964"/>
	<circle cx="17.2" cy="10.8" r="1.4" fill="#5b9dff"/>
	</svg>`;
		button.addEventListener("click", (event) => {
			event.preventDefault();
			event.stopPropagation();
			features.doodle.toggle();
		});
		return button;
	}

	function createFileLauncher() {
		injectStyle();
		const button = document.createElement("button");
		button.type = "button";
		button.id = FILE_LAUNCHER_ID;
		button.title = "FairyPost 文件传输";
		button.setAttribute("aria-label", "FairyPost 文件传输");
		button.setAttribute("aria-expanded", "false");
		button.innerHTML = `
	<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false">
	<path d="M3.2 6.4h6.2l1.7 2h9.7v9.2a1.8 1.8 0 0 1-1.8 1.8H3.2a1.8 1.8 0 0 1-1.8-1.8V8.2a1.8 1.8 0 0 1 1.8-1.8Z"
		fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/>
	<path d="M1.8 9.4h18.2" fill="none" stroke="currentColor" stroke-width="1.4" opacity="0.75"/>
	<path d="M13.5 12.1v4.2M11.4 14.2h4.2" fill="none" stroke="#5b9dff" stroke-width="1.8" stroke-linecap="round"/>
	</svg>`;
		button.addEventListener("click", (event) => {
			event.preventDefault();
			event.stopPropagation();
			features.file.toggle();
		});
		return button;
	}

	function createVoiceLauncher() {
		injectStyle();
		const button = document.createElement("button");
		button.type = "button";
		button.id = VOICE_LAUNCHER_ID;
		button.title = "FairyPost 语音";
		button.setAttribute("aria-label", "FairyPost 语音");
		button.setAttribute("aria-expanded", "false");
		button.innerHTML = `
	<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false">
	<rect x="9" y="3" width="6" height="10" rx="3" fill="none" stroke="currentColor" stroke-width="1.7"/>
	<path d="M6.5 11a5.5 5.5 0 0 0 11 0M12 16.5v3M8.5 20h7"
		fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>
	<path d="M12 5.5v4" fill="none" stroke="#5b9dff" stroke-width="1.5" stroke-linecap="round"/>
	</svg>`;
		button.addEventListener("click", (event) => {
			event.preventDefault();
			event.stopPropagation();
			features.voice.toggle();
		});
		return button;
	}

	function createRedPacketLauncher() {
		injectStyle();
		const button = document.createElement("button");
		button.type = "button";
		button.id = RED_PACKET_LAUNCHER_ID;
		button.title = "FairyPost 红包";
		button.setAttribute("aria-label", "FairyPost 红包");
		button.setAttribute("aria-expanded", "false");
		button.innerHTML = `
	<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false">
	<rect x="3.5" y="5" width="17" height="14" rx="2" fill="none" stroke="currentColor" stroke-width="1.7"/>
	<path d="m4.5 6.2 7.5 5.8 7.5-5.8" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/>
	<path d="M8 13.2h8M9.5 16h5" fill="none" stroke="#ffd166" stroke-width="1.6" stroke-linecap="round"/>
	</svg>`;
		button.addEventListener("click", (event) => {
			event.preventDefault();
			event.stopPropagation();
			features.redPacket.toggle();
		});
		return button;
	}

	function createScratchCardLauncher() {
		injectStyle();
		const button = document.createElement("button");
		button.type = "button";
		button.id = SCRATCH_CARD_LAUNCHER_ID;
		button.title = "FairyPost刮刮卡";
		button.setAttribute("aria-label", "FairyPost刮刮卡");
		button.setAttribute("aria-expanded", "false");
		button.innerHTML = scratchCardIcon();
		button.addEventListener("click", (event) => {
			event.preventDefault();
			event.stopPropagation();
			features.scratchCard.toggle();
		});
		return button;
	}

	function createCacheLauncher() {
		injectStyle();
		const button = document.createElement("button");
		button.type = "button";
		button.id = CACHE_LAUNCHER_ID;
		button.title = "清除缓存";
		button.setAttribute("aria-label", "清除缓存");
		button.setAttribute("aria-expanded", "false");
		button.innerHTML = `
	<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false">
	<path d="M4 7.2h16M9.2 7.2V4.8h5.6v2.4M6.6 7.2l1 12.1h8.8l1-12.1"
		fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round"/>
	<path d="M10 10.4v5.6M14 10.4v5.6" fill="none" stroke="#ff9b6b" stroke-width="1.5" stroke-linecap="round"/>
	</svg>`;
		button.addEventListener("click", (event) => {
			event.preventDefault();
			event.stopPropagation();
			features.cache.open();
		});
		return button;
	}


function isEmbedded() {
	return shellState.uiMode === "embedded";
}

function isFloating() {
	return shellState.uiMode === "floating";
}

function isToolbarTarget(target) {
	return Boolean(shellState.v2Toolbar?.contains(target));
}

function isLauncherTarget(key, target) {
	return Boolean(getLauncher(key)?.contains(target));
}

function cleanup() {
	unsubscribeSettings?.();
	unsubscribeSettings = null;
	removeLauncher();
	shellState.style?.remove();
	shellState.style = null;
}

	unsubscribeSettings = subscribeFairyPostSettings((settings) => {
		shellState.functionVisibility = settings.functionIcons;
		applyFunctionVisibility();
	});

	return {
		injectStyle,
		ensureLauncher,
		applyLauncherVisibility,
		toggleLauncherBar,
		removeLauncher,
		switchUiMode,
		requestChatLogResize,
		updateV2ToolbarState,
		getV2Button,
		getLauncher,
		getPanelAnchor,
		hideV2Ui,
		ensureV2Toolbar,
		isEmbedded,
		isFloating,
		isToolbarTarget,
		isLauncherTarget,
		getMorePanel: () => morePanel,
		isMoreMenuOpen,
		closeMoreMenu,
		cleanup,
	};
}
