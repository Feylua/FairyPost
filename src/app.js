import {
	MOD_NAME,
	MOD_FULL_NAME,
	MOD_VERSION,
	CONTENT,
	REQUEST_CONTENT,
	SHARE_GITHUB_TEXT,
	GIFT_CONTENT,
	GIFT_ACK_CONTENT,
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
	BUBBLE_CONTENT,
	BUBBLE_SETTINGS_CONTENT,
} from "./constants.js";
import { state } from "./core/state.js";
import { sleep } from "./core/utils.js";
import { clearMediaCardRegistry, clearOldMedia, getMediaCardCount } from "./ui/media.js";
import { getTransferStats } from "./core/transfer-store.js";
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
	closeGiftPicker,
	closeGiftConfirm,
	closeGiftUi,
	isGiftUiTarget,
	isGiftUiOpen,
	isGiftSendPanelOpen,
	isGiftReceivedPanelOpen,
	escapeGiftUi,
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
	copyBubbleBoardToClipboard,
	insertBubbleImageFromClipboard,
	undoBubble,
} from "./bubble/bubble.js";
import {
	PRESENCE_CONTENT,
	handlePresence,
	installPeerHooks,
	cleanupPeerPresence,
	getPeerCount,
	getPeerIconCount,
	markPeer,
} from "./peer/presence.js";
import { createPacketRouter } from "./app/packet-router.js";
import { createPanelManager } from "./app/panel-manager.js";
import {
	clearTransferState,
	handleRequestPacket,
	handleTransferPacket,
} from "./feature/transfer.js";
import { createReactionsFeature } from "./feature/reactions.js";
import { createRedPacketFeature } from "./feature/red-packet.js";
import { createScratchCardFeature } from "./feature/scratch-card.js";
import { createFileFeature } from "./feature/file.js";
import { createVoiceFeature } from "./feature/voice.js";
import { createEmojiFeature } from "./feature/emoji.js";
import { createDoodleFeature } from "./feature/doodle.js";
import { createShareFeature } from "./feature/share.js";
import { createCacheFeature } from "./feature/cache.js";
import { createPreferenceSettingsFeature } from "./feature/preference-settings.js";
import { createUiShell } from "./app/ui-shell.js";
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
	const packetRouter = createPacketRouter();
	const panelManager = createPanelManager();
	const features = {};
	const shell = createUiShell({
		panels: panelManager,
		features,
		isActive: () => state.active,
		resetTick: () => {
			state.lastTick = 0;
		},
	});
	const busyService = {
		isSending: () => state.sending,
		setSending: (value) => {
			state.sending = Boolean(value);
		},
	};
	const uiServices = {
		injectStyle: shell.injectStyle,
		closeMenus() {
			features.doodle?.closeMenus();
		},
		toast: localToast,
		getPanelAnchor: shell.getPanelAnchor,
		getLauncher: shell.getLauncher,
		getV2Button: shell.getV2Button,
		isEmbedded: shell.isEmbedded,
		updateV2ToolbarState: shell.updateV2ToolbarState,
		refreshSendingState() {
			features.file?.updatePanel();
			features.redPacket?.updatePanel();
			features.scratchCard?.updatePanel();
		},
	};
	const featureContext = {
		panels: panelManager,
		ui: uiServices,
		busy: busyService,
	};
	const doodleFeature = createDoodleFeature(featureContext);
	features.doodle = doodleFeature;
	const shareFeature = createShareFeature(featureContext);
	features.share = shareFeature;
	const cacheFeature = createCacheFeature(featureContext, {
		clearOldMedia,
		purgeOldGifts,
		cleanupBubbleImageCache,
	});
	features.cache = cacheFeature;
	const reactions = createReactionsFeature({
		continueDrawingFromCard: doodleFeature.continueDrawingFromCard,
	});
	const redPacketFeature = createRedPacketFeature(featureContext);
	const scratchCardFeature = createScratchCardFeature(featureContext);
	const fileFeature = createFileFeature(featureContext);
	const voiceFeature = createVoiceFeature(featureContext);
	const emojiFeature = createEmojiFeature(featureContext);
	features.redPacket = redPacketFeature;
	features.scratchCard = scratchCardFeature;
	features.file = fileFeature;
	features.voice = voiceFeature;
	features.emoji = emojiFeature;
	features.gift = {
		createLauncher: createGiftLauncher,
		toggle: toggleGiftPanel,
		toggleReceived: toggleReceivedGiftPanel,
		close: closeGiftUi,
		closePicker: closeGiftPicker,
		closeConfirm: closeGiftConfirm,
		isOpen: isGiftUiOpen,
		isSendOpen: isGiftSendPanelOpen,
		isReceivedOpen: isGiftReceivedPanelOpen,
		escape: escapeGiftUi,
		updateBadge: updateGiftBadge,
		position: positionGiftPanels,
		isTarget: isGiftUiTarget,
		icon: giftIcon,
		cleanup: cleanupGiftUi,
	};
	features.bubble = {
		createLauncher: createBubbleLauncher,
		toggle: toggleBubblePanel,
		close: closeBubbleUi,
		isOpen: isBubblePanelOpen,
		isTarget: isBubbleUiTarget,
		position: positionBubblePanelUi,
		cleanup: cleanupBubbleUi,
		icon: bubbleIcon,
	};
	const preferenceSettingsFeature = createPreferenceSettingsFeature(featureContext);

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
		if (doodleFeature.isOpen() && doodleFeature.showStatus(text)) return;
		try {
			if (typeof ChatRoomSendLocal === "function") ChatRoomSendLocal(String(text));
		} catch {

		}
	}

	function onDocumentFocusIn(event) {
		const target = event.target;
		if (!(target instanceof Element)) return;
		if (target.closest("#InputChat")) shareFeature.hideToast();
	}

	function closeOtherPanelsForGift() {
		panelManager.closeAll("gift");
	}

	function closeOtherPanelsForBubble() {
		panelManager.closeAll("bubble");
	}

	function registerPanels() {
		panelManager.register("doodle", doodleFeature.panel);
		panelManager.register("share", shareFeature.panel);
		panelManager.register("file", fileFeature.panel);
		panelManager.register("voice", voiceFeature.panel);
		panelManager.register("redpacket", redPacketFeature.panel);
		panelManager.register("scratchcard", scratchCardFeature.panel);
		panelManager.register("gift", {
			isOpen: isGiftUiOpen,
			close: closeGiftUi,
			position: positionGiftPanels,
			isTarget: (target) => Boolean(
				isGiftUiTarget(target)
				|| shell.getLauncher("gift")?.contains(target)
				|| shell.getLauncher("received-gift")?.contains(target)
			),
		});
		panelManager.register("emoji", emojiFeature.panel);
		panelManager.register("bubble", {
			isOpen: isBubblePanelOpen,
			close: closeBubbleUi,
			position: positionBubblePanelUi,
			isTarget: isBubbleUiTarget,
		});
		panelManager.register("more", shell.getMorePanel());
	}

	function registerPacketRoutes() {
		const route = (content, handler) => packetRouter.register(content, handler);
		route(PRESENCE_CONTENT, handlePresence);
		for (const [content, handler] of redPacketFeature.routes) route(content, handler);
		for (const [content, handler] of scratchCardFeature.routes) route(content, handler);
		for (const [content, handler] of reactions.routes) route(content, handler);
		route(GIFT_CONTENT, handleGiftPacket);
		route(GIFT_ACK_CONTENT, handleGiftAckPacket);
		route(BUBBLE_CONTENT, handleBubblePacket);
		route(BUBBLE_SETTINGS_CONTENT, handleBubbleSettingsPacket);
		route(REQUEST_CONTENT, handleRequestPacket);
		route(CONTENT, handleTransferPacket);
	}

	function onHiddenMessage(data, sender) {
		if (!state.active) return false;
		if (!data || data.Type !== "Hidden") return false;
		observePluginPeer(data, sender);
		if (shouldIgnorePluginPacket(data)) return true;
		return packetRouter.dispatch(data.Content, data, sender);
	}

	function onDocumentPointerDown(event) {
		if (cacheFeature.isOpen()) return;
		const target = event.target;
		if (!(target instanceof Node)) return;
		if (target instanceof Element && target.closest(".contextual-menu, .contextual-menu-backdrop")) return;

		shareFeature.closeIfOutside(target);

		if (!panelManager.isAnyOpen()) return;

		doodleFeature.closeActiveMenuOutside(target);

		const insideV2Toolbar = shell.isToolbarTarget(target);
		const insideCacheLauncher = shell.isLauncherTarget("cache", target);
		const insideShare = shareFeature.isTarget(target);
		if (insideV2Toolbar || insideCacheLauncher || insideShare) return;
		if (panelManager.isInsideAny(target)) return;

		panelManager.closeAll();
	}

	function isEditableTarget(target) {
		if (!(target instanceof Element)) return false;
		if (target.closest("input, textarea, select")) return true;
		return Boolean(target.isContentEditable || target.closest("[contenteditable]"));
	}

	function handleBoardShortcut(event) {
		if (!(event.ctrlKey || event.metaKey) || event.altKey || event.shiftKey) return false;
		const key = String(event.key || "").toLowerCase();
		const action = {
			KeyC: "copy",
			KeyV: "paste",
			KeyZ: "undo",
		}[event.code] || {
			c: "copy",
			v: "paste",
			z: "undo",
		}[key];
		if (!action) return false;
		if (isEditableTarget(event.target)) return false;

		if (isBubblePanelOpen()) {
			if (action === "copy") void copyBubbleBoardToClipboard();
			else if (action === "paste") void insertBubbleImageFromClipboard();
			else undoBubble();
		} else if (doodleFeature.isOpen()) {
			if (action === "copy") void doodleFeature.copyBoard();
			else if (action === "paste") void doodleFeature.pasteBoard();
			else doodleFeature.undo();
		} else {
			return false;
		}

		event.preventDefault();
		event.stopPropagation();
		return true;
	}

	function onDocumentKeyDown(event) {
		if (handleBoardShortcut(event)) return;
		if (event.key !== "Escape") return;
		if (window.ContextualMenu?.isOpen?.()) return;

		if (shareFeature.isOpen()) {
			shareFeature.close();
			return;
		}
		if (shell.isMoreMenuOpen()) {
			shell.closeMoreMenu();
			return;
		}

		if (escapeGiftUi()) return;
		if (emojiFeature.isOpen()) {
			emojiFeature.close();
			return;
		}
		if (isBubblePanelOpen()) {
			closeBubbleUi();
			return;
		}

		if (cacheFeature.isOpen()) {
			cacheFeature.close();
			return;
		}

		if (voiceFeature.isOpen()) {
			voiceFeature.close();
			return;
		}

		if (redPacketFeature.isOpen()) {
			redPacketFeature.close();
			return;
		}
		if (scratchCardFeature.isOpen()) {
			scratchCardFeature.close();
			return;
		}

		if (fileFeature.isOpen()) {
			fileFeature.close();
			return;
		}

		doodleFeature.escape();
	}

	function onWindowResize() {
		doodleFeature.closeMenus();
		shareFeature.close();
		shell.ensureLauncher();
		panelManager.positionOpen();
		doodleFeature.updateTextOverlay();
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
			if (shell.isFloating()) return;
			shell.hideV2Ui();
			return;
		}

		shell.ensureLauncher();
		panelManager.positionOpen();
		panelManager.tickOpen();
		shell.updateV2ToolbarState();
		features.gift.updateBadge();
	}

	function cleanup() {
		state.active = false;
		clearTransferState();
		try {
			state.mod?.unload?.();
		} catch (error) {
			console.warn("[FairyPost] mod unload failed", error);
		}
		state.mod = null;

		cleanupPeerPresence();
		reactions.cleanup();
		doodleFeature.cleanup();
		fileFeature.cleanup();
		voiceFeature.cleanup();
		redPacketFeature.cleanup();
		scratchCardFeature.cleanup();
		cacheFeature.close();
		cleanupGiftUi();
		emojiFeature.cleanup();
		cleanupBubbleUi();
		shareFeature.cleanup();
		clearMediaCardRegistry();
		cacheFeature.cleanup();
		shell.cleanup();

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
		preferenceSettingsFeature.cleanup();
	}

	function installHooks(api) {
		const hook = (name, priority, handler) => {
			try {
				api.hookFunction(name, priority, handler);
			} catch (error) {
				console.warn(`[FairyPost] hook ${name} failed`, error);
			}
		};

		hook("ChatRoomLoad", 10, (args, next) => {
			const result = next(args);
			Promise.resolve(result).then(() => shell.ensureLauncher()).catch(() => {});
			return result;
		});

		hook("ChatRoomRun", 10, (args, next) => {
			const result = next(args);
			uiTick();
			return result;
		});

		hook("ChatRoomUnload", 10, (args, next) => {
			if (shell.isEmbedded()) {
				doodleFeature.close();
				fileFeature.close();
				voiceFeature.cleanup();
				redPacketFeature.cleanup();
				scratchCardFeature.cleanup();
				cacheFeature.close();
				closeGiftUi();
				emojiFeature.close();
				closeBubbleUi();
				shell.removeLauncher();
			}
			clearTransferState();
			return next(args);
		});

		hook("ChatRoomLeave", 5, (args, next) => {
			doodleFeature.close();
			fileFeature.close();
			voiceFeature.cleanup();
			redPacketFeature.cleanup();
			scratchCardFeature.cleanup();
			reactions.clear();
			cacheFeature.close();
			cleanupGiftUi({ preserveReceived: true });
			emojiFeature.cleanup();
			cleanupBubbleUi();
			shareFeature.close();
			shell.removeLauncher();
			return next(args);
		});

		installPeerHooks(api);
		installBubbleHooks(api);
		hook("ServerAccountQueryResult", 10, (args, next) => {
			const result = next(args);
			try {
				handleGiftAccountQueryResult(args[0]);
			} catch {

			}
			return result;
		});
		hook("ServerAccountBeep", 10, (args, next) => {
			const result = next(args);
			try {
				handleGiftBeepPacket(args[0]);
			} catch {

			}
			return result;
		});
	}

	function registerMessageHandler() {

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

		shell.injectStyle();
		installHooks(api);
		registerPanels();
		setGiftPanelCloseOthers(closeOtherPanelsForGift);
		setBubblePanelCloseOthers(closeOtherPanelsForBubble);
		registerPacketRoutes();

		try {
			registerMessageHandler();
		} catch (error) {
			console.error("[FairyPost] message handler registration failed", error);
		}
		reactions.installMenu();
		preferenceSettingsFeature.register();

		state.docPointerHandler = onDocumentPointerDown;
		state.keyHandler = onDocumentKeyDown;
		state.focusHandler = onDocumentFocusIn;
		state.resizeHandler = onWindowResize;

		document.addEventListener("pointerdown", state.docPointerHandler, true);
		document.addEventListener("keydown", state.keyHandler, true);
		document.addEventListener("focusin", state.focusHandler, true);
		window.addEventListener("resize", state.resizeHandler);

		window.addEventListener("beforeunload", cleanup, { once: true });

		setTimeout(() => shell.ensureLauncher(), 0);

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
		open: () => doodleFeature.open(),
		close: () => doodleFeature.close(),
		clear: () => doodleFeature.resetCanvas(),
		send: () => doodleFeature.sendDoodle(),
		destroy: cleanup,
		state: () => {
			const doodle = doodleFeature.getState();
			const transferStats = getTransferStats();
			return {
				version: MOD_VERSION,
				inRoom: Boolean(window.ChatRoomData),
				open: doodle.open,
				boardW: doodle.boardW,
				boardH: doodle.boardH,
				dirty: doodle.dirty,
				sending: state.sending,
				imageLoading: doodle.imageLoading,
				textSize: doodle.textSize,
				texting: doodle.texting,
				textStage: doodle.textStage,
				placementStage: doodle.placementStage,
				fileOpen: fileFeature.isOpen(),
				fileSelected: fileFeature.hasSelection(),
				fileSize: fileFeature.getSelectedSize(),
				mediaCards: getMediaCardCount(),
				cacheOpen: cacheFeature.isOpen(),
				peers: getPeerCount(),
				peerIcons: getPeerIconCount(),
				incomingTransfers: transferStats.incoming,
				outgoingTransfers: transferStats.outgoing,
				registered: Boolean(state.mod),
			};
		},
	};

export function startApp() {
	void boot();
}
