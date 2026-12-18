import {
	MOD_NAME, MOD_FULL_NAME, MOD_VERSION, USE_V2_UI, V2_TOOLBAR_ID, PROTO, CONTENT, REQUEST_CONTENT,
	ACTION_PLACEHOLDER, MAX_BOARD_W, MAX_BOARD_H, MIN_BOARD_W, MIN_BOARD_H,
	DEFAULT_BOARD_W, DEFAULT_BOARD_H, DEFAULT_BRUSH_WIDTH, DEFAULT_BRUSH_COLOR,
	BRUSH_SIZES, TEXT_SIZES, DEFAULT_TEXT_SIZE, TEXT_PAD, BRUSH_COLORS, TOOL_DEFS,
	MAX_B64_CHARS, MAX_PNG_BYTES, MAX_FILE_BYTES, MAX_FILE_B64_CHARS,
	MAX_VOICE_BYTES, MAX_VOICE_B64_CHARS,
	SINGLE_B64_LIMIT, CHUNK_B64_CHARS, MAX_CHUNKS, MAX_INCOMING_TRANSFERS,
	TRANSFER_TIMEOUT_MS, TRANSFER_RETENTION_MS, CHUNK_SEND_INTERVAL_MS, BASE64_RE,
	MAX_IMAGE_FILE_BYTES, MAX_IMAGE_PIXELS, IMAGE_FILE_ACCEPT, IMAGE_URL_ID, IMAGE_URL_LOAD_ID, STAGE_PAD,
	EMOJI_IMAGE_MIMES, EMOJI_MAX_BYTES, EMOJI_MAX_B64_CHARS, EMOJI_TOO_LARGE_NOTICE,
	HANDLE_RADIUS, CROP_MIN_SIZE, MAX_CROP_DIMENSION,
	TOGGLE_LAUNCHER_ID, LAUNCHER_ID, EMOJI_LAUNCHER_ID, BUBBLE_LAUNCHER_ID, FILE_LAUNCHER_ID, VOICE_LAUNCHER_ID,
	RED_PACKET_LAUNCHER_ID, SCRATCH_CARD_LAUNCHER_ID,
	UI_SWITCH_LAUNCHER_ID, CACHE_LAUNCHER_ID, CACHE_MODAL_ID,
	EMOJI_PANEL_ID, EMOJI_GRID_ID, EMOJI_STATUS_ID,
	EMOJI_LOCAL_BUTTON_ID, EMOJI_LOCAL_INPUT_ID, EMOJI_LOCAL_STATUS_ID,
	GIFT_LAUNCHER_ID, RECEIVED_GIFT_LAUNCHER_ID, SHARE_LAUNCHER_ID, SHARE_MENU_ID,
	SHARE_GITHUB_TEXT, SHARE_TAMPERMONKEY_TEXT, SHARE_USERSCRIPTS_TEXT, GIFT_CONTENT, GIFT_ACK_CONTENT,
	VOICE_PANEL_ID, VOICE_PREVIEW_ID, VOICE_AUDIO_ID, VOICE_TIME_ID,
	VOICE_RECORD_ID, VOICE_CLEAR_ID, VOICE_SEND_ID, VOICE_STATUS_ID,
	RED_PACKET_CONTENT, RED_PACKET_CLAIM_CONTENT, RED_PACKET_RESULT_CONTENT,
	RED_PACKET_REJECT_CONTENT, RED_PACKET_PANEL_ID, RED_PACKET_TOTAL_ID,
	RED_PACKET_COUNT_ID, RED_PACKET_SEND_ID, RED_PACKET_STATUS_ID,
	MAX_RED_PACKET_COUNT,
	SCRATCH_CARD_CONTENT, SCRATCH_CARD_REQUEST_CONTENT, SCRATCH_CARD_RESULT_CONTENT,
	SCRATCH_CARD_REJECT_CONTENT, SCRATCH_CARD_PANEL_ID, SCRATCH_CARD_ROWS_ID,
	SCRATCH_CARD_MODE_ID, SCRATCH_CARD_SEND_ID, SCRATCH_CARD_STATUS_ID,
	MAX_SCRATCH_CARD_ROWS, MAX_SCRATCH_CARD_TEXT_LENGTH, MAX_SCRATCH_CARD_COUNT,
	MESSAGE_LIKE_CONTENT, MESSAGE_UNLIKE_CONTENT, MESSAGE_QUESTION_CONTENT,
	MESSAGE_UNQUESTION_CONTENT, MESSAGE_STRIKE_CONTENT,
	PANEL_ID, FILE_PANEL_ID, FILE_INPUT_ID, FILE_NAME_ID, FILE_META_ID,
	FILE_STATUS_ID, FILE_SIZE_METER_ID, FILE_SIZE_FILL_ID, FILE_SIZE_TEXT_ID,
	FILE_SEND_ID, FILE_CLEAR_ID, FILE_SELECT_ID, STYLE_ID,
	BOARD_ID, CANVAS_ID, STAGE_ID, RESIZE_HANDLE_ID, TEXT_OVERLAY_ID,
	TEXT_CONTENT_ID, TEXT_DRAG_ID, TEXT_ROTATE_ID, TOOLBAR_ID, PLACEMENT_BAR_ID,
	IMAGE_INPUT_ID, SIZE_METER_ID, SIZE_TRACK_ID, SIZE_FILL_ID, SIZE_TEXT_ID,
	STATUS_ID, UNDO_ID, SEND_ID,
	BUBBLE_CONTENT, BUBBLE_SETTINGS_CONTENT,
} from "./constants.js";
import { state } from "./core/state.js";
import { decodeImageSource, saveCanvasImage } from "./core/image.js";
import {
	sleep, clamp, getNickname, getChatTime, appendChatCard,
	formatFileSize, getFileExtension, sanitizeDownloadName,
	base64ToBytes, arrayBufferToBase64, getPngSize,
} from "./core/utils.js";
import {
	makeTransferId, splitBase64, buildChunkPayload, sendChunkedTransfer, sendSingleTransfer,
	isTransferId, expectedChunkLength, isValidBoardSize,
	parseIncomingChunk, isLegacySingleEntry,
} from "./protocol.js";
import css from "./ui/styles.css";
import { renderDoodleImage, renderEmojiImage, renderFileCard, clearOldMedia } from "./ui/media.js";
import { renderVoiceCard } from "./ui/voice.js";
import {
	createGiftLauncher,
	handleGiftPacket,
	handleGiftAckPacket,
	handleGiftAccountQueryResult,
	handleGiftBeepPacket,
	purgeOldGifts,
	updateGiftBadge,
	toggleGiftPanel,
	toggleReceivedGiftPanel,
	openGiftPanel,
	openReceivedGiftPanel,
	closeGiftPanel,
	closeReceivedGiftPanel,
	closeGiftPicker,
	closeGiftConfirm,
	closeGiftUi,
	isGiftUiTarget,
	giftIcon,
	cleanupGiftUi,
	positionGiftPanels,
	setGiftPanelCloseOthers,
} from "./gift/gift.js";
import {
	bubbleIcon,
	createBubbleLauncher,
	toggleBubblePanel,
	closeBubbleUi,
	isBubblePanelOpen,
	isBubbleUiTarget,
	cleanupBubbleUi,
	positionBubblePanelUi,
	setBubblePanelCloseOthers,
	handleBubblePacket,
	handleBubbleSettingsPacket,
	cleanupBubbleImageCache,
	installBubbleHooks,
} from "./bubble/bubble.js";
import {
	PRESENCE_CONTENT,
	handlePresence,
	installPeerHooks,
	cleanupPeerPresence,
	markPeer,
} from "./peer/presence.js";
import { FOLDER_ICON, FOLDER_MENU_ICON } from "./peer/icon.js";

	/* ================================================================== *
	 * 0. 常量
	 * ================================================================== */

	const PLUGIN_HIDDEN_CONTENTS = new Set([
		CONTENT,
		REQUEST_CONTENT,
		PRESENCE_CONTENT,
		RED_PACKET_CONTENT,
		RED_PACKET_CLAIM_CONTENT,
		RED_PACKET_RESULT_CONTENT,
		RED_PACKET_REJECT_CONTENT,
		SCRATCH_CARD_CONTENT,
		SCRATCH_CARD_REQUEST_CONTENT,
		SCRATCH_CARD_RESULT_CONTENT,
		SCRATCH_CARD_REJECT_CONTENT,
		MESSAGE_LIKE_CONTENT,
		MESSAGE_UNLIKE_CONTENT,
		MESSAGE_QUESTION_CONTENT,
		MESSAGE_UNQUESTION_CONTENT,
		MESSAGE_STRIKE_CONTENT,
		GIFT_CONTENT,
		GIFT_ACK_CONTENT,
		BUBBLE_CONTENT,
		BUBBLE_SETTINGS_CONTENT,
	]);

	const EMOJI_REPO = "Feylua/FairyPost";
	const EMOJI_BRANCH = "main";
	const EMOJI_DIRECTORY = "emoji";
	const EMOJI_IMAGE_RE = /\.(?:png|jpe?g|gif|webp|bmp|svg)$/i;
	const EMOJI_FALLBACK_NAMES = ["Sleepy.png", "Welcome.png"];
	const EMOJI_COMPRESS_MAX_DIMENSION = 2048;
	const EMOJI_COMPRESS_QUALITIES = [0.9, 0.75, 0.6, 0.45, 0.3, 0.2, 0.1];
	let shareToastTimer = null;

	function parseModVersion(value) {
		const match = /^(\d+)\.(\d+)\.(\d+)/.exec(String(value || ""));
		if (!match) return null;
		return {
			major: Number(match[1]),
			minor: Number(match[2]),
			patch: Number(match[3]),
		};
	}

	const CURRENT_MOD_VERSION = parseModVersion(MOD_VERSION);

	function isSameMinorVersion(value) {
		const version = parseModVersion(value);
		if (!version || !CURRENT_MOD_VERSION) return false;
		return version.major === CURRENT_MOD_VERSION.major
			&& version.minor === CURRENT_MOD_VERSION.minor;
	}

	function findPluginEntry(data) {
		if (!data || !Array.isArray(data.Dictionary)) return null;
		return data.Dictionary.find((item) => item && item.Tag === data.Content) || null;
	}

	function observePluginPeer(data, sender) {
		if (!data || data.Type !== "Hidden") return;
		if (!PLUGIN_HIDDEN_CONTENTS.has(data.Content)) return;
		const member = Number(sender?.MemberNumber) || 0;
		if (!member) return;
		const entry = findPluginEntry(data);
		if (!entry || !parseModVersion(entry.MV)) return;
		markPeer(member, String(entry.MV));
	}

	function shouldIgnorePluginPacket(data) {
		if (!data || !PLUGIN_HIDDEN_CONTENTS.has(data.Content)) return false;
		if (data.Content === PRESENCE_CONTENT) return false;
		const entry = findPluginEntry(data);
		return !entry || !isSameMinorVersion(entry.MV);
	}



	function localToast(text) {
		if (state.panel && !state.panel.hidden && showStatus(text)) return;
		try {
			if (typeof ChatRoomSendLocal === "function") ChatRoomSendLocal(String(text));
		} catch {
			/* ignore */
		}
	}

	function copyShareTextFallback(text) {
		try {
			const textarea = document.createElement("textarea");
			textarea.value = text;
			textarea.setAttribute("readonly", "");
			textarea.style.position = "fixed";
			textarea.style.left = "-9999px";
			textarea.style.top = "0";
			document.body.appendChild(textarea);
			textarea.select();
			const copied = document.execCommand("copy");
			textarea.remove();
			return copied;
		} catch {
			return false;
		}
	}

	async function copyShareLink(text) {
		let copied = false;
		try {
			if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
				await navigator.clipboard.writeText(text);
				copied = true;
			}
		} catch {
			/* fall back below */
		}
		if (!copied) copied = copyShareTextFallback(text);
		showShareToast(copied ? "链接已复制到剪贴板" : "复制失败，请手动复制");
	}

	function getShareAnchor() {
		return state.uiMode === "embedded"
			? document.querySelector(`#${V2_TOOLBAR_ID} [data-v2-share]`)
			: state.shareLauncher;
	}

	function updateShareButtonState(expanded) {
		const v2ShareButton = document.querySelector(`#${V2_TOOLBAR_ID} [data-v2-share]`);
		if (v2ShareButton) v2ShareButton.setAttribute("aria-expanded", String(expanded));
		if (state.shareLauncher) state.shareLauncher.setAttribute("aria-expanded", String(expanded));
	}

	function positionShareMenu(anchor = getShareAnchor()) {
		const menu = state.shareMenu;
		if (!menu || menu.hidden || !anchor) return;
		const rect = anchor.getBoundingClientRect();
		const width = menu.offsetWidth || 220;
		const height = menu.offsetHeight || 96;
		const gap = 8;
		const left = Math.max(
			8,
			Math.min(
				window.innerWidth - width - 8,
				rect.left + rect.width / 2 - width / 2
			)
		);
		let top = rect.top - height - gap;
		if (top < 8) top = Math.min(window.innerHeight - height - 8, rect.bottom + gap);
		menu.style.left = `${Math.round(left)}px`;
		menu.style.top = `${Math.max(8, Math.round(top))}px`;
	}

	function ensureShareMenu() {
		if (state.shareMenu) return state.shareMenu;
		const menu = document.createElement("div");
		menu.id = SHARE_MENU_ID;
		menu.className = "fairy-post-share-menu";
		menu.setAttribute("role", "menu");
		menu.setAttribute("aria-label", "FairyPost 分享链接");
		menu.hidden = true;
		menu.innerHTML = `
<button type="button" role="menuitem" data-share-link="github">Github链接</button>
<button type="button" role="menuitem" data-share-link="tampermonkey">Tampermonkey安装链接</button>
<button type="button" role="menuitem" data-share-link="userscripts">Userscripts安装链接</button>`;
		menu.addEventListener("click", (event) => {
			const target = event.target instanceof Element ? event.target : null;
			const option = target?.closest("[data-share-link]");
			if (!option) return;
			event.preventDefault();
			event.stopPropagation();
			const text = {
				github: SHARE_GITHUB_TEXT,
				tampermonkey: SHARE_TAMPERMONKEY_TEXT,
				userscripts: SHARE_USERSCRIPTS_TEXT,
			}[option.dataset.shareLink];
			if (!text) return;
			closeShareMenu();
			void copyShareLink(text);
		});
		document.body.appendChild(menu);
		state.shareMenu = menu;
		return menu;
	}

	function closeShareMenu() {
		if (!state.shareMenu) return;
		state.shareMenu.hidden = true;
		updateShareButtonState(false);
	}

	function toggleShareMenu(anchor = getShareAnchor()) {
		const menu = ensureShareMenu();
		if (!menu.hidden) {
			closeShareMenu();
			return;
		}
		menu.hidden = false;
		updateShareButtonState(true);
		positionShareMenu(anchor);
		requestAnimationFrame(() => positionShareMenu(anchor));
	}

	function showShareToast(text) {
		let toast = document.getElementById("fairy-post-share-toast");
		if (!toast) {
			toast = document.createElement("div");
			toast.id = "fairy-post-share-toast";
			toast.hidden = true;
			document.body.appendChild(toast);
		}
		toast.textContent = text;
		toast.hidden = false;

		const anchor = getShareAnchor();
		if (anchor) {
			const rect = anchor.getBoundingClientRect();
			const left = Math.max(
				8,
				Math.min(
					window.innerWidth - toast.offsetWidth - 8,
					rect.left + rect.width / 2 - toast.offsetWidth / 2
				)
			);
			const top = Math.max(8, rect.top - toast.offsetHeight - 8);
			toast.style.left = `${left}px`;
			toast.style.top = `${top}px`;
		}

		clearTimeout(shareToastTimer);
		shareToastTimer = setTimeout(() => {
			toast.hidden = true;
			shareToastTimer = null;
		}, 2000);
	}

	function hideShareToast() {
		clearTimeout(shareToastTimer);
		shareToastTimer = null;
		const toast = document.getElementById("fairy-post-share-toast");
		if (toast) toast.hidden = true;
	}

	function scratchCardIcon() {
		return `<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false">
	<rect x="3" y="5.5" width="18" height="13" rx="2.5" fill="none" stroke="currentColor" stroke-width="1.7"/>
	<path d="M7 9.8h6M7 12.5h4" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
	<circle cx="17" cy="12" r="2.6" fill="none" stroke="#ffd166" stroke-width="1.5" stroke-dasharray="1.5 1.5"/>
</svg>`;
	}

	function onDocumentFocusIn(event) {
		const target = event.target;
		if (!(target instanceof Element)) return;
		if (target.closest("#InputChat")) hideShareToast();
	}

	/* ================================================================== *
	 * 2. 样式
	 * ================================================================== */

	function injectStyle() {
		// 复用同一个 <style>，但每次覆盖内容，避免热重载后旧布局规则残留
		let style = document.getElementById(STYLE_ID);
		if (!style) {
			style = document.createElement("style");
			style.id = STYLE_ID;
			document.head.appendChild(style);
		}
		style.textContent = css;
		state.style = style;
	}

	/* ================================================================== *
	 * 3. 启动按钮与画板
	 * ================================================================== */

	function ensureLauncher() {
		if (!state.active) return;
		if (state.uiMode === "embedded") {
			ensureV2Toolbar();
			return;
		}
		const chatDiv = document.getElementById("chat-room-div");
		const chatLog = document.getElementById("TextAreaChatLog");
		const input = document.getElementById("InputChat");

		if (!window.ChatRoomData || !chatDiv || !chatLog || !input) {
			if (state.uiMode === "floating") return;
			closeVoicePanel();
			removeLauncher();
			return;
		}

		const inputRect = input.getBoundingClientRect();

		// 聊天框隐藏/尚未布局时不要创建按钮，否则它会出现在输入框下方。
		if (inputRect.width <= 0 || inputRect.height <= 0) {
			if (state.uiMode === "floating") return;
			closePanel();
			closeFilePanel();
			closeVoicePanel();
			closeRedPacketPanel();
			closeScratchCardPanel();
			for (const button of [state.toggleLauncher, state.emojiLauncher, state.bubbleLauncher, state.launcher, state.fileLauncher, state.voiceLauncher, state.redPacketLauncher, state.scratchCardLauncher, state.cacheLauncher, state.giftLauncher, state.receivedGiftLauncher, state.shareLauncher, state.uiSwitchLauncher]) {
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
		state.toggleLauncher = toggleLauncher;

		let launcher = document.getElementById(LAUNCHER_ID);
		if (!launcher) {
			launcher = createLauncher();
			// 固定定位到 body，避免参与聊天框内部布局（黑边来源）
			document.body.appendChild(launcher);
		}
		state.launcher = launcher;

		let emojiLauncher = document.getElementById(EMOJI_LAUNCHER_ID);
		if (!emojiLauncher) {
			emojiLauncher = createEmojiLauncher();
			document.body.appendChild(emojiLauncher);
		}
		state.emojiLauncher = emojiLauncher;

		let bubbleLauncher = document.getElementById(BUBBLE_LAUNCHER_ID);
		if (!bubbleLauncher) {
			bubbleLauncher = createBubbleLauncher();
			document.body.appendChild(bubbleLauncher);
		}
		state.bubbleLauncher = bubbleLauncher;

		let fileLauncher = document.getElementById(FILE_LAUNCHER_ID);
		if (!fileLauncher) {
			fileLauncher = createFileLauncher();
			document.body.appendChild(fileLauncher);
		}
		state.fileLauncher = fileLauncher;

		let voiceLauncher = document.getElementById(VOICE_LAUNCHER_ID);
		if (!voiceLauncher) {
			voiceLauncher = createVoiceLauncher();
			document.body.appendChild(voiceLauncher);
		}
		state.voiceLauncher = voiceLauncher;

		let redPacketLauncher = document.getElementById(RED_PACKET_LAUNCHER_ID);
		if (!redPacketLauncher) {
			redPacketLauncher = createRedPacketLauncher();
			document.body.appendChild(redPacketLauncher);
		}
		state.redPacketLauncher = redPacketLauncher;

		let scratchCardLauncher = document.getElementById(SCRATCH_CARD_LAUNCHER_ID);
		if (!scratchCardLauncher) {
			scratchCardLauncher = createScratchCardLauncher();
			document.body.appendChild(scratchCardLauncher);
		}
		state.scratchCardLauncher = scratchCardLauncher;

		let cacheLauncher = document.getElementById(CACHE_LAUNCHER_ID);
		if (!cacheLauncher) {
			cacheLauncher = createCacheLauncher();
			document.body.appendChild(cacheLauncher);
		}
		state.cacheLauncher = cacheLauncher;

		let giftLauncher = document.getElementById(GIFT_LAUNCHER_ID);
		if (!giftLauncher) {
			giftLauncher = createGiftLauncher("send");
			document.body.appendChild(giftLauncher);
		}
		state.giftLauncher = giftLauncher;

		let receivedGiftLauncher = document.getElementById(RECEIVED_GIFT_LAUNCHER_ID);
		if (!receivedGiftLauncher) {
			receivedGiftLauncher = createGiftLauncher("received");
			document.body.appendChild(receivedGiftLauncher);
		}
		state.receivedGiftLauncher = receivedGiftLauncher;

		let shareLauncher = document.getElementById(SHARE_LAUNCHER_ID);
		if (!shareLauncher) {
			shareLauncher = createShareLauncher();
			document.body.appendChild(shareLauncher);
		}
		state.shareLauncher = shareLauncher;

		let uiSwitchLauncher = document.getElementById(UI_SWITCH_LAUNCHER_ID);
		if (!uiSwitchLauncher) {
			uiSwitchLauncher = createUiSwitchLauncher();
			document.body.appendChild(uiSwitchLauncher);
		}
		state.uiSwitchLauncher = uiSwitchLauncher;

		// 按钮放在聊天输入框上方，左边缘与输入框对齐；文件夹与缓存按钮依次在右侧。
		const left = inputRect.left + 4;
		const top = inputRect.top - 34 - 6;
		state.floatingBase = { left, top };
		positionFloatingLaunchers();

		for (const button of [toggleLauncher, emojiLauncher, bubbleLauncher, launcher, fileLauncher, voiceLauncher, redPacketLauncher, scratchCardLauncher, cacheLauncher, giftLauncher, receivedGiftLauncher, shareLauncher, uiSwitchLauncher]) {
			installFloatingDrag(button);
		}

		applyLauncherVisibility();
		updateGiftBadge();
	}

	function applyLauncherVisibility() {
		const show = !state.buttonsCollapsed;
		if (!show) closeShareMenu();
		for (const button of [state.emojiLauncher, state.bubbleLauncher, state.launcher, state.fileLauncher, state.voiceLauncher, state.redPacketLauncher, state.scratchCardLauncher, state.cacheLauncher, state.giftLauncher, state.receivedGiftLauncher, state.shareLauncher, state.uiSwitchLauncher]) {
			if (!button) continue;
			button.style.display = show ? "flex" : "none";
			button.style.visibility = show ? "visible" : "hidden";
		}
		if (state.toggleLauncher) {
			state.toggleLauncher.style.display = "flex";
			state.toggleLauncher.style.visibility = "visible";
			state.toggleLauncher.classList.toggle("collapsed", state.buttonsCollapsed);
			state.toggleLauncher.setAttribute("aria-expanded", show ? "true" : "false");
			state.toggleLauncher.title = show ? "收起按钮和面板" : "展开按钮和面板";
		}
	}

	function toggleLauncherBar() {
		state.buttonsCollapsed = !state.buttonsCollapsed;
		if (state.buttonsCollapsed) {
			closePanel();
			closeFilePanel();
			closeVoicePanel();
			closeRedPacketPanel();
			closeScratchCardPanel();
			closeCacheModal();
			closeGiftUi();
			closeEmojiPanel();
			closeBubbleUi();
			closeMenus();
		}
		applyLauncherVisibility();
	}

	function removeLauncher() {
		state.v2Toolbar?.remove();
		state.v2Toolbar = null;
		state.v2Buttons.clear();
		state.toggleLauncher?.remove();
		state.emojiLauncher?.remove();
		state.bubbleLauncher?.remove();
		state.uiSwitchLauncher?.remove();
		state.giftLauncher?.remove();
		state.receivedGiftLauncher?.remove();
		state.shareLauncher?.remove();
		state.launcher?.remove();
		state.fileLauncher?.remove();
		state.voiceLauncher?.remove();
		state.redPacketLauncher?.remove();
		state.scratchCardLauncher?.remove();
		state.cacheLauncher?.remove();
		state.toggleLauncher = null;
		state.emojiLauncher = null;
		state.bubbleLauncher = null;
		state.uiSwitchLauncher = null;
		state.giftLauncher = null;
		state.receivedGiftLauncher = null;
		state.shareLauncher = null;
		state.launcher = null;
		state.fileLauncher = null;
		state.voiceLauncher = null;
		state.redPacketLauncher = null;
		state.scratchCardLauncher = null;
		state.cacheLauncher = null;
	}

	function removeLegacyLaunchers() {
		for (const id of [EMOJI_LAUNCHER_ID, BUBBLE_LAUNCHER_ID, LAUNCHER_ID, FILE_LAUNCHER_ID, VOICE_LAUNCHER_ID, RED_PACKET_LAUNCHER_ID, SCRATCH_CARD_LAUNCHER_ID, GIFT_LAUNCHER_ID, RECEIVED_GIFT_LAUNCHER_ID, SHARE_LAUNCHER_ID, UI_SWITCH_LAUNCHER_ID, CACHE_LAUNCHER_ID, TOGGLE_LAUNCHER_ID]) {
			const element = document.getElementById(id);
			if (element) element.remove();
		}
		state.toggleLauncher = null;
		state.emojiLauncher = null;
		state.bubbleLauncher = null;
		state.uiSwitchLauncher = null;
		state.giftLauncher = null;
		state.receivedGiftLauncher = null;
		state.shareLauncher = null;
		state.launcher = null;
		state.fileLauncher = null;
		state.voiceLauncher = null;
		state.redPacketLauncher = null;
		state.scratchCardLauncher = null;
		state.cacheLauncher = null;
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

	function positionFloatingLaunchers() {
		const base = state.floatingBase;
		if (!base) return;
		const ox = state.floatingOffset.x;
		const oy = state.floatingOffset.y;
		const items = [
			[state.toggleLauncher, -38],
			[state.emojiLauncher, 0],
			[state.bubbleLauncher, 38],
			[state.launcher, 76],
			[state.fileLauncher, 114],
			[state.voiceLauncher, 152],
			[state.redPacketLauncher, 190],
			[state.scratchCardLauncher, 228],
			[state.giftLauncher, 266],
			[state.receivedGiftLauncher, 304],
			[state.shareLauncher, 342],
			[state.cacheLauncher, 380],
			[state.uiSwitchLauncher, 418],
		];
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
			state.floatingDrag = {
				startX: event.clientX,
				startY: event.clientY,
				originX: state.floatingOffset.x,
				originY: state.floatingOffset.y,
				moved: false,
				pointerId: event.pointerId,
			};
			try {
				button.setPointerCapture(event.pointerId);
			} catch {
				/* ignore */
			}
		});

		button.addEventListener("pointermove", (event) => {
			const drag = state.floatingDrag;
			if (!drag || drag.pointerId !== event.pointerId) return;
			const dx = event.clientX - drag.startX;
			const dy = event.clientY - drag.startY;
			if (!drag.moved && Math.hypot(dx, dy) < 4) return;
			if (!drag.moved) {
				drag.moved = true;
				closePanel();
				closeFilePanel();
				closeVoicePanel();
				closeRedPacketPanel();
				closeScratchCardPanel();
				closeCacheModal();
				closeEmojiPanel();
				closeBubbleUi();
			}
			event.preventDefault();
			event.stopPropagation();

			const base = state.floatingBase;
			if (!base) return;
			const minX = 4 - (base.left - 38);
			const maxX = window.innerWidth - 4 - (base.left + 452);
			const minY = 4 - base.top;
			const maxY = window.innerHeight - 4 - (base.top + 34);
			state.floatingOffset.x = Math.max(minX, Math.min(maxX, drag.originX + dx));
			state.floatingOffset.y = Math.max(minY, Math.min(maxY, drag.originY + dy));
			positionFloatingLaunchers();
		});

		const finishDrag = (event) => {
			const drag = state.floatingDrag;
			if (!drag || drag.pointerId !== event.pointerId) return;
			if (drag.moved) {
				state.suppressFloatingClick = true;
				setTimeout(() => {
					state.suppressFloatingClick = false;
				}, 300);
			}
			state.floatingDrag = null;
			try {
				button.releasePointerCapture(event.pointerId);
			} catch {
				/* ignore */
			}
		};
		button.addEventListener("pointerup", finishDrag);
		button.addEventListener("pointercancel", finishDrag);
		button.addEventListener("click", (event) => {
			if (!state.suppressFloatingClick) return;
			event.preventDefault();
			event.stopImmediatePropagation();
			state.suppressFloatingClick = false;
		}, true);
	}

	function switchUiMode(mode) {
		const target = mode === "floating" ? "floating" : "embedded";
		if (state.uiMode === target) return;
		closePanel();
		closeFilePanel();
		closeVoicePanel();
		closeRedPacketPanel();
		closeScratchCardPanel();
		closeCacheModal();
		closeMenus();
		closeGiftUi();
		closeEmojiPanel();
		closeBubbleUi();
		closeShareMenu();

		removeLauncher();
		state.uiMode = target;
		state.floatingDrag = null;
		state.suppressFloatingClick = false;
		if (target === "floating") state.buttonsCollapsed = false;
		state.lastTick = 0;
		ensureLauncher();
		// 嵌入工具栏移除/加入后重新计算聊天记录高度，避免切换时留下空白或挤压。
		requestChatLogResize();
	}

	function requestChatLogResize() {
		requestAnimationFrame(() => {
			const input = document.getElementById("InputChat");
			if (input && typeof ChatRoomInputResize === "function") {
				try {
					ChatRoomInputResize(input);
				} catch {
					/* ignore */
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
<button type="button" data-v2-panel="emoji" title="表情包" aria-label="表情包">
	<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false">
		<circle cx="12" cy="12" r="8.8" fill="none" stroke="currentColor" stroke-width="1.7"/>
		<circle cx="8.7" cy="10.2" r="1.1" fill="currentColor"/>
		<circle cx="15.3" cy="10.2" r="1.1" fill="currentColor"/>
		<path d="M8 14.2c1.2 1.5 2.5 2.2 4 2.2s2.8-.7 4-2.2" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>
	</svg>
</button>
<button type="button" data-v2-panel="bubble" title="FairyPost气泡" aria-label="FairyPost气泡">
	${bubbleIcon()}
</button>
<button type="button" data-v2-panel="doodle" title="FairyPost 涂鸦板" aria-label="FairyPost 涂鸦板">
	<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false">
		<path d="M12 2.8a9.2 9.2 0 1 0 0 18.4c1.1 0 2-.9 2-2 0-.5-.2-.9-.5-1.2-.3-.4-.5-.8-.5-1.3 0-1.1.9-2 2-2h1.6a5.4 5.4 0 0 0 5.4-5.4C22 5.5 17.5 2.8 12 2.8Z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/>
		<circle cx="7.4" cy="10.2" r="1.4" fill="#ff5d5d" stroke="none"/>
		<circle cx="10.2" cy="6.8" r="1.4" fill="#ffd166" stroke="none"/>
		<circle cx="14.4" cy="7.2" r="1.4" fill="#4cd964" stroke="none"/>
		<circle cx="17.2" cy="10.8" r="1.4" fill="#5b9dff" stroke="none"/>
	</svg>
</button>
<button type="button" data-v2-panel="file" title="FairyPost 文件传输" aria-label="FairyPost 文件传输">
	<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false">
		<path d="M3.2 6.4h6.2l1.7 2h9.7v9.2a1.8 1.8 0 0 1-1.8 1.8H3.2a1.8 1.8 0 0 1-1.8-1.8V8.2a1.8 1.8 0 0 1 1.8-1.8Z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/>
		<path d="M1.8 9.4h18.2" fill="none" stroke="currentColor" stroke-width="1.4" opacity="0.75"/>
		<path d="M13.5 12.1v4.2M11.4 14.2h4.2" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>
	</svg>
</button>
<button type="button" data-v2-panel="voice" title="FairyPost 语音" aria-label="FairyPost 语音">
	<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false">
		<rect x="9" y="3" width="6" height="10" rx="3" fill="none" stroke="currentColor" stroke-width="1.7"/>
		<path d="M6.5 11a5.5 5.5 0 0 0 11 0M12 16.5v3M8.5 20h7" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>
		<path d="M12 5.5v4" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
	</svg>
</button>
<button type="button" data-v2-panel="redpacket" title="FairyPost 红包" aria-label="FairyPost 红包">
	<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false">
		<rect x="3.5" y="5" width="17" height="14" rx="2" fill="none" stroke="currentColor" stroke-width="1.7"/>
		<path d="m4.5 6.2 7.5 5.8 7.5-5.8" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/>
		<path d="M8 13.2h8M9.5 16h5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>
	</svg>
</button>
<button type="button" data-v2-panel="scratchcard" title="FairyPost刮刮卡" aria-label="FairyPost刮刮卡">
	${scratchCardIcon()}
</button>
<button type="button" data-v2-gift="send" title="赠送礼物" aria-label="赠送礼物">
	${giftIcon("send")}
</button>
<button type="button" data-v2-gift="received" title="接收礼物" aria-label="接收礼物">
	${giftIcon("received")}
	<span class="fairy-post-gift-badge" id="fairy-post-received-gift-badge" hidden>0</span>
</button>
<button type="button" data-v2-share title="分享FairyPost" aria-label="分享FairyPost" aria-haspopup="menu" aria-expanded="false">
	<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false">
		<path d="M10.2 13.8a4.2 4.2 0 0 0 5.9 0l2.8-2.8a4.2 4.2 0 0 0-5.9-5.9l-1.5 1.5" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>
		<path d="M13.8 10.2a4.2 4.2 0 0 0-5.9 0l-2.8 2.8a4.2 4.2 0 0 0 5.9 5.9l1.5-1.5" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>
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
			const giftButton = target?.closest("[data-v2-gift]");
			if (giftButton) {
				event.preventDefault();
				event.stopPropagation();
				closePanel();
				closeFilePanel();
				closeVoicePanel();
				closeRedPacketPanel();
				closeScratchCardPanel();
				closeCacheModal();
				closeGiftPicker(false);
				closeGiftConfirm();
				if (giftButton.dataset.v2Gift === "received") toggleReceivedGiftPanel();
				else toggleGiftPanel();
				updateV2ToolbarState();
				return;
			}
			const shareButton = target?.closest("[data-v2-share]");
			if (shareButton) {
				event.preventDefault();
				event.stopPropagation();
				toggleShareMenu(shareButton);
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
			closeGiftUi();
			const panel = button.dataset.v2Panel;
			if (panel !== "cache" && state.cacheModal && !state.cacheModal.hidden) {
				closeCacheModal();
			}
			if (panel === "doodle") {
				if (state.panel && !state.panel.hidden) closePanel();
				else openPanel();
			} else if (panel === "emoji") {
				toggleEmojiPanel();
			} else if (panel === "bubble") {
				toggleBubblePanel();
			} else if (panel === "file") {
				toggleFilePanel();
			} else if (panel === "voice") {
				toggleVoicePanel();
			} else if (panel === "redpacket") {
				toggleRedPacketPanel();
			} else if (panel === "scratchcard") {
				toggleScratchCardPanel();
			} else if (panel === "cache") {
				closePanel();
				closeFilePanel();
				closeVoicePanel();
				closeRedPacketPanel();
				closeScratchCardPanel();
				if (state.cacheModal && !state.cacheModal.hidden) closeCacheModal();
				else openCacheModal();
			}
			updateV2ToolbarState();
		});

		state.v2Buttons.clear();
		for (const button of toolbar.querySelectorAll("[data-v2-panel]")) {
			state.v2Buttons.set(button.dataset.v2Panel, button);
		}
		return toolbar;
	}

	function updateV2ToolbarState() {
		if (!state.v2Toolbar) return;
		const states = {
			doodle: Boolean(state.panel && !state.panel.hidden),
			emoji: Boolean(state.emojiPanel && !state.emojiPanel.hidden),
			bubble: isBubblePanelOpen(),
			file: Boolean(state.filePanel && !state.filePanel.hidden),
			voice: Boolean(state.voicePanel && !state.voicePanel.hidden),
			redpacket: Boolean(state.redPacketPanel && !state.redPacketPanel.hidden),
			scratchcard: Boolean(state.scratchCardPanel && !state.scratchCardPanel.hidden),
			cache: Boolean(state.cacheModal && !state.cacheModal.hidden),
		};
		for (const [name, button] of state.v2Buttons) {
			const active = Boolean(states[name]);
			button.classList.toggle("is-active", active);
			button.setAttribute("aria-pressed", active ? "true" : "false");
		}
		for (const button of state.v2Toolbar.querySelectorAll("[data-v2-gift]")) {
			const active = button.dataset.v2Gift === "received"
				? Boolean(state.receivedGiftPanel && !state.receivedGiftPanel.hidden)
				: Boolean(state.giftPanel && !state.giftPanel.hidden);
			button.classList.toggle("is-active", active);
		}
	}

	function hideV2Ui() {
		if (state.v2Toolbar) state.v2Toolbar.hidden = true;
		closePanel();
		closeFilePanel();
		closeVoicePanel();
		closeRedPacketPanel();
		closeScratchCardPanel();
		closeCacheModal();
		closeGiftUi();
		closeEmojiPanel();
		closeBubbleUi();
	}

	function ensureV2Toolbar() {
		if (!state.active) return;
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

		let toolbar = state.v2Toolbar || document.getElementById(V2_TOOLBAR_ID);
		let changed = false;
		if (!toolbar) {
			toolbar = createV2Toolbar();
			state.v2Toolbar = toolbar;
			changed = true;
		} else if (state.v2Toolbar !== toolbar) {
			state.v2Toolbar = toolbar;
			if (!state.v2Buttons.size) {
				for (const button of toolbar.querySelectorAll("[data-v2-panel]")) {
					state.v2Buttons.set(button.dataset.v2Panel, button);
				}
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
		updateGiftBadge();
		positionGiftPanels();
		positionEmojiPanel();
		positionBubblePanelUi();
	}

	function emojiCdnUrl(name, revision = EMOJI_BRANCH) {
		return `https://cdn.jsdelivr.net/gh/${EMOJI_REPO}@${revision}/${EMOJI_DIRECTORY}/${encodeURIComponent(name)}`;
	}

	function emojiRawUrl(name, revision = EMOJI_BRANCH) {
		return `https://raw.githubusercontent.com/${EMOJI_REPO}/${revision}/${EMOJI_DIRECTORY}/${encodeURIComponent(name)}`;
	}

	function emojiEntry(name, revision) {
		return {
			name,
			url: emojiCdnUrl(name, revision),
			fallbackUrl: emojiRawUrl(name, revision),
		};
	}

	async function fetchJsonWithTimeout(url, timeout = 8000) {
		const controller = new AbortController();
		const timer = setTimeout(() => controller.abort(), timeout);
		try {
			const response = await fetch(url, { cache: "no-store", signal: controller.signal });
			if (!response.ok) throw new Error(`HTTP ${response.status}`);
			return await response.json();
		} finally {
			clearTimeout(timer);
		}
	}

	async function fetchEmojiRevision() {
		// 取 main 上最近修改 emoji 目录的提交；避免无关提交导致全部表情包缓存失效。
		const data = await fetchJsonWithTimeout(
			`https://api.github.com/repos/${EMOJI_REPO}/commits?sha=${EMOJI_BRANCH}&path=${encodeURIComponent(EMOJI_DIRECTORY)}&per_page=1`
		);
		const sha = Array.isArray(data) ? data[0]?.sha : "";
		if (typeof sha !== "string" || !/^[0-9a-f]{40}$/i.test(sha)) {
			throw new Error("GitHub 未返回有效的提交版本");
		}
		return sha;
	}

	async function fetchEmojiNamesFromGitHub() {
		const data = await fetchJsonWithTimeout(
			`https://api.github.com/repos/${EMOJI_REPO}/contents/${EMOJI_DIRECTORY}?ref=${EMOJI_BRANCH}`
		);
		if (!Array.isArray(data)) throw new Error("GitHub 返回格式不正确");
		return data
			.filter((entry) => entry?.type === "file" && EMOJI_IMAGE_RE.test(entry.name || ""))
			.map((entry) => entry.name);
	}

	async function fetchEmojiNamesFromJsDelivr() {
		const data = await fetchJsonWithTimeout(
			`https://data.jsdelivr.com/v1/package/gh/${EMOJI_REPO}@${EMOJI_BRANCH}/flat`
		);
		const prefix = `/${EMOJI_DIRECTORY}/`;
		if (!Array.isArray(data?.files)) throw new Error("jsDelivr 返回格式不正确");
		return data.files
			.map((entry) => entry?.name)
			.filter((name) => typeof name === "string"
				&& name.startsWith(prefix)
				&& !name.slice(prefix.length).includes("/")
				&& EMOJI_IMAGE_RE.test(name))
			.map((name) => name.slice(prefix.length));
	}

	async function loadEmojiItems() {
		if (state.emojiLoaded) return state.emojiItems;
		if (state.emojiLoadPromise) return state.emojiLoadPromise;
		state.emojiLoading = true;
		setEmojiStatus("加载中...");
		state.emojiLoadPromise = (async () => {
			const revisionPromise = fetchEmojiRevision().catch((error) => {
				console.warn("[FairyPost] emoji revision failed", error);
				return EMOJI_BRANCH;
			});
			let names = [];
			try {
				names = await fetchEmojiNamesFromGitHub();
			} catch (error) {
				console.warn("[FairyPost] emoji GitHub list failed", error);
			}
			if (!names.length) {
				try {
					names = await fetchEmojiNamesFromJsDelivr();
				} catch (error) {
					console.warn("[FairyPost] emoji jsDelivr list failed", error);
				}
			}
			if (!names.length) names = EMOJI_FALLBACK_NAMES.slice();
			names = [...new Set(names)].sort((a, b) => a.localeCompare(b));
			const revision = await revisionPromise;
			state.emojiRevision = revision;
			state.emojiItems = names.map((name) => emojiEntry(name, revision));
			state.emojiLoaded = true;
			return state.emojiItems;
		})().finally(() => {
			state.emojiLoading = false;
			state.emojiLoadPromise = null;
			if (state.emojiPanel && !state.emojiPanel.hidden) renderEmojiGrid();
		});
		return state.emojiLoadPromise;
	}

	function setEmojiStatus(text) {
		if (!state.emojiPanel) return;
		const status = state.emojiPanel.querySelector(`#${EMOJI_STATUS_ID}`);
		if (!status) return;
		status.textContent = text || "";
		status.hidden = !text;
	}

	function setEmojiLocalStatus(text) {
		if (!state.emojiPanel) return;
		const status = state.emojiPanel.querySelector(`#${EMOJI_LOCAL_STATUS_ID}`);
		if (!status) return;
		status.textContent = text || "";
		status.hidden = !text;
	}

	function setEmojiTooLargeStatus() {
		if (state.emojiPanel && !state.emojiPanel.hidden) {
			setEmojiLocalStatus(EMOJI_TOO_LARGE_NOTICE);
		}
	}

	function renderEmojiGrid() {
		const panel = state.emojiPanel;
		if (!panel) return;
		const grid = panel.querySelector(`#${EMOJI_GRID_ID}`);
		if (!grid) return;
		if (state.emojiLoading) {
			grid.replaceChildren();
			setEmojiStatus("加载中...");
			return;
		}
		if (!state.emojiItems.length) {
			grid.replaceChildren();
			setEmojiStatus("暂无表情包");
			return;
		}
		setEmojiStatus("");
		grid.replaceChildren();
		state.emojiItems.forEach((entry, index) => {
			const button = document.createElement("button");
			button.type = "button";
			button.className = "fairy-post-emoji-cell";
			button.dataset.emojiIndex = String(index);
			button.title = entry.name;
			button.setAttribute("aria-label", entry.name);
			const image = document.createElement("img");
			image.alt = entry.name;
			image.loading = "lazy";
			image.decoding = "async";
			image.src = entry.url;
			image.addEventListener("error", () => {
				if (!button.dataset.fallback && entry.fallbackUrl) {
					button.dataset.fallback = "1";
					image.src = entry.fallbackUrl;
				} else {
					button.classList.add("is-error");
					image.remove();
					button.textContent = entry.name;
				}
			});
			button.appendChild(image);
			grid.appendChild(button);
		});
	}

	function ensureEmojiPanel() {
		if (state.emojiPanel) return state.emojiPanel;
		injectStyle();
		const panel = document.createElement("div");
		panel.id = EMOJI_PANEL_ID;
		panel.className = "fairy-post-emoji-panel";
		panel.hidden = true;
		panel.innerHTML = `
<div class="fairy-post-emoji-header">
	<span>表情包</span>
	<span class="fairy-post-emoji-status" id="${EMOJI_STATUS_ID}" hidden></span>
	<button type="button" data-emoji-close title="关闭">×</button>
</div>
<div class="fairy-post-emoji-grid" id="${EMOJI_GRID_ID}"></div>
<div class="fairy-post-emoji-footer">
	<button type="button" id="${EMOJI_LOCAL_BUTTON_ID}" data-emoji-local title="发送本地文件为表情包">发送本地文件</button>
	<span class="fairy-post-emoji-hint">大于120KB的图片会自动压缩</span>
	<span class="fairy-post-emoji-local-status" id="${EMOJI_LOCAL_STATUS_ID}" hidden></span>
</div>
<input id="${EMOJI_LOCAL_INPUT_ID}" type="file" accept="${IMAGE_FILE_ACCEPT}" tabindex="-1" hidden>`;
		panel.addEventListener("click", (event) => {
			const target = event.target instanceof Element ? event.target : null;
			if (!target) return;
			if (target.closest("[data-emoji-close]")) {
				closeEmojiPanel();
				return;
			}
			if (target.closest("[data-emoji-local]")) {
				panel.querySelector(`#${EMOJI_LOCAL_INPUT_ID}`)?.click();
				return;
			}
			const cell = target.closest("[data-emoji-index]");
			if (!cell) return;
			const index = Number(cell.dataset.emojiIndex);
			if (Number.isInteger(index)) void sendEmoji(index);
		});
		const localInput = panel.querySelector(`#${EMOJI_LOCAL_INPUT_ID}`);
		localInput?.addEventListener("change", () => {
			const file = localInput.files?.[0] || null;
			localInput.value = "";
			if (file) void sendLocalEmojiFile(file);
		});
		document.body.appendChild(panel);
		state.emojiPanel = panel;
		return panel;
	}

	function getEmojiAnchor() {
		if (state.uiMode === "embedded") {
			return document.querySelector(`#${V2_TOOLBAR_ID} [data-v2-panel="emoji"]`);
		}
		return state.emojiLauncher;
	}

	function positionEmojiPanel() {
		const panel = state.emojiPanel;
		if (!panel || panel.hidden) return;
		const anchor = getEmojiAnchor();
		if (!anchor) return;
		const rect = anchor.getBoundingClientRect();
		const panelWidth = panel.offsetWidth || 544;
		panel.style.left = `${Math.max(8, Math.min(rect.left, window.innerWidth - panelWidth - 8))}px`;
		panel.style.top = "auto";
		panel.style.bottom = `${Math.max(8, window.innerHeight - rect.top + 8)}px`;
		panel.style.maxHeight = `${Math.max(180, rect.top - 16)}px`;
	}

	function openEmojiPanel() {
		closePanel();
		closeFilePanel();
		closeVoicePanel();
		closeRedPacketPanel();
		closeScratchCardPanel();
		closeGiftUi();
		closeBubbleUi();
		const panel = ensureEmojiPanel();
		panel.hidden = false;
		setEmojiLocalStatus("");
		if (!state.emojiLoaded) void loadEmojiItems();
		renderEmojiGrid();
		positionEmojiPanel();
		requestAnimationFrame(() => {
			if (!panel.hidden) {
				positionEmojiPanel();
			}
		});
		updateV2ToolbarState();
	}

	function closeEmojiPanel() {
		if (state.emojiPanel) state.emojiPanel.hidden = true;
		state.emojiLauncher?.setAttribute("aria-expanded", "false");
		updateV2ToolbarState();
	}

	function toggleEmojiPanel() {
		if (state.emojiPanel && !state.emojiPanel.hidden) closeEmojiPanel();
		else openEmojiPanel();
	}

	function cleanupEmojiPanel() {
		closeEmojiPanel();
		state.emojiPanel?.remove();
		state.emojiPanel = null;
		state.emojiItems = [];
		state.emojiRevision = "";
		state.emojiLoaded = false;
		state.emojiLoading = false;
		state.emojiLoadPromise = null;
		state.emojiSending = false;
	}

	function normalizeEmojiMime(value) {
		const mime = String(value || "").split(";")[0].trim().toLowerCase();
		return mime === "image/jpg" ? "image/jpeg" : mime;
	}

	function resolveEmojiMime(blob, name) {
		const declared = normalizeEmojiMime(blob?.type);
		if (EMOJI_IMAGE_MIMES.includes(declared)) return declared;
		const guessed = normalizeEmojiMime(guessImageMime(name));
		return EMOJI_IMAGE_MIMES.includes(guessed) ? guessed : "";
	}

	function getEmojiImageSize(source) {
		return {
			width: Number(source?.width || source?.naturalWidth) || 0,
			height: Number(source?.height || source?.naturalHeight) || 0,
		};
	}

	function isValidEmojiDimensions(width, height) {
		return Number.isInteger(width) && Number.isInteger(height)
			&& width > 0 && height > 0
			&& width * height <= MAX_IMAGE_PIXELS;
	}

	async function fetchEmojiSource(entry) {
		const urls = [entry.url, entry.fallbackUrl].filter(Boolean);
		for (const url of urls) {
			try {
				const response = await fetch(url, { cache: "no-store" });
				if (!response.ok) continue;
				const blob = await response.blob();
				const decoded = await decodeImageSource(blob);
				return { ...decoded, blob };
			} catch {
				/* try next URL */
			}
		}
		throw new Error("表情包图片加载失败");
	}

	function emojiDataUrlPayload(dataUrl, width, height) {
		const match = /^data:([^;,]+);base64,(.*)$/s.exec(String(dataUrl || ""));
		if (!match) return null;
		const mime = normalizeEmojiMime(match[1]);
		if (!EMOJI_IMAGE_MIMES.includes(mime)) return null;
		const base64 = match[2];
		if (!base64) return null;
		let bytes;
		try {
			bytes = base64ToBytes(base64);
		} catch {
			return null;
		}
		return { base64, mime, width, height, size: bytes.length };
	}

	function createEmojiCompressedPayload(source) {
		const sourceWidth = Number(source?.width || source?.naturalWidth) || 0;
		const sourceHeight = Number(source?.height || source?.naturalHeight) || 0;
		if (!sourceWidth || !sourceHeight) return null;

		const initialScale = Math.min(
			1,
			EMOJI_COMPRESS_MAX_DIMENSION / sourceWidth,
			EMOJI_COMPRESS_MAX_DIMENSION / sourceHeight,
		);
		let width = Math.max(1, Math.round(sourceWidth * initialScale));
		let height = Math.max(1, Math.round(sourceHeight * initialScale));

		for (let round = 0; round < 10; round++) {
			const canvas = document.createElement("canvas");
			canvas.width = width;
			canvas.height = height;
			const ctx = canvas.getContext("2d");
			if (!ctx) return null;
			ctx.imageSmoothingEnabled = true;
			ctx.imageSmoothingQuality = "high";
			ctx.drawImage(source, 0, 0, width, height);

			let webpSupported = true;
			for (const quality of EMOJI_COMPRESS_QUALITIES) {
				let candidate = null;
				try {
					candidate = emojiDataUrlPayload(canvas.toDataURL("image/webp", quality), width, height);
				} catch {
					/* try next quality */
				}
				if (!candidate) continue;
				if (candidate.mime !== "image/webp") {
					webpSupported = false;
					if (candidate.size <= EMOJI_MAX_BYTES) return candidate;
					break;
				}
				if (candidate.size <= EMOJI_MAX_BYTES) return candidate;
			}

			if (webpSupported) {
				try {
					const candidate = emojiDataUrlPayload(canvas.toDataURL("image/png"), width, height);
					if (candidate && candidate.size <= EMOJI_MAX_BYTES) return candidate;
				} catch {
					/* try smaller dimensions */
				}
			}

			if (width === 1 && height === 1) break;
			width = Math.max(1, Math.floor(width * 0.75));
			height = Math.max(1, Math.floor(height * 0.75));
		}

		return null;
	}

	async function sendEmojiRecord(base64, mime, width, height, size) {
		if (!base64 || !mime || !EMOJI_IMAGE_MIMES.includes(mime)
			|| !isValidEmojiDimensions(width, height)
			|| !Number.isInteger(size) || size < 1 || size > EMOJI_MAX_BYTES
			|| base64.length > EMOJI_MAX_B64_CHARS) {
			throw new Error("表情包数据无效");
		}
		const record = {
			id: makeTransferId(),
			kind: "emoji",
			chunks: [base64],
			total: base64.length,
			count: 1,
			mime,
			width,
			height,
			size,
			createdAt: Date.now(),
			lastResendAt: 0,
		};
		rememberOutgoing(record);
		const nickname = getNickname(Player);
		await sendSingleTransfer(record, `${nickname}发送了一个表情包`);
	}

	async function sendEmoji(index) {
		if (state.sending || state.emojiSending) return;
		const entry = state.emojiItems[index];
		if (!entry) return;
		if (!window.ChatRoomData || typeof ServerSend !== "function") {
			localToast("当前不在聊天室");
			return;
		}

		state.sending = true;
		state.emojiSending = true;
		setEmojiStatus("发送中...");
		let loaded = null;
		try {
			loaded = await fetchEmojiSource(entry);
			const size = getEmojiImageSize(loaded.source);
			const mime = resolveEmojiMime(loaded.blob, entry.name);
			let sentRaw = false;
			if (mime && isValidEmojiDimensions(size.width, size.height)
				&& loaded.blob.size <= EMOJI_MAX_BYTES) {
				const buffer = await loaded.blob.arrayBuffer();
				if (buffer.byteLength <= EMOJI_MAX_BYTES) {
					const base64 = arrayBufferToBase64(buffer);
					await sendEmojiRecord(base64, mime, size.width, size.height, buffer.byteLength);
					sentRaw = true;
				}
			}
			if (!sentRaw) {
				const output = createEmojiCompressedPayload(loaded.source);
				if (!output) {
					setEmojiTooLargeStatus();
					setEmojiStatus("发送失败");
					return;
				}
				await sendEmojiRecord(output.base64, output.mime, output.width, output.height, output.size);
			}
			setEmojiStatus("已发送");
			closeEmojiPanel();
			setTimeout(() => {
				if (state.emojiPanel && !state.emojiPanel.hidden) setEmojiStatus("");
			}, 1200);
		} catch (error) {
			console.error("[FairyPost] emoji send failed", error);
			localToast("表情包发送失败");
			setEmojiStatus("发送失败");
		} finally {
			loaded?.cleanup?.();
			state.sending = false;
			state.emojiSending = false;
			updateFilePanelState();
		}
	}

	async function sendLocalEmojiFile(file) {
		if (!file) return;
		setEmojiLocalStatus("");
		if (state.sending || state.emojiSending) return;
		if (!window.ChatRoomData || typeof ServerSend !== "function") {
			localToast("当前不在聊天室");
			return;
		}
		const mime = resolveEmojiMime(file, file.name);
		if (!mime) {
			setEmojiLocalStatus("不支持的图片格式");
			return;
		}

		state.sending = true;
		state.emojiSending = true;
		setEmojiStatus("发送中...");
		let loaded = null;
		try {
			loaded = await decodeImageSource(file);
			const size = getEmojiImageSize(loaded.source);
			if (!isValidEmojiDimensions(size.width, size.height)) {
				setEmojiTooLargeStatus();
				setEmojiStatus("发送失败");
				return;
			}
			if (file.size > EMOJI_MAX_BYTES) {
				const output = createEmojiCompressedPayload(loaded.source);
				if (!output) {
					setEmojiTooLargeStatus();
					setEmojiStatus("发送失败");
					return;
				}
				await sendEmojiRecord(output.base64, output.mime, output.width, output.height, output.size);
			} else {
				const buffer = await file.arrayBuffer();
				if (buffer.byteLength < 1 || buffer.byteLength > EMOJI_MAX_BYTES) {
					setEmojiTooLargeStatus();
					setEmojiStatus("发送失败");
					return;
				}
				const base64 = arrayBufferToBase64(buffer);
				await sendEmojiRecord(base64, mime, size.width, size.height, buffer.byteLength);
			}
			setEmojiStatus("已发送");
			closeEmojiPanel();
		} catch (error) {
			console.error("[FairyPost] local emoji send failed", error);
			localToast("表情包发送失败");
			setEmojiStatus("发送失败");
		} finally {
			loaded?.cleanup?.();
			state.sending = false;
			state.emojiSending = false;
			updateFilePanelState();
		}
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
			toggleEmojiPanel();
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
			toggleShareMenu(button);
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
			togglePanel();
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
			toggleFilePanel();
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
			toggleVoicePanel();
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
			toggleRedPacketPanel();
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
			toggleScratchCardPanel();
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
			openCacheModal();
		});
		return button;
	}

	function togglePanel() {
		if (state.panel && !state.panel.hidden) {
			closePanel();
		} else {
			openPanel();
		}
	}

	function openPanel() {
		closeFilePanel();
		closeVoicePanel();
		closeRedPacketPanel();
		closeScratchCardPanel();
		closeGiftUi();
		closeEmojiPanel();
		closeBubbleUi();
		if (!state.panel) createPanel();
		if (!state.panel) return;

		closeMenus();
		clearStatus();
		state.panel.hidden = false;
		state.panel.style.visibility = "hidden";
		state.launcher?.setAttribute("aria-expanded", "true");

		requestAnimationFrame(() => {
			positionPanel();
			updateSizeMeter();
			state.panel.style.visibility = "";
		});
	}

	function closePanel() {
		if (!state.panel) return;
		state.resizing = null;
		state.panel.classList.remove("fairy-post-resizing");
		if (state.textPlacement) cancelTextPlacement();
		if (state.placement) cancelImagePlacement();
		if (state.imageLoading) {
			state.imageLoadId += 1;
			state.imageLoading = false;
			if (state.canvas) state.canvas.style.pointerEvents = "";
		}
		closeMenus();
		if (state.snapshot && state.ctx) {
			state.ctx.putImageData(state.snapshot, 0, 0);
			setDirty(state.dirtyAtStart);
		}
		state.drawing = false;
		state.snapshot = null;
		state.panel.hidden = true;
		state.launcher?.setAttribute("aria-expanded", "false");
	}

	function positionPanel() {
		const anchor = state.uiMode === "embedded" ? state.v2Buttons.get("doodle") : state.launcher;
		if (!state.panel || state.panel.hidden || !anchor) return;

		const rect = anchor.getBoundingClientRect();
		const width = state.panel.offsetWidth || 600;
		const height = state.panel.offsetHeight || 412;

		let left = rect.left;
		left = Math.max(8, Math.min(left, window.innerWidth - width - 8));

		// 用 bottom 把画板底边固定到调色盘按钮上方，而不是用 top + 高度反推，
		// 避免画板高度变化时看起来“以按钮为中心”。
		let bottom = window.innerHeight - rect.top + 8;
		const maxBottom = window.innerHeight - height - 8;
		if (Number.isFinite(maxBottom)) bottom = Math.min(bottom, maxBottom);
		bottom = Math.max(8, bottom);

		state.panel.dataset.placement = "above";
		state.panel.style.left = `${Math.round(left)}px`;
		state.panel.style.top = "auto";
		state.panel.style.bottom = `${Math.round(bottom)}px`;
	}

	function createFilePanel() {
		if (state.filePanel) return;
		injectStyle();

		const panel = document.createElement("div");
		panel.id = FILE_PANEL_ID;
		panel.hidden = true;
		panel.innerHTML = `
<div class="fairy-post-file-header">
	<span>文件传输</span>
	<button type="button" class="fairy-post-file-close" data-file-action="close" title="关闭文件传输">×</button>
</div>
<div class="fairy-post-file-preview">
	<div id="${FILE_NAME_ID}" class="fairy-post-file-name">未选择文件</div>
	<div id="${FILE_META_ID}" class="fairy-post-file-meta">文件名 · 扩展名 · 大小</div>
</div>
<div class="fairy-post-file-actions">
	<button type="button" id="${FILE_SELECT_ID}" data-file-action="select">选择本地文件</button>
	<div id="${FILE_SIZE_METER_ID}" class="fairy-post-file-size-meter" title="当前选中文件大小" role="progressbar" aria-valuemin="0" aria-valuemax="${MAX_FILE_BYTES}" aria-valuenow="0">
		<div class="fairy-post-file-size-track"><div id="${FILE_SIZE_FILL_ID}" class="fairy-post-file-size-fill"></div></div>
		<div id="${FILE_SIZE_TEXT_ID}" class="fairy-post-file-size-text">0.0KB/${(MAX_FILE_BYTES / 1024).toFixed(1)}KB</div>
	</div>
	<button type="button" id="${FILE_SEND_ID}" data-file-action="send" disabled>发送</button>
	<button type="button" id="${FILE_CLEAR_ID}" data-file-action="clear">清除</button>
</div>
<div id="${FILE_STATUS_ID}" class="fairy-post-file-status" hidden></div>
<input id="${FILE_INPUT_ID}" type="file" tabindex="-1">`;

		document.body.appendChild(panel);
		state.filePanel = panel;
		state.fileInput = panel.querySelector(`#${FILE_INPUT_ID}`);

		state.fileInput?.addEventListener("change", () => {
			const file = state.fileInput?.files?.[0];
			if (state.fileInput) state.fileInput.value = "";
			if (file) selectFile(file);
		});

		panel.addEventListener("click", (event) => {
			const target = event.target instanceof Element ? event.target : null;
			const button = target?.closest("[data-file-action]");
			if (!button) return;

			const action = button.dataset.fileAction;
			if (action === "close") {
				closeFilePanel();
			} else if (action === "select") {
				openFilePicker();
			} else if (action === "send") {
				void sendFile();
			} else if (action === "clear") {
				clearFileSelection();
			}
		});

		updateFilePanelState();
	}

	function updateFilePanelState() {
		if (!state.filePanel) return;

		const name = state.filePanel.querySelector(`#${FILE_NAME_ID}`);
		const meta = state.filePanel.querySelector(`#${FILE_META_ID}`);
		const send = state.filePanel.querySelector(`#${FILE_SEND_ID}`);
		const clear = state.filePanel.querySelector(`#${FILE_CLEAR_ID}`);
		const select = state.filePanel.querySelector(`#${FILE_SELECT_ID}`);
		const sizeMeter = state.filePanel.querySelector(`#${FILE_SIZE_METER_ID}`);
		const sizeFill = state.filePanel.querySelector(`#${FILE_SIZE_FILL_ID}`);
		const sizeText = state.filePanel.querySelector(`#${FILE_SIZE_TEXT_ID}`);

		const selection = state.fileSelection;
		const busy = state.sending || state.fileLoading;

		if (name) name.textContent = selection?.name || "未选择文件";
		if (meta) {
			meta.textContent = selection
				? `扩展名 ${selection.extension} · ${formatFileSize(selection.size)}`
				: "文件名 · 扩展名 · 大小";
		}
		const fileSize = selection ? Math.max(0, Number(selection.size) || 0) : 0;
		const ratio = MAX_FILE_BYTES > 0 ? fileSize / MAX_FILE_BYTES : 0;
		const width = Math.max(0, Math.min(1, ratio)) * 100;
		let color = "#43a047";
		if (ratio >= 2 / 3) {
			color = "#e53935";
		} else if (ratio >= 1 / 3) {
			color = "#fdd835";
		}
		if (sizeFill) {
			sizeFill.style.width = `${width.toFixed(1)}%`;
			sizeFill.style.background = color;
		}
		if (sizeText) {
			sizeText.textContent = `${formatKb(fileSize)}/${formatKb(MAX_FILE_BYTES)}`;
		}
		if (sizeMeter) {
			sizeMeter.setAttribute("aria-valuenow", String(fileSize));
			sizeMeter.setAttribute("aria-valuetext", sizeText?.textContent || "");
		}
		if (send) {
			send.disabled = !selection || busy;
			send.textContent = busy ? "发送中..." : "发送";
		}
		if (clear) clear.disabled = busy;
		if (select) select.disabled = busy;
	}

	function setFileStatus(text) {
		if (!state.filePanel) return;
		const status = state.filePanel.querySelector(`#${FILE_STATUS_ID}`);
		if (!status) return;
		status.textContent = String(text || "");
		status.hidden = !text;
		if (state.filePanel && !state.filePanel.hidden) positionFilePanel();
	}

	function selectFile(file) {
		if (!file) return;

		if (file.size <= 0 || file.size > MAX_FILE_BYTES) {
			clearFileSelection();
			setFileStatus("文件大小必须在 1 字节到 1MB 之间");
			return;
		}

		const name = file.name || "未命名文件";
		if (name.length > 255) {
			clearFileSelection();
			setFileStatus("文件名太长，最多 255 个字符");
			return;
		}

		state.fileSelection = {
			file,
			name,
			mime: (file.type || "application/octet-stream").slice(0, 120),
			size: file.size,
			extension: getFileExtension(name),
		};
		setFileStatus("");
		updateFilePanelState();
	}

	function clearFileSelection() {
		state.fileSelection = null;
		if (state.fileInput) state.fileInput.value = "";
		setFileStatus("");
		updateFilePanelState();
	}

	function openFilePicker() {
		if (state.sending || state.fileLoading || !state.fileInput) return;
		state.fileInput.value = "";
		state.fileInput.click();
	}

	function positionFilePanel() {
		const anchor = state.uiMode === "embedded" ? state.v2Buttons.get("file") : state.fileLauncher;
		if (!state.filePanel || state.filePanel.hidden || !anchor) return;

		const rect = anchor.getBoundingClientRect();
		const width = state.filePanel.offsetWidth || 460;
		const height = state.filePanel.offsetHeight || 180;

		let left = rect.left;
		left = Math.max(8, Math.min(left, window.innerWidth - width - 8));

		let bottom = window.innerHeight - rect.top + 8;
		const maxBottom = window.innerHeight - height - 8;
		if (Number.isFinite(maxBottom)) bottom = Math.min(bottom, maxBottom);
		bottom = Math.max(8, bottom);

		state.filePanel.style.left = `${Math.round(left)}px`;
		state.filePanel.style.top = "auto";
		state.filePanel.style.bottom = `${Math.round(bottom)}px`;
	}

	function openFilePanel() {
		closePanel();
		closeVoicePanel();
		closeRedPacketPanel();
		closeScratchCardPanel();
		closeGiftUi();
		closeEmojiPanel();
		closeBubbleUi();
		if (!state.filePanel) createFilePanel();
		if (!state.filePanel) return;

		closeMenus();
		state.filePanel.hidden = false;
		state.filePanel.style.visibility = "hidden";
		state.fileLauncher?.setAttribute("aria-expanded", "true");
		updateFilePanelState();

		requestAnimationFrame(() => {
			if (!state.filePanel || state.filePanel.hidden) return;
			positionFilePanel();
			state.filePanel.style.visibility = "";
		});
	}

	function closeFilePanel() {
		if (!state.filePanel) return;
		state.filePanel.hidden = true;
		state.filePanel.style.visibility = "";
		state.fileLauncher?.setAttribute("aria-expanded", "false");
	}

	function toggleFilePanel() {
		if (state.filePanel && !state.filePanel.hidden) {
			closeFilePanel();
		} else {
			openFilePanel();
		}
	}

	function createVoicePanel() {
		if (state.voicePanel) return;
		injectStyle();

		const panel = document.createElement("div");
		panel.id = VOICE_PANEL_ID;
		panel.hidden = true;
		panel.innerHTML = `
<div class="fairy-post-voice-header">
	<span>语音</span>
	<button type="button" class="fairy-post-voice-close" data-voice-action="close" title="关闭语音面板">×</button>
</div>
<div class="fairy-post-voice-preview">
	<div id="${VOICE_TIME_ID}">未录制语音</div>
	<audio id="${VOICE_AUDIO_ID}" controls preload="metadata" hidden></audio>
</div>
<div class="fairy-post-voice-actions">
	<button type="button" id="${VOICE_RECORD_ID}" data-voice-action="record">开始录音</button>
	<button type="button" id="${VOICE_CLEAR_ID}" data-voice-action="clear">清除</button>
	<button type="button" id="${VOICE_SEND_ID}" data-voice-action="send" disabled>发送</button>
</div>
<div id="${VOICE_STATUS_ID}" class="fairy-post-voice-status" hidden></div>`;

		document.body.appendChild(panel);
		state.voicePanel = panel;

		panel.addEventListener("click", (event) => {
			const target = event.target instanceof Element ? event.target : null;
			const button = target?.closest("[data-voice-action]");
			if (!button) return;

			const action = button.dataset.voiceAction;
			if (action === "close") {
				closeVoicePanel();
			} else if (action === "record") {
				if (state.voiceRecording) stopVoiceRecording(false);
				else void startVoiceRecording();
			} else if (action === "clear") {
				clearVoiceClip();
			} else if (action === "send") {
				void sendVoice();
			}
		});

		updateVoicePanelState();
	}

	function setVoiceStatus(text) {
		if (!state.voicePanel) return;
		const status = state.voicePanel.querySelector(`#${VOICE_STATUS_ID}`);
		if (!status) return;
		status.textContent = String(text || "");
		status.hidden = !text;
		if (state.voicePanel && !state.voicePanel.hidden) positionVoicePanel();
	}

	function updateVoicePanelState() {
		if (!state.voicePanel) return;

		const time = state.voicePanel.querySelector(`#${VOICE_TIME_ID}`);
		const audio = state.voicePanel.querySelector(`#${VOICE_AUDIO_ID}`);
		const record = state.voicePanel.querySelector(`#${VOICE_RECORD_ID}`);
		const clear = state.voicePanel.querySelector(`#${VOICE_CLEAR_ID}`);
		const send = state.voicePanel.querySelector(`#${VOICE_SEND_ID}`);

		const recording = state.voiceRecording;
		const clip = state.voiceClip;

		if (time) {
			if (recording) {
				const elapsed = (performance.now() - recording.startedAt) / 1000;
				time.textContent = `录音中（${elapsed.toFixed(2)}秒）`;
			} else if (clip) {
				time.textContent = `音频时间（${clip.duration.toFixed(2)}秒）`;
			} else {
				time.textContent = "未录制语音";
			}
		}

		if (audio) {
			if (clip) {
				if (audio.dataset.url !== clip.url) {
					audio.src = clip.url;
					audio.dataset.url = clip.url;
				}
				audio.hidden = false;
			} else {
				audio.pause();
				audio.removeAttribute("src");
				audio.removeAttribute("data-url");
				audio.load();
				audio.hidden = true;
			}
		}

		if (record) {
			record.textContent = recording ? "停止录音" : "开始录音";
			record.classList.toggle("recording", Boolean(recording));
			record.disabled = state.sending;
		}
		if (clear) clear.disabled = state.sending || (!recording && !clip);
		if (send) send.disabled = state.sending || Boolean(recording) || !clip;
	}

	function positionVoicePanel() {
		const anchor = state.uiMode === "embedded" ? state.v2Buttons.get("voice") : state.voiceLauncher;
		if (!state.voicePanel || state.voicePanel.hidden || !anchor) return;

		const rect = anchor.getBoundingClientRect();
		const width = state.voicePanel.offsetWidth || 420;
		const height = state.voicePanel.offsetHeight || 190;

		let left = rect.left;
		left = Math.max(8, Math.min(left, window.innerWidth - width - 8));

		let bottom = window.innerHeight - rect.top + 8;
		const maxBottom = window.innerHeight - height - 8;
		if (Number.isFinite(maxBottom)) bottom = Math.min(bottom, maxBottom);
		bottom = Math.max(8, bottom);

		state.voicePanel.style.left = `${Math.round(left)}px`;
		state.voicePanel.style.top = "auto";
		state.voicePanel.style.bottom = `${Math.round(bottom)}px`;
	}

	function openVoicePanel() {
		closePanel();
		closeFilePanel();
		closeRedPacketPanel();
		closeScratchCardPanel();
		closeGiftUi();
		closeEmojiPanel();
		closeBubbleUi();
		if (!state.voicePanel) createVoicePanel();
		if (!state.voicePanel) return;

		closeMenus();
		state.voicePanel.hidden = false;
		state.voicePanel.style.visibility = "hidden";
		state.voiceLauncher?.setAttribute("aria-expanded", "true");
		updateVoicePanelState();

		requestAnimationFrame(() => {
			if (!state.voicePanel || state.voicePanel.hidden) return;
			positionVoicePanel();
			state.voicePanel.style.visibility = "";
		});
	}

	function closeVoicePanel() {
		if (!state.voicePanel) return;
		if (state.voiceRecording) stopVoiceRecording(false);
		state.voicePanel.hidden = true;
		state.voicePanel.style.visibility = "";
		state.voiceLauncher?.setAttribute("aria-expanded", "false");
	}

	function toggleVoicePanel() {
		if (state.voicePanel && !state.voicePanel.hidden) {
			closeVoicePanel();
		} else {
			openVoicePanel();
		}
	}

	function clearVoiceClip() {
		if (state.voiceRecording) stopVoiceRecording(true);
		if (state.voiceClip?.url) URL.revokeObjectURL(state.voiceClip.url);
		state.voiceClip = null;
		setVoiceStatus("");
		updateVoicePanelState();
	}

	function pickVoiceMime() {
		if (typeof MediaRecorder === "undefined") return "";
		const candidates = [
			"audio/webm;codecs=opus",
			"audio/ogg;codecs=opus",
			"audio/webm",
			"audio/mp4",
		];
		return candidates.find((type) => {
			try {
				return MediaRecorder.isTypeSupported(type);
			} catch {
				return false;
			}
		}) || "";
	}

	async function startVoiceRecording() {
		if (state.voiceRecording || state.sending) return;
		if (!navigator.mediaDevices || typeof navigator.mediaDevices.getUserMedia !== "function"
			|| typeof MediaRecorder === "undefined") {
			setVoiceStatus("当前浏览器不支持录音");
			return;
		}

		clearVoiceClip();

		let stream;
		try {
			stream = await navigator.mediaDevices.getUserMedia({ audio: true });
		} catch (error) {
			console.warn("[FairyPost] microphone failed", error);
			setVoiceStatus("无法访问麦克风，请允许录音权限");
			return;
		}

		let recorder;
		try {
			const mime = pickVoiceMime();
			recorder = mime
				? new MediaRecorder(stream, { mimeType: mime })
				: new MediaRecorder(stream);
		} catch (error) {
			console.warn("[FairyPost] recorder failed", error);
			stream.getTracks().forEach((track) => track.stop());
			setVoiceStatus("无法启动录音");
			return;
		}

		const recording = {
			recorder,
			stream,
			chunks: [],
			startedAt: performance.now(),
			mime: recorder.mimeType || "audio/webm",
			cancelled: false,
		};
		state.voiceRecording = recording;

		recorder.addEventListener("dataavailable", (event) => {
			if (event.data && event.data.size > 0) recording.chunks.push(event.data);
		});
		recorder.addEventListener("stop", () => finishVoiceRecording(recording), { once: true });
		recorder.addEventListener("error", () => {
			setVoiceStatus("录音失败");
			stopVoiceRecording(true);
		}, { once: true });

		try {
			recorder.start(250);
		} catch (error) {
			console.warn("[FairyPost] recorder start failed", error);
			stream.getTracks().forEach((track) => track.stop());
			state.voiceRecording = null;
			setVoiceStatus("无法启动录音");
			updateVoicePanelState();
			return;
		}

		state.voiceTimer = setInterval(() => updateVoicePanelState(), 100);
		setVoiceStatus("");
		updateVoicePanelState();
	}

	function stopVoiceRecording(cancel) {
		const recording = state.voiceRecording;
		if (!recording) return;
		recording.cancelled = Boolean(cancel);
		try {
			if (recording.recorder.state !== "inactive") recording.recorder.stop();
			else finishVoiceRecording(recording);
		} catch {
			finishVoiceRecording(recording);
		}
	}

	function finishVoiceRecording(recording) {
		if (!recording || state.voiceRecording !== recording) return;

		state.voiceRecording = null;
		if (state.voiceTimer) {
			clearInterval(state.voiceTimer);
			state.voiceTimer = null;
		}
		try {
			recording.stream.getTracks().forEach((track) => track.stop());
		} catch {
			/* ignore */
		}

		if (recording.cancelled) {
			updateVoicePanelState();
			return;
		}

		const duration = (performance.now() - recording.startedAt) / 1000;
		const blob = new Blob(recording.chunks, { type: recording.mime || "audio/webm" });
		if (!blob.size) {
			setVoiceStatus("没有录到音频");
			updateVoicePanelState();
			return;
		}
		if (blob.size > MAX_VOICE_BYTES) {
			setVoiceStatus("语音太大，请录制更短的语音");
			updateVoicePanelState();
			return;
		}

		if (state.voiceClip?.url) URL.revokeObjectURL(state.voiceClip.url);
		state.voiceClip = {
			blob,
			url: URL.createObjectURL(blob),
			duration: Math.max(0.01, duration),
			mime: blob.type || recording.mime || "audio/webm",
			size: blob.size,
		};
		setVoiceStatus("");
		updateVoicePanelState();
	}

	async function sendVoice() {
		const clip = state.voiceClip;
		if (!clip || state.voiceRecording || state.sending) return;
		if (!window.ChatRoomData || typeof ServerSend !== "function") {
			setVoiceStatus("当前不在聊天室");
			return;
		}
		if (clip.size > MAX_VOICE_BYTES) {
			setVoiceStatus("语音太大，无法发送");
			return;
		}

		state.sending = true;
		updateVoicePanelState();
		setVoiceStatus("正在发送...");

		try {
			const buffer = await clip.blob.arrayBuffer();
			if (!buffer || buffer.byteLength <= 0 || buffer.byteLength > MAX_VOICE_BYTES) {
				setVoiceStatus("语音大小无效");
				return;
			}

			const base64 = arrayBufferToBase64(buffer);
			if (base64.length > MAX_VOICE_B64_CHARS) {
				setVoiceStatus("语音太大，无法发送");
				return;
			}

			const chunks = splitBase64(base64);
			if (chunks.length > MAX_CHUNKS) {
				setVoiceStatus("语音太大，无法发送");
				return;
			}

			const record = {
				id: makeTransferId(),
				kind: "voice",
				chunks,
				total: base64.length,
				count: chunks.length,
				mime: clip.mime,
				size: buffer.byteLength,
				duration: clip.duration,
				createdAt: Date.now(),
				lastResendAt: 0,
			};
			rememberOutgoing(record);

			const nickname = getNickname(Player);
			await sendChunkedTransfer(record, `${nickname}发送了一条语音`);
			clearVoiceClip();
			closeVoicePanel();
		} catch (error) {
			console.error("[FairyPost] voice send failed", error);
			setVoiceStatus("语音发送失败");
		} finally {
			state.sending = false;
			updateVoicePanelState();
			updateFilePanelState();
		}
	}

	function cleanupVoicePanel() {
		if (state.voiceTimer) {
			clearInterval(state.voiceTimer);
			state.voiceTimer = null;
		}
		const recording = state.voiceRecording;
		if (recording) {
			recording.cancelled = true;
			try {
				if (recording.recorder.state !== "inactive") recording.recorder.stop();
			} catch {
				/* ignore */
			}
			try {
				recording.stream.getTracks().forEach((track) => track.stop());
			} catch {
				/* ignore */
			}
			state.voiceRecording = null;
		}
		if (state.voiceClip?.url) URL.revokeObjectURL(state.voiceClip.url);
		state.voiceClip = null;
		state.voicePanel?.remove();
		state.voicePanel = null;
	}

	function currentMoney() {
		return Math.max(0, Math.floor(Number(window.Player?.Money) || 0));
	}

	function changeMoney(delta) {
		const amount = Math.trunc(Number(delta) || 0);
		if (!amount || !window.Player) return;

		// CharacterChangeMoney applies the player's positive money multiplier,
		// which would turn a red packet amount into a different value.
		if (amount < 0 && typeof window.CharacterChangeMoney === "function") {
			window.CharacterChangeMoney(window.Player, amount);
			return;
		}

		window.Player.Money = Math.max(0, currentMoney() + amount);
		if (typeof window.ServerPlayerSync === "function") window.ServerPlayerSync();
	}

	function createRedPacketPanel() {
		if (state.redPacketPanel) return;
		injectStyle();

		const panel = document.createElement("div");
		panel.id = RED_PACKET_PANEL_ID;
		panel.hidden = true;
		panel.innerHTML = `
<div class="fairy-post-redpacket-header">
	<span>红包</span>
	<button type="button" class="fairy-post-redpacket-close" data-redpacket-action="close" title="关闭红包面板">×</button>
</div>
<div class="fairy-post-redpacket-field">
	<label for="${RED_PACKET_TOTAL_ID}">总金额（$）</label>
	<input id="${RED_PACKET_TOTAL_ID}" type="number" min="1" step="1" inputmode="numeric" placeholder="0">
</div>
<div class="fairy-post-redpacket-field">
	<label for="${RED_PACKET_COUNT_ID}">个数</label>
	<input id="${RED_PACKET_COUNT_ID}" type="number" min="1" max="${MAX_RED_PACKET_COUNT}" step="1" inputmode="numeric" value="1">
</div>
<div class="fairy-post-redpacket-available">可用金额：$0</div>
<div class="fairy-post-redpacket-actions">
	<button type="button" class="fairy-post-redpacket-send" id="${RED_PACKET_SEND_ID}" data-redpacket-action="send">发送红包</button>
</div>
<div id="${RED_PACKET_STATUS_ID}" class="fairy-post-redpacket-status" hidden></div>`;

		document.body.appendChild(panel);
		state.redPacketPanel = panel;

		panel.addEventListener("click", (event) => {
			const target = event.target instanceof Element ? event.target : null;
			const button = target?.closest("[data-redpacket-action]");
			if (!button) return;
			const action = button.dataset.redpacketAction;
			if (action === "close") closeRedPacketPanel();
			else if (action === "send") void sendRedPacket();
		});

		panel.addEventListener("input", () => updateRedPacketPanel());
		updateRedPacketPanel();
	}

	function setRedPacketStatus(text) {
		if (!state.redPacketPanel) return;
		const status = state.redPacketPanel.querySelector(`#${RED_PACKET_STATUS_ID}`);
		if (!status) return;
		status.textContent = String(text || "");
		status.hidden = !text;
		if (!state.redPacketPanel.hidden) positionRedPacketPanel();
	}

	function redPacketFormValue() {
		const panel = state.redPacketPanel;
		if (!panel) return { total: 0, count: 0, valid: false };
		const total = Math.floor(Number(panel.querySelector(`#${RED_PACKET_TOTAL_ID}`)?.value));
		const count = Math.floor(Number(panel.querySelector(`#${RED_PACKET_COUNT_ID}`)?.value));
		const money = currentMoney();
		const valid = Number.isFinite(total) && Number.isFinite(count)
			&& total >= count && total > 0 && count >= 1
			&& count <= MAX_RED_PACKET_COUNT && total <= money;
		return { total, count, valid };
	}

	function updateRedPacketPanel() {
		if (!state.redPacketPanel) return;
		const panel = state.redPacketPanel;
		const available = panel.querySelector(".fairy-post-redpacket-available");
		const send = panel.querySelector(`#${RED_PACKET_SEND_ID}`);
		if (available) available.textContent = `可用金额：$${currentMoney()}`;
		if (send) send.disabled = state.sending || !redPacketFormValue().valid;
	}

	function positionRedPacketPanel() {
		const anchor = state.uiMode === "embedded" ? state.v2Buttons.get("redpacket") : state.redPacketLauncher;
		if (!state.redPacketPanel || state.redPacketPanel.hidden || !anchor) return;

		const rect = anchor.getBoundingClientRect();
		const width = state.redPacketPanel.offsetWidth || 360;
		const height = state.redPacketPanel.offsetHeight || 190;
		let left = rect.left;
		left = Math.max(8, Math.min(left, window.innerWidth - width - 8));

		let bottom = window.innerHeight - rect.top + 8;
		const maxBottom = window.innerHeight - height - 8;
		if (Number.isFinite(maxBottom)) bottom = Math.min(bottom, maxBottom);
		bottom = Math.max(8, bottom);

		state.redPacketPanel.style.left = `${Math.round(left)}px`;
		state.redPacketPanel.style.top = "auto";
		state.redPacketPanel.style.bottom = `${Math.round(bottom)}px`;
	}

	function openRedPacketPanel() {
		closePanel();
		closeFilePanel();
		closeVoicePanel();
		closeScratchCardPanel();
		closeGiftUi();
		closeEmojiPanel();
		closeBubbleUi();
		if (!state.redPacketPanel) createRedPacketPanel();
		if (!state.redPacketPanel) return;

		closeMenus();
		setRedPacketStatus("");
		updateRedPacketPanel();
		state.redPacketPanel.hidden = false;
		state.redPacketPanel.style.visibility = "hidden";
		state.redPacketLauncher?.setAttribute("aria-expanded", "true");

		requestAnimationFrame(() => {
			if (!state.redPacketPanel || state.redPacketPanel.hidden) return;
			positionRedPacketPanel();
			state.redPacketPanel.style.visibility = "";
		});
	}

	function closeRedPacketPanel() {
		if (!state.redPacketPanel) return;
		state.redPacketPanel.hidden = true;
		state.redPacketPanel.style.visibility = "";
		state.redPacketLauncher?.setAttribute("aria-expanded", "false");
	}

	function toggleRedPacketPanel() {
		if (state.redPacketPanel && !state.redPacketPanel.hidden) {
			closeRedPacketPanel();
		} else {
			openRedPacketPanel();
		}
	}

	function randomNormal() {
		let u = 0;
		let v = 0;
		while (u === 0) u = Math.random();
		while (v === 0) v = Math.random();
		return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
	}

	function randomTruncatedNormal(mean, std, upper) {
		if (!(mean > 0) || !(std > 0)) return 0;
		for (let i = 0; i < 100; i++) {
			const value = mean + std * randomNormal();
			if (value >= 0 && value <= upper) return value;
		}
		return Math.max(0, Math.min(upper, mean));
	}

	function splitRedPacket(total, count) {
		if (count <= 1) return [total];

		const available = Math.max(0, total - count);
		const unit = Math.floor(available / count);
		const x = [];

		if (unit > 0) {
			for (let i = 0; i < count; i++) {
				x.push(randomTruncatedNormal(unit / 2, unit / 6, unit));
			}
		} else {
			for (let i = 0; i < count; i++) x.push(0);
		}

		let xTotal = x.reduce((sum, value) => sum + value, 0);
		if (xTotal > available) {
			const scale = available / xTotal;
			for (let i = 0; i < x.length; i++) x[i] *= scale;
			xTotal = available;
		}
		const yTotal = Math.max(0, available - xTotal);
		const cuts = yTotal > 0
			? Array.from({ length: count - 1 }, () => Math.random() * yTotal).sort((a, b) => a - b)
			: [];
		const points = [0, ...cuts, yTotal];
		const raw = [];

		for (let i = 0; i < count; i++) {
			raw.push(1 + x[i] + (points[i + 1] - points[i]));
		}

		const amounts = raw.map((value) => Math.floor(value));
		let used = amounts.reduce((sum, value) => sum + value, 0);
		const fractions = raw
			.map((value, index) => ({ index, fraction: value - Math.floor(value) }))
			.sort((a, b) => b.fraction - a.fraction);

		for (let i = 0; used < total; i++) {
			amounts[fractions[i % count].index] += 1;
			used += 1;
		}

		for (let i = amounts.length - 1; i > 0; i--) {
			const j = Math.floor(Math.random() * (i + 1));
			[amounts[i], amounts[j]] = [amounts[j], amounts[i]];
		}
		return amounts;
	}

	async function sendRedPacket() {
		if (state.sending) return;
		const { total, count, valid } = redPacketFormValue();
		if (!valid) {
			const money = currentMoney();
			if (count > MAX_RED_PACKET_COUNT) setRedPacketStatus(`个数不能超过${MAX_RED_PACKET_COUNT}`);
			else if (total > money) setRedPacketStatus("总金额不能超过可用金额");
			else if (total < count) setRedPacketStatus("总金额不能低于红包个数");
			else setRedPacketStatus("请填写有效的总金额和个数");
			return;
		}
		if (!window.ChatRoomData || typeof ServerSend !== "function") {
			setRedPacketStatus("当前不在聊天室");
			return;
		}

		const amounts = splitRedPacket(total, count);
		const id = makeTransferId();
		const senderName = getNickname(window.Player);
		const record = {
			id,
			total,
			count,
			amounts,
			claimed: new Map(),
			claimCount: 0,
			createdAt: Date.now(),
			senderName,
		};

		state.sending = true;
		updateRedPacketPanel();
		setRedPacketStatus("正在发放...");
		let deducted = false;

		try {
			changeMoney(-total);
			deducted = true;
			state.outgoingRedPackets.set(id, record);

			ServerSend("ChatRoomChat", {
				Type: "Action",
				Content: ACTION_PLACEHOLDER,
				Dictionary: [{
					Tag: ACTION_PLACEHOLDER,
					Text: `${senderName}发放了${count}个红包，里面总共放了$${total}！`,
				}],
			});

			ServerSend("ChatRoomChat", {
				Type: "Hidden",
				Content: RED_PACKET_CONTENT,
				Dictionary: [{
					Tag: RED_PACKET_CONTENT,
					V: PROTO,
					MV: MOD_VERSION,
					ID: id,
					N: count,
					Total: total,
				}],
			});

			const selfMember = Number(window.Player?.MemberNumber) || 0;
			const ownPacket = {
				id,
				total,
				count,
				sender: window.Player,
				senderMemberNumber: selfMember,
				senderName,
				settled: new Map(),
			};
			state.incomingRedPackets.set(id, ownPacket);
			createRedPacketCard(ownPacket);

			if (state.redPacketPanel) {
				const totalInput = state.redPacketPanel.querySelector(`#${RED_PACKET_TOTAL_ID}`);
				const countInput = state.redPacketPanel.querySelector(`#${RED_PACKET_COUNT_ID}`);
				if (totalInput) totalInput.value = "";
				if (countInput) countInput.value = "1";
			}
			closeRedPacketPanel();
		} catch (error) {
			console.error("[FairyPost] red packet send failed", error);
			if (deducted) changeMoney(total);
			state.outgoingRedPackets.delete(id);
			setRedPacketStatus("红包发放失败");
		} finally {
			state.sending = false;
			updateRedPacketPanel();
			updateFilePanelState();
		}
	}

	function cleanupRedPacketPanel() {
		state.redPacketPanel?.remove();
		state.redPacketPanel = null;
	}

	function sendRedPacketReject(member, id, reason) {
		try {
			ServerSend("ChatRoomChat", {
				Type: "Hidden",
				Content: RED_PACKET_REJECT_CONTENT,
				Target: member,
				Dictionary: [{
					Tag: RED_PACKET_REJECT_CONTENT,
					V: PROTO,
					MV: MOD_VERSION,
					ID: id,
					To: member,
					R: reason,
				}],
			});
		} catch (error) {
			console.warn("[FairyPost] red packet reject failed", error);
		}
	}

	function createRedPacketCard(entry) {
		const card = document.createElement("div");
		card.className = "ChatMessage ChatMessageAction";
		card.dataset.time = getChatTime();
		card.dataset.sender = String(entry.senderMemberNumber);
		card.dataset.fairyPost = "redpacket";
		card.style.maxWidth = "100%";
		card.style.padding = "4px 0";
		card.style.setProperty("--label-color", entry.sender?.LabelColor || "#888888");

		const row = document.createElement("div");
		row.className = "fairy-post-redpacket-row";

		const icon = document.createElement("div");
		icon.className = "fairy-post-redpacket-icon";
		icon.textContent = "🧧";

		const info = document.createElement("div");
		info.className = "fairy-post-redpacket-info";

		const title = document.createElement("div");
		title.className = "fairy-post-redpacket-title";
		title.textContent = "红包";

		const meta = document.createElement("div");
		meta.className = "fairy-post-redpacket-meta";
		meta.textContent = `$${entry.total} / ${entry.count}个`;

		const button = document.createElement("button");
		button.type = "button";
		button.className = "fairy-post-redpacket-claim";
		button.textContent = "抢红包";

		const note = document.createElement("div");
		note.className = "fairy-post-redpacket-note";
		note.hidden = true;

		info.append(title, meta);
		row.append(icon, info, button);
		card.append(row, note);

		try {
			appendChatCard(card);
		} catch (error) {
			console.warn("[FairyPost] append red packet card failed", error);
			document.getElementById("TextAreaChatLog")?.appendChild(card);
		}

		entry.card = card;
		entry.button = button;
		entry.note = note;
		entry.claiming = false;
		entry.claimed = false;
		entry.rejected = false;
		entry.timer = null;

		button.addEventListener("click", (event) => {
			event.preventDefault();
			event.stopPropagation();
			claimRedPacket(entry);
		});
	}

	function clearRedPacketTimer(packet) {
		if (packet?.timer) {
			clearTimeout(packet.timer);
			packet.timer = null;
		}
	}

	function sendRedPacketClaim(packet) {
		ServerSend("ChatRoomChat", {
			Type: "Hidden",
			Content: RED_PACKET_CLAIM_CONTENT,
			Target: packet.senderMemberNumber,
			Dictionary: [{
				Tag: RED_PACKET_CLAIM_CONTENT,
				V: PROTO,
				MV: MOD_VERSION,
				ID: packet.id,
				To: packet.senderMemberNumber,
			}],
		});
	}

	function scheduleRedPacketRetry(packet, attempt) {
		const delays = [500, 1000, 2000, 4000];
		const delay = delays[attempt];
		if (!Number.isFinite(delay)) {
			packet.timer = setTimeout(() => {
				if (!packet.claiming || packet.claimed || packet.rejected) return;
				packet.claiming = false;
				if (packet.button) {
					packet.button.disabled = false;
					packet.button.textContent = "抢红包";
				}
				if (packet.note) {
					packet.note.hidden = false;
					packet.note.textContent = "请求超时，请重试";
				}
			}, 4000);
			return;
		}

		packet.timer = setTimeout(() => {
			if (!packet.claiming || packet.claimed || packet.rejected) return;
			try {
				sendRedPacketClaim(packet);
			} catch (error) {
				console.warn("[FairyPost] red packet retry failed", error);
			}
			scheduleRedPacketRetry(packet, attempt + 1);
		}, delay);
	}

	function claimRedPacket(entry) {
		if (!entry || entry.claimed || entry.rejected || entry.claiming) return;
		if (!window.ChatRoomData || typeof ServerSend !== "function") return;
		if (entry.senderMemberNumber === Number(window.Player?.MemberNumber)) {
			const outgoing = state.outgoingRedPackets.get(entry.id);
			if (!outgoing) {
				if (entry.button) {
					entry.button.disabled = true;
					entry.button.textContent = "已过期";
				}
				if (entry.note) {
					entry.note.hidden = false;
					entry.note.textContent = "红包记录已失效";
				}
				return;
			}

			const share = assignRedPacketShare(outgoing, entry.senderMemberNumber);
			if (!share) {
				entry.rejected = true;
				if (entry.button) {
					entry.button.disabled = true;
					entry.button.textContent = "已抢完";
				}
				if (entry.note) {
					entry.note.hidden = false;
					entry.note.textContent = "红包已经抢完";
				}
				return;
			}
			settleRedPacketClaim(entry, share.index, entry.count, share.amount);
			return;
		}

		entry.claiming = true;
		if (entry.button) {
			entry.button.disabled = true;
			entry.button.textContent = "请求中...";
		}
		if (entry.note) {
			entry.note.hidden = true;
			entry.note.textContent = "";
		}

		try {
			sendRedPacketClaim(entry);
		} catch (error) {
			console.warn("[FairyPost] red packet claim failed, retrying", error);
			if (entry.note) {
				entry.note.hidden = false;
				entry.note.textContent = "请求发送失败，正在重试";
			}
		}

		scheduleRedPacketRetry(entry, 0);
	}

	function handleRedPacketEnvelope(data, sender) {
		if (!sender || !window.ChatRoomData) return;
		const member = Number(sender.MemberNumber) || 0;
		if (!member || member === Number(window.Player?.MemberNumber)) return;

		const entry = Array.isArray(data.Dictionary)
			? data.Dictionary.find((item) => item && item.Tag === RED_PACKET_CONTENT)
			: null;
		if (!entry || entry.V !== PROTO || !isTransferId(entry.ID)) return;

		const total = Number(entry.Total);
		const count = Number(entry.N);
		if (!Number.isInteger(total) || !Number.isInteger(count)) return;
		if (total < 1 || count < 1 || count > MAX_RED_PACKET_COUNT || total < count) return;
		if (state.incomingRedPackets.has(entry.ID)) return;

		const packet = {
			id: entry.ID,
			total,
			count,
			sender,
			senderMemberNumber: member,
			senderName: getNickname(sender),
			settled: new Map(),
		};
		state.incomingRedPackets.set(packet.id, packet);
		createRedPacketCard(packet);
	}

	function assignRedPacketShare(packet, member) {
		if (!packet) return null;
		const previous = packet.claimed.get(member);
		if (previous) return previous;
		if (packet.claimCount >= packet.count) return null;

		const index = packet.claimCount + 1;
		const amount = packet.amounts[index - 1];
		if (!Number.isInteger(amount) || amount < 1) return null;

		packet.claimed.set(member, { index, amount });
		packet.claimCount += 1;
		return { index, amount };
	}

	function sendRedPacketResult(member, id, index, count, amount) {
		try {
			ServerSend("ChatRoomChat", {
				Type: "Hidden",
				Content: RED_PACKET_RESULT_CONTENT,
				Target: member,
				Dictionary: [{
					Tag: RED_PACKET_RESULT_CONTENT,
					V: PROTO,
					MV: MOD_VERSION,
					ID: id,
					To: member,
					I: index,
					N: count,
					A: amount,
				}],
			});
		} catch (error) {
			console.warn("[FairyPost] red packet result failed", error);
		}
	}

	function handleRedPacketClaim(data, sender) {
		if (!sender) return;
		const member = Number(sender.MemberNumber) || 0;
		if (!member || member === Number(window.Player?.MemberNumber)) return;

		const entry = Array.isArray(data.Dictionary)
			? data.Dictionary.find((item) => item && item.Tag === RED_PACKET_CLAIM_CONTENT)
			: null;
		if (!entry || entry.V !== PROTO || !isTransferId(entry.ID)) return;
		if (Number(entry.To) !== Number(window.Player?.MemberNumber)) return;

		const packet = state.outgoingRedPackets.get(entry.ID);
		if (!packet) return;

		const share = assignRedPacketShare(packet, member);
		if (!share) {
			sendRedPacketReject(member, entry.ID, "finished");
			return;
		}
		sendRedPacketResult(member, entry.ID, share.index, packet.count, share.amount);

		// One redundant copy improves delivery on a lossy Hidden channel;
		// the receiver deduplicates by packet ID + index.
		setTimeout(() => {
			if (state.outgoingRedPackets.get(entry.ID) === packet) {
				sendRedPacketResult(member, entry.ID, share.index, packet.count, share.amount);
			}
		}, 300);
	}

	function settleRedPacketClaim(packet, index, count, amount) {
		const settledKey = `${packet.id}:${index}`;
		if (!packet.settled) packet.settled = new Map();
		if (packet.settled.has(settledKey)) {
			clearRedPacketTimer(packet);
			packet.claimed = true;
			packet.rejected = false;
			packet.claiming = false;
			if (packet.button) {
				packet.button.disabled = true;
				packet.button.textContent = `已领取 $${packet.settled.get(settledKey)}`;
			}
			if (packet.note) {
				packet.note.hidden = false;
				packet.note.textContent = `获得 $${packet.settled.get(settledKey)}`;
			}
			return;
		}

		packet.settled.set(settledKey, amount);
		packet.claimed = true;
		packet.rejected = false;
		packet.claiming = false;
		clearRedPacketTimer(packet);

		changeMoney(amount);
		if (packet.button) {
			packet.button.disabled = true;
			packet.button.textContent = `已领取 $${amount}`;
		}
		if (packet.note) {
			packet.note.hidden = false;
			packet.note.textContent = `获得 $${amount}`;
		}

		const claimant = getNickname(window.Player);
		const remaining = count - index;
		try {
			ServerSend("ChatRoomChat", {
				Type: "Action",
				Content: ACTION_PLACEHOLDER,
				Dictionary: [{
					Tag: ACTION_PLACEHOLDER,
					Text: `${claimant} 领取了 ${packet.senderName} 的红包，获得了$${amount}，红包剩余${remaining}/${count}个。`,
				}],
			});
		} catch (error) {
			console.warn("[FairyPost] red packet action failed", error);
		}
	}

	function handleRedPacketResult(data, sender) {
		if (!sender || !window.ChatRoomData) return;
		const member = Number(sender.MemberNumber) || 0;

		const entry = Array.isArray(data.Dictionary)
			? data.Dictionary.find((item) => item && item.Tag === RED_PACKET_RESULT_CONTENT)
			: null;
		if (!entry || entry.V !== PROTO || !isTransferId(entry.ID)) return;
		if (Number(entry.To) !== Number(window.Player?.MemberNumber)) return;

		const packet = state.incomingRedPackets.get(entry.ID);
		if (!packet || packet.senderMemberNumber !== member) return;

		const index = Number(entry.I);
		const count = Number(entry.N);
		const amount = Number(entry.A);
		if (!Number.isInteger(index) || !Number.isInteger(count) || !Number.isInteger(amount)) return;
		if (index < 1 || index > count || count !== packet.count || amount < 1) return;

		settleRedPacketClaim(packet, index, count, amount);
	}

	function handleRedPacketReject(data, sender) {
		if (!sender) return;
		const member = Number(sender.MemberNumber) || 0;

		const entry = Array.isArray(data.Dictionary)
			? data.Dictionary.find((item) => item && item.Tag === RED_PACKET_REJECT_CONTENT)
			: null;
		if (!entry || entry.V !== PROTO || !isTransferId(entry.ID)) return;
		if (Number(entry.To) !== Number(window.Player?.MemberNumber)) return;

		const packet = state.incomingRedPackets.get(entry.ID);
		if (!packet || packet.senderMemberNumber !== member || packet.claimed || packet.rejected) return;

		packet.rejected = true;
		packet.claiming = false;
		clearRedPacketTimer(packet);
		if (packet.button) {
			packet.button.disabled = true;
			packet.button.textContent = entry.R === "duplicate" ? "不能重复领取" : "已抢完";
		}
		if (packet.note) {
			packet.note.hidden = false;
			packet.note.textContent = entry.R === "duplicate" ? "不能重复领取" : "红包已经抢完";
		}
	}

	function cleanupRedPackets() {
		for (const entry of state.incomingRedPackets.values()) {
			clearRedPacketTimer(entry);
		}
		state.incomingRedPackets.clear();
		state.outgoingRedPackets.clear();
	}

	function createScratchCardRow() {
		const panel = state.scratchCardPanel;
		const rows = panel?.querySelector(`#${SCRATCH_CARD_ROWS_ID}`);
		if (!rows || rows.children.length >= MAX_SCRATCH_CARD_ROWS) return null;

		const row = document.createElement("div");
		row.className = "fairy-post-scratchcard-row";
		row.innerHTML = `
	<span class="fairy-post-scratchcard-label">刮刮卡内容</span>
	<input type="text" class="fairy-post-scratchcard-text" maxlength="${MAX_SCRATCH_CARD_TEXT_LENGTH}" placeholder="文字内容" aria-label="文字内容" autocomplete="off">
	<span class="fairy-post-scratchcard-label">数量</span>
	<input type="number" class="fairy-post-scratchcard-count" min="1" max="${MAX_SCRATCH_CARD_COUNT}" step="1" inputmode="numeric" value="1" placeholder="同签数量" aria-label="同签数量">
	<button type="button" class="fairy-post-scratchcard-remove" data-scratchcard-action="remove" title="删除签种类" aria-label="删除签种类">×</button>`;
		rows.appendChild(row);
		updateScratchCardPanel();
		return row;
	}

	function createScratchCardPanel() {
		if (state.scratchCardPanel) return;
		injectStyle();

		const panel = document.createElement("div");
		panel.id = SCRATCH_CARD_PANEL_ID;
		panel.hidden = true;
		panel.innerHTML = `
<div class="fairy-post-scratchcard-header">
	<span>刮刮卡</span>
	<button type="button" class="fairy-post-scratchcard-close" data-scratchcard-action="close" title="关闭刮刮卡面板">×</button>
</div>
<div id="${SCRATCH_CARD_ROWS_ID}" class="fairy-post-scratchcard-rows"></div>
<button type="button" class="fairy-post-scratchcard-add" data-scratchcard-action="add" title="添加签种类（最多${MAX_SCRATCH_CARD_ROWS}行）" aria-label="添加签种类">＋</button>
<div class="fairy-post-scratchcard-footer">
	<span class="fairy-post-scratchcard-mode-label">发布模式</span>
	<select id="${SCRATCH_CARD_MODE_ID}" class="fairy-post-scratchcard-mode" aria-label="刮刮卡模式">
		<option value="blind">完全盲盒</option>
		<option value="public">公开内容</option>
	</select>
	<button type="button" class="fairy-post-scratchcard-send" id="${SCRATCH_CARD_SEND_ID}" data-scratchcard-action="send">发送</button>
</div>
<div id="${SCRATCH_CARD_STATUS_ID}" class="fairy-post-scratchcard-status" hidden></div>`;

		document.body.appendChild(panel);
		state.scratchCardPanel = panel;

		panel.addEventListener("click", (event) => {
			const target = event.target instanceof Element ? event.target : null;
			const button = target?.closest("[data-scratchcard-action]");
			if (!button) return;
			const action = button.dataset.scratchcardAction;
			if (action === "close") {
				closeScratchCardPanel();
			} else if (action === "add") {
				createScratchCardRow();
			} else if (action === "remove") {
				button.closest(".fairy-post-scratchcard-row")?.remove();
				updateScratchCardPanel();
			} else if (action === "send") {
				void sendScratchCard();
			}
		});
		panel.addEventListener("input", () => updateScratchCardPanel());
		panel.addEventListener("change", () => updateScratchCardPanel());
		createScratchCardRow();
		updateScratchCardPanel();
	}

	function setScratchCardStatus(text) {
		if (!state.scratchCardPanel) return;
		const status = state.scratchCardPanel.querySelector(`#${SCRATCH_CARD_STATUS_ID}`);
		if (!status) return;
		status.textContent = String(text || "");
		status.hidden = !text;
		if (!state.scratchCardPanel.hidden) positionScratchCardPanel();
	}

	function scratchCardFormValue() {
		const panel = state.scratchCardPanel;
		if (!panel) return { entries: [], total: 0, mode: "blind", valid: false };

		const rows = Array.from(panel.querySelectorAll(".fairy-post-scratchcard-row"));
		const entries = [];
		let total = 0;
		let valid = rows.length > 0 && rows.length <= MAX_SCRATCH_CARD_ROWS;

		for (const row of rows) {
			const text = String(row.querySelector(".fairy-post-scratchcard-text")?.value || "").trim();
			const count = Number(row.querySelector(".fairy-post-scratchcard-count")?.value);
			if (!text || text.length > MAX_SCRATCH_CARD_TEXT_LENGTH
				|| !Number.isInteger(count) || count < 1 || count > MAX_SCRATCH_CARD_COUNT) {
				valid = false;
			}
			entries.push({ text, count: Number.isInteger(count) ? count : 0 });
			if (Number.isInteger(count) && count >= 1 && count <= MAX_SCRATCH_CARD_COUNT) {
				total += count;
			}
		}

		const modeValue = panel.querySelector(`#${SCRATCH_CARD_MODE_ID}`)?.value;
		const mode = modeValue === "public" ? "public" : modeValue === "blind" ? "blind" : "";
		if (!mode) valid = false;
		return { entries, total, mode, valid };
	}

	function updateScratchCardPanel() {
		if (!state.scratchCardPanel) return;
		const panel = state.scratchCardPanel;
		const rows = panel.querySelectorAll(".fairy-post-scratchcard-row");
		const add = panel.querySelector(".fairy-post-scratchcard-add");
		const send = panel.querySelector(`#${SCRATCH_CARD_SEND_ID}`);
		if (add) add.disabled = rows.length >= MAX_SCRATCH_CARD_ROWS;
		if (send) send.disabled = state.sending || !scratchCardFormValue().valid;
	}

	function positionScratchCardPanel() {
		const anchor = state.uiMode === "embedded"
			? state.v2Buttons.get("scratchcard")
			: state.scratchCardLauncher;
		if (!state.scratchCardPanel || state.scratchCardPanel.hidden || !anchor) return;

		const rect = anchor.getBoundingClientRect();
		const width = state.scratchCardPanel.offsetWidth || 460;
		const height = state.scratchCardPanel.offsetHeight || 300;
		let left = rect.left;
		left = Math.max(8, Math.min(left, window.innerWidth - width - 8));

		let bottom = window.innerHeight - rect.top + 8;
		const maxBottom = window.innerHeight - height - 8;
		if (Number.isFinite(maxBottom)) bottom = Math.min(bottom, maxBottom);
		bottom = Math.max(8, bottom);

		state.scratchCardPanel.style.left = `${Math.round(left)}px`;
		state.scratchCardPanel.style.top = "auto";
		state.scratchCardPanel.style.bottom = `${Math.round(bottom)}px`;
	}

	function openScratchCardPanel() {
		closePanel();
		closeFilePanel();
		closeVoicePanel();
		closeRedPacketPanel();
		closeGiftUi();
		closeEmojiPanel();
		closeBubbleUi();
		if (!state.scratchCardPanel) createScratchCardPanel();
		if (!state.scratchCardPanel) return;
		if (!state.scratchCardPanel.querySelector(".fairy-post-scratchcard-row")) {
			createScratchCardRow();
		}

		closeMenus();
		setScratchCardStatus("");
		updateScratchCardPanel();
		state.scratchCardPanel.hidden = false;
		state.scratchCardPanel.style.visibility = "hidden";
		state.scratchCardLauncher?.setAttribute("aria-expanded", "true");
		state.v2Buttons.get("scratchcard")?.setAttribute("aria-expanded", "true");

		requestAnimationFrame(() => {
			if (!state.scratchCardPanel || state.scratchCardPanel.hidden) return;
			positionScratchCardPanel();
			state.scratchCardPanel.style.visibility = "";
		});
	}

	function closeScratchCardPanel() {
		if (!state.scratchCardPanel) return;
		state.scratchCardPanel.hidden = true;
		state.scratchCardPanel.style.visibility = "";
		state.scratchCardLauncher?.setAttribute("aria-expanded", "false");
		state.v2Buttons.get("scratchcard")?.setAttribute("aria-expanded", "false");
	}

	function toggleScratchCardPanel() {
		if (state.scratchCardPanel && !state.scratchCardPanel.hidden) {
			closeScratchCardPanel();
		} else {
			openScratchCardPanel();
		}
	}

	function resetScratchCardForm() {
		const panel = state.scratchCardPanel;
		if (!panel) return;
		const rows = panel.querySelector(`#${SCRATCH_CARD_ROWS_ID}`);
		if (rows) rows.replaceChildren();
		const mode = panel.querySelector(`#${SCRATCH_CARD_MODE_ID}`);
		if (mode) mode.value = "blind";
		createScratchCardRow();
		updateScratchCardPanel();
	}

	async function sendScratchCard() {
		if (state.sending) return;
		const { entries, total, mode, valid } = scratchCardFormValue();
		if (!valid) {
			setScratchCardStatus("请填写完整的文字内容和同签数量（1-99）");
			return;
		}
		if (!window.ChatRoomData || typeof ServerSend !== "function") {
			setScratchCardStatus("当前不在聊天室");
			return;
		}

		const id = makeTransferId();
		const senderName = getNickname(window.Player);
		const rows = entries.map(({ text, count }) => ({ text, count }));
		const record = {
			id,
			mode,
			rows,
			total,
			tickets: rows.flatMap((row) => Array(row.count).fill(row.text)),
			drawCount: 0,
			claimed: new Map(),
			createdAt: Date.now(),
			senderName,
		};
		const publicContent = rows
			.map(({ text, count }) => `${count}条“${text}”`)
			.join("，");
		const actionText = mode === "public"
			? `${senderName}发布了一张刮刮卡，其中有${publicContent}`
			: `${senderName}发布了一张刮刮卡，共有${total}条内容`;

		state.sending = true;
		updateScratchCardPanel();
		setScratchCardStatus("正在发送...");

		try {
			ServerSend("ChatRoomChat", {
				Type: "Action",
				Content: ACTION_PLACEHOLDER,
				Dictionary: [{
					Tag: ACTION_PLACEHOLDER,
					Text: actionText,
				}],
			});

			state.outgoingScratchCards.set(id, record);
			ServerSend("ChatRoomChat", {
				Type: "Hidden",
				Content: SCRATCH_CARD_CONTENT,
				Dictionary: [{
					Tag: SCRATCH_CARD_CONTENT,
					V: PROTO,
					MV: MOD_VERSION,
					ID: id,
					N: total,
					M: mode,
				}],
			});

			const selfMember = Number(window.Player?.MemberNumber) || 0;
			const ownPacket = {
				id,
				total,
				mode,
				sender: window.Player,
				senderMemberNumber: selfMember,
				senderName,
				claimed: false,
				requesting: false,
				finished: false,
				timer: null,
			};
			state.incomingScratchCards.set(id, ownPacket);
			createScratchCardCard(ownPacket);

			resetScratchCardForm();
			closeScratchCardPanel();
		} catch (error) {
			console.error("[FairyPost] scratch card send failed", error);
			state.outgoingScratchCards.delete(id);
			setScratchCardStatus("刮刮卡发送失败");
		} finally {
			state.sending = false;
			updateScratchCardPanel();
			updateFilePanelState();
			if (state.redPacketPanel && !state.redPacketPanel.hidden) updateRedPacketPanel();
		}
	}

	function cleanupScratchCardPanel() {
		state.scratchCardPanel?.remove();
		state.scratchCardPanel = null;
	}

	function createScratchCardCard(entry) {
		const card = document.createElement("div");
		card.className = "ChatMessage ChatMessageAction";
		card.dataset.time = getChatTime();
		card.dataset.sender = String(entry.senderMemberNumber);
		card.dataset.fairyPost = "scratchcard";
		card.style.maxWidth = "100%";
		card.style.padding = "4px 0";
		card.style.setProperty("--label-color", entry.sender?.LabelColor || "#888888");

		const row = document.createElement("div");
		row.className = "fairy-post-scratchcard-card-row";

		const icon = document.createElement("div");
		icon.className = "fairy-post-scratchcard-icon";
		icon.textContent = "🎫";

		const info = document.createElement("div");
		info.className = "fairy-post-scratchcard-info";

		const title = document.createElement("div");
		title.className = "fairy-post-scratchcard-title";
		title.textContent = "刮刮卡";

		const meta = document.createElement("div");
		meta.className = "fairy-post-scratchcard-meta";
		meta.textContent = `${entry.mode === "public" ? "公开内容" : "完全盲盒"} · 共${entry.total}条`;

		const button = document.createElement("button");
		button.type = "button";
		button.className = "fairy-post-scratchcard-button";
		button.textContent = "刮开";

		const note = document.createElement("div");
		note.className = "fairy-post-scratchcard-note";
		note.hidden = true;

		info.append(title, meta);
		row.append(icon, info, button);
		card.append(row, note);

		try {
			appendChatCard(card);
		} catch (error) {
			console.warn("[FairyPost] append scratch card failed", error);
			document.getElementById("TextAreaChatLog")?.appendChild(card);
		}

		entry.card = card;
		entry.button = button;
		entry.note = note;
		entry.claimed = Boolean(entry.claimed);
		entry.finished = Boolean(entry.finished);
		entry.requesting = Boolean(entry.requesting);

		button.addEventListener("click", (event) => {
			event.preventDefault();
			event.stopPropagation();
			drawScratchCard(entry);
		});
	}

	function clearScratchCardTimer(packet) {
		if (packet?.timer) {
			clearTimeout(packet.timer);
			packet.timer = null;
		}
	}

	function sendScratchCardRequest(packet) {
		ServerSend("ChatRoomChat", {
			Type: "Hidden",
			Content: SCRATCH_CARD_REQUEST_CONTENT,
			Target: packet.senderMemberNumber,
			Dictionary: [{
				Tag: SCRATCH_CARD_REQUEST_CONTENT,
				V: PROTO,
				MV: MOD_VERSION,
				ID: packet.id,
				To: packet.senderMemberNumber,
			}],
		});
	}

	function scheduleScratchCardRetry(packet, attempt) {
		const delays = [500, 1000, 2000, 4000];
		const delay = delays[attempt];
		if (!Number.isFinite(delay)) {
			packet.timer = setTimeout(() => {
				if (!packet.requesting || packet.claimed || packet.finished) return;
				packet.requesting = false;
				if (packet.button) {
					packet.button.disabled = false;
					packet.button.textContent = "刮开";
				}
				if (packet.note) {
					packet.note.hidden = false;
					packet.note.textContent = "请求超时，请重试";
				}
			}, 4000);
			return;
		}

		packet.timer = setTimeout(() => {
			if (!packet.requesting || packet.claimed || packet.finished) return;
			try {
				sendScratchCardRequest(packet);
			} catch (error) {
				console.warn("[FairyPost] scratch card retry failed", error);
			}
			scheduleScratchCardRetry(packet, attempt + 1);
		}, delay);
	}

	function drawScratchCard(packet) {
		if (!packet || packet.finished || packet.claimed || packet.requesting) return;
		if (!window.ChatRoomData || typeof ServerSend !== "function") return;

		if (packet.senderMemberNumber === Number(window.Player?.MemberNumber)) {
			const outgoing = state.outgoingScratchCards.get(packet.id);
			if (!outgoing) {
				packet.finished = true;
				if (packet.button) {
					packet.button.disabled = true;
					packet.button.textContent = "已过期";
				}
				if (packet.note) {
					packet.note.hidden = false;
					packet.note.textContent = "刮刮卡记录已失效";
				}
				return;
			}
			const result = assignScratchCardDraw(outgoing, Number(window.Player?.MemberNumber));
			if (!result) {
				packet.finished = true;
				if (packet.button) {
					packet.button.disabled = true;
					packet.button.textContent = "已刮完";
				}
				if (packet.note) {
					packet.note.hidden = false;
					packet.note.textContent = "刮刮卡已经刮完";
				}
				return;
			}
			settleScratchCardDraw(packet, result);
			return;
		}

		packet.requesting = true;
		if (packet.button) {
			packet.button.disabled = true;
			packet.button.textContent = "请求中...";
		}
		if (packet.note) {
			packet.note.hidden = true;
			packet.note.textContent = "";
		}

		try {
			sendScratchCardRequest(packet);
		} catch (error) {
			console.warn("[FairyPost] scratch card request failed, retrying", error);
			if (packet.note) {
				packet.note.hidden = false;
				packet.note.textContent = "请求发送失败，正在重试";
			}
		}
		scheduleScratchCardRetry(packet, 0);
	}

	function handleScratchCardEnvelope(data, sender) {
		if (!sender || !window.ChatRoomData) return;
		const member = Number(sender.MemberNumber) || 0;
		if (!member || member === Number(window.Player?.MemberNumber)) return;

		const entry = Array.isArray(data.Dictionary)
			? data.Dictionary.find((item) => item && item.Tag === SCRATCH_CARD_CONTENT)
			: null;
		if (!entry || entry.V !== PROTO || !isTransferId(entry.ID)) return;

		const total = Number(entry.N);
		if (!Number.isInteger(total) || total < 1 || total > MAX_SCRATCH_CARD_ROWS * MAX_SCRATCH_CARD_COUNT) return;
		const mode = entry.M === "public" ? "public" : "blind";

		if (state.incomingScratchCards.has(entry.ID)) return;
		const packet = {
			id: entry.ID,
			total,
			mode,
			sender,
			senderMemberNumber: member,
			senderName: getNickname(sender),
			claimed: false,
			requesting: false,
			finished: false,
			timer: null,
		};
		state.incomingScratchCards.set(packet.id, packet);
		createScratchCardCard(packet);
	}

	function assignScratchCardDraw(packet, memberNumber) {
		const member = Number(memberNumber) || 0;
		if (!packet || !member) return null;
		if (!(packet.claimed instanceof Map)) packet.claimed = new Map();
		const previous = packet.claimed.get(member);
		if (previous) return previous;
		if (!Array.isArray(packet.tickets) || packet.tickets.length === 0) return null;

		const index = packet.drawCount + 1;
		const ticketIndex = Math.floor(Math.random() * packet.tickets.length);
		const content = packet.tickets.splice(ticketIndex, 1)[0];
		const result = { index, total: packet.total, content };
		packet.drawCount = index;
		packet.claimed.set(member, result);
		return result;
	}

	function sendScratchCardResult(member, id, result) {
		try {
			ServerSend("ChatRoomChat", {
				Type: "Hidden",
				Content: SCRATCH_CARD_RESULT_CONTENT,
				Target: member,
				Dictionary: [{
					Tag: SCRATCH_CARD_RESULT_CONTENT,
					V: PROTO,
					MV: MOD_VERSION,
					ID: id,
					To: member,
					I: result.index,
					N: result.total,
					C: result.content,
				}],
			});
		} catch (error) {
			console.warn("[FairyPost] scratch card result failed", error);
		}
	}

	function sendScratchCardReject(member, id, reason) {
		try {
			ServerSend("ChatRoomChat", {
				Type: "Hidden",
				Content: SCRATCH_CARD_REJECT_CONTENT,
				Target: member,
				Dictionary: [{
					Tag: SCRATCH_CARD_REJECT_CONTENT,
					V: PROTO,
					MV: MOD_VERSION,
					ID: id,
					To: member,
					R: reason,
				}],
			});
		} catch (error) {
			console.warn("[FairyPost] scratch card reject failed", error);
		}
	}

	function handleScratchCardRequest(data, sender) {
		if (!sender) return;
		const member = Number(sender.MemberNumber) || 0;
		if (!member || member === Number(window.Player?.MemberNumber)) return;

		const entry = Array.isArray(data.Dictionary)
			? data.Dictionary.find((item) => item && item.Tag === SCRATCH_CARD_REQUEST_CONTENT)
			: null;
		if (!entry || entry.V !== PROTO || !isTransferId(entry.ID)) return;
		if (Number(entry.To) !== Number(window.Player?.MemberNumber)) return;

		const packet = state.outgoingScratchCards.get(entry.ID);
		if (!packet) return;

		const result = assignScratchCardDraw(packet, member);
		if (!result) {
			sendScratchCardReject(member, entry.ID, "finished");
			return;
		}
		sendScratchCardResult(member, entry.ID, result);

		// One redundant copy improves delivery on a lossy Hidden channel;
		// the receiver deduplicates by packet ID + result index.
		setTimeout(() => {
			if (state.outgoingScratchCards.get(entry.ID) === packet) {
				sendScratchCardResult(member, entry.ID, result);
			}
		}, 300);
	}

	function settleScratchCardDraw(packet, result) {
		if (!packet || !result) return;
		if (packet.claimed) return;

		clearScratchCardTimer(packet);
		packet.claimed = true;
		packet.requesting = false;
		const remaining = Math.max(0, packet.total - result.index);
		if (packet.note) {
			packet.note.hidden = false;
			packet.note.textContent = `发现：“${result.content}”`;
		}
		if (packet.button) {
			packet.button.disabled = true;
			packet.button.textContent = "已刮开";
		}

		const claimant = getNickname(window.Player);
		try {
			ServerSend("ChatRoomChat", {
				Type: "Action",
				Content: ACTION_PLACEHOLDER,
				Dictionary: [{
					Tag: ACTION_PLACEHOLDER,
					Text: `${claimant} 刮开了 ${packet.senderName} 的刮刮卡，发现上面写着“${result.content}”；刮刮卡剩余${remaining}/${packet.total}条`,
				}],
			});
		} catch (error) {
			console.warn("[FairyPost] scratch card action failed", error);
		}
	}

	function handleScratchCardResult(data, sender) {
		if (!sender || !window.ChatRoomData) return;
		const member = Number(sender.MemberNumber) || 0;

		const entry = Array.isArray(data.Dictionary)
			? data.Dictionary.find((item) => item && item.Tag === SCRATCH_CARD_RESULT_CONTENT)
			: null;
		if (!entry || entry.V !== PROTO || !isTransferId(entry.ID)) return;
		if (Number(entry.To) !== Number(window.Player?.MemberNumber)) return;

		const packet = state.incomingScratchCards.get(entry.ID);
		if (!packet || packet.senderMemberNumber !== member) return;
		if (packet.claimed || packet.finished) return;

		const index = Number(entry.I);
		const total = Number(entry.N);
		const content = String(entry.C || "");
		if (!Number.isInteger(index) || !Number.isInteger(total)) return;
		if (index < 1 || index > total || total !== packet.total) return;
		if (!content || content.length > MAX_SCRATCH_CARD_TEXT_LENGTH) return;

		settleScratchCardDraw(packet, { index, total, content });
	}

	function handleScratchCardReject(data, sender) {
		if (!sender) return;
		const member = Number(sender.MemberNumber) || 0;

		const entry = Array.isArray(data.Dictionary)
			? data.Dictionary.find((item) => item && item.Tag === SCRATCH_CARD_REJECT_CONTENT)
			: null;
		if (!entry || entry.V !== PROTO || !isTransferId(entry.ID)) return;
		if (Number(entry.To) !== Number(window.Player?.MemberNumber)) return;

		const packet = state.incomingScratchCards.get(entry.ID);
		if (!packet || packet.senderMemberNumber !== member) return;
		if (packet.claimed || packet.finished) return;

		clearScratchCardTimer(packet);
		packet.requesting = false;
		packet.finished = true;
		if (packet.button) {
			packet.button.disabled = true;
			packet.button.textContent = "已刮完";
		}
		if (packet.note) {
			packet.note.hidden = false;
			packet.note.textContent = "刮刮卡已经刮完";
		}
	}

	function cleanupScratchCards() {
		for (const entry of state.incomingScratchCards.values()) {
			clearScratchCardTimer(entry);
		}
		state.incomingScratchCards.clear();
		state.outgoingScratchCards.clear();
	}

	function createCacheModal() {
		if (state.cacheModal) return;

		const modal = document.createElement("div");
		modal.id = CACHE_MODAL_ID;
		modal.hidden = true;
		modal.innerHTML = `
<div class="fairy-post-cache-box">
	<div class="fairy-post-cache-title">清除缓存</div>
	<div class="fairy-post-cache-message">是否清除所有超过2分钟前的涂鸦、语音、文件和收到的礼物，并清理其他角色的气泡图片缓存？</div>
	<div class="fairy-post-cache-actions">
		<button type="button" data-cache-action="cancel">取消</button>
		<button type="button" data-cache-action="confirm">确定</button>
	</div>
</div>`;

		modal.addEventListener("click", (event) => {
			const target = event.target instanceof Element ? event.target : null;
			const button = target?.closest("[data-cache-action]");
			if (button) {
				if (button.dataset.cacheAction === "confirm") {
					confirmClearCache();
				} else {
					closeCacheModal();
				}
				return;
			}

			if (target === modal) closeCacheModal();
		});

		document.body.appendChild(modal);
		state.cacheModal = modal;
	}

	function openCacheModal() {
		createCacheModal();
		if (!state.cacheModal) return;

		closeMenus();
		state.cacheModal.hidden = false;
		state.cacheLauncher?.setAttribute("aria-expanded", "true");

		requestAnimationFrame(() => {
			const cancel = state.cacheModal?.querySelector('[data-cache-action="cancel"]');
			cancel?.focus();
		});
	}

	function closeOtherPanelsForGift() {
		closePanel();
		closeFilePanel();
		closeVoicePanel();
		closeRedPacketPanel();
		closeScratchCardPanel();
		closeEmojiPanel();
		closeBubbleUi();
	}

	function closeOtherPanelsForBubble() {
		closePanel();
		closeFilePanel();
		closeVoicePanel();
		closeRedPacketPanel();
		closeScratchCardPanel();
		closeGiftUi();
		closeEmojiPanel();
	}

	function closeCacheModal() {
		if (!state.cacheModal) return;
		state.cacheModal.hidden = true;
		state.cacheLauncher?.setAttribute("aria-expanded", "false");
	}

	function confirmClearCache() {
		closeCacheModal();
		clearOldMedia(2 * 60 * 1000);
		purgeOldGifts();
		cleanupBubbleImageCache();
	}

	function createPanel() {
		if (state.panel) return;
		injectStyle();

		const panel = document.createElement("div");
		panel.id = PANEL_ID;
		panel.hidden = true;
		panel.innerHTML = `
<div id="${BOARD_ID}">
	<canvas id="${CANVAS_ID}" width="${state.boardW}" height="${state.boardH}"></canvas>
	<canvas id="${STAGE_ID}" width="${state.boardW}" height="${state.boardH}" hidden></canvas>
	<div id="${RESIZE_HANDLE_ID}" title="拖拽调整画布大小（最大 600×360）"></div>
	<div id="${TEXT_OVERLAY_ID}" hidden>
		<div id="${TEXT_DRAG_ID}" title="拖动文本框">拖动</div>
		<div id="${TEXT_CONTENT_ID}" contenteditable="true" spellcheck="false" data-placeholder="输入文字"></div>
		<div id="${TEXT_ROTATE_ID}" title="拖动旋转文字" hidden>↻</div>
	</div>
</div>
<div id="${PLACEMENT_BAR_ID}" hidden>
	<button type="button" data-place-action="cancel" title="取消图片放置">取消</button>
	<button type="button" data-place-action="back" title="返回裁剪" hidden>上一步</button>
	<span id="fairy-post-placement-step">1/2 裁剪</span>
	<button type="button" data-place-action="confirm" title="确认">下一步</button>
</div>
<div id="${TOOLBAR_ID}">
	<button type="button" data-action="close" title="关闭画板">×</button>
	<button type="button" data-action="image" data-menu="image" aria-expanded="false" title="插入图片">
		<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
			<rect x="3" y="4" width="14" height="14" rx="2" fill="none" stroke="currentColor" stroke-width="1.7"/>
			<circle cx="7.5" cy="8.5" r="1.3" fill="currentColor"/>
			<path d="m4 16 4-4 3 3 2-2 4 4" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/>
			<path d="M18 15v6M15 18h6" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/>
		</svg>
	</button>
	<button type="button" data-menu="tool" aria-expanded="false" title="选择工具">画笔</button>
	<button type="button" data-menu="size" aria-expanded="false" title="线条粗细">3px</button>
	<button type="button" data-menu="color" aria-expanded="false" title="颜色"><span class="fairy-post-swatch"></span>颜色</button>
	<div id="${SIZE_METER_ID}" title="当前画布 PNG Base64 大小" role="progressbar" aria-valuemin="0" aria-valuemax="${MAX_B64_CHARS}" aria-valuenow="0">
		<div id="${SIZE_TRACK_ID}"><div id="${SIZE_FILL_ID}"></div></div>
		<div id="${SIZE_TEXT_ID}">0.0KB/${(MAX_B64_CHARS / 1024).toFixed(1)}KB</div>
	</div>
	<button type="button" id="${UNDO_ID}" data-action="undo" disabled title="撤销上一步">撤销 0/3</button>
	<button type="button" data-action="clear" title="清空画板">清空</button>
	<button type="button" id="${SEND_ID}" data-action="send" disabled title="发送涂鸦">发送</button>

	<div class="fairy-post-menu" data-menu-panel="tool" hidden>
		${TOOL_DEFS.map((tool) => `<button type="button" data-tool="${tool.id}">${tool.name}</button>`).join("")}
	</div>
	<div class="fairy-post-menu" data-menu-panel="size" hidden>
		${BRUSH_SIZES.map((size) => `<button type="button" data-size="${size}"><span class="fairy-post-size-line" style="height:${size}px"></span>${size}px</button>`).join("")}
	</div>
	<div class="fairy-post-menu" data-menu-panel="color" hidden>
		${BRUSH_COLORS.map((color) => `<button type="button" class="fairy-post-color-option" data-color="${color.value}" style="--swatch:${color.value}" title="${color.name}" aria-label="${color.name}"></button>`).join("")}
	</div>
	<div class="fairy-post-menu" data-menu-panel="image" hidden>
		<button type="button" class="fairy-post-export-option" data-image-source="export">导出当前画板</button>
		<button type="button" data-image-source="file">导入本地文件</button>
		<button type="button" data-image-source="clipboard">导入剪贴板</button>
		<button type="button" data-image-source="url">导入外部链接</button>
		<div class="fairy-post-image-url" data-image-url-box hidden>
			<input id="${IMAGE_URL_ID}" type="url" inputmode="url" spellcheck="false" placeholder="https://example.com/image.png">
			<button type="button" id="${IMAGE_URL_LOAD_ID}" data-image-url-load>插入</button>
		</div>
	</div>
</div>
<div id="${STATUS_ID}" hidden><span></span></div>
<input id="${IMAGE_INPUT_ID}" type="file" accept="${IMAGE_FILE_ACCEPT}" tabindex="-1">`;

		document.body.appendChild(panel);
		state.panel = panel;

		const canvas = panel.querySelector(`#${CANVAS_ID}`);
		const ctx = canvas?.getContext("2d");
		if (!canvas || !ctx) {
			console.error("[FairyPost] cannot create canvas context");
			panel.remove();
			state.panel = null;
			return;
		}

		const stage = panel.querySelector(`#${STAGE_ID}`);
		const stageCtx = stage?.getContext("2d");
		if (!stage || !stageCtx) {
			console.error("[FairyPost] cannot create stage canvas context");
			panel.remove();
			state.panel = null;
			return;
		}

		state.canvas = canvas;
		state.ctx = ctx;
		state.stage = stage;
		state.stageCtx = stageCtx;
		state.sendBtn = panel.querySelector(`#${SEND_ID}`);
		state.undoBtn = panel.querySelector(`#${UNDO_ID}`);
		state.imageInput = panel.querySelector(`#${IMAGE_INPUT_ID}`);
		updateUndoButton();

		const board = panel.querySelector(`#${BOARD_ID}`);
		if (board) {
			board.style.width = `${state.boardW}px`;
			board.style.aspectRatio = `${state.boardW} / ${state.boardH}`;
		}

		const resizeHandle = panel.querySelector(`#${RESIZE_HANDLE_ID}`);
		if (resizeHandle) {
			resizeHandle.addEventListener("pointerdown", beginResize);
			resizeHandle.addEventListener("pointermove", onResizeMove);
			resizeHandle.addEventListener("pointerup", endResize);
			resizeHandle.addEventListener("pointercancel", endResize);
		}
		updateResizeHandleTitle();

		if (state.imageInput) {
			state.imageInput.addEventListener("change", () => {
				const file = state.imageInput?.files?.[0];
				if (state.imageInput) state.imageInput.value = "";
				if (file) void startImagePlacement(file);
			});
		}

		const imageUrlInput = panel.querySelector(`#${IMAGE_URL_ID}`);
		if (imageUrlInput) {
			imageUrlInput.addEventListener("keydown", (event) => {
				if (event.key !== "Enter") return;
				event.preventDefault();
				event.stopPropagation();
				void importImageFromUrl();
			});
		}

		panel.addEventListener("click", (event) => {
			if (state.imageLoading) return;
			const target = event.target instanceof Element ? event.target : null;
			if (!target) return;

			const placeButton = target.closest("button[data-place-action]");
			if (placeButton && !placeButton.hidden) {
				handlePlacementAction(placeButton.dataset.placeAction);
				return;
			}

			const menuButton = target.closest("button[data-menu]");
			if (menuButton) {
				toggleMenu(menuButton.dataset.menu);
				return;
			}

			const urlLoad = target.closest("[data-image-url-load]");
			if (urlLoad && urlLoad.closest(".fairy-post-menu")) {
				void importImageFromUrl();
				return;
			}

			const imageSource = target.closest("[data-image-source]");
			if (imageSource && imageSource.closest(".fairy-post-menu")) {
				const source = imageSource.dataset.imageSource;
				if (source === "url") {
					const box = imageSource.closest(".fairy-post-menu")?.querySelector("[data-image-url-box]");
					if (box) {
						box.hidden = false;
						box.querySelector("input")?.focus();
					}
					return;
				}

				closeMenus();
				if (source === "export") {
					void exportDoodleBoard();
				} else if (source === "clipboard") {
					void importClipboardImage();
				} else if (source === "file") {
					openImagePicker();
				}
				return;
			}

			const option = target.closest("[data-size], [data-text-size], [data-color], [data-tool]");
			if (option && option.closest(".fairy-post-menu")) {
				if (option.dataset.size != null) {
					const size = Number(option.dataset.size);
					if (BRUSH_SIZES.includes(size)) state.size = size;
					updateSizeButton();
				} else if (option.dataset.textSize != null) {
					const size = Number(option.dataset.textSize);
					if (TEXT_SIZES.includes(size)) state.textSize = size;
					updateSizeButton();
				} else if (option.dataset.color != null) {
					const color = option.dataset.color;
					if (BRUSH_COLORS.some((item) => item.value === color)) state.color = color;
					updateColorButton();
				} else if (option.dataset.tool != null) {
					const tool = option.dataset.tool;
					if (TOOL_DEFS.some((item) => item.id === tool)) state.tool = tool;
					updateToolButton();
					updateSizeButton();
				}
				updateMenuSelections();
				closeMenus();
				return;
			}

			const button = target.closest("button[data-action]");
			if (!button) return;

			switch (button.dataset.action) {
				case "close":
					closePanel();
					break;
				case "undo":
					undoCanvas();
					break;
				case "clear":
					resetCanvas();
					break;
				case "image":
					openImagePicker();
					break;
				case "send":
					void sendDoodle();
					break;
			}
		});

		canvas.addEventListener("pointerdown", onPointerDown);
		canvas.addEventListener("pointermove", onPointerMove);
		canvas.addEventListener("pointerup", onPointerUp);
		canvas.addEventListener("pointercancel", onPointerUp);
		canvas.addEventListener("contextmenu", (event) => event.preventDefault());

		stage.addEventListener("pointerdown", onStagePointerDown);
		stage.addEventListener("pointermove", onStagePointerMove);
		stage.addEventListener("pointerup", onStagePointerUp);
		stage.addEventListener("pointercancel", onStagePointerUp);
		stage.addEventListener("contextmenu", (event) => event.preventDefault());

		const textOverlay = panel.querySelector(`#${TEXT_OVERLAY_ID}`);
		const textContent = panel.querySelector(`#${TEXT_CONTENT_ID}`);
		const textDrag = panel.querySelector(`#${TEXT_DRAG_ID}`);
		if (textContent) {
			textContent.addEventListener("input", onTextInput);
			textContent.addEventListener("paste", onTextPaste);
		}
		if (textDrag) {
			textDrag.addEventListener("pointerdown", beginTextDrag);
			textDrag.addEventListener("pointermove", onTextDragMove);
			textDrag.addEventListener("pointerup", endTextDrag);
			textDrag.addEventListener("pointercancel", endTextDrag);
		}
		if (textOverlay) {
			textOverlay.addEventListener("pointerdown", beginTextRotate);
			textOverlay.addEventListener("pointermove", onTextRotateMove);
			textOverlay.addEventListener("pointerup", endTextRotate);
			textOverlay.addEventListener("pointercancel", endTextRotate);
		}

		updateToolButton();
		updateSizeButton();
		updateColorButton();
		updateMenuSelections();
		resetCanvas();
		updateSizeMeter();
	}

	function applyBoardSize(width, height, backing, baseHeight) {
		const w = clamp(Math.round(width), MIN_BOARD_W, MAX_BOARD_W);
		const h = clamp(Math.round(height), MIN_BOARD_H, MAX_BOARD_H);
		if (w === state.boardW && h === state.boardH) return false;

		state.boardW = w;
		state.boardH = h;
		state.snapshot = null;

		const canvas = state.canvas;
		const ctx = state.ctx;
		if (canvas && ctx) {
			canvas.width = w;
			canvas.height = h;

			ctx.setTransform(1, 0, 0, 1, 0, 0);
			ctx.globalAlpha = 1;
			ctx.globalCompositeOperation = "source-over";
			ctx.fillStyle = "#ffffff";
			ctx.fillRect(0, 0, w, h);

			if (backing) {
				// 左下角锚定：高度变化保留底部内容，宽度变化保留左侧内容。
				ctx.drawImage(backing, 0, h - baseHeight);
			}

			ctx.strokeStyle = state.color;
			ctx.fillStyle = state.color;
			ctx.lineWidth = state.size;
			ctx.lineCap = "round";
			ctx.lineJoin = "round";
		}

		if (state.stage) {
			state.stage.width = w;
			state.stage.height = h;
			state.stageCtx?.clearRect(0, 0, w, h);
		}

		const board = state.panel?.querySelector(`#${BOARD_ID}`);
		if (board) {
			board.style.width = `${w}px`;
			board.style.aspectRatio = `${w} / ${h}`;
		}

		updateResizeHandleTitle();
		positionPanel();
		return true;
	}

	function updateResizeHandleTitle() {
		const handle = state.panel?.querySelector(`#${RESIZE_HANDLE_ID}`);
		if (handle) {
			handle.title = `拖拽调整画布大小（当前 ${state.boardW}×${state.boardH}，最大 600×360）`;
		}
	}

	function beginResize(event) {
		if (state.imageLoading || state.placement || state.textPlacement || state.sending || state.drawing) return;
		if (!state.canvas || !state.panel) return;
		if (event.pointerType === "mouse" && event.button !== 0) return;

		event.preventDefault();
		event.stopPropagation();

		clearStatus();
		closeMenus();
		pushHistory();

		const board = state.panel.querySelector(`#${BOARD_ID}`);
		const rect = board?.getBoundingClientRect();
		if (!rect || !rect.width || !rect.height) return;

		const backing = document.createElement("canvas");
		backing.width = state.boardW;
		backing.height = state.boardH;
		const backingCtx = backing.getContext("2d");
		if (!backingCtx) return;
		backingCtx.drawImage(state.canvas, 0, 0);

		state.resizing = {
			startX: event.clientX,
			startY: event.clientY,
			startW: state.boardW,
			startH: state.boardH,
			scaleX: state.boardW / rect.width,
			scaleY: state.boardH / rect.height,
			backing,
			changed: false,
		};

		state.panel.classList.add("fairy-post-resizing");

		try {
			event.currentTarget.setPointerCapture(event.pointerId);
		} catch {
			/* ignore */
		}
	}

	function onResizeMove(event) {
		const resizing = state.resizing;
		if (!resizing) return;

		event.preventDefault();
		event.stopPropagation();

		const dx = (event.clientX - resizing.startX) * resizing.scaleX;
		const dy = (resizing.startY - event.clientY) * resizing.scaleY;
		const width = clamp(resizing.startW + dx, MIN_BOARD_W, MAX_BOARD_W);
		const height = clamp(resizing.startH + dy, MIN_BOARD_H, MAX_BOARD_H);

		if (applyBoardSize(width, height, resizing.backing, resizing.startH)) {
			resizing.changed = true;
		}
	}

	function endResize(event) {
		const resizing = state.resizing;
		if (!resizing) return;

		event.preventDefault();
		event.stopPropagation();

		try {
			event.currentTarget.releasePointerCapture(event.pointerId);
		} catch {
			/* ignore */
		}

		state.resizing = null;
		state.panel?.classList.remove("fairy-post-resizing");

		if (resizing.changed) {
			setDirty(true);
			scheduleSizeMeterUpdate();
		}

		positionPanel();
	}

	function getGameFontFamily() {
		try {
			const family = getComputedStyle(document.body).fontFamily;
			if (family) return family;
		} catch {
			/* ignore */
		}
		return "Arial, Helvetica, sans-serif";
	}

	function getTextOverlayParts() {
		return {
			overlay: state.panel?.querySelector(`#${TEXT_OVERLAY_ID}`) ?? null,
			content: state.panel?.querySelector(`#${TEXT_CONTENT_ID}`) ?? null,
			drag: state.panel?.querySelector(`#${TEXT_DRAG_ID}`) ?? null,
			rotate: state.panel?.querySelector(`#${TEXT_ROTATE_ID}`) ?? null,
		};
	}

	function getTextScale() {
		const board = state.panel?.querySelector(`#${BOARD_ID}`);
		const rect = board?.getBoundingClientRect();
		return rect && rect.width ? rect.width / state.boardW : 1;
	}

	function startTextPlacement(point) {
		if (state.textPlacement || state.placement || state.imageLoading || state.sending || state.resizing) return;

		const { overlay, content, drag, rotate } = getTextOverlayParts();
		if (!overlay || !content || !drag || !rotate) return;

		closeMenus();
		clearStatus();

		const fontSize = TEXT_SIZES.includes(state.textSize) ? state.textSize : DEFAULT_TEXT_SIZE;
		state.textPlacement = {
			stage: 1,
			x: point.x,
			y: point.y,
			boxW: 64,
			boxH: Math.round(fontSize * 1.25) + TEXT_PAD * 2,
			fontSize,
			color: state.color,
			fontFamily: getGameFontFamily(),
			rotation: 0,
			lines: [""],
			lineHeight: Math.round(fontSize * 1.25),
			drag: null,
			rotate: null,
			stageChangedAt: 0,
		};

		overlay.hidden = false;
		overlay.classList.remove("stage2", "rotating");
		content.textContent = "";
		content.contentEditable = "true";
		drag.hidden = false;
		rotate.hidden = false;

		measureTextPlacement(state.textPlacement);
		updateTextOverlayGeometry(state.textPlacement);
		showTextUI();

		requestAnimationFrame(() => {
			if (!state.textPlacement) return;
			try {
				content.focus({ preventScroll: true });
			} catch {
				content.focus();
			}
		});
	}

	function measureTextPlacement(placement) {
		const { content } = getTextOverlayParts();
		if (!content || !placement) return;

		let raw = String(content.innerText || "").replace(/\r/g, "").replace(/\u00a0/g, " ");
		raw = raw.replace(/\n+$/, "");
		const lines = raw.length ? raw.split("\n") : [""];

		let measure;
		try {
			measure = document.createElement("canvas").getContext("2d");
		} catch {
			measure = null;
		}

		let maxWidth = 0;
		if (measure) {
			measure.font = `${placement.fontSize}px ${placement.fontFamily}`;
			for (const line of lines) {
				maxWidth = Math.max(maxWidth, measure.measureText(line).width);
			}
		}

		const lineHeight = Math.max(1, Math.round(placement.fontSize * 1.25));
		const boxW = Math.min(
			state.boardW,
			Math.max(64, Math.ceil(maxWidth) + TEXT_PAD * 2)
		);
		const boxH = Math.min(
			state.boardH,
			Math.max(lineHeight + TEXT_PAD * 2, lines.length * lineHeight + TEXT_PAD * 2)
		);

		placement.lines = lines;
		placement.lineHeight = lineHeight;
		placement.boxW = boxW;
		placement.boxH = boxH;
		placement.x = clamp(placement.x, 0, Math.max(0, state.boardW - boxW));
		placement.y = clamp(placement.y, 0, Math.max(0, state.boardH - boxH));

		updateTextOverlayGeometry(placement);
	}

	function updateTextOverlayGeometry(placement) {
		if (!placement) return;

		const { overlay, content, drag, rotate } = getTextOverlayParts();
		if (!overlay || !content || !drag || !rotate) return;

		const scale = getTextScale();

		overlay.style.left = `${placement.x * scale}px`;
		overlay.style.top = `${placement.y * scale}px`;
		overlay.style.width = `${placement.boxW * scale}px`;
		overlay.style.height = `${placement.boxH * scale}px`;
		overlay.style.transform = `rotate(${placement.rotation}deg)`;
		overlay.classList.remove("stage2");

		content.style.fontFamily = placement.fontFamily;
		content.style.fontSize = `${placement.fontSize * scale}px`;
		content.style.lineHeight = `${placement.lineHeight * scale}px`;
		content.style.padding = `${TEXT_PAD * scale}px`;
		content.style.color = placement.color;
		content.style.caretColor = placement.color;

		const editable = placement.stage === 1 ? "true" : "false";
		if (content.contentEditable !== editable) content.contentEditable = editable;

		drag.hidden = false;
		rotate.hidden = false;
	}

	function onTextInput(event) {
		event.stopPropagation();
		if (!state.textPlacement || state.textPlacement.stage !== 1) return;
		clearStatus();
		measureTextPlacement(state.textPlacement);
	}

	function onTextPaste(event) {
		if (!state.textPlacement || state.textPlacement.stage !== 1) return;
		event.preventDefault();
		const text = event.clipboardData?.getData("text/plain") || "";
		if (!text) return;

		try {
			if (!document.execCommand("insertText", false, text)) {
				const selection = window.getSelection();
				if (selection && selection.rangeCount) {
					selection.deleteFromDocument();
					const range = selection.getRangeAt(0);
					range.insertNode(document.createTextNode(text));
					range.collapse(false);
					selection.removeAllRanges();
					selection.addRange(range);
				}
			}
		} catch {
			/* ignore */
		}
		measureTextPlacement(state.textPlacement);
	}

	function beginTextDrag(event) {
		const placement = state.textPlacement;
		if (!placement) return;
		if (event.pointerType === "mouse" && event.button !== 0) return;

		event.preventDefault();
		event.stopPropagation();

		const { content } = getTextOverlayParts();
		content?.blur();

		placement.drag = {
			startClientX: event.clientX,
			startClientY: event.clientY,
			startX: placement.x,
			startY: placement.y,
			scale: getTextScale(),
		};

		try {
			event.currentTarget.setPointerCapture(event.pointerId);
		} catch {
			/* ignore */
		}
	}

	function onTextDragMove(event) {
		const placement = state.textPlacement;
		const drag = placement?.drag;
		if (!placement || !drag) return;

		event.preventDefault();
		event.stopPropagation();

		const scale = drag.scale || 1;
		const x = drag.startX + (event.clientX - drag.startClientX) / scale;
		const y = drag.startY + (event.clientY - drag.startClientY) / scale;

		placement.x = clamp(x, 0, Math.max(0, state.boardW - placement.boxW));
		placement.y = clamp(y, 0, Math.max(0, state.boardH - placement.boxH));
		updateTextOverlayGeometry(placement);
	}

	function endTextDrag(event) {
		const placement = state.textPlacement;
		if (!placement?.drag) return;

		event.preventDefault();
		event.stopPropagation();
		placement.drag = null;

		try {
			event.currentTarget.releasePointerCapture(event.pointerId);
		} catch {
			/* ignore */
		}
	}

	function beginTextRotate(event) {
		const placement = state.textPlacement;
		if (!placement) return;
		if (event.pointerType === "mouse" && event.button !== 0) return;

		const { overlay } = getTextOverlayParts();
		if (!overlay) return;
		const { content, drag } = getTextOverlayParts();
		const target = event.target;
		if (target === content || (drag && target instanceof Node && drag.contains(target))) return;

		event.preventDefault();
		event.stopPropagation();

		const rect = overlay.getBoundingClientRect();
		const centerX = rect.left + rect.width / 2;
		const centerY = rect.top + rect.height / 2;

		placement.rotate = {
			centerX,
			centerY,
			startAngle: Math.atan2(event.clientY - centerY, event.clientX - centerX),
			startRotation: placement.rotation,
		};

		overlay.classList.add("rotating");
		try {
			overlay.setPointerCapture(event.pointerId);
		} catch {
			/* ignore */
		}
	}

	function onTextRotateMove(event) {
		const placement = state.textPlacement;
		const rotate = placement?.rotate;
		if (!placement || !rotate) return;

		event.preventDefault();
		event.stopPropagation();

		const angle = Math.atan2(
			event.clientY - rotate.centerY,
			event.clientX - rotate.centerX
		);
		let delta = angle - rotate.startAngle;
		while (delta > Math.PI) delta -= Math.PI * 2;
		while (delta < -Math.PI) delta += Math.PI * 2;

		placement.rotation = rotate.startRotation + delta * 180 / Math.PI;
		updateTextOverlayGeometry(placement);
	}

	function endTextRotate(event) {
		const placement = state.textPlacement;
		if (!placement?.rotate) return;

		event.preventDefault();
		event.stopPropagation();
		placement.rotate = null;

		const { overlay } = getTextOverlayParts();
		overlay?.classList.remove("rotating");

		try {
			event.currentTarget.releasePointerCapture(event.pointerId);
		} catch {
			/* ignore */
		}
	}

	function confirmTextStage1() {
		const placement = state.textPlacement;
		if (!placement || placement.stage !== 1) return;

		measureTextPlacement(placement);
		if (!placement.lines.join("").trim()) {
			localToast("请输入文字");
			const { content } = getTextOverlayParts();
			content?.focus();
			return;
		}

		clearStatus();
		placement.drag = null;
		placement.rotate = null;

		const { content } = getTextOverlayParts();
		content?.blur();
		confirmTextStage2();
	}

	function drawTextPlacement(ctx, placement) {
		if (!ctx || !placement) return;

		ctx.save();
		ctx.translate(placement.x + placement.boxW / 2, placement.y + placement.boxH / 2);
		ctx.rotate(placement.rotation * Math.PI / 180);
		ctx.font = `${placement.fontSize}px ${placement.fontFamily}`;
		ctx.fillStyle = placement.color;
		ctx.textAlign = "left";
		ctx.textBaseline = "middle";

		for (let i = 0; i < placement.lines.length; i++) {
			ctx.fillText(
				placement.lines[i],
				-placement.boxW / 2 + TEXT_PAD,
				-placement.boxH / 2 + TEXT_PAD + i * placement.lineHeight + placement.lineHeight / 2
			);
		}

		ctx.restore();
	}

	function confirmTextStage2() {
		const placement = state.textPlacement;
		if (!placement) return;

		const output = document.createElement("canvas");
		output.width = state.boardW;
		output.height = state.boardH;
		const outputCtx = output.getContext("2d");
		if (!outputCtx) {
			localToast("文字处理失败");
			return;
		}

		outputCtx.drawImage(state.canvas, 0, 0);
		try {
			drawTextPlacement(outputCtx, placement);
		} catch (error) {
			console.warn("[FairyPost] text render failed", error);
			localToast("文字处理失败");
			return;
		}

		pushHistory();
		state.ctx.clearRect(0, 0, state.boardW, state.boardH);
		state.ctx.drawImage(output, 0, 0);
		finishTextPlacement();
		setDirty(true);
		scheduleSizeMeterUpdate();
	}

	function cancelTextPlacement() {
		if (!state.textPlacement) return;
		const { overlay, content } = getTextOverlayParts();
		if (overlay) overlay.hidden = true;
		if (content) {
			content.textContent = "";
			content.contentEditable = "true";
		}
		state.textPlacement = null;
		hideTextUI();
		clearStatus();
		positionPanel();
	}

	function finishTextPlacement() {
		if (!state.textPlacement) return;
		const { overlay, content } = getTextOverlayParts();
		if (overlay) overlay.hidden = true;
		if (content) {
			content.textContent = "";
			content.contentEditable = "true";
		}
		state.textPlacement = null;
		hideTextUI();
		clearStatus();
		positionPanel();
	}

	function showTextUI() {
		const bar = state.panel?.querySelector(`#${PLACEMENT_BAR_ID}`);
		state.panel?.classList.add("fairy-post-placing");
		if (bar) bar.hidden = false;
		if (state.canvas) state.canvas.style.pointerEvents = "none";
		if (state.stage) state.stage.hidden = true;
		updateTextBar();
		positionPanel();
	}

	function hideTextUI() {
		const bar = state.panel?.querySelector(`#${PLACEMENT_BAR_ID}`);
		state.panel?.classList.remove("fairy-post-placing");
		if (bar) bar.hidden = true;
		if (state.canvas) state.canvas.style.pointerEvents = "";
		positionPanel();
	}

	function updateTextBar() {
		const placement = state.textPlacement;
		const bar = state.panel?.querySelector(`#${PLACEMENT_BAR_ID}`);
		if (!bar || !placement) return;

		const step = bar.querySelector("#fairy-post-placement-step");
		const back = bar.querySelector('[data-place-action="back"]');
		const cancel = bar.querySelector('[data-place-action="cancel"]');
		const confirm = bar.querySelector('[data-place-action="confirm"]');

		if (step) step.textContent = "1/1 输入、移动与旋转";
		if (back) back.hidden = true;
		if (cancel) cancel.title = "取消文字";
		if (confirm) {
			confirm.textContent = "确定文字";
			confirm.title = "将文字栅格化";
		}
	}

	function getMenu(name) {
		return state.panel?.querySelector(`.fairy-post-menu[data-menu-panel="${name}"]`) ?? null;
	}

	function getMenuButton(name) {
		return state.panel?.querySelector(`button[data-menu="${name}"]`) ?? null;
	}

	function closeMenus() {
		state.activeMenu = null;
		if (!state.panel) return;
		state.panel.querySelectorAll(".fairy-post-menu").forEach((menu) => {
			menu.hidden = true;
		});
		state.panel.querySelectorAll("button[data-menu]").forEach((button) => {
			button.setAttribute("aria-expanded", "false");
		});
	}

	function openMenu(name) {
		if (!state.panel || state.panel.hidden) return;
		const button = getMenuButton(name);
		const menu = getMenu(name);
		if (!button || !menu) return;

		const wasOpen = !menu.hidden;
		closeMenus();
		if (wasOpen) return;

		menu.hidden = false;
		button.setAttribute("aria-expanded", "true");
		state.activeMenu = name;
		updateMenuSelections();

		const toolbar = state.panel.querySelector(`#${TOOLBAR_ID}`);
		if (toolbar) {
			menu.style.right = "auto";
			const maxLeft = Math.max(6, toolbar.clientWidth - menu.offsetWidth - 6);
			menu.style.left = `${Math.max(6, Math.min(button.offsetLeft, maxLeft))}px`;
		}
	}

	function toggleMenu(name) {
		const menu = getMenu(name);
		if (!menu) return;
		if (!menu.hidden) {
			closeMenus();
		} else {
			openMenu(name);
		}
	}

	function updateToolButton() {
		const button = getMenuButton("tool");
		if (button) {
			const tool = TOOL_DEFS.find((item) => item.id === state.tool);
			button.textContent = tool?.name ?? "画笔";
		}
		if (state.canvas) {
			if (state.tool === "text") {
				state.canvas.style.cursor = "text";
			} else if (state.tool === "bucket") {
				state.canvas.style.cursor = "cell";
			} else {
				state.canvas.style.cursor = "crosshair";
			}
		}
	}

	function updateSizeButton() {
		const button = getMenuButton("size");
		const menu = getMenu("size");
		const isText = state.tool === "text";
		const isBucket = state.tool === "bucket";

		if (button) {
			button.hidden = isBucket;
			button.textContent = isText ? `${state.textSize}px` : `${state.size}px`;
			button.title = isText ? "文字大小" : "线条粗细";
		}

		if (menu) {
			menu.innerHTML = isText
				? TEXT_SIZES.map((size) => `<button type="button" data-text-size="${size}">${size}px</button>`).join("")
				: BRUSH_SIZES.map((size) => `<button type="button" data-size="${size}"><span class="fairy-post-size-line" style="height:${size}px"></span>${size}px</button>`).join("");
			menu.hidden = true;
		}
	}

	function updateColorButton() {
		const button = getMenuButton("color");
		const swatch = button?.querySelector(".fairy-post-swatch");
		if (swatch) swatch.style.background = state.color;
		if (button) {
			const color = BRUSH_COLORS.find((item) => item.value === state.color);
			button.title = color ? `颜色：${color.name}` : "颜色";
		}
	}

	function updateMenuSelections() {
		if (!state.panel) return;

		state.panel.querySelectorAll("[data-size]").forEach((button) => {
			button.classList.toggle("is-active", Number(button.dataset.size) === state.size);
		});
		state.panel.querySelectorAll("[data-text-size]").forEach((button) => {
			button.classList.toggle("is-active", Number(button.dataset.textSize) === state.textSize);
		});
		state.panel.querySelectorAll("[data-color]").forEach((button) => {
			button.classList.toggle("is-active", button.dataset.color === state.color);
		});
		state.panel.querySelectorAll("[data-tool]").forEach((button) => {
			button.classList.toggle("is-active", button.dataset.tool === state.tool);
		});
	}

	function formatKb(chars) {
		return `${(chars / 1024).toFixed(1)}KB`;
	}

	function updateSizeMeter() {
		if (!state.panel || state.panel.hidden || !state.canvas) return;

		const meter = state.panel.querySelector(`#${SIZE_METER_ID}`);
		const fill = state.panel.querySelector(`#${SIZE_FILL_ID}`);
		const text = state.panel.querySelector(`#${SIZE_TEXT_ID}`);
		if (!meter || !fill || !text) return;

		let base64Length = 0;
		try {
			const dataUrl = state.canvas.toDataURL("image/png");
			const comma = dataUrl.indexOf(",");
			base64Length = comma >= 0 ? dataUrl.length - comma - 1 : 0;
		} catch (error) {
			console.warn("[FairyPost] size meter encode failed", error);
			fill.style.width = "100%";
			fill.style.background = "#e53935";
			text.textContent = `--/${formatKb(MAX_B64_CHARS)}`;
			return;
		}

		const ratio = MAX_B64_CHARS > 0 ? base64Length / MAX_B64_CHARS : 0;
		const width = Math.max(0, Math.min(1, ratio)) * 100;
		let color = "#43a047";
		if (ratio >= 2 / 3) {
			color = "#e53935";
		} else if (ratio >= 1 / 3) {
			color = "#fdd835";
		}

		fill.style.width = `${width.toFixed(1)}%`;
		fill.style.background = color;
		text.textContent = `${formatKb(base64Length)}/${formatKb(MAX_B64_CHARS)}`;
		meter.setAttribute("aria-valuenow", String(base64Length));
		meter.setAttribute("aria-valuetext", text.textContent);
	}

	function scheduleSizeMeterUpdate() {
		if (state.sizeMeterTimer) clearTimeout(state.sizeMeterTimer);
		state.sizeMeterTimer = setTimeout(() => {
			state.sizeMeterTimer = null;
			updateSizeMeter();
		}, 80);
	}

	function showStatus(text) {
		const status = state.panel?.querySelector(`#${STATUS_ID}`);
		const span = status?.querySelector("span");
		if (!status || !span) return false;

		span.textContent = String(text);
		status.hidden = false;
		positionPanel();
		return true;
	}

	function clearStatus() {
		if (!state.panel) return;
		const status = state.panel.querySelector(`#${STATUS_ID}`);
		const span = status?.querySelector("span");
		if (!status || status.hidden) return;
		status.hidden = true;
		if (span) span.textContent = "";
		positionPanel();
	}

	/* ================================================================== *
	 * 3.5 本地图片：裁剪 → 平移/缩放 → 栅格化
	 * ================================================================== */

	async function exportDoodleBoard() {
		if (!state.canvas) {
			localToast("导出失败");
			return;
		}
		try {
			const result = await saveCanvasImage(state.canvas, {
				suggestedName: "FairyPost-doodle",
			});
			if (!result?.cancelled) localToast("已导出当前画板");
		} catch (error) {
			console.warn("[FairyPost] doodle export failed", error);
			localToast("导出失败");
		}
	}

	function openImagePicker() {
		if (state.placement || state.textPlacement || state.imageLoading || state.sending || !state.imageInput) return;
		closeMenus();
		clearStatus();
		state.imageInput.value = "";
		state.imageInput.click();
	}

	async function importClipboardImage() {
		if (state.placement || state.textPlacement || state.imageLoading || state.sending) return;
		if (!navigator.clipboard || typeof navigator.clipboard.read !== "function") {
			localToast("当前浏览器不支持读取剪贴板图片");
			return;
		}

		closeMenus();
		clearStatus();

		try {
			const items = await navigator.clipboard.read();
			for (const item of items) {
				const type = item.types.find((value) => value.startsWith("image/"));
				if (!type) continue;

				const blob = await item.getType(type);
				const file = new File([blob], "clipboard-image", { type: blob.type || type });
				await startImagePlacement(file);
				return;
			}

			localToast("剪贴板中没有图片");
		} catch (error) {
			console.warn("[FairyPost] clipboard read failed", error);
			if (error?.name === "NotAllowedError") {
				localToast("无法读取剪贴板，请允许权限");
			} else {
				localToast("剪贴板读取失败");
			}
		}
	}

	function guessImageMime(pathname) {
		const ext = String(pathname || "").split(".").pop()?.toLowerCase() || "";
		const types = {
			png: "image/png",
			jpg: "image/jpeg",
			jpeg: "image/jpeg",
			webp: "image/webp",
			gif: "image/gif",
			bmp: "image/bmp",
		};
		return types[ext] || "";
	}

	async function importImageFromUrl() {
		if (state.placement || state.textPlacement || state.imageLoading || state.sending) return;

		const input = state.panel?.querySelector(`#${IMAGE_URL_ID}`);
		const raw = String(input?.value || "").trim();
		if (!raw) {
			localToast("请填写图片链接");
			input?.focus();
			return;
		}

		let url;
		try {
			url = new URL(raw);
		} catch {
			localToast("图片链接格式不正确");
			input?.focus();
			return;
		}
		if (url.protocol !== "https:" && url.protocol !== "http:") {
			localToast("只支持 HTTP/HTTPS 图片链接");
			input?.focus();
			return;
		}

		closeMenus();
		clearStatus();
		state.imageLoading = true;
		if (state.canvas) state.canvas.style.pointerEvents = "none";

		try {
			const response = await fetch(url.href, {
				mode: "cors",
				credentials: "omit",
				referrerPolicy: "no-referrer",
			});
			if (!response.ok) {
				throw new Error(`HTTP ${response.status}`);
			}

			const contentLength = Number(response.headers.get("content-length"));
			if (Number.isFinite(contentLength) && contentLength > MAX_IMAGE_FILE_BYTES) {
				localToast("图片文件太大");
				return;
			}

			const blob = await response.blob();
			if (!blob.size) {
				localToast("图片内容为空");
				return;
			}
			if (blob.size > MAX_IMAGE_FILE_BYTES) {
				localToast("图片文件太大");
				return;
			}

			const declaredType = String(blob.type || "").toLowerCase();
			const mime = declaredType.startsWith("image/")
				? declaredType
				: guessImageMime(url.pathname);
			if (mime === "image/svg+xml" || url.pathname.toLowerCase().endsWith(".svg")) {
				localToast("暂不支持 SVG 图片");
				return;
			}
			if (!mime.startsWith("image/")) {
				localToast("链接不是图片");
				return;
			}

			let name = "external-image";
			try {
				name = decodeURIComponent(url.pathname.split("/").filter(Boolean).pop() || name) || name;
			} catch {
				/* ignore */
			}

			state.imageLoading = false;
			if (state.canvas) state.canvas.style.pointerEvents = "";
			await startImagePlacement(new File([blob], name, { type: mime }));
		} catch (error) {
			console.warn("[FairyPost] external image failed", error);
			localToast("外部图片加载失败，请确认链接可跨域访问");
		} finally {
			state.imageLoading = false;
			if (state.canvas) state.canvas.style.pointerEvents = "";
		}
	}

	function fitContainRect(width, height, maxWidth, maxHeight) {
		const scale = Math.min(maxWidth / width, maxHeight / height);
		const w = width * scale;
		const h = height * scale;
		return {
			x: (state.boardW - w) / 2,
			y: (state.boardH - h) / 2,
			w,
			h,
			scale,
		};
	}

	async function startImagePlacement(file) {
		if (!file || !state.panel || state.panel.hidden || state.textPlacement) return;
		if (state.placement) cancelImagePlacement();
		clearStatus();

		if (file.size > MAX_IMAGE_FILE_BYTES) {
			localToast("图片文件太大");
			return;
		}

		const name = String(file.name || "").toLowerCase();
		if (String(file.type || "").toLowerCase().startsWith("image/svg")
			|| name.endsWith(".svg")) {
			localToast("暂不支持 SVG 图片");
			return;
		}

		const loadId = ++state.imageLoadId;
		state.imageLoading = true;
		state.canvas.style.pointerEvents = "none";
		closeMenus();

		let source = null;
		let cleanup = null;

		try {
			const decoded = await decodeImageSource(file);
			source = decoded.source;
			cleanup = decoded.cleanup;
		} catch (error) {
			state.imageLoading = false;
			state.canvas.style.pointerEvents = "";
			cleanup?.();
			console.warn("[FairyPost] image decode failed", error);
			localToast("图片解码失败");
			return;
		}

		if (!source || loadId !== state.imageLoadId
			|| !state.panel || state.panel.hidden) {
			state.imageLoading = false;
			state.canvas.style.pointerEvents = "";
			cleanup?.();
			return;
		}

		const sourceWidth = Number(source.width || source.naturalWidth || 0);
		const sourceHeight = Number(source.height || source.naturalHeight || 0);

		if (!sourceWidth || !sourceHeight) {
			state.imageLoading = false;
			state.canvas.style.pointerEvents = "";
			cleanup?.();
			localToast("图片尺寸无效");
			return;
		}

		if (sourceWidth * sourceHeight > MAX_IMAGE_PIXELS) {
			state.imageLoading = false;
			state.canvas.style.pointerEvents = "";
			cleanup?.();
			localToast("图片像素尺寸太大");
			return;
		}

		const imageRect = fitContainRect(
			sourceWidth,
			sourceHeight,
			state.boardW - STAGE_PAD * 2,
			state.boardH - STAGE_PAD * 2
		);

		state.imageLoading = false;
		state.placement = {
			source,
			cleanup,
			sourceW: sourceWidth,
			sourceH: sourceHeight,
			stage: 1,
			imageRect,
			crop: { x: imageRect.x, y: imageRect.y, w: imageRect.w, h: imageRect.h },
			croppedCanvas: null,
			croppedW: 0,
			croppedH: 0,
			x: 0,
			y: 0,
			scale: 1,
			minScale: 1,
			maxScale: 1,
			drag: null,
			stageChangedAt: Date.now(),
		};

		closeMenus();
		showPlacementUI();
		updatePlacementBar();
		renderStage();
	}

	function disposePlacementSource(placement) {
		if (!placement) return;
		try {
			placement.cleanup?.();
		} catch {
			/* ignore */
		}
		placement.cleanup = null;
		placement.source = null;
		placement.croppedCanvas = null;
	}

	function showPlacementUI() {
		const bar = state.panel?.querySelector(`#${PLACEMENT_BAR_ID}`);
		state.panel?.classList.add("fairy-post-placing");
		if (bar) bar.hidden = false;
		if (state.stage) state.stage.hidden = false;
		if (state.canvas) state.canvas.style.pointerEvents = "none";
		positionPanel();
	}

	function hidePlacementUI() {
		const bar = state.panel?.querySelector(`#${PLACEMENT_BAR_ID}`);
		state.panel?.classList.remove("fairy-post-placing");
		if (bar) bar.hidden = true;
		if (state.stage) {
			state.stage.hidden = true;
			state.stageCtx?.clearRect(0, 0, state.boardW, state.boardH);
		}
		if (state.canvas) state.canvas.style.pointerEvents = "";
		positionPanel();
	}

	function updatePlacementBar() {
		const placement = state.placement;
		const bar = state.panel?.querySelector(`#${PLACEMENT_BAR_ID}`);
		if (!bar || !placement) return;

		const step = bar.querySelector("#fairy-post-placement-step");
		const back = bar.querySelector('[data-place-action="back"]');
		const cancel = bar.querySelector('[data-place-action="cancel"]');
		const confirm = bar.querySelector('[data-place-action="confirm"]');

		if (step) step.textContent = placement.stage === 1 ? "1/2 裁剪" : "2/2 位置与缩放";
		if (back) back.hidden = placement.stage !== 2;
		if (cancel) cancel.title = "取消图片放置";
		if (confirm) confirm.textContent = placement.stage === 1 ? "下一步" : "确定放置";
	}

	function handlePlacementAction(action) {
		if (state.textPlacement) {
			if (action === "cancel") {
				cancelTextPlacement();
			} else if (action === "confirm") {
				confirmTextStage1();
			}
			return;
		}

		if (!state.placement) return;
		if (action === "cancel") {
			cancelImagePlacement();
		} else if (action === "back") {
			backToCrop();
		} else if (action === "confirm") {
			if (state.placement.stage === 1) {
				confirmCrop();
			} else if (Date.now() - state.placement.stageChangedAt > 350) {
				commitImagePlacement();
			}
		}
	}

	function cancelImagePlacement() {
		if (!state.placement) return;
		disposePlacementSource(state.placement);
		state.placement = null;
		hidePlacementUI();
		clearStatus();
		setDirty(state.dirty);
	}

	function finishImagePlacement() {
		if (!state.placement) return;
		disposePlacementSource(state.placement);
		state.placement = null;
		hidePlacementUI();
		clearStatus();
		setDirty(true);
		scheduleSizeMeterUpdate();
	}

	function confirmCrop() {
		const placement = state.placement;
		if (!placement || placement.stage !== 1) return;

		const imageRect = placement.imageRect;
		const crop = placement.crop;
		const sx = clamp((crop.x - imageRect.x) / imageRect.w * placement.sourceW, 0, placement.sourceW - 1);
		const sy = clamp((crop.y - imageRect.y) / imageRect.h * placement.sourceH, 0, placement.sourceH - 1);
		const sw = clamp(crop.w / imageRect.w * placement.sourceW, 1, placement.sourceW - sx);
		const sh = clamp(crop.h / imageRect.h * placement.sourceH, 1, placement.sourceH - sy);

		let cw = Math.max(1, Math.round(sw));
		let ch = Math.max(1, Math.round(sh));
		const cropScale = Math.min(1, MAX_CROP_DIMENSION / Math.max(cw, ch));
		cw = Math.max(1, Math.round(cw * cropScale));
		ch = Math.max(1, Math.round(ch * cropScale));

		const cropped = document.createElement("canvas");
		cropped.width = cw;
		cropped.height = ch;

		const croppedCtx = cropped.getContext("2d");
		if (!croppedCtx) {
			localToast("裁剪失败");
			return;
		}

		croppedCtx.imageSmoothingEnabled = true;
		croppedCtx.imageSmoothingQuality = "high";
		croppedCtx.drawImage(placement.source, sx, sy, sw, sh, 0, 0, cw, ch);

		placement.croppedCanvas = cropped;
		placement.croppedW = cw;
		placement.croppedH = ch;
		placement.stage = 2;
		placement.stageChangedAt = Date.now();
		initialisePlacementStage();

		updatePlacementBar();
		renderStage();
	}

	function backToCrop() {
		const placement = state.placement;
		if (!placement || placement.stage !== 2) return;
		placement.stage = 1;
		placement.croppedCanvas = null;
		placement.croppedW = 0;
		placement.croppedH = 0;
		placement.drag = null;
		placement.stageChangedAt = Date.now();
		updatePlacementBar();
		renderStage();
	}

	function initialisePlacementStage() {
		const placement = state.placement;
		if (!placement || !placement.croppedCanvas) return;

		const maxScale = Math.min(
			state.boardW / placement.croppedW,
			state.boardH / placement.croppedH
		);

		placement.maxScale = Math.max(0.01, maxScale);
		placement.minScale = Math.max(0.01, placement.maxScale * 0.2);
		placement.scale = Math.min(1, placement.maxScale);
		placement.x = (state.boardW - placement.croppedW * placement.scale) / 2;
		placement.y = (state.boardH - placement.croppedH * placement.scale) / 2;
		placement.drag = null;
	}

	function getPlacementRect() {
		const placement = state.placement;
		if (!placement) return { x: 0, y: 0, w: 0, h: 0 };
		return {
			x: placement.x,
			y: placement.y,
			w: placement.croppedW * placement.scale,
			h: placement.croppedH * placement.scale,
		};
	}

	function renderStage() {
		const placement = state.placement;
		const stage = state.stage;
		const ctx = state.stageCtx;
		if (!placement || !stage || !ctx) return;

		ctx.clearRect(0, 0, state.boardW, state.boardH);
		ctx.drawImage(state.canvas, 0, 0, state.boardW, state.boardH);

		if (placement.stage === 1) {
			const imageRect = placement.imageRect;
			ctx.drawImage(
				placement.source,
				imageRect.x,
				imageRect.y,
				imageRect.w,
				imageRect.h
			);

			const crop = placement.crop;
			ctx.fillStyle = "rgba(0, 0, 0, 0.55)";
			ctx.fillRect(0, 0, state.boardW, crop.y);
			ctx.fillRect(0, crop.y + crop.h, state.boardW, state.boardH - crop.y - crop.h);
			ctx.fillRect(0, crop.y, crop.x, crop.h);
			ctx.fillRect(crop.x + crop.w, crop.y, state.boardW - crop.x - crop.w, crop.h);

			drawPlacementHandles(ctx, crop);
		} else {
			const rect = getPlacementRect();
			ctx.drawImage(
				placement.croppedCanvas,
				rect.x,
				rect.y,
				rect.w,
				rect.h
			);
			drawPlacementHandles(ctx, rect);
		}
	}

	function drawPlacementHandles(ctx, rect) {
		ctx.save();
		ctx.strokeStyle = "#ffffff";
		ctx.lineWidth = 1.5;
		ctx.setLineDash([6, 4]);
		ctx.strokeRect(rect.x, rect.y, rect.w, rect.h);
		ctx.setLineDash([]);

		const corners = [
			[rect.x, rect.y],
			[rect.x + rect.w, rect.y],
			[rect.x, rect.y + rect.h],
			[rect.x + rect.w, rect.y + rect.h],
		];

		for (const [x, y] of corners) {
			ctx.fillStyle = "#ffffff";
			ctx.strokeStyle = "#111111";
			ctx.lineWidth = 1.5;
			ctx.fillRect(x - 5, y - 5, 10, 10);
			ctx.strokeRect(x - 5.5, y - 5.5, 11, 11);
		}

		ctx.restore();
	}

	function getStagePoint(event) {
		const stage = state.stage;
		if (!stage) return { x: 0, y: 0 };
		const rect = stage.getBoundingClientRect();
		if (!rect.width || !rect.height) return { x: 0, y: 0 };
		return {
			x: clamp((event.clientX - rect.left) * state.boardW / rect.width, 0, state.boardW),
			y: clamp((event.clientY - rect.top) * state.boardH / rect.height, 0, state.boardH),
		};
	}

	function hitPlacementCorner(rect, point) {
		const corners = {
			tl: { x: rect.x, y: rect.y },
			tr: { x: rect.x + rect.w, y: rect.y },
			bl: { x: rect.x, y: rect.y + rect.h },
			br: { x: rect.x + rect.w, y: rect.y + rect.h },
		};

		for (const [name, corner] of Object.entries(corners)) {
			if (Math.abs(point.x - corner.x) <= HANDLE_RADIUS
				&& Math.abs(point.y - corner.y) <= HANDLE_RADIUS) {
				return name;
			}
		}
		return null;
	}

	function onStagePointerDown(event) {
		const placement = state.placement;
		if (!placement) return;
		if (event.pointerType === "mouse" && event.button !== 0) return;

		const point = getStagePoint(event);

		if (placement.stage === 1) {
			const corner = hitPlacementCorner(placement.crop, point);
			if (!corner) return;
			placement.drag = {
				type: "crop",
				corner,
				startCrop: { ...placement.crop },
			};
		} else {
			const rect = getPlacementRect();
			const corner = hitPlacementCorner(rect, point);
			const inside = point.x >= rect.x && point.x <= rect.x + rect.w
				&& point.y >= rect.y && point.y <= rect.y + rect.h;

			if (corner) {
				placement.drag = {
					type: "scale",
					corner,
					startRect: rect,
					startScale: placement.scale,
				};
			} else if (inside) {
				placement.drag = {
					type: "pan",
					startX: placement.x,
					startY: placement.y,
					startPoint: point,
				};
			} else {
				return;
			}
		}

		clearStatus();
		event.preventDefault();
		event.stopPropagation();
		try {
			state.stage.setPointerCapture(event.pointerId);
		} catch {
			/* ignore */
		}
	}

	function onStagePointerMove(event) {
		const placement = state.placement;
		if (!placement || !placement.drag) return;

		event.preventDefault();
		event.stopPropagation();

		const point = getStagePoint(event);
		const drag = placement.drag;

		if (drag.type === "crop") {
			const imageRect = placement.imageRect;
			const start = drag.startCrop;
			const minW = Math.max(1, Math.min(CROP_MIN_SIZE, imageRect.w));
			const minH = Math.max(1, Math.min(CROP_MIN_SIZE, imageRect.h));
			let left = start.x;
			let top = start.y;
			let right = start.x + start.w;
			let bottom = start.y + start.h;

			if (drag.corner.includes("l")) {
				left = clamp(point.x, imageRect.x, right - minW);
			}
			if (drag.corner.includes("r")) {
				right = clamp(point.x, left + minW, imageRect.x + imageRect.w);
			}
			if (drag.corner.includes("t")) {
				top = clamp(point.y, imageRect.y, bottom - minH);
			}
			if (drag.corner.includes("b")) {
				bottom = clamp(point.y, top + minH, imageRect.y + imageRect.h);
			}

			placement.crop = {
				x: left,
				y: top,
				w: right - left,
				h: bottom - top,
			};
		} else if (drag.type === "pan") {
			const rect = getPlacementRect();
			const maxX = Math.max(0, state.boardW - rect.w);
			const maxY = Math.max(0, state.boardH - rect.h);

			placement.x = clamp(
				drag.startX + (point.x - drag.startPoint.x),
				0,
				maxX
			);
			placement.y = clamp(
				drag.startY + (point.y - drag.startPoint.y),
				0,
				maxY
			);
		} else if (drag.type === "scale") {
			const rect = drag.startRect;
			const anchor = {
				tl: { x: rect.x + rect.w, y: rect.y + rect.h },
				tr: { x: rect.x, y: rect.y + rect.h },
				bl: { x: rect.x + rect.w, y: rect.y },
				br: { x: rect.x, y: rect.y },
			}[drag.corner];

			if (anchor) {
				const scaleX = Math.abs(point.x - anchor.x) / placement.croppedW;
				const scaleY = Math.abs(point.y - anchor.y) / placement.croppedH;
				const scale = clamp(
					Math.max(scaleX, scaleY),
					placement.minScale,
					placement.maxScale
				);

				const w = placement.croppedW * scale;
				const h = placement.croppedH * scale;
				let x = anchor.x;
				let y = anchor.y;

				if (drag.corner.includes("l")) x = anchor.x - w;
				if (drag.corner.includes("t")) y = anchor.y - h;

				placement.scale = scale;
				placement.x = clamp(x, 0, Math.max(0, state.boardW - w));
				placement.y = clamp(y, 0, Math.max(0, state.boardH - h));
			}
		}

		renderStage();
	}

	function onStagePointerUp(event) {
		const placement = state.placement;
		if (!placement || !placement.drag) return;
		placement.drag = null;
		try {
			state.stage.releasePointerCapture(event.pointerId);
		} catch {
			/* ignore */
		}
	}

	function commitImagePlacement() {
		const placement = state.placement;
		if (!placement || placement.stage !== 2 || !placement.croppedCanvas) return;

		const rect = getPlacementRect();
		const output = document.createElement("canvas");
		output.width = state.boardW;
		output.height = state.boardH;
		const outputCtx = output.getContext("2d");
		if (!outputCtx) {
			localToast("图片处理失败");
			return;
		}

		outputCtx.drawImage(state.canvas, 0, 0, state.boardW, state.boardH);
		outputCtx.drawImage(
			placement.croppedCanvas,
			rect.x,
			rect.y,
			rect.w,
			rect.h
		);

		let dataUrl;
		try {
			dataUrl = output.toDataURL("image/png");
		} catch (error) {
			console.warn("[FairyPost] image encode failed", error);
			localToast("图片编码失败");
			return;
		}

		const base64 = dataUrl.split(",")[1] || "";
		if (!base64) {
			localToast("图片编码失败");
			return;
		}
		if (base64.length > MAX_B64_CHARS) {
			localToast("图片太大，请缩小或重新裁剪");
			return;
		}

		pushHistory();
		state.ctx.clearRect(0, 0, state.boardW, state.boardH);
		state.ctx.drawImage(output, 0, 0);
		finishImagePlacement();
	}

	/* ================================================================== *
	 * 4. 画板交互
	 * ================================================================== */

	function resetCanvas() {
		if (state.textPlacement) cancelTextPlacement();
		const ctx = state.ctx;
		if (!ctx) return;

		ctx.setTransform(1, 0, 0, 1, 0, 0);
		ctx.fillStyle = "#ffffff";
		ctx.fillRect(0, 0, state.boardW, state.boardH);

		ctx.strokeStyle = state.color;
		ctx.fillStyle = state.color;
		ctx.lineWidth = state.size;
		ctx.lineCap = "round";
		ctx.lineJoin = "round";

		clearStatus();
		state.history.length = 0;
		updateUndoButton();
		setDirty(false);
		scheduleSizeMeterUpdate();
	}

	function updateUndoButton() {
		if (!state.undoBtn) return;
		const count = state.history.length;
		state.undoBtn.textContent = `撤销 ${count}/${state.historyLimit}`;
		state.undoBtn.disabled = count === 0;
	}

	function pushHistory() {
		if (!state.ctx || state.imageLoading) return;
		try {
			const imageData = state.ctx.getImageData(0, 0, state.boardW, state.boardH);
			state.history.push({
				width: state.boardW,
				height: state.boardH,
				imageData,
				dirty: state.dirty,
			});
			if (state.history.length > state.historyLimit) {
				state.history.splice(0, state.history.length - state.historyLimit);
			}
			updateUndoButton();
		} catch (error) {
			console.warn("[FairyPost] history snapshot failed", error);
		}
	}

	function undoCanvas() {
		if (!state.ctx || state.textPlacement || state.placement || state.imageLoading) return;
		const snapshot = state.history.pop();
		if (!snapshot) {
			updateUndoButton();
			return;
		}

		if (snapshot.width !== state.boardW || snapshot.height !== state.boardH) {
			applyBoardSize(snapshot.width, snapshot.height);
		}
		try {
			state.ctx.putImageData(snapshot.imageData, 0, 0);
		} catch (error) {
			console.warn("[FairyPost] undo failed", error);
		}
		setDirty(snapshot.dirty);
		clearStatus();
		scheduleSizeMeterUpdate();
		updateUndoButton();
	}

	function setDirty(value) {
		state.dirty = Boolean(value);
		if (state.sendBtn) {
			state.sendBtn.disabled = !state.dirty || state.sending;
			state.sendBtn.style.opacity = state.sendBtn.disabled ? "0.55" : "1";
		}
	}

	function getPoint(event) {
		const canvas = state.canvas;
		const rect = canvas.getBoundingClientRect();
		if (!rect.width || !rect.height) return { x: 0, y: 0 };

		return {
			x: clamp((event.clientX - rect.left) * state.boardW / rect.width, 0, state.boardW),
			y: clamp((event.clientY - rect.top) * state.boardH / rect.height, 0, state.boardH),
		};
	}

	function drawBrushDot(point) {
		const ctx = state.ctx;
		if (!ctx) return;
		ctx.beginPath();
		ctx.arc(point.x, point.y, state.size / 2, 0, Math.PI * 2);
		ctx.fillStyle = state.color;
		ctx.fill();
	}

	function drawBrushSegment(point) {
		const ctx = state.ctx;
		if (!ctx) return;
		ctx.beginPath();
		ctx.moveTo(state.lastX, state.lastY);
		ctx.lineTo(point.x, point.y);
		ctx.strokeStyle = state.color;
		ctx.lineWidth = state.size;
		ctx.lineCap = "round";
		ctx.lineJoin = "round";
		ctx.stroke();
		state.lastX = point.x;
		state.lastY = point.y;
	}

	function drawShape(start, end) {
		const ctx = state.ctx;
		if (!ctx) return;

		const left = Math.min(start.x, end.x);
		const top = Math.min(start.y, end.y);
		const width = Math.abs(end.x - start.x);
		const height = Math.abs(end.y - start.y);

		ctx.save();
		ctx.strokeStyle = state.color;
		ctx.fillStyle = state.color;
		ctx.lineWidth = state.size;
		ctx.lineCap = "round";
		ctx.lineJoin = "round";

		if (state.tool === "line") {
			if (width > 0.01 || height > 0.01) {
				ctx.beginPath();
				ctx.moveTo(start.x, start.y);
				ctx.lineTo(end.x, end.y);
				ctx.stroke();
			}
		} else if (state.tool === "rect") {
			if (width > 0.01 || height > 0.01) {
				ctx.strokeRect(left, top, width, height);
			}
		} else if (state.tool === "circle") {
			const centerX = (start.x + end.x) / 2;
			const centerY = (start.y + end.y) / 2;
			const radius = Math.hypot(end.x - start.x, end.y - start.y) / 2;
			if (radius > 0.01) {
				ctx.beginPath();
				ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
				ctx.stroke();
			}
		}

		ctx.restore();
	}

	function onPointerDown(event) {
		if (!state.ctx || state.imageLoading || state.placement || state.textPlacement || state.resizing) return;
		if (event.pointerType === "mouse" && event.button !== 0) return;

		clearStatus();
		event.preventDefault();
		event.stopPropagation();

		const point = getPoint(event);

		if (state.tool === "text") {
			startTextPlacement(point);
			return;
		}

		if (state.tool === "bucket") {
			pushHistory();
			if (floodFill(point.x, point.y, state.color)) {
				setDirty(true);
				scheduleSizeMeterUpdate();
			}
			return;
		}

		state.drawing = true;
		state.startX = point.x;
		state.startY = point.y;
		state.lastX = point.x;
		state.lastY = point.y;
		state.dirtyAtStart = state.dirty;
		pushHistory();

		try {
			state.canvas.setPointerCapture(event.pointerId);
		} catch {
			/* ignore */
		}

		if (state.tool === "brush") {
			drawBrushDot(point);
			setDirty(true);
		} else {
			try {
				state.snapshot = state.ctx.getImageData(0, 0, state.boardW, state.boardH);
			} catch {
				state.snapshot = null;
				state.drawing = false;
			}
		}
	}

	function onPointerMove(event) {
		if (!state.drawing || !state.ctx) return;

		event.preventDefault();
		event.stopPropagation();

		const events = typeof event.getCoalescedEvents === "function"
			? event.getCoalescedEvents()
			: null;
		const points = events && events.length ? events : [event];

		if (state.tool === "brush") {
			for (const item of points) {
				drawBrushSegment(getPoint(item));
			}
			setDirty(true);
			return;
		}

		if (!state.snapshot) return;

		const point = getPoint(points[points.length - 1]);
		state.ctx.putImageData(state.snapshot, 0, 0);
		drawShape({ x: state.startX, y: state.startY }, point);

		if (Math.abs(point.x - state.startX) > 0.5 || Math.abs(point.y - state.startY) > 0.5) {
			setDirty(true);
		}
	}

	function onPointerUp(event) {
		if (!state.drawing) return;

		const cancelled = event.type === "pointercancel";

		if (state.tool !== "brush") {
			if (state.ctx && state.snapshot) {
				state.ctx.putImageData(state.snapshot, 0, 0);

				if (!cancelled) {
					const point = getPoint(event);
					drawShape({ x: state.startX, y: state.startY }, point);
					const moved = Math.abs(point.x - state.startX) > 0.5
						|| Math.abs(point.y - state.startY) > 0.5;
					setDirty(moved ? true : state.dirtyAtStart);
				} else {
					setDirty(state.dirtyAtStart);
				}
			}
			state.snapshot = null;
		}

		state.drawing = false;
		try {
			state.canvas.releasePointerCapture(event.pointerId);
		} catch {
			/* ignore */
		}

		scheduleSizeMeterUpdate();
	}

	function hexToRgb(hex) {
		const match = /^#([0-9a-f]{6})$/i.exec(String(hex));
		if (!match) return { r: 0, g: 0, b: 0 };
		const value = Number.parseInt(match[1], 16);
		return {
			r: (value >> 16) & 0xff,
			g: (value >> 8) & 0xff,
			b: value & 0xff,
		};
	}

	function floodFill(startX, startY, hex) {
		const ctx = state.ctx;
		if (!ctx) return false;

		const x0 = Math.floor(startX);
		const y0 = Math.floor(startY);
		if (x0 < 0 || x0 >= state.boardW || y0 < 0 || y0 >= state.boardH) return false;

		let imageData;
		try {
			imageData = ctx.getImageData(0, 0, state.boardW, state.boardH);
		} catch {
			return false;
		}

		const data = imageData.data;
		const fill = hexToRgb(hex);
		const startIndex = (y0 * state.boardW + x0) * 4;
		const target = [
			data[startIndex],
			data[startIndex + 1],
			data[startIndex + 2],
			data[startIndex + 3],
		];

		if (Math.abs(target[0] - fill.r) <= 2
			&& Math.abs(target[1] - fill.g) <= 2
			&& Math.abs(target[2] - fill.b) <= 2
			&& target[3] === 255) {
			return false;
		}

		const tolerance = 32;
		const total = state.boardW * state.boardH;
		const visited = new Uint8Array(total);
		const stack = [y0 * state.boardW + x0];

		const matches = (pixelIndex) => {
			const index = pixelIndex * 4;
			return Math.abs(data[index] - target[0]) <= tolerance
				&& Math.abs(data[index + 1] - target[1]) <= tolerance
				&& Math.abs(data[index + 2] - target[2]) <= tolerance
				&& Math.abs(data[index + 3] - target[3]) <= tolerance;
		};

		while (stack.length) {
			const pixelIndex = stack.pop();
			if (visited[pixelIndex]) continue;

			const y = Math.floor(pixelIndex / state.boardW);
			let left = pixelIndex - y * state.boardW;
			let right = left;

			while (left > 0 && !visited[y * state.boardW + left - 1] && matches(y * state.boardW + left - 1)) {
				left -= 1;
			}
			while (right < state.boardW - 1 && !visited[y * state.boardW + right + 1] && matches(y * state.boardW + right + 1)) {
				right += 1;
			}

			for (let x = left; x <= right; x++) {
				const index = (y * state.boardW + x);
				visited[index] = 1;
				const offset = index * 4;
				data[offset] = fill.r;
				data[offset + 1] = fill.g;
				data[offset + 2] = fill.b;
				data[offset + 3] = 255;
			}

			for (let x = left; x <= right; x++) {
				if (y > 0) {
					const above = (y - 1) * state.boardW + x;
					if (!visited[above] && matches(above)) stack.push(above);
				}
				if (y < state.boardH - 1) {
					const below = (y + 1) * state.boardW + x;
					if (!visited[below] && matches(below)) stack.push(below);
				}
			}
		}

		ctx.putImageData(imageData, 0, 0);
		return true;
	}

	/* ================================================================== *
	 * 5. 发送
	 * ================================================================== */

	function rememberOutgoing(record) {
		if (state.outgoingTransfers.size >= 8) {
			const oldestKey = state.outgoingTransfers.keys().next().value;
			if (oldestKey != null) state.outgoingTransfers.delete(oldestKey);
		}
		state.outgoingTransfers.set(record.id, record);
		setTimeout(() => {
			if (state.outgoingTransfers.get(record.id) === record) {
				state.outgoingTransfers.delete(record.id);
			}
		}, TRANSFER_RETENTION_MS);
	}

	function trimDoodleForSend() {
		const source = state.canvas;
		if (!source || !state.ctx) return source;

		let imageData;
		try {
			imageData = state.ctx.getImageData(0, 0, state.boardW, state.boardH);
		} catch {
			return source;
		}

		const data = imageData.data;
		let minX = state.boardW;
		let minY = state.boardH;
		let maxX = -1;
		let maxY = -1;

		for (let y = 0; y < state.boardH; y++) {
			for (let x = 0; x < state.boardW; x++) {
				const index = (y * state.boardW + x) * 4;
				if (data[index] === 255 && data[index + 1] === 255
					&& data[index + 2] === 255 && data[index + 3] === 255) {
					continue;
				}
				if (x < minX) minX = x;
				if (y < minY) minY = y;
				if (x > maxX) maxX = x;
				if (y > maxY) maxY = y;
			}
		}

		if (maxX < minX || maxY < minY) return source;

		const contentW = maxX - minX + 1;
		const contentH = maxY - minY + 1;
		const outW = Math.max(MIN_BOARD_W, Math.min(MAX_BOARD_W, contentW + 40));
		const outH = Math.max(MIN_BOARD_H, Math.min(MAX_BOARD_H, contentH + 40));
		const output = document.createElement("canvas");
		output.width = outW;
		output.height = outH;
		const ctx = output.getContext("2d");
		if (!ctx) return source;

		ctx.fillStyle = "#ffffff";
		ctx.fillRect(0, 0, outW, outH);
		ctx.drawImage(
			source,
			minX,
			minY,
			contentW,
			contentH,
			Math.floor((outW - contentW) / 2),
			Math.floor((outH - contentH) / 2),
			contentW,
			contentH
		);
		return output;
	}

	async function sendDoodle() {
		if (!state.dirty || state.sending || state.textPlacement || state.placement) return;
		if (!window.ChatRoomData || typeof ServerSend !== "function") {
			localToast("当前不在聊天室");
			return;
		}

		const output = trimDoodleForSend();
		const dataUrl = output?.toDataURL("image/png");
		const prefix = "data:image/png;base64,";
		const base64 = typeof dataUrl === "string"
			? (dataUrl.startsWith(prefix) ? dataUrl.slice(prefix.length) : dataUrl.split(",")[1] || "")
			: "";

		if (!base64) {
			localToast("涂鸦编码失败");
			return;
		}
		if (base64.length > MAX_B64_CHARS) {
			localToast("涂鸦太大，无法发送");
			return;
		}

		const chunks = splitBase64(base64);
		if (chunks.length > MAX_CHUNKS) {
			localToast("涂鸦太大，无法发送");
			return;
		}

		const record = {
			id: makeTransferId(),
			kind: "doodle",
			chunks,
			total: base64.length,
			count: chunks.length,
			width: output.width,
			height: output.height,
			createdAt: Date.now(),
			lastResendAt: 0,
		};
		rememberOutgoing(record);

		state.sending = true;
		setDirty(true);

		try {
			const nickname = getNickname(Player);
			await sendChunkedTransfer(record, `${nickname}发送了一张涂鸦`);
			clearStatus();
			closePanel();
		} catch (error) {
			console.error("[FairyPost] send failed", error);
			localToast("涂鸦发送失败");
		} finally {
			state.sending = false;
			setDirty(state.dirty);
			updateFilePanelState();
		}
	}

	function loadDoodleImage(src) {
		return new Promise((resolve) => {
			const image = new Image();
			image.onload = () => resolve(image);
			image.onerror = () => resolve(null);
			image.src = src;
		});
	}

	async function continueDrawingFromCard(card) {
		if (!card) return;
		const sourceImage = card.querySelector("img");
		const source = sourceImage?.src || "";
		if (!source) {
			localToast("该涂鸦已被清除");
			return;
		}
		if (state.sending) return;

		if (state.panel) closePanel();
		openPanel();
		if (!state.panel || !state.canvas || !state.ctx) return;

		applyBoardSize(MAX_BOARD_W, MAX_BOARD_H);
		resetCanvas();

		const loadId = ++state.imageLoadId;
		state.imageLoading = true;
		state.canvas.style.pointerEvents = "none";

		try {
			let image = sourceImage;
			if (!image.complete || !image.naturalWidth) {
				image = await loadDoodleImage(source);
			}
			if (!image) {
				localToast("无法读取该涂鸦");
				return;
			}
			if (loadId !== state.imageLoadId || !state.panel || state.panel.hidden) return;

			const width = Number(image.naturalWidth || image.width || 0);
			const height = Number(image.naturalHeight || image.height || 0);
			if (!width || !height) {
				localToast("涂鸦内容无效");
				return;
			}

			const scale = Math.min(1, MAX_BOARD_W / width, MAX_BOARD_H / height);
			const drawWidth = width * scale;
			const drawHeight = height * scale;
			const x = (MAX_BOARD_W - drawWidth) / 2;
			const y = (MAX_BOARD_H - drawHeight) / 2;

			state.ctx.setTransform(1, 0, 0, 1, 0, 0);
			state.ctx.globalAlpha = 1;
			state.ctx.globalCompositeOperation = "source-over";
			state.ctx.drawImage(image, x, y, drawWidth, drawHeight);
			clearStatus();
			setDirty(true);
			scheduleSizeMeterUpdate();
		} catch (error) {
			console.warn("[FairyPost] continue drawing failed", error);
			localToast("无法读取该涂鸦");
		} finally {
			if (loadId === state.imageLoadId) {
				state.imageLoading = false;
				if (state.canvas) state.canvas.style.pointerEvents = "";
			}
		}
	}

	async function sendFile() {
		const selection = state.fileSelection;
		if (!selection || state.sending || state.fileLoading) return;
		if (!window.ChatRoomData || typeof ServerSend !== "function") {
			setFileStatus("当前不在聊天室");
			return;
		}
		if (!selection.file || selection.size > MAX_FILE_BYTES || selection.size <= 0) {
			setFileStatus("文件大小必须在 1 字节到 1MB 之间");
			return;
		}

		state.sending = true;
		state.fileLoading = true;
		updateFilePanelState();
		setFileStatus("正在读取文件...");

		try {
			const buffer = await selection.file.arrayBuffer();
			if (!buffer || buffer.byteLength <= 0 || buffer.byteLength > MAX_FILE_BYTES) {
				setFileStatus("文件大小无效");
				return;
			}

			const base64 = arrayBufferToBase64(buffer);
			if (base64.length > MAX_FILE_B64_CHARS) {
				setFileStatus("文件太大，无法发送");
				return;
			}

			const chunks = splitBase64(base64);
			if (chunks.length > MAX_CHUNKS) {
				setFileStatus("文件太大，无法发送");
				return;
			}

			const record = {
				id: makeTransferId(),
				kind: "file",
				chunks,
				total: base64.length,
				count: chunks.length,
				mime: selection.mime,
				name: selection.name,
				size: buffer.byteLength,
				createdAt: Date.now(),
				lastResendAt: 0,
			};
			rememberOutgoing(record);

			const nickname = getNickname(Player);
			setFileStatus("正在发送...");
			await sendChunkedTransfer(record, `${nickname}分享了一个文件`);

			state.fileLoading = false;
			state.sending = false;
			closeFilePanel();
			clearFileSelection();
		} catch (error) {
			console.error("[FairyPost] file send failed", error);
			setFileStatus("文件发送失败");
		} finally {
			state.sending = false;
			state.fileLoading = false;
			updateFilePanelState();
		}
	}

	/* ================================================================== *
	 * 6. 接收与渲染
	 * ================================================================== */

	function handleLegacySingle(entry, sender) {
		if (!isLegacySingleEntry(entry)) return;
		if (entry.D.length > MAX_B64_CHARS) return;
		if (entry.D.length % 4 !== 0 || !BASE64_RE.test(entry.D)) return;

		let bytes;
		try {
			bytes = base64ToBytes(entry.D);
		} catch {
			return;
		}

		if (bytes.length > MAX_PNG_BYTES) return;

		const size = getPngSize(bytes);
		if (!size || size.width !== entry.W || size.height !== entry.H) return;

		try {
			renderDoodleImage(entry.D, sender, entry.W, entry.H);
		} catch (error) {
			console.warn("[FairyPost] legacy render failed", error);
		}
	}

	function transferNoun(kind) {
		if (kind === "voice") return "语音";
		if (kind === "file") return "文件";
		if (kind === "emoji") return "表情包";
		return "图片";
	}

	function scheduleIncomingRetry(transfer, attempt) {
		if (!transfer || transfer.expired || transfer.failed) return;
		clearTimeout(transfer.timeout);

		const delays = [500, 1000, 2000, 4000];
		const delay = delays[attempt];
		if (!Number.isFinite(delay)) {
			transfer.timeout = setTimeout(() => {
				if (transfer.expired || transfer.failed) return;
				const noun = transferNoun(transfer.kind);
				failIncomingTransfer(transfer, `${noun}接收失败（自动补片失败，请手动刷新重试）`);
			}, 4000);
			return;
		}

		transfer.timeout = setTimeout(() => {
			if (transfer.expired || transfer.failed) return;
			if (transfer.received >= transfer.count) return;
			requestMissingChunks(transfer);
			scheduleIncomingRetry(transfer, attempt + 1);
		}, delay);
	}

	function handleIncomingChunk(info, sender) {
		const key = `${sender.MemberNumber}:${info.id}`;
		if (state.completedTransfers.has(key)) return;

		let transfer = state.incomingTransfers.get(key);

		if (!transfer) {
			if (state.incomingTransfers.size >= MAX_INCOMING_TRANSFERS) return;

			transfer = {
				key,
				id: info.id,
				kind: info.kind,
				sender,
				senderMemberNumber: sender.MemberNumber,
				count: info.count,
				total: info.total,
				width: info.width,
				height: info.height,
				mime: info.mime,
				name: info.name,
				size: info.size,
				duration: info.duration,
				parts: new Array(info.count).fill(null),
				received: 0,
				failed: false,
				expired: false,
				requesting: false,
				failureMessage: "",
				failureCard: null,
				timeout: null,
				cleanupTimer: null,
			};

			state.incomingTransfers.set(key, transfer);
			scheduleIncomingRetry(transfer, 0);
		}

		if (transfer.count !== info.count || transfer.total !== info.total) return;
		if (transfer.kind !== info.kind) return;
		if (transfer.width !== info.width || transfer.height !== info.height) return;
		if (transfer.mime !== info.mime || transfer.name !== info.name || transfer.size !== info.size) return;
		if (transfer.duration !== info.duration) return;
		if (transfer.expired) return;

		if (transfer.parts[info.index]) {
			if (!transfer.failed) return;
			transfer.parts[info.index] = info.chunk;
		} else {
			transfer.parts[info.index] = info.chunk;
			transfer.received += 1;
			if (transfer.received < transfer.count) {
				scheduleIncomingRetry(transfer, 0);
			}
		}

		if (transfer.failed) updateTransferFailure(transfer);

		if (transfer.received === transfer.count) {
			completeIncomingTransfer(transfer);
		}
	}

	function completeIncomingTransfer(transfer) {
		if (transfer.expired) return;

		const noun = transferNoun(transfer.kind);
		const maxTotal = transfer.kind === "file" ? MAX_FILE_B64_CHARS
			: transfer.kind === "voice" ? MAX_VOICE_B64_CHARS
				: transfer.kind === "emoji" ? EMOJI_MAX_B64_CHARS
					: MAX_B64_CHARS;
		const joined = transfer.parts.join("");
		if (joined.length !== transfer.total || joined.length > maxTotal) {
			failIncomingTransfer(transfer, `${noun}接收失败（数据校验失败）`);
			return;
		}

		let bytes;
		try {
			bytes = base64ToBytes(joined);
		} catch {
			failIncomingTransfer(transfer, `${noun}接收失败（数据校验失败）`);
			return;
		}

		if (transfer.kind === "file") {
			if (bytes.length !== transfer.size || bytes.length > MAX_FILE_BYTES) {
				failIncomingTransfer(transfer, "文件接收失败（数据校验失败）");
				return;
			}
		} else if (transfer.kind === "voice") {
			if (bytes.length !== transfer.size || bytes.length > MAX_VOICE_BYTES) {
				failIncomingTransfer(transfer, "语音接收失败（数据校验失败）");
				return;
			}
		} else if (transfer.kind === "emoji") {
			if (bytes.length !== transfer.size || bytes.length > EMOJI_MAX_BYTES) {
				failIncomingTransfer(transfer, "表情包接收失败（数据校验失败）");
				return;
			}
			if (!EMOJI_IMAGE_MIMES.includes(transfer.mime)) {
				failIncomingTransfer(transfer, "表情包接收失败（格式不支持）");
				return;
			}
		} else {
			if (bytes.length > MAX_PNG_BYTES) {
				failIncomingTransfer(transfer, "图片接收失败（数据过大）");
				return;
			}

			const size = getPngSize(bytes);
			if (!size || size.width !== transfer.width || size.height !== transfer.height) {
				failIncomingTransfer(transfer, "图片接收失败（数据校验失败）");
				return;
			}
		}

		clearTimeout(transfer.timeout);
		clearTimeout(transfer.cleanupTimer);
		transfer.timeout = null;
		transfer.cleanupTimer = null;

		if (transfer.failureCard) {
			transfer.failureCard.remove();
			transfer.failureCard = null;
		}

		state.incomingTransfers.delete(transfer.key);
		state.completedTransfers.add(transfer.key);
		setTimeout(() => {
			state.completedTransfers.delete(transfer.key);
		}, TRANSFER_RETENTION_MS);

		try {
			if (transfer.kind === "file") {
				renderFileCard(joined, transfer);
			} else if (transfer.kind === "voice") {
				renderVoiceCard(joined, transfer);
			} else if (transfer.kind === "emoji") {
				renderEmojiImage(joined, transfer.sender, transfer.mime, transfer.width, transfer.height, transfer.id);
			} else {
				renderDoodleImage(joined, transfer.sender, transfer.width, transfer.height, transfer.id);
			}
		} catch (error) {
			console.warn("[FairyPost] render failed", error);
		}
	}

	function failIncomingTransfer(transfer, message) {
		if (!transfer || transfer.expired) return;

		transfer.failed = true;
		transfer.failureMessage = message;

		clearTimeout(transfer.timeout);
		transfer.timeout = null;

		renderTransferFailure(transfer);

		if (!transfer.cleanupTimer) {
			transfer.cleanupTimer = setTimeout(() => {
				cleanupIncomingTransfer(transfer);
			}, TRANSFER_RETENTION_MS);
		}
	}

	function cleanupIncomingTransfer(transfer) {
		if (!transfer) return;
		clearTimeout(transfer.timeout);
		clearTimeout(transfer.cleanupTimer);
		transfer.timeout = null;
		transfer.cleanupTimer = null;
		transfer.expired = true;

		if (state.incomingTransfers.get(transfer.key) === transfer) {
			state.incomingTransfers.delete(transfer.key);
		}

		updateTransferFailure(transfer);
	}

	function renderTransferFailure(transfer) {
		if (!state.active || !window.ChatRoomData) return;
		if (transfer.failureCard?.isConnected) {
			updateTransferFailure(transfer);
			return;
		}

		const card = document.createElement("div");
		card.className = "ChatMessage ChatMessageAction";
		card.dataset.time = getChatTime();
		card.dataset.sender = String(transfer.senderMemberNumber);
		card.dataset.fairyPost = "failure";
		card.style.maxWidth = "100%";
		card.style.padding = "4px 0";
		card.style.setProperty("--label-color", transfer.sender?.LabelColor || "#888888");

		const row = document.createElement("div");
		row.className = "fairy-post-failure-row";

		const text = document.createElement("span");
		text.className = "fairy-post-failure-text";

		const button = document.createElement("button");
		button.type = "button";
		button.className = "fairy-post-failure-btn";
		button.textContent = "刷新";

		button.addEventListener("click", (event) => {
			event.preventDefault();
			event.stopPropagation();

			if (transfer.expired || transfer.requesting) return;

			if (!requestMissingChunks(transfer)) {
				button.textContent = "无法请求";
				setTimeout(() => updateTransferFailure(transfer), 2000);
				return;
			}

			transfer.requesting = true;
			button.disabled = true;
			button.textContent = "已请求";

			setTimeout(() => {
				transfer.requesting = false;
				updateTransferFailure(transfer);
			}, 3000);
		});

		row.append(text, button);
		card.append(row);
		transfer.failureCard = card;

		try {
			appendChatCard(card);
		} catch (error) {
			console.warn("[FairyPost] append failure card failed", error);
			transfer.failureCard = null;
			return;
		}

		updateTransferFailure(transfer);
	}

	function updateTransferFailure(transfer) {
		const card = transfer.failureCard;
		if (!card?.isConnected) {
			transfer.failureCard = null;
			return;
		}

		const text = card.querySelector(".fairy-post-failure-text");
		const button = card.querySelector(".fairy-post-failure-btn");
		const noun = transferNoun(transfer.kind);

		if (text) {
			if (transfer.expired) {
				text.textContent = `${noun}接收失败（已过期）`;
			} else {
				text.textContent = `${transfer.failureMessage || `${noun}接收失败`}：已收到 ${transfer.received}/${transfer.count} 片`;
			}
		}

		if (button) {
			if (transfer.expired) {
				button.disabled = true;
				button.textContent = "已过期";
			} else if (!transfer.requesting) {
				button.disabled = false;
				button.textContent = "刷新";
			}
		}
	}

	function requestMissingChunks(transfer) {
		if (!transfer || transfer.expired) return false;
		if (!window.ChatRoomData || typeof ServerSend !== "function") return false;

		const missing = [];
		for (let i = 0; i < transfer.count; i++) {
			if (!transfer.parts[i]) missing.push(i);
		}

		if (!missing.length) {
			for (let i = 0; i < transfer.count; i++) missing.push(i);
		}

		if (!missing.length) return false;

		try {
			ServerSend("ChatRoomChat", {
				Type: "Hidden",
				Content: REQUEST_CONTENT,
				Target: transfer.senderMemberNumber,
				Dictionary: [{
					Tag: REQUEST_CONTENT,
					V: PROTO,
					MV: MOD_VERSION,
					ID: transfer.id,
					Total: transfer.total,
					N: transfer.count,
					Missing: missing,
				}],
			});
		} catch (error) {
			console.warn("[FairyPost] request missing chunks failed", error);
			return false;
		}

		return true;
	}

	async function handleChunkRequest(data, sender) {
		if (!sender || !window.ChatRoomData) return;

		const entry = Array.isArray(data.Dictionary)
			? data.Dictionary.find((item) => item && item.Tag === REQUEST_CONTENT)
			: null;

		if (!entry || entry.V !== PROTO || !isTransferId(entry.ID)) return;
		if (!Array.isArray(entry.Missing)) return;

		const outgoing = state.outgoingTransfers.get(entry.ID);
		if (!outgoing) return;

		const now = Date.now();
		if (outgoing.lastResendAt && now - outgoing.lastResendAt < 1500) return;
		outgoing.lastResendAt = now;

		const indices = [];
		for (const value of entry.Missing) {
			if (Number.isInteger(value) && value >= 0 && value < outgoing.count && !indices.includes(value)) {
				indices.push(value);
			}
		}

		if (!indices.length) {
			for (let i = 0; i < outgoing.count; i++) indices.push(i);
		}

		for (let n = 0; n < indices.length; n++) {
			const index = indices[n];
			ServerSend("ChatRoomChat", {
				Type: "Hidden",
				Content: CONTENT,
				Target: data.Sender,
				Dictionary: [buildChunkPayload(outgoing, index)],
			});

			if (n + 1 < indices.length) {
				await sleep(CHUNK_SEND_INTERVAL_MS);
			}
		}
	}

	function findChatMessageElement(messageId) {
		if (!messageId) return null;
		const chatLog = document.getElementById("TextAreaChatLog");
		if (!chatLog) return null;
		for (const node of chatLog.querySelectorAll("[msgid]")) {
			if (node.getAttribute("msgid") !== messageId) continue;
			const messageElement = node.closest(".ChatMessage");
			if (messageElement) return messageElement;
		}
		return null;
	}

	function makeDoodleTargetId(authorMemberNumber, transferId) {
		const author = Number(authorMemberNumber) || 0;
		if (!author || !isTransferId(transferId)) return "";
		return `doodle:${author}:${transferId}`;
	}

	function parseDoodleTargetId(targetId) {
		const prefix = "doodle:";
		if (typeof targetId !== "string" || !targetId.startsWith(prefix)) return null;
		const rest = targetId.slice(prefix.length);
		const separator = rest.indexOf(":");
		if (separator <= 0) return null;
		const author = Number(rest.slice(0, separator)) || 0;
		const transferId = rest.slice(separator + 1);
		if (!author || !isTransferId(transferId)) return null;
		return { author, transferId };
	}

	function getDoodleTarget(messageElement) {
		if (!messageElement || messageElement.dataset?.fairyPost !== "image") return null;
		const author = Number(messageElement.dataset.sender) || 0;
		const transferId = messageElement.dataset.fairyPostTransferId || "";
		const targetId = makeDoodleTargetId(author, transferId);
		if (!targetId) return null;
		return { kind: "doodle", id: targetId, author, transferId };
	}

	function findDoodleElement(targetId) {
		const parsed = parseDoodleTargetId(targetId);
		if (!parsed) return null;
		const chatLog = document.getElementById("TextAreaChatLog");
		if (!chatLog) return null;
		for (const card of chatLog.querySelectorAll('.ChatMessage[data-fairy-post="image"]')) {
			if (Number(card.dataset.sender) !== parsed.author) continue;
			if (card.dataset.fairyPostTransferId === parsed.transferId) return card;
		}
		return null;
	}

	function findTargetElement(targetId, kind) {
		if (kind === "doodle") return findDoodleElement(targetId);
		return findChatMessageElement(targetId);
	}

	function getTargetKindFromEntry(entry) {
		if (!entry || entry.Kind == null || entry.Kind === "message") return "message";
		if (entry.Kind === "doodle") return "doodle";
		return null;
	}

	function messageLikeMembers(messageId) {
		let members = state.messageLikes.get(messageId);
		if (!members) {
			members = new Map();
			state.messageLikes.set(messageId, members);
		}
		return members;
	}

	function messageQuestionMembers(messageId) {
		let members = state.messageQuestions.get(messageId);
		if (!members) {
			members = new Map();
			state.messageQuestions.set(messageId, members);
		}
		return members;
	}

	function isMessageStruck(messageId, messageElement = null) {
		return state.struckMessages.has(messageId)
			|| Boolean(messageElement?.classList?.contains("fairy-post-message-struck"))
			|| Boolean(findMessageStrikeBox(messageElement, messageId));
	}

	function isMessageLikedBySelf(messageId) {
		const self = Number(window.Player?.MemberNumber) || 0;
		return Boolean(self && state.messageLikes.get(messageId)?.has(self));
	}

	function isMessageQuestionedBySelf(messageId) {
		const self = Number(window.Player?.MemberNumber) || 0;
		return Boolean(self && state.messageQuestions.get(messageId)?.has(self));
	}

	function addMessageLike(messageId, memberNumber, nickname) {
		const member = Number(memberNumber) || 0;
		if (!member) return false;
		const members = messageLikeMembers(messageId);
		if (members.has(member)) return false;
		members.set(member, nickname || `#${member}`);
		return true;
	}

	function removeMessageLike(messageId, memberNumber) {
		const member = Number(memberNumber) || 0;
		if (!member) return false;
		const members = state.messageLikes.get(messageId);
		if (!members?.delete(member)) return false;
		return true;
	}

	function addMessageQuestion(messageId, memberNumber, nickname) {
		const member = Number(memberNumber) || 0;
		if (!member) return false;
		const members = messageQuestionMembers(messageId);
		if (members.has(member)) return false;
		members.set(member, nickname || `#${member}`);
		return true;
	}

	function removeMessageQuestion(messageId, memberNumber) {
		const member = Number(memberNumber) || 0;
		if (!member) return false;
		const members = state.messageQuestions.get(messageId);
		if (!members?.delete(member)) return false;
		return true;
	}

	function findMessageReactionsBox(messageElement, messageId) {
		const parent = messageElement?.parentElement;
		if (!parent) return null;
		for (const child of parent.children) {
			if (child.classList?.contains("fairy-post-message-reactions")
				&& child.dataset.fairyPostReactionsFor === messageId) {
				return child;
			}
		}
		return null;
	}

	function ensureMessageReactionsBox(messageElement, messageId) {
		let box = findMessageReactionsBox(messageElement, messageId);
		if (box) return box;
		box = document.createElement("div");
		box.className = "fairy-post-message-reactions";
		box.dataset.fairyPostReactionsFor = messageId;
		messageElement.insertAdjacentElement("afterend", box);
		return box;
	}

	function findMessageLikeBox(messageElement, messageId) {
		const box = findMessageReactionsBox(messageElement, messageId);
		if (!box) return null;
		for (const child of box.children) {
			if (child.classList?.contains("fairy-post-message-likes")
				&& child.dataset.fairyPostLikeFor === messageId) {
				return child;
			}
		}
		return null;
	}

	function findMessageStrikeBox(messageElement, messageId) {
		const box = findMessageReactionsBox(messageElement, messageId);
		if (!box) return null;
		for (const child of box.children) {
			if (child.classList?.contains("fairy-post-message-strike")
				&& child.dataset.fairyPostStrikeFor === messageId) {
				return child;
			}
		}
		return null;
	}

	function findMessageQuestionBox(messageElement, messageId) {
		const box = findMessageReactionsBox(messageElement, messageId);
		if (!box) return null;
		for (const child of box.children) {
			if (child.classList?.contains("fairy-post-message-question")
				&& child.dataset.fairyPostQuestionFor === messageId) {
				return child;
			}
		}
		return null;
	}

	function renderMessageLikes(messageId, messageElement) {
		if (!messageElement) return;
		const names = [...messageLikeMembers(messageId).values()];
		let box = findMessageLikeBox(messageElement, messageId);
		if (!names.length) {
			box?.remove();
			const wrapper = findMessageReactionsBox(messageElement, messageId);
			if (wrapper && !wrapper.children.length) wrapper.remove();
			return;
		}
		if (!box) {
			const wrapper = ensureMessageReactionsBox(messageElement, messageId);
			box = document.createElement("div");
			box.className = "fairy-post-message-likes";
			box.dataset.fairyPostLikeFor = messageId;
			const questionBox = findMessageQuestionBox(messageElement, messageId);
			if (questionBox) wrapper.insertBefore(box, questionBox);
			else wrapper.appendChild(box);
		}
		box.textContent = names.length > 5
			? `${names.slice(0, 5).join("，")}等${names.length}人点赞`
			: `${names.join("，")}点赞`;
	}

	function renderMessageQuestions(messageId, messageElement) {
		if (!messageElement) return;
		const names = [...messageQuestionMembers(messageId).values()];
		let box = findMessageQuestionBox(messageElement, messageId);
		if (!names.length) {
			box?.remove();
			const wrapper = findMessageReactionsBox(messageElement, messageId);
			if (wrapper && !wrapper.children.length) wrapper.remove();
			return;
		}
		if (!box) {
			const wrapper = ensureMessageReactionsBox(messageElement, messageId);
			box = document.createElement("div");
			box.className = "fairy-post-message-question";
			box.dataset.fairyPostQuestionFor = messageId;
			wrapper.appendChild(box);
		}
		box.textContent = names.length > 5
			? `${names.slice(0, 5).join("，")}等${names.length}人表示质疑`
			: `${names.join("，")}表示质疑`;
	}

	function sendMessageReactionPacket(content, messageId, kind = "message") {
		if (!window.ChatRoomData || typeof ServerSend !== "function") return false;
		try {
			const packet = {
				Tag: content,
				V: PROTO,
				MV: MOD_VERSION,
				ID: messageId,
			};
			if (kind === "doodle") packet.Kind = "doodle";
			ServerSend("ChatRoomChat", {
				Type: "Hidden",
				Content: content,
				Dictionary: [packet],
			});
			return true;
		} catch (error) {
			console.warn(`[FairyPost] ${content} send failed`, error);
			return false;
		}
	}

	function sendMessageLikePacket(messageId, kind = "message") {
		return sendMessageReactionPacket(MESSAGE_LIKE_CONTENT, messageId, kind);
	}

	function sendMessageUnlikePacket(messageId, kind = "message") {
		return sendMessageReactionPacket(MESSAGE_UNLIKE_CONTENT, messageId, kind);
	}

	function sendMessageQuestionPacket(messageId, kind = "message") {
		return sendMessageReactionPacket(MESSAGE_QUESTION_CONTENT, messageId, kind);
	}

	function sendMessageUnquestionPacket(messageId, kind = "message") {
		return sendMessageReactionPacket(MESSAGE_UNQUESTION_CONTENT, messageId, kind);
	}

	function likeMessage(messageElement, messageId, kind = "message") {
		if (!messageElement || !messageId) return;
		const self = Number(window.Player?.MemberNumber) || 0;
		if (!self || isMessageLikedBySelf(messageId)) return;
		if (!sendMessageLikePacket(messageId, kind)) return;
		addMessageLike(messageId, self, getNickname(window.Player));
		renderMessageLikes(messageId, messageElement);
	}

	function unlikeMessage(messageElement, messageId, kind = "message") {
		if (!messageElement || !messageId) return;
		const self = Number(window.Player?.MemberNumber) || 0;
		if (!self || !isMessageLikedBySelf(messageId)) return;
		if (!sendMessageUnlikePacket(messageId, kind)) return;
		removeMessageLike(messageId, self);
		renderMessageLikes(messageId, messageElement);
	}

	function questionMessage(messageElement, messageId, kind = "message") {
		if (!messageElement || !messageId) return;
		const self = Number(window.Player?.MemberNumber) || 0;
		if (!self || isMessageQuestionedBySelf(messageId)) return;
		if (!sendMessageQuestionPacket(messageId, kind)) return;
		addMessageQuestion(messageId, self, getNickname(window.Player));
		renderMessageQuestions(messageId, messageElement);
	}

	function unquestionMessage(messageElement, messageId, kind = "message") {
		if (!messageElement || !messageId) return;
		const self = Number(window.Player?.MemberNumber) || 0;
		if (!self || !isMessageQuestionedBySelf(messageId)) return;
		if (!sendMessageUnquestionPacket(messageId, kind)) return;
		removeMessageQuestion(messageId, self);
		renderMessageQuestions(messageId, messageElement);
	}

	function applyMessageStrike(messageElement, messageId, nickname) {
		if (!messageElement || !messageId || isMessageStruck(messageId, messageElement)) return;
		messageElement.classList.add("fairy-post-message-struck");
		for (const content of messageElement.querySelectorAll(".chat-room-message-content, .chat-room-message-original")) {
			content.classList.add("fairy-post-message-struck-text");
		}
		const box = document.createElement("div");
		box.className = "fairy-post-message-strike";
		box.dataset.fairyPostStrikeFor = messageId;
		box.textContent = `${nickname}划掉了这条消息`;
		const wrapper = ensureMessageReactionsBox(messageElement, messageId);
		wrapper.insertBefore(box, wrapper.firstChild);
		state.struckMessages.add(messageId);
	}

	function sendMessageStrikePacket(messageId) {
		if (!window.ChatRoomData || typeof ServerSend !== "function") return false;
		try {
			ServerSend("ChatRoomChat", {
				Type: "Hidden",
				Content: MESSAGE_STRIKE_CONTENT,
				Dictionary: [{
					Tag: MESSAGE_STRIKE_CONTENT,
					V: PROTO,
					MV: MOD_VERSION,
					ID: messageId,
				}],
			});
			return true;
		} catch (error) {
			console.warn("[FairyPost] message strike send failed", error);
			return false;
		}
	}

	function strikeMessage(messageElement, messageId) {
		if (!messageElement || !messageId || isMessageStruck(messageId, messageElement)) return;
		const self = Number(window.Player?.MemberNumber) || 0;
		const sender = Number(messageElement.getAttribute("data-sender")) || 0;
		if (!self || sender !== self) return;
		if (!sendMessageStrikePacket(messageId)) return;
		applyMessageStrike(messageElement, messageId, getNickname(window.Player));
	}

	function handleMessageLikePacket(data, sender) {
		if (!sender) return;
		const member = Number(sender.MemberNumber) || 0;
		if (!member) return;
		const entry = Array.isArray(data.Dictionary)
			? data.Dictionary.find((item) => item && item.Tag === MESSAGE_LIKE_CONTENT)
			: null;
		if (!entry || entry.V !== PROTO) return;
		const messageId = String(entry.ID || "");
		if (!messageId) return;
		const kind = getTargetKindFromEntry(entry);
		if (!kind) return;
		const messageElement = findTargetElement(messageId, kind);
		if (!messageElement) return;
		addMessageLike(messageId, member, getNickname(sender));
		renderMessageLikes(messageId, messageElement);
	}

	function handleMessageUnlikePacket(data, sender) {
		if (!sender) return;
		const member = Number(sender.MemberNumber) || 0;
		if (!member) return;
		const entry = Array.isArray(data.Dictionary)
			? data.Dictionary.find((item) => item && item.Tag === MESSAGE_UNLIKE_CONTENT)
			: null;
		if (!entry || entry.V !== PROTO) return;
		const messageId = String(entry.ID || "");
		if (!messageId) return;
		const kind = getTargetKindFromEntry(entry);
		if (!kind) return;
		const messageElement = findTargetElement(messageId, kind);
		if (!messageElement) return;
		removeMessageLike(messageId, member);
		renderMessageLikes(messageId, messageElement);
	}

	function handleMessageQuestionPacket(data, sender) {
		if (!sender) return;
		const member = Number(sender.MemberNumber) || 0;
		if (!member) return;
		const entry = Array.isArray(data.Dictionary)
			? data.Dictionary.find((item) => item && item.Tag === MESSAGE_QUESTION_CONTENT)
			: null;
		if (!entry || entry.V !== PROTO) return;
		const messageId = String(entry.ID || "");
		if (!messageId) return;
		const kind = getTargetKindFromEntry(entry);
		if (!kind) return;
		const messageElement = findTargetElement(messageId, kind);
		if (!messageElement) return;
		addMessageQuestion(messageId, member, getNickname(sender));
		renderMessageQuestions(messageId, messageElement);
	}

	function handleMessageUnquestionPacket(data, sender) {
		if (!sender) return;
		const member = Number(sender.MemberNumber) || 0;
		if (!member) return;
		const entry = Array.isArray(data.Dictionary)
			? data.Dictionary.find((item) => item && item.Tag === MESSAGE_UNQUESTION_CONTENT)
			: null;
		if (!entry || entry.V !== PROTO) return;
		const messageId = String(entry.ID || "");
		if (!messageId) return;
		const kind = getTargetKindFromEntry(entry);
		if (!kind) return;
		const messageElement = findTargetElement(messageId, kind);
		if (!messageElement) return;
		removeMessageQuestion(messageId, member);
		renderMessageQuestions(messageId, messageElement);
	}

	function handleMessageStrikePacket(data, sender) {
		if (!sender) return;
		const member = Number(sender.MemberNumber) || 0;
		if (!member) return;
		const entry = Array.isArray(data.Dictionary)
			? data.Dictionary.find((item) => item && item.Tag === MESSAGE_STRIKE_CONTENT)
			: null;
		if (!entry || entry.V !== PROTO) return;
		const messageId = String(entry.ID || "");
		if (!messageId) return;
		const kind = getTargetKindFromEntry(entry);
		if (kind !== "message") return;
		const messageElement = findChatMessageElement(messageId);
		if (!messageElement || isMessageStruck(messageId, messageElement)) return;
		const originalSender = Number(messageElement.getAttribute("data-sender")) || 0;
		if (!originalSender || originalSender !== member) return;
		applyMessageStrike(messageElement, messageId, getNickname(sender));
	}

	function createMessageLikeMenuItem(messageElement, targetId, kind) {
		return {
			type: "button",
			label: () => (isMessageLikedBySelf(targetId) ? "取消点赞" : "点赞"),
			icon: FOLDER_MENU_ICON || FOLDER_ICON,
			callback: () => {
				if (isMessageLikedBySelf(targetId)) unlikeMessage(messageElement, targetId, kind);
				else likeMessage(messageElement, targetId, kind);
			},
		};
	}

	function createMessageQuestionMenuItem(messageElement, targetId, kind) {
		return {
			type: "button",
			label: () => (isMessageQuestionedBySelf(targetId) ? "取消质疑" : "质疑"),
			icon: FOLDER_MENU_ICON || FOLDER_ICON,
			callback: () => {
				if (isMessageQuestionedBySelf(targetId)) unquestionMessage(messageElement, targetId, kind);
				else questionMessage(messageElement, targetId, kind);
			},
		};
	}

	function createMessageStrikeMenuItem(messageElement, messageId) {
		return {
			type: "button",
			label: "划掉",
			icon: FOLDER_MENU_ICON || FOLDER_ICON,
			callback: () => strikeMessage(messageElement, messageId),
		};
	}

	function buildChatMessageContextMenuItems({ messageElement, msgId }) {
		if (!messageElement) return [];

		const self = Number(window.Player?.MemberNumber) || 0;
		const sender = Number(messageElement.getAttribute("data-sender")) || 0;
		const doodle = getDoodleTarget(messageElement);
		if (doodle) {
			const items = [
				createMessageLikeMenuItem(messageElement, doodle.id, doodle.kind),
				createMessageQuestionMenuItem(messageElement, doodle.id, doodle.kind),
			];
			items.push({
				type: "button",
				label: "继续画",
				icon: FOLDER_MENU_ICON || FOLDER_ICON,
				disabled: () => !messageElement.querySelector("img"),
				callback: () => {
					void continueDrawingFromCard(messageElement);
				},
			});
			return items;
		}

		if (!msgId) return [];
		const items = [
			createMessageLikeMenuItem(messageElement, msgId, "message"),
			createMessageQuestionMenuItem(messageElement, msgId, "message"),
		];
		if (self && sender === self && !isMessageStruck(msgId, messageElement)) {
			items.push(createMessageStrikeMenuItem(messageElement, msgId));
		}
		return items;
	}

	function installMessageContextMenu() {
		if (!window.ContextualMenu || state.contextualMenuApi) return;
		try {
			const menuApi = window.ContextualMenu.registerPlugin("fairy-post", "FairyPost");
			if (!menuApi) return;
			menuApi.registerItems("chatMessage", buildChatMessageContextMenuItems);
			state.contextualMenuApi = menuApi;
		} catch (error) {
			console.warn("[FairyPost] contextual menu registration failed", error);
		}
	}

	function cleanupMessageActions() {
		state.messageLikes.clear();
		state.messageQuestions.clear();
		state.struckMessages.clear();
		for (const wrapper of document.querySelectorAll(".fairy-post-message-reactions")) {
			wrapper.remove();
		}
		for (const box of document.querySelectorAll(".fairy-post-message-likes")) {
			box.remove();
		}
		for (const box of document.querySelectorAll(".fairy-post-message-strike")) {
			box.remove();
		}
		for (const box of document.querySelectorAll(".fairy-post-message-question")) {
			box.remove();
		}
		for (const content of document.querySelectorAll(".fairy-post-message-struck-text")) {
			content.classList.remove("fairy-post-message-struck-text");
		}
		for (const message of document.querySelectorAll(".fairy-post-message-struck")) {
			message.classList.remove("fairy-post-message-struck");
		}
	}

	function onHiddenMessage(data, sender) {
		if (!state.active) return false;
		if (!data || data.Type !== "Hidden") return false;
		observePluginPeer(data, sender);
		if (shouldIgnorePluginPacket(data)) return true;

		if (data.Content === PRESENCE_CONTENT) {
			handlePresence(data, sender);
			return true;
		}

		if (data.Content === RED_PACKET_CONTENT) {
			handleRedPacketEnvelope(data, sender);
			return true;
		}
		if (data.Content === RED_PACKET_CLAIM_CONTENT) {
			handleRedPacketClaim(data, sender);
			return true;
		}
		if (data.Content === RED_PACKET_RESULT_CONTENT) {
			handleRedPacketResult(data, sender);
			return true;
		}
		if (data.Content === RED_PACKET_REJECT_CONTENT) {
			handleRedPacketReject(data, sender);
			return true;
		}
		if (data.Content === SCRATCH_CARD_CONTENT) {
			handleScratchCardEnvelope(data, sender);
			return true;
		}
		if (data.Content === SCRATCH_CARD_REQUEST_CONTENT) {
			handleScratchCardRequest(data, sender);
			return true;
		}
		if (data.Content === SCRATCH_CARD_RESULT_CONTENT) {
			handleScratchCardResult(data, sender);
			return true;
		}
		if (data.Content === SCRATCH_CARD_REJECT_CONTENT) {
			handleScratchCardReject(data, sender);
			return true;
		}
		if (data.Content === MESSAGE_LIKE_CONTENT) {
			handleMessageLikePacket(data, sender);
			return true;
		}
		if (data.Content === MESSAGE_UNLIKE_CONTENT) {
			handleMessageUnlikePacket(data, sender);
			return true;
		}
		if (data.Content === MESSAGE_QUESTION_CONTENT) {
			handleMessageQuestionPacket(data, sender);
			return true;
		}
		if (data.Content === MESSAGE_UNQUESTION_CONTENT) {
			handleMessageUnquestionPacket(data, sender);
			return true;
		}
		if (data.Content === MESSAGE_STRIKE_CONTENT) {
			handleMessageStrikePacket(data, sender);
			return true;
		}
		if (data.Content === GIFT_CONTENT) {
			handleGiftPacket(data, sender);
			return true;
		}
		if (data.Content === GIFT_ACK_CONTENT) {
			handleGiftAckPacket(data, sender);
			return true;
		}
		if (data.Content === BUBBLE_CONTENT) {
			handleBubblePacket(data, sender);
			return true;
		}
		if (data.Content === BUBBLE_SETTINGS_CONTENT) {
			handleBubbleSettingsPacket(data, sender);
			return true;
		}

		if (data.Content === REQUEST_CONTENT) {
			if (sender && window.ChatRoomData) {
				void handleChunkRequest(data, sender).catch((error) => {
					console.warn("[FairyPost] chunk request failed", error);
				});
			}
			return true;
		}

		if (data.Content !== CONTENT) return false;
		if (!sender || !window.ChatRoomData) return true;

		const entry = Array.isArray(data.Dictionary)
			? data.Dictionary.find((item) => item && item.Tag === CONTENT)
			: null;

		const info = parseIncomingChunk(entry);
		if (info) {
			handleIncomingChunk(info, sender);
		} else if (isLegacySingleEntry(entry)) {
			handleLegacySingle(entry, sender);
		}

		return true;
	}

	/* ================================================================== *
	 * 7. 全局监听与生命周期
	 * ================================================================== */

	function onDocumentPointerDown(event) {
		if (state.cacheModal && !state.cacheModal.hidden) return;
		const target = event.target;
		if (!(target instanceof Node)) return;

		if (state.shareMenu && !state.shareMenu.hidden) {
			const insideShareMenu = Boolean(
				state.shareMenu.contains(target)
				|| state.shareLauncher?.contains(target)
				|| (target instanceof Element && target.closest("[data-v2-share]"))
			);
			if (!insideShareMenu) closeShareMenu();
		}

		const drawingOpen = Boolean(state.panel && !state.panel.hidden);
		const fileOpen = Boolean(state.filePanel && !state.filePanel.hidden);
		const voiceOpen = Boolean(state.voicePanel && !state.voicePanel.hidden);
		const redPacketOpen = Boolean(state.redPacketPanel && !state.redPacketPanel.hidden);
		const scratchCardOpen = Boolean(state.scratchCardPanel && !state.scratchCardPanel.hidden);
		const emojiOpen = Boolean(state.emojiPanel && !state.emojiPanel.hidden);
		const bubbleOpen = isBubblePanelOpen();
		const giftOpen = Boolean(
			(state.giftPanel && !state.giftPanel.hidden)
			|| (state.receivedGiftPanel && !state.receivedGiftPanel.hidden)
			|| (state.giftPicker && !state.giftPicker.hidden)
			|| (state.giftConfirm && !state.giftConfirm.hidden)
		);
		if (!drawingOpen && !fileOpen && !voiceOpen && !redPacketOpen && !scratchCardOpen && !giftOpen && !emojiOpen && !bubbleOpen) return;

		if (state.activeMenu) {
			const menu = getMenu(state.activeMenu);
			const button = getMenuButton(state.activeMenu);
			const insideMenu = Boolean(menu?.contains(target) || button?.contains(target));
			if (!insideMenu) closeMenus();
		}

		const insideDrawing = Boolean(
			state.panel?.contains(target) || state.launcher?.contains(target)
		);
		const insideFile = Boolean(
			state.filePanel?.contains(target)
			|| state.fileLauncher?.contains(target)
			|| state.cacheLauncher?.contains(target)
		);
		const insideVoice = Boolean(
			state.voicePanel?.contains(target) || state.voiceLauncher?.contains(target)
		);
		const insideRedPacket = Boolean(
			state.redPacketPanel?.contains(target) || state.redPacketLauncher?.contains(target)
		);
		const insideScratchCard = Boolean(
			state.scratchCardPanel?.contains(target) || state.scratchCardLauncher?.contains(target)
		);
		const insideV2Toolbar = Boolean(state.v2Toolbar?.contains(target));
		const insideGift = Boolean(
			isGiftUiTarget(target)
			|| state.giftLauncher?.contains(target)
			|| state.receivedGiftLauncher?.contains(target)
		);
		const insideEmoji = Boolean(
			state.emojiPanel?.contains(target) || state.emojiLauncher?.contains(target)
		);
		const insideShare = Boolean(
			state.shareLauncher?.contains(target)
			|| state.shareMenu?.contains(target)
			|| (target instanceof Element && target.closest("[data-v2-share]"))
		);
		const insideBubble = isBubbleUiTarget(target);

		if (insideDrawing || insideFile || insideVoice || insideRedPacket || insideScratchCard || insideV2Toolbar || insideGift || insideEmoji || insideShare || insideBubble) return;

		if (drawingOpen) closePanel();
		if (fileOpen) closeFilePanel();
		if (voiceOpen) closeVoicePanel();
		if (redPacketOpen) closeRedPacketPanel();
		if (scratchCardOpen) closeScratchCardPanel();
		if (giftOpen) closeGiftUi();
		if (emojiOpen) closeEmojiPanel();
		if (bubbleOpen) closeBubbleUi();
	}

	function onDocumentKeyDown(event) {
		if (event.key !== "Escape") return;

		if (state.shareMenu && !state.shareMenu.hidden) {
			closeShareMenu();
			return;
		}

		if (state.giftConfirm && !state.giftConfirm.hidden) {
			closeGiftConfirm();
			return;
		}
		if (state.giftPicker && !state.giftPicker.hidden) {
			closeGiftPicker();
			return;
		}
		if (state.giftPanel && !state.giftPanel.hidden) {
			closeGiftPanel();
			return;
		}
		if (state.receivedGiftPanel && !state.receivedGiftPanel.hidden) {
			closeReceivedGiftPanel();
			return;
		}
		if (state.emojiPanel && !state.emojiPanel.hidden) {
			closeEmojiPanel();
			return;
		}
		if (isBubblePanelOpen()) {
			closeBubbleUi();
			return;
		}

		if (state.cacheModal && !state.cacheModal.hidden) {
			closeCacheModal();
			return;
		}

		if (state.voicePanel && !state.voicePanel.hidden) {
			closeVoicePanel();
			return;
		}

		if (state.redPacketPanel && !state.redPacketPanel.hidden) {
			closeRedPacketPanel();
			return;
		}
		if (state.scratchCardPanel && !state.scratchCardPanel.hidden) {
			closeScratchCardPanel();
			return;
		}

		if (state.filePanel && !state.filePanel.hidden) {
			closeFilePanel();
			return;
		}

		if (!state.panel || state.panel.hidden) return;
		if (state.textPlacement) {
			cancelTextPlacement();
			return;
		}
		if (state.placement) {
			cancelImagePlacement();
			return;
		}
		if (state.activeMenu) {
			closeMenus();
			return;
		}
		closePanel();
	}

	function onWindowResize() {
		closeMenus();
		closeShareMenu();
		ensureLauncher();
		if (state.panel && !state.panel.hidden) positionPanel();
		if (state.filePanel && !state.filePanel.hidden) positionFilePanel();
		if (state.voicePanel && !state.voicePanel.hidden) positionVoicePanel();
		if (state.redPacketPanel && !state.redPacketPanel.hidden) positionRedPacketPanel();
		if (state.scratchCardPanel && !state.scratchCardPanel.hidden) positionScratchCardPanel();
		positionEmojiPanel();
		positionBubblePanelUi();
		if (state.textPlacement) updateTextOverlayGeometry(state.textPlacement);
	}

	function uiTick() {
		if (!state.active) return;
		const now = Date.now();
		if (now - state.lastTick < 200) return;
		state.lastTick = now;

		const wrapper = document.getElementById("chat-room-wrapper");
		const chatDiv = document.getElementById("chat-room-div");
		if (!wrapper || wrapper.hasAttribute("hidden")
			|| !chatDiv || chatDiv.hasAttribute("hidden")) {
			if (state.uiMode === "floating") return;
			closePanel();
			closeFilePanel();
			closeVoicePanel();
			closeRedPacketPanel();
			closeScratchCardPanel();
			closeCacheModal();
			closeGiftUi();
			closeEmojiPanel();
			closeBubbleUi();
			if (state.v2Toolbar) state.v2Toolbar.hidden = true;
			for (const button of [state.toggleLauncher, state.emojiLauncher, state.bubbleLauncher, state.launcher, state.fileLauncher, state.voiceLauncher, state.redPacketLauncher, state.scratchCardLauncher, state.cacheLauncher, state.giftLauncher, state.receivedGiftLauncher, state.shareLauncher, state.uiSwitchLauncher]) {
				if (button) {
					button.style.display = "none";
					button.style.visibility = "hidden";
				}
			}
			return;
		}

		ensureLauncher();
		if (state.panel && !state.panel.hidden) positionPanel();
		if (state.filePanel && !state.filePanel.hidden) positionFilePanel();
		if (state.voicePanel && !state.voicePanel.hidden) positionVoicePanel();
		if (state.redPacketPanel && !state.redPacketPanel.hidden) {
			positionRedPacketPanel();
			updateRedPacketPanel();
		}
		if (state.scratchCardPanel && !state.scratchCardPanel.hidden) {
			positionScratchCardPanel();
			updateScratchCardPanel();
		}
		updateV2ToolbarState();
		updateGiftBadge();
		positionGiftPanels();
		positionEmojiPanel();
		positionBubblePanelUi();
	}

	function clearTransferState() {
		for (const transfer of state.incomingTransfers.values()) {
			clearTimeout(transfer.timeout);
			clearTimeout(transfer.cleanupTimer);
			transfer.failureCard?.remove();
		}
		state.incomingTransfers.clear();
		state.outgoingTransfers.clear();
		state.completedTransfers.clear();
	}

	function cleanup() {
		state.active = false;
		if (state.sizeMeterTimer) {
			clearTimeout(state.sizeMeterTimer);
			state.sizeMeterTimer = null;
		}
		clearTransferState();
		try {
			state.mod?.unload?.();
		} catch (error) {
			console.warn("[FairyPost] mod unload failed", error);
		}
		state.mod = null;

		cleanupPeerPresence();
		state.contextualMenuApi?.unload();
		state.contextualMenuApi = null;
		cleanupMessageActions();
		closePanel();
		closeFilePanel();
		cleanupVoicePanel();
		cleanupRedPacketPanel();
		cleanupRedPackets();
		cleanupScratchCardPanel();
		cleanupScratchCards();
		closeCacheModal();
		cleanupGiftUi();
		cleanupEmojiPanel();
		cleanupBubbleUi();
		clearTimeout(shareToastTimer);
		shareToastTimer = null;
		document.getElementById("fairy-post-share-toast")?.remove();
		state.shareMenu?.remove();
		state.shareMenu = null;
		state.mediaCards.clear();
		state.cacheModal?.remove();
		state.cacheModal = null;
		state.panel?.remove();
		state.panel = null;
		state.filePanel?.remove();
		state.filePanel = null;
		state.fileInput = null;
		state.fileSelection = null;
		state.fileLoading = false;
		state.canvas = null;
		state.ctx = null;
		state.stage = null;
		state.stageCtx = null;
		state.imageInput = null;
		state.sendBtn = null;
		state.undoBtn = null;
		state.history.length = 0;
		state.resizing = null;
		removeLauncher();
		state.style?.remove();
		state.style = null;

		if (state.docPointerHandler) {
			document.removeEventListener("pointerdown", state.docPointerHandler, true);
			state.docPointerHandler = null;
		}
		if (state.keyHandler) {
			document.removeEventListener("keydown", state.keyHandler, true);
			state.keyHandler = null;
		}
		if (state.focusHandler) {
			document.removeEventListener("focusin", state.focusHandler, true);
			state.focusHandler = null;
		}
		if (state.resizeHandler) {
			window.removeEventListener("resize", state.resizeHandler);
			state.resizeHandler = null;
		}
	}

	/* ================================================================== *
	 * 8. 注册 Mod 与 Hook
	 * ================================================================== */

	function installHooks(api) {
		const hook = (name, priority, handler) => {
			try {
				api.hookFunction(name, priority, handler);
			} catch (error) {
				console.warn(`[FairyPost] hook ${name} failed`, error);
			}
		};

		// 进入房间后创建按钮；DOM 可能被重建，ChatRoomRun 里会兜底
		hook("ChatRoomLoad", 10, (args, next) => {
			const result = next(args);
			Promise.resolve(result).then(() => ensureLauncher()).catch(() => {});
			return result;
		});

		hook("ChatRoomRun", 10, (args, next) => {
			const result = next(args);
			uiTick();
			return result;
		});

		hook("ChatRoomUnload", 10, (args, next) => {
			if (state.uiMode === "embedded") {
				closePanel();
				closeFilePanel();
				closeVoicePanel();
				cleanupVoicePanel();
				closeRedPacketPanel();
				cleanupRedPacketPanel();
				closeScratchCardPanel();
				cleanupScratchCardPanel();
				closeCacheModal();
				closeGiftUi();
				closeEmojiPanel();
				closeBubbleUi();
				removeLauncher();
			}
			clearTransferState();
			return next(args);
		});

		hook("ChatRoomLeave", 5, (args, next) => {
			closePanel();
			closeFilePanel();
			closeVoicePanel();
			cleanupVoicePanel();
			closeRedPacketPanel();
			cleanupRedPacketPanel();
			cleanupRedPackets();
			closeScratchCardPanel();
			cleanupScratchCardPanel();
			cleanupScratchCards();
			cleanupMessageActions();
			closeCacheModal();
			cleanupGiftUi({ preserveReceived: true });
			cleanupEmojiPanel();
			cleanupBubbleUi();
			closeShareMenu();
			removeLauncher();
			return next(args);
		});

		installPeerHooks(api);
		installBubbleHooks(api);
		hook("ServerAccountQueryResult", 10, (args, next) => {
			const result = next(args);
			try {
				handleGiftAccountQueryResult(args[0]);
			} catch {
				/* ignore */
			}
			return result;
		});
		hook("ServerAccountBeep", 10, (args, next) => {
			const result = next(args);
			try {
				handleGiftBeepPacket(args[0]);
			} catch {
				/* ignore */
			}
			return result;
		});
	}

	function registerMessageHandler() {
		// 必须早于原版 Hidden 处理器（Priority -1），否则会被它先吞掉
		ChatRoomRegisterMessageHandler({
			Description: "FairyPost messages",
			Priority: -5,
			Callback: (data, sender) => onHiddenMessage(data, sender),
		});
	}

	function init() {
		const mod = window.bcModSdk.registerMod({
			name: MOD_NAME,
			fullName: MOD_FULL_NAME,
			version: MOD_VERSION,
			repository: SHARE_GITHUB_TEXT,
		}, { allowReplace: true });

		state.mod = mod;
		const api = typeof mod.api?.hookFunction === "function" ? mod.api : mod;
		state.api = api;

		injectStyle();
		installHooks(api);
		setGiftPanelCloseOthers(closeOtherPanelsForGift);
		setBubblePanelCloseOthers(closeOtherPanelsForBubble);

		try {
			registerMessageHandler();
		} catch (error) {
			console.error("[FairyPost] message handler registration failed", error);
		}
		installMessageContextMenu();

		state.docPointerHandler = onDocumentPointerDown;
		state.keyHandler = onDocumentKeyDown;
		state.focusHandler = onDocumentFocusIn;
		state.resizeHandler = onWindowResize;

		document.addEventListener("pointerdown", state.docPointerHandler, true);
		document.addEventListener("keydown", state.keyHandler, true);
		document.addEventListener("focusin", state.focusHandler, true);
		window.addEventListener("resize", state.resizeHandler);

		window.addEventListener("beforeunload", cleanup, { once: true });

		// 首次进入时可能已经在房间里
		setTimeout(ensureLauncher, 0);

		console.info(`[FairyPost] loaded v${MOD_VERSION}`);
	}

	async function boot() {
		for (let i = 0; i < 300 && !window.bcModSdk; i++) {
			await sleep(100);
		}
		if (!window.bcModSdk) {
			console.warn("[FairyPost] bcModSdk not found, plugin disabled");
			return;
		}

		await Promise.race([
			window.GameReadyState?.load ?? Promise.resolve(),
			sleep(15000),
		]).catch(() => {});

		for (let i = 0; i < 100 && typeof ChatRoomRegisterMessageHandler !== "function"; i++) {
			await sleep(100);
		}
		if (typeof ChatRoomRegisterMessageHandler !== "function") {
			console.warn("[FairyPost] ChatRoomRegisterMessageHandler not found, plugin disabled");
			return;
		}

		try {
			init();
		} catch (error) {
			console.error("[FairyPost] init failed", error);
		}
	}

	const previousInstance = window.__FairyPost;
	if (previousInstance && typeof previousInstance.destroy === "function") {
		try {
			previousInstance.destroy();
		} catch (error) {
			console.warn("[FairyPost] previous instance cleanup failed", error);
		}
	}

	window.__FairyPost = {
		open: openPanel,
		close: closePanel,
		clear: resetCanvas,
		send: sendDoodle,
		destroy: cleanup,
		state: () => ({
			version: MOD_VERSION,
			inRoom: Boolean(window.ChatRoomData),
			open: Boolean(state.panel && !state.panel.hidden),
			boardW: state.boardW,
			boardH: state.boardH,
			dirty: state.dirty,
			sending: state.sending,
			imageLoading: state.imageLoading,
			textSize: state.textSize,
			texting: Boolean(state.textPlacement),
			textStage: state.textPlacement?.stage ?? null,
			placementStage: state.placement?.stage ?? null,
			fileOpen: Boolean(state.filePanel && !state.filePanel.hidden),
			fileSelected: Boolean(state.fileSelection),
			fileSize: state.fileSelection?.size ?? 0,
			mediaCards: state.mediaCards.size,
			cacheOpen: Boolean(state.cacheModal && !state.cacheModal.hidden),
			peers: state.presence.size,
			peerIcons: state.iconRects.length,
			incomingTransfers: state.incomingTransfers.size,
			outgoingTransfers: state.outgoingTransfers.size,
			registered: Boolean(state.mod),
		}),
	};

export function startApp() {
	void boot();
}
