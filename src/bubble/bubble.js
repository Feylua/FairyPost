import {
	BUBBLE_LAUNCHER_ID,
	BUBBLE_PANEL_ID,
	BUBBLE_SIZE_LIMIT,
	BUBBLE_CONTENT,
	BUBBLE_SETTINGS_CONTENT,
	PROTO,
	MOD_VERSION,
	BASE64_RE,
	V2_TOOLBAR_ID,
	BRUSH_SIZES,
	BRUSH_COLORS,
	TOOL_DEFS,
	DEFAULT_BRUSH_WIDTH,
	DEFAULT_BRUSH_COLOR,
	DEFAULT_TEXT_SIZE,
	TEXT_SIZES,
	TEXT_PAD,
	IMAGE_FILE_ACCEPT,
	MAX_IMAGE_PIXELS,
	MAX_IMAGE_FILE_BYTES,
	MAX_CROP_DIMENSION,
	STAGE_PAD,
	CROP_MIN_SIZE,
} from "../constants.js";
import { clamp, base64ToBytes } from "../core/utils.js";
import { state } from "../core/state.js";
import { decodeImageSource, saveCanvasImage } from "../core/image.js";
import { BUBBLE_MASK_PATH } from "./bubble-mask.js";

const BUBBLE_ICON_REPO = "Feylua/FairyPost";
const BUBBLE_ICON_BRANCH = "main";
const BUBBLE_ICON_PATH = "icon/bubble.png";

const BOARD_SIZE = 256;
const BUBBLE_IMAGE_SIZE = BOARD_SIZE;
const BASE_CHARACTER_CANVAS_WIDTH = 500;
const BASE_CHARACTER_CENTER_X = BASE_CHARACTER_CANVAS_WIDTH / 2;
// v1.6.0+: posX is an offset from the character canvas center; Y is a canvas Y position.
const DEFAULT_HEAD_SETTINGS = {
	posX: 0,
	posY: -100,
	scaleX: 1,
	scaleY: 1,
};
const MIN_HEAD_SCALE = 0.01;
const MAX_HEAD_SCALE = 10;
const HISTORY_LIMIT = 3;
const TOOLBAR_ID = "fairy-post-bubble-toolbar";
const CANVAS_ID = "fairy-post-bubble-canvas";
const PREVIEW_ID = "fairy-post-bubble-preview";
const IMAGE_INPUT_ID = "fairy-post-bubble-image-input";
const SIZE_METER_ID = "fairy-post-bubble-size-meter";
const SIZE_TRACK_ID = "fairy-post-bubble-size-track";
const SIZE_FILL_ID = "fairy-post-bubble-size-fill";
const SIZE_TEXT_ID = "fairy-post-bubble-size-text";
const STATUS_ID = "fairy-post-bubble-status";

const bubble = {
	panel: null,
	canvas: null,
	ctx: null,
	preview: null,
	previewCtx: null,
	toolbar: null,
	imageInput: null,
	tool: "brush",
	size: DEFAULT_BRUSH_WIDTH,
	color: DEFAULT_BRUSH_COLOR,
	textSize: DEFAULT_TEXT_SIZE,
	drawing: false,
	startX: 0,
	startY: 0,
	lastX: 0,
	lastY: 0,
	snapshot: null,
	history: [],
	dirty: false,
	sizeTimer: null,
	statusTimer: null,
	textEditor: null,
	imageLoading: false,
	backgroundUrl: "",
	backgroundImage: null,
	backgroundLoadPromise: null,
	canvasOwners: new WeakMap(),
	layerStatus: new WeakMap(),
	savedContentBase64: "",
	savedContentImage: null,
	remoteBubbles: new Map(),
	imageCache: new Map(),
	imageSequence: 0,
	headConfirmed: { ...DEFAULT_HEAD_SETTINGS },
	headDraft: { ...DEFAULT_HEAD_SETTINGS },
	headSettingsDirty: false,
	cacheTimer: null,
	placement: null,
	placementDrag: null,
	closeOthers: null,
	documentPointerHandler: null,
};

let bubbleLayerEnabled = false;

function formatKb(value) {
	return `${(Math.max(0, value) / 1024).toFixed(1)}KB`;
}

function getBubbleFontFamily() {
	try {
		const family = getComputedStyle(document.body).fontFamily;
		if (family) return family;
	} catch {
		/* ignore */
	}
	return "Arial, Helvetica, sans-serif";
}

async function fetchBubbleIconRevision() {
	const controller = new AbortController();
	const timer = setTimeout(() => controller.abort(), 8000);
	try {
		const response = await fetch(
			`https://api.github.com/repos/${BUBBLE_ICON_REPO}/commits?sha=${BUBBLE_ICON_BRANCH}&path=${encodeURIComponent(BUBBLE_ICON_PATH)}&per_page=1`,
			{ cache: "no-store", signal: controller.signal }
		);
		if (!response.ok) throw new Error(`HTTP ${response.status}`);
		const data = await response.json();
		const sha = data?.[0]?.sha;
		if (typeof sha !== "string" || !/^[0-9a-f]{40}$/i.test(sha)) {
			throw new Error("GitHub 未返回有效版本");
		}
		return sha;
	} finally {
		clearTimeout(timer);
	}
}

async function fetchBubbleBackground(url) {
	const response = await fetch(url, { cache: "force-cache" });
	if (!response.ok) throw new Error(`HTTP ${response.status}`);
	const blob = await response.blob();
	if (blob.type && !blob.type.startsWith("image/")) {
		throw new Error("气泡背景不是图片");
	}
	return URL.createObjectURL(blob);
}

function loadBubbleBackgroundImage(url) {
	return new Promise((resolve, reject) => {
		const image = new Image();
		image.decoding = "async";
		image.onload = () => resolve(image);
		image.onerror = () => reject(new Error("气泡背景加载失败"));
		image.src = url;
	});
}

function applyBubbleBackground() {
	if (!bubble.preview || !bubble.backgroundUrl) return;
	bubble.preview.style.backgroundImage = `url("${bubble.backgroundUrl}")`;
	bubble.preview.style.backgroundSize = `${BOARD_SIZE}px ${BOARD_SIZE}px`;
	bubble.preview.style.backgroundPosition = "center";
	bubble.preview.style.backgroundRepeat = "no-repeat";
	bubble.preview.style.backgroundColor = "transparent";
}

async function loadBubbleBackground() {
	if (bubble.backgroundUrl) {
		if (!bubble.backgroundImage) {
			try {
				bubble.backgroundImage = await loadBubbleBackgroundImage(bubble.backgroundUrl);
				rebuildAllBubbleCharacters();
			} catch {
				/* keep the CSS background only */
			}
		}
		applyBubbleBackground();
		return bubble.backgroundUrl;
	}
	if (bubble.backgroundLoadPromise) return bubble.backgroundLoadPromise;
	bubble.backgroundLoadPromise = (async () => {
		let revision = BUBBLE_ICON_BRANCH;
		try {
			revision = await fetchBubbleIconRevision();
		} catch (error) {
			console.warn("[FairyPost] bubble icon revision failed", error);
		}
		const candidates = [
			`https://cdn.jsdelivr.net/gh/${BUBBLE_ICON_REPO}@${revision}/${BUBBLE_ICON_PATH}`,
			`https://raw.githubusercontent.com/${BUBBLE_ICON_REPO}/${revision}/${BUBBLE_ICON_PATH}`,
		];
		for (const url of candidates) {
			let objectUrl = "";
			try {
				objectUrl = await fetchBubbleBackground(url);
				const image = await loadBubbleBackgroundImage(objectUrl);
				bubble.backgroundUrl = objectUrl;
				bubble.backgroundImage = image;
				applyBubbleBackground();
				rebuildAllBubbleCharacters();
				return objectUrl;
			} catch {
				if (objectUrl) URL.revokeObjectURL(objectUrl);
				/* try next source */
			}
		}
		console.warn("[FairyPost] bubble background unavailable");
		return "";
	})().finally(() => {
		bubble.backgroundLoadPromise = null;
	});
	return bubble.backgroundLoadPromise;
}

function selfMemberNumber() {
	return Number(window.Player?.MemberNumber) || 0;
}

function findBubbleCharacter(member) {
	const self = selfMemberNumber();
	if (member === self) return window.Player || null;
	for (const list of [window.ChatRoomCharacter, window.ChatRoomCharacterDrawlist]) {
		if (!Array.isArray(list)) continue;
		const found = list.find((C) => Number(C?.MemberNumber) === member);
		if (found) return found;
	}
	return null;
}

function rebuildBubbleCharacter(member) {
	const C = findBubbleCharacter(member);
	if (!C) return;
	try {
		if (typeof window.CharacterLoadCanvas === "function") {
			window.CharacterLoadCanvas(C);
		} else {
			C.MustDraw = true;
		}
	} catch {
		C.MustDraw = true;
	}
}

function rebuildAllBubbleCharacters() {
	rebuildBubbleCharacter(selfMemberNumber());
	for (const member of bubble.remoteBubbles.keys()) {
		rebuildBubbleCharacter(member);
	}
}

function isInRoom() {
	return Boolean(window.ChatRoomData) && typeof window.ServerSend === "function";
}

function sendBubbleState(target = 0) {
	if (!isInRoom()) return false;
	const content = bubble.savedContentBase64 || "";
	if (content && content.length > BUBBLE_SIZE_LIMIT) return false;
	const member = Number(target) || 0;
	if (member && member === selfMemberNumber()) return false;

	const entry = {
		Tag: BUBBLE_CONTENT,
		V: PROTO,
		MV: MOD_VERSION,
		Has: Boolean(content),
		D: content,
		PX: bubble.headConfirmed.posX,
		PY: bubble.headConfirmed.posY,
		SX: bubble.headConfirmed.scaleX,
		SY: bubble.headConfirmed.scaleY,
	};
	const message = {
		Type: "Hidden",
		Content: BUBBLE_CONTENT,
		Dictionary: [entry],
	};
	if (member) {
		entry.To = member;
		message.Target = member;
	}
	try {
		window.ServerSend("ChatRoomChat", message);
		return true;
	} catch (error) {
		console.warn("[FairyPost] bubble packet send failed", error);
		return false;
	}
}

function announceBubble() {
	return sendBubbleState();
}

function sendBubbleHeadSettings(target = 0) {
	if (!isInRoom()) return false;
	const member = Number(target) || 0;
	if (member && member === selfMemberNumber()) return false;
	const entry = {
		Tag: BUBBLE_SETTINGS_CONTENT,
		V: PROTO,
		MV: MOD_VERSION,
		Has: Boolean(bubble.savedContentBase64),
		PX: bubble.headConfirmed.posX,
		PY: bubble.headConfirmed.posY,
		SX: bubble.headConfirmed.scaleX,
		SY: bubble.headConfirmed.scaleY,
	};
	const message = {
		Type: "Hidden",
		Content: BUBBLE_SETTINGS_CONTENT,
		Dictionary: [entry],
	};
	if (member) {
		entry.To = member;
		message.Target = member;
	}
	try {
		window.ServerSend("ChatRoomChat", message);
		return true;
	} catch (error) {
		console.warn("[FairyPost] bubble settings packet send failed", error);
		return false;
	}
}

function parseBubbleSetting(value, fallback, min = -Infinity, max = Infinity) {
	const number = Number(value);
	if (!Number.isFinite(number)) return fallback;
	return clamp(number, min, max);
}

function readBubbleHeadSettings(entry) {
	return {
		posX: parseBubbleSetting(entry.PX, DEFAULT_HEAD_SETTINGS.posX),
		posY: parseBubbleSetting(entry.PY, DEFAULT_HEAD_SETTINGS.posY),
		scaleX: parseBubbleSetting(entry.SX, DEFAULT_HEAD_SETTINGS.scaleX, MIN_HEAD_SCALE, MAX_HEAD_SCALE),
		scaleY: parseBubbleSetting(entry.SY, DEFAULT_HEAD_SETTINGS.scaleY, MIN_HEAD_SCALE, MAX_HEAD_SCALE),
	};
}

function removeBubbleImageKey(imageKey) {
	const cached = bubble.imageCache.get(imageKey);
	bubble.imageCache.delete(imageKey);
	if (!cached?.image) return;
	cached.image.onerror = null;
	try {
		cached.image.src = "";
	} catch {
		/* ignore */
	}
}

function removeBubbleRemote(member) {
	const entry = bubble.remoteBubbles.get(member);
	if (!entry) return;
	bubble.remoteBubbles.delete(member);
	if (entry.imageKey) removeBubbleImageKey(entry.imageKey);
	rebuildBubbleCharacter(member);
}

function cleanupUnreferencedBubbleImages() {
	const referenced = new Set();
	for (const [member, entry] of bubble.remoteBubbles) {
		if (entry.imageKey && bubble.imageCache.has(entry.imageKey)) {
			referenced.add(entry.imageKey);
		} else {
			bubble.remoteBubbles.delete(member);
		}
	}
	for (const key of Array.from(bubble.imageCache.keys())) {
		if (!referenced.has(key)) removeBubbleImageKey(key);
	}
}

function getVisibleBubbleMembers() {
	if (!window.ChatRoomData) return new Set();
	const list = Array.isArray(window.ChatRoomCharacter)
		? window.ChatRoomCharacter
		: (Array.isArray(window.ChatRoomCharacterDrawlist) ? window.ChatRoomCharacterDrawlist : null);
	if (!list) return null;
	const visible = new Set();
	for (const C of list) {
		const member = Number(C?.MemberNumber) || 0;
		if (member && member !== selfMemberNumber()) visible.add(member);
	}
	return visible;
}

function syncBubbleRemoteVisibility(now = Date.now()) {
	const visible = getVisibleBubbleMembers();
	if (!visible) return;
	for (const [member, entry] of bubble.remoteBubbles) {
		if (visible.has(member)) {
			entry.awaySince = null;
		} else if (!entry.awaySince) {
			entry.awaySince = now;
		}
	}
}

function markAllBubbleRemoteAway(now = Date.now()) {
	for (const entry of bubble.remoteBubbles.values()) {
		if (!entry.awaySince) entry.awaySince = now;
	}
}

function pruneBubbleRemoteCache(now = Date.now()) {
	syncBubbleRemoteVisibility(now);
	for (const [member, entry] of Array.from(bubble.remoteBubbles)) {
		if (entry.awaySince && now - entry.awaySince >= 60_000) {
			removeBubbleRemote(member);
		}
	}
	cleanupUnreferencedBubbleImages();
}

export function cleanupBubbleImageCache() {
	syncBubbleRemoteVisibility();
	const visible = getVisibleBubbleMembers();
	if (visible) {
		for (const member of Array.from(bubble.remoteBubbles.keys())) {
			if (!visible.has(member)) removeBubbleRemote(member);
		}
	}
	cleanupUnreferencedBubbleImages();
}

export function handleBubblePacket(data, sender) {
	if (!data || data.Content !== BUBBLE_CONTENT) return false;
	const member = Number(sender?.MemberNumber) || 0;
	if (!member || member === selfMemberNumber()) return true;

	const entry = Array.isArray(data.Dictionary)
		? data.Dictionary.find((item) => item && item.Tag === BUBBLE_CONTENT)
		: null;
	if (!entry || entry.V !== PROTO) return true;

	const base64 = typeof entry.D === "string" ? entry.D : "";
	if (!entry.Has || !base64) {
		removeBubbleRemote(member);
		return true;
	}
	if (base64.length > BUBBLE_SIZE_LIMIT || !BASE64_RE.test(base64)) return true;

	const settings = readBubbleHeadSettings(entry);
	removeBubbleRemote(member);
	const imageKey = `${member}:${++bubble.imageSequence}`;
	const image = new Image();
	image.decoding = "async";
	image.onload = () => {
		if (bubble.imageCache.get(imageKey)?.image === image) {
			rebuildBubbleCharacter(member);
		}
	};
	image.onerror = () => {
		if (bubble.remoteBubbles.get(member)?.imageKey === imageKey) {
			removeBubbleRemote(member);
		} else if (bubble.imageCache.get(imageKey)?.image === image) {
			removeBubbleImageKey(imageKey);
		}
	};
	image.src = `data:image/png;base64,${base64}`;
	bubble.imageCache.set(imageKey, { image, receivedAt: Date.now() });
	bubble.remoteBubbles.set(member, {
		imageKey,
		...settings,
		awaySince: null,
		at: Date.now(),
	});
	return true;
}

export function handleBubbleSettingsPacket(data, sender) {
	if (!data || data.Content !== BUBBLE_SETTINGS_CONTENT) return false;
	const member = Number(sender?.MemberNumber) || 0;
	if (!member || member === selfMemberNumber()) return true;

	const entry = Array.isArray(data.Dictionary)
		? data.Dictionary.find((item) => item && item.Tag === BUBBLE_SETTINGS_CONTENT)
		: null;
	if (!entry || entry.V !== PROTO) return true;
	if (!entry.Has) {
		removeBubbleRemote(member);
		return true;
	}

	const current = bubble.remoteBubbles.get(member);
	if (!current) return true;
	if (!bubble.imageCache.has(current.imageKey)) {
		bubble.remoteBubbles.delete(member);
		return true;
	}
	Object.assign(current, readBubbleHeadSettings(entry), { awaySince: null });
	rebuildBubbleCharacter(member);
	return true;
}

function getCharacterCanvasUpperOverflow() {
	try {
		if (typeof CanvasUpperOverflow === "number") return CanvasUpperOverflow;
	} catch {
		/* use the known default */
	}
	return 700;
}

function getCharacterCanvasWidth(C) {
	const width = Number(C?.Canvas?.width);
	return Number.isFinite(width) && width > 0 ? width : BASE_CHARACTER_CANVAS_WIDTH;
}

function getBubbleLayerData(C) {
	const member = Number(C?.MemberNumber) || 0;
	if (!member || !bubble.backgroundImage) return null;
	const isSelf = member === selfMemberNumber();
	const settings = isSelf ? bubble.headDraft : bubble.remoteBubbles.get(member);
	const content = isSelf
		? bubble.savedContentImage
		: bubble.imageCache.get(settings?.imageKey)?.image;
	if (!settings || !content) return null;
	const background = bubble.backgroundImage;
	if (!background.complete || !background.naturalWidth) return null;
	if (!content.complete || !content.naturalWidth) return null;

	const headPosX = parseBubbleSetting(settings.posX, DEFAULT_HEAD_SETTINGS.posX);
	const headPosY = parseBubbleSetting(settings.posY, DEFAULT_HEAD_SETTINGS.posY);
	const headScaleX = parseBubbleSetting(settings.scaleX, DEFAULT_HEAD_SETTINGS.scaleX, MIN_HEAD_SCALE, MAX_HEAD_SCALE);
	const headScaleY = parseBubbleSetting(settings.scaleY, DEFAULT_HEAD_SETTINGS.scaleY, MIN_HEAD_SCALE, MAX_HEAD_SCALE);
	return {
		background,
		content,
		posX: headPosX,
		posY: headPosY,
		width: BUBBLE_IMAGE_SIZE * headScaleX,
		height: BUBBLE_IMAGE_SIZE * headScaleY,
	};
}

function drawBubbleOnCharacterCanvas(C) {
	if (!C) return false;
	const data = getBubbleLayerData(C);
	if (!data) {
		bubble.layerStatus.set(C, false);
		return false;
	}
	const y = getCharacterCanvasUpperOverflow() + data.posY;
	let drawn = false;

	try {
		for (const canvas of [C.Canvas, C.CanvasBlink]) {
			const ctx = canvas?.getContext("2d");
			if (!ctx) continue;
			const canvasWidth = Number(canvas.width) || getCharacterCanvasWidth(C);
			const x = canvasWidth / 2 + data.posX;
			ctx.save();
			ctx.globalCompositeOperation = "source-over";
			ctx.drawImage(data.background, x, y, data.width, data.height);
			ctx.drawImage(data.content, x, y, data.width, data.height);
			ctx.restore();
			drawn = true;
		}
	} catch {
		bubble.layerStatus.set(C, false);
		return false;
	}

	if (drawn) {
		if (C.Canvas) bubble.canvasOwners.set(C.Canvas, C);
		if (C.CanvasBlink) bubble.canvasOwners.set(C.CanvasBlink, C);
	}
	bubble.layerStatus.set(C, drawn);
	return drawn;
}

function onBubbleCharacterDraw(args, next) {
	try {
		const source = args[0];
		const options = args[4];
		if (source instanceof HTMLCanvasElement && window.CurrentScreen === "ChatRoom"
			&& options && Array.isArray(options.SourcePos) && options.SourcePos.length >= 4
			&& !options.Invert && Number.isFinite(Number(options.SourcePos[3]))) {
			const C = bubble.canvasOwners.get(source);
			if (C) {
				const data = getBubbleLayerData(C);
				const yStart = Number(options.SourcePos[1]);
				if (data && Number.isFinite(yStart)) {
					const bubbleTop = getCharacterCanvasUpperOverflow() + data.posY;
					const extra = Math.max(0, yStart - Math.max(0, bubbleTop));
					const heightRatio = Number(C.HeightRatio) || 1;
					const zoom = Number(options.Width) / (getCharacterCanvasWidth(C) * heightRatio);
					if (extra > 0.01 && zoom > 0 && Number.isFinite(Number(options.Height))) {
						const shift = extra * heightRatio * zoom;
						args[3] = Number(args[3]) - shift;
						args[4] = {
							...options,
							SourcePos: [
								options.SourcePos[0],
								yStart - extra,
								options.SourcePos[2],
								Number(options.SourcePos[3]) + extra,
							],
							Height: Number(options.Height) + shift,
						};
					}
				}
			}
		}
	} catch {
		/* ignore crop extension failures */
	}
	return next(args);
}

function drawBubbleOverhead(C, x, y, zoom) {
	const member = Number(C?.MemberNumber) || 0;
	if (!member || !bubble.backgroundUrl) return;
	if (typeof window.DrawImageResize !== "function") return;

	const isSelf = member === selfMemberNumber();
	const settings = isSelf ? bubble.headDraft : bubble.remoteBubbles.get(member);
	const content = isSelf
		? bubble.savedContentImage
		: bubble.imageCache.get(settings?.imageKey)?.image;
	if (!settings || !content) return;

	const heightRatio = Number(C?.HeightRatio) || 1;
	let xOffset = 500 * (1 - heightRatio) / 2;
	let yOffset = 1000 * (1 - heightRatio) * Number(C?.HeightRatioProportion ?? 1)
		- (Number(C?.HeightModifier) || 0) * heightRatio;
	try {
		if (typeof window.CharacterAppearanceXOffset === "function") {
			xOffset = window.CharacterAppearanceXOffset(C, heightRatio);
		}
		if (typeof window.CharacterAppearanceYOffset === "function") {
			yOffset = window.CharacterAppearanceYOffset(C, heightRatio);
		}
	} catch {
		/* fall back to the native offset formula */
	}
	const headPosX = parseBubbleSetting(settings.posX, DEFAULT_HEAD_SETTINGS.posX);
	const headPosY = parseBubbleSetting(settings.posY, DEFAULT_HEAD_SETTINGS.posY);
	const headScaleX = parseBubbleSetting(settings.scaleX, DEFAULT_HEAD_SETTINGS.scaleX, MIN_HEAD_SCALE, MAX_HEAD_SCALE);
	const headScaleY = parseBubbleSetting(settings.scaleY, DEFAULT_HEAD_SETTINGS.scaleY, MIN_HEAD_SCALE, MAX_HEAD_SCALE);
	// The overhead path uses screen coordinates; its character center stays in the 500-width basis.
	const left = x + (xOffset + (BASE_CHARACTER_CENTER_X + headPosX) * heightRatio) * zoom;
	const top = y + (yOffset + headPosY * heightRatio) * zoom;
	const width = BUBBLE_IMAGE_SIZE * headScaleX * heightRatio * zoom;
	const height = BUBBLE_IMAGE_SIZE * headScaleY * heightRatio * zoom;
	window.DrawImageResize(bubble.backgroundUrl, left, top, width, height);
	window.DrawImageResize(content, left, top, width, height);
}

export function installBubbleHooks(api) {
	const hook = (name, priority, handler) => {
		try {
			api.hookFunction(name, priority, handler);
			return true;
		} catch (error) {
			console.warn(`[FairyPost] bubble hook ${name} failed`, error);
			return false;
		}
	};

	const layerHook = hook("CharacterAppearanceBuildCanvas", 10, (args, next) => {
		const result = next(args);
		if (bubbleLayerEnabled) {
			try {
				drawBubbleOnCharacterCanvas(args[0]);
			} catch (error) {
				console.warn("[FairyPost] bubble character layer draw failed", error);
			}
		}
		return result;
	});
	const cropHook = layerHook ? hook("DrawImageEx", 10, onBubbleCharacterDraw) : false;
	bubbleLayerEnabled = Boolean(layerHook && cropHook);
	hook("ChatRoomCharacterViewDrawOverlay", 10, (args, next) => {
		try {
			const C = args[0];
			if (!bubbleLayerEnabled || !C || bubble.layerStatus.get(C) !== true) {
				drawBubbleOverhead(args[0], args[1], args[2], args[3]);
			}
		} catch (error) {
			console.warn("[FairyPost] bubble overhead draw failed", error);
		}
		return next(args);
	});

	hook("ChatRoomSync", 5, (args, next) => {
		const result = next(args);
		Promise.resolve(result)
			.then(() => {
				syncBubbleRemoteVisibility();
				void loadBubbleBackground();
				announceBubble();
			})
			.catch(() => {});
		return result;
	});

	hook("ChatRoomSyncMemberJoin", 10, (args, next) => {
		const result = next(args);
		try {
			const C = args?.[0];
			const member = Number(C?.MemberNumber || C?.SourceMemberNumber || C) || 0;
			if (member && member !== selfMemberNumber()) {
				const entry = bubble.remoteBubbles.get(member);
				if (entry) {
					entry.awaySince = null;
					rebuildBubbleCharacter(member);
				}
				sendBubbleState(member);
			}
		} catch {
			/* ignore */
		}
		return result;
	});

	hook("ChatRoomSyncMemberLeave", 10, (args, next) => {
		try {
			const raw = args?.[0];
			const member = Number(raw?.SourceMemberNumber || raw?.MemberNumber || raw) || 0;
			if (member) {
				const entry = bubble.remoteBubbles.get(member);
				if (entry && !entry.awaySince) entry.awaySince = Date.now();
			}
		} catch {
			/* ignore */
		}
		return next(args);
	});

	hook("ChatRoomUnload", 10, (args, next) => {
		markAllBubbleRemoteAway();
		return next(args);
	});

	hook("ChatRoomLeave", 10, (args, next) => {
		markAllBubbleRemoteAway();
		return next(args);
	});

	if (!bubble.cacheTimer) {
		bubble.cacheTimer = window.setInterval(() => {
			try {
				pruneBubbleRemoteCache();
			} catch {
				/* ignore */
			}
		}, 10_000);
	}

	rebuildAllBubbleCharacters();
	void loadBubbleBackground();
	setTimeout(() => {
		if (isInRoom()) announceBubble();
	}, 1200);
}

export function setBubblePanelCloseOthers(callback) {
	bubble.closeOthers = typeof callback === "function" ? callback : null;
}

function closeOtherPanelsForBubble() {
	try {
		bubble.closeOthers?.();
	} catch {
		/* ignore */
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

function getBubbleAnchor() {
	if (state.uiMode === "embedded") {
		return document.querySelector(`#${V2_TOOLBAR_ID} [data-v2-panel="bubble"]`);
	}
	return state.bubbleLauncher;
}

function positionBubblePanel() {
	const panel = bubble.panel;
	if (!panel || panel.hidden) return;
	const anchor = getBubbleAnchor();
	if (!anchor) return;
	const rect = anchor.getBoundingClientRect();
	const panelWidth = panel.offsetWidth || 668;
	panel.style.left = `${Math.max(8, Math.min(rect.left, window.innerWidth - panelWidth - 8))}px`;
	panel.style.top = "auto";
	panel.style.bottom = `${Math.max(8, window.innerHeight - rect.top + 8)}px`;
	panel.style.maxHeight = `${Math.max(180, rect.top - 16)}px`;
}

export function positionBubblePanelUi() {
	positionBubblePanel();
}

function closeBubbleMenus() {
	if (!bubble.toolbar) return;
	for (const menu of bubble.toolbar.querySelectorAll(".fairy-post-menu")) {
		menu.hidden = true;
	}
	for (const button of bubble.toolbar.querySelectorAll("[data-bubble-menu]")) {
		button.setAttribute("aria-expanded", "false");
	}
}

function setBubbleStatus(text) {
	if (!bubble.panel) return;
	const status = bubble.panel.querySelector(`#${STATUS_ID}`);
	if (!status) return;
	const content = status.querySelector("span");
	if (content) content.textContent = text || "";
	status.hidden = !text;
	if (bubble.statusTimer) {
		clearTimeout(bubble.statusTimer);
		bubble.statusTimer = null;
	}
	if (text) {
		bubble.statusTimer = setTimeout(() => {
			if (bubble.panel && !bubble.panel.hidden) setBubbleStatus("");
		}, 2200);
	}
}

function updateBubbleStatus() {
	/* status is intentionally short-lived */
}

function updateBubbleUndoButton() {
	if (!bubble.toolbar) return;
	const button = bubble.toolbar.querySelector('[data-bubble-action="undo"]');
	if (!button) return;
	button.textContent = `撤销 ${bubble.history.length}/${HISTORY_LIMIT}`;
	button.disabled = bubble.history.length === 0;
}

function updateBubbleSaveButton() {
	if (!bubble.toolbar) return;
	const button = bubble.toolbar.querySelector('[data-bubble-action="save"]');
	if (button) button.disabled = !bubble.dirty;
}

function setBubbleDirty(value) {
	bubble.dirty = Boolean(value);
	updateBubbleSaveButton();
}

function restoreBubblePreviewContent() {
	if (!bubble.previewCtx) return;
	const image = bubble.savedContentImage;
	if (!image) return;
	const draw = () => {
		if (!bubble.previewCtx || bubble.savedContentImage !== image) return;
		bubble.previewCtx.clearRect(0, 0, BOARD_SIZE, BOARD_SIZE);
		bubble.previewCtx.drawImage(image, 0, 0);
	};
	if (image.complete) {
		if (image.naturalWidth) draw();
	} else {
		image.addEventListener("load", draw, { once: true });
	}
}

function applyBubbleHeadSetting(key, value) {
	if (!(key in bubble.headDraft) || !Number.isFinite(value)) return false;
	bubble.headDraft[key] = key.startsWith("scale")
		? clamp(value, MIN_HEAD_SCALE, MAX_HEAD_SCALE)
		: value;
	bubble.headSettingsDirty = true;
	return true;
}

function isBubbleHeadSettingsChanged() {
	const confirmed = bubble.headConfirmed;
	const draft = bubble.headDraft;
	return draft.posX !== confirmed.posX
		|| draft.posY !== confirmed.posY
		|| draft.scaleX !== confirmed.scaleX
		|| draft.scaleY !== confirmed.scaleY;
}

function updateBubbleHeadConfirmButton() {
	const button = bubble.panel?.querySelector('[data-bubble-action="confirm-settings"]');
	if (button) button.disabled = !isBubbleHeadSettingsChanged();
}

function syncBubbleHeadSettingInputs() {
	if (!bubble.panel) return;
	for (const input of bubble.panel.querySelectorAll("[data-bubble-setting]")) {
		const key = input.dataset.bubbleSetting;
		if (key in bubble.headDraft) input.value = String(bubble.headDraft[key]);
	}
	updateBubbleHeadConfirmButton();
}

function resetBubbleHeadDraft() {
	const changed = isBubbleHeadSettingsChanged();
	bubble.headDraft = { ...bubble.headConfirmed };
	bubble.headSettingsDirty = false;
	syncBubbleHeadSettingInputs();
	if (changed) rebuildBubbleCharacter(selfMemberNumber());
}

function discardBubbleHeadDraft() {
	if (!bubble.headSettingsDirty) return;
	const changed = isBubbleHeadSettingsChanged();
	bubble.headDraft = { ...bubble.headConfirmed };
	bubble.headSettingsDirty = false;
	syncBubbleHeadSettingInputs();
	if (changed) rebuildBubbleCharacter(selfMemberNumber());
}

function confirmBubbleHeadSettings() {
	if (!isBubbleHeadSettingsChanged()) return;
	bubble.headConfirmed = { ...bubble.headDraft };
	bubble.headSettingsDirty = false;
	syncBubbleHeadSettingInputs();
	sendBubbleHeadSettings();
}

function onBubbleSettingsInput(event) {
	if (!bubble.panel || bubble.panel.hidden) return;
	const input = event.target?.closest?.("[data-bubble-setting]");
	if (!input || !bubble.panel?.contains(input)) return;
	const key = input.dataset.bubbleSetting;
	if (!applyBubbleHeadSetting(key, input.valueAsNumber)) return;
	updateBubbleHeadConfirmButton();
	rebuildBubbleCharacter(selfMemberNumber());
}

function onBubbleSettingsChange(event) {
	if (!bubble.panel || bubble.panel.hidden) return;
	const input = event.target?.closest?.("[data-bubble-setting]");
	if (!input || !bubble.panel?.contains(input)) return;
	const key = input.dataset.bubbleSetting;
	if (!(key in bubble.headDraft)) return;
	applyBubbleHeadSetting(key, input.valueAsNumber);
	input.value = String(bubble.headDraft[key]);
	updateBubbleHeadConfirmButton();
	rebuildBubbleCharacter(selfMemberNumber());
}

function pushBubbleHistory(snapshot = null, dirtyBefore = bubble.dirty) {
	if (!bubble.ctx) return;
	let imageData = snapshot;
	if (!imageData) {
		try {
			imageData = bubble.ctx.getImageData(0, 0, BOARD_SIZE, BOARD_SIZE);
		} catch {
			return;
		}
	}
	bubble.history.push({ imageData, dirty: Boolean(dirtyBefore) });
	if (bubble.history.length > HISTORY_LIMIT) bubble.history.shift();
	updateBubbleUndoButton();
}

function scheduleBubbleSizeUpdate() {
	if (bubble.sizeTimer) return;
	bubble.sizeTimer = setTimeout(() => {
		bubble.sizeTimer = null;
		updateBubbleSizeMeter();
	}, 60);
}

function createBubbleClippedCanvas(source = bubble.canvas) {
	if (!source) return null;
	const canvas = document.createElement("canvas");
	canvas.width = BOARD_SIZE;
	canvas.height = BOARD_SIZE;
	const ctx = canvas.getContext("2d");
	if (!ctx) return null;
	try {
		const mask = new Path2D(BUBBLE_MASK_PATH);
		ctx.save();
		ctx.clip(mask);
		ctx.drawImage(source, 0, 0);
		ctx.restore();
		return canvas;
	} catch {
		return null;
	}
}

function updateBubbleSizeMeter() {
	if (!bubble.panel || !bubble.canvas) return;
	const fillElement = bubble.panel.querySelector(`#${SIZE_FILL_ID}`);
	const textElement = bubble.panel.querySelector(`#${SIZE_TEXT_ID}`);
	const meter = bubble.panel.querySelector(`#${SIZE_METER_ID}`);
	if (!fillElement || !textElement || !meter) return;

	let base64Length = 0;
	try {
		const clipped = createBubbleClippedCanvas();
		if (!clipped) throw new Error("裁剪失败");
		const dataUrl = clipped.toDataURL("image/png");
		const comma = dataUrl.indexOf(",");
		base64Length = comma >= 0 ? dataUrl.length - comma - 1 : 0;
	} catch {
		fillElement.style.width = "100%";
		fillElement.style.background = "#e53935";
		textElement.textContent = `--/${formatKb(BUBBLE_SIZE_LIMIT)}`;
		return;
	}

	const ratio = BUBBLE_SIZE_LIMIT > 0 ? base64Length / BUBBLE_SIZE_LIMIT : 0;
	const width = Math.max(0, Math.min(1, ratio)) * 100;
	let color = "#43a047";
	if (ratio >= 2 / 3) color = "#e53935";
	else if (ratio >= 1 / 3) color = "#fdd835";

	fillElement.style.width = `${width.toFixed(1)}%`;
	fillElement.style.background = color;
	textElement.textContent = `${formatKb(base64Length)}/${formatKb(BUBBLE_SIZE_LIMIT)}`;
	meter.setAttribute("aria-valuenow", String(base64Length));
	meter.setAttribute("aria-valuetext", textElement.textContent);
}

function updateBubbleColorButton() {
	if (!bubble.toolbar) return;
	const swatch = bubble.toolbar.querySelector(".fairy-post-swatch");
	if (swatch) swatch.style.background = bubble.color;
	for (const option of bubble.toolbar.querySelectorAll("[data-bubble-color]")) {
		option.classList.toggle("is-active", option.dataset.bubbleColor === bubble.color);
	}
}

function updateBubbleToolButton() {
	if (!bubble.toolbar) return;
	const button = bubble.toolbar.querySelector('[data-bubble-menu="tool"]');
	if (!button) return;
	const tool = TOOL_DEFS.find((entry) => entry.id === bubble.tool);
	button.textContent = tool?.name || "画笔";
	for (const option of bubble.toolbar.querySelectorAll("[data-bubble-tool]")) {
		option.classList.toggle("is-active", option.dataset.bubbleTool === bubble.tool);
	}
}

function updateBubbleSizeButton() {
	if (!bubble.toolbar) return;
	const button = bubble.toolbar.querySelector('[data-bubble-menu="size"]');
	if (button) button.textContent = `${bubble.tool === "text" ? bubble.textSize : bubble.size}px`;
}

function updateBubbleSizeMenu() {
	if (!bubble.toolbar) return;
	const menu = bubble.toolbar.querySelector('.fairy-post-menu[data-menu-panel="size"]');
	if (!menu) return;
	if (bubble.tool === "text") {
		menu.innerHTML = TEXT_SIZES
			.map((size) => `<button type="button" data-bubble-text-size="${size}">${size}px</button>`)
			.join("");
	} else {
		menu.innerHTML = BRUSH_SIZES
			.map((size) => `<button type="button" data-bubble-size="${size}"><span class="fairy-post-size-line" style="height:${size}px"></span>${size}px</button>`)
			.join("");
	}
	for (const option of menu.querySelectorAll("[data-bubble-size]")) {
		option.classList.toggle("is-active", Number(option.dataset.bubbleSize) === bubble.size);
	}
	for (const option of menu.querySelectorAll("[data-bubble-text-size]")) {
		option.classList.toggle("is-active", Number(option.dataset.bubbleTextSize) === bubble.textSize);
	}
}

function renderBubbleToolbarState() {
	updateBubbleToolButton();
	updateBubbleSizeButton();
	updateBubbleSizeMenu();
	updateBubbleColorButton();
	updateBubbleUndoButton();
	updateBubbleSaveButton();
}

function ensureBubblePanel() {
	if (bubble.panel) return bubble.panel;

	const panel = document.createElement("div");
	panel.id = BUBBLE_PANEL_ID;
	panel.className = "fairy-post-bubble-panel";
	panel.hidden = true;
	panel.innerHTML = `
<div class="fairy-post-bubble-content">
	<div class="fairy-post-bubble-column">
		<div class="fairy-post-bubble-title">绘制区</div>
		<div class="fairy-post-bubble-board">
			<canvas id="${CANVAS_ID}" width="${BOARD_SIZE}" height="${BOARD_SIZE}"></canvas>
			<svg class="fairy-post-bubble-guide" viewBox="0 0 ${BOARD_SIZE} ${BOARD_SIZE}" aria-hidden="true" focusable="false">
				<path d="${BUBBLE_MASK_PATH}"></path>
			</svg>
			<canvas class="fairy-post-bubble-stage" width="${BOARD_SIZE}" height="${BOARD_SIZE}" hidden></canvas>
		</div>
	</div>
	<div class="fairy-post-bubble-column">
		<div class="fairy-post-bubble-title">预览区</div>
		<div class="fairy-post-bubble-preview-slot">
			<canvas id="${PREVIEW_ID}" width="${BOARD_SIZE}" height="${BOARD_SIZE}"></canvas>
		</div>
	</div>
	<div class="fairy-post-bubble-actions">
		<div class="fairy-post-bubble-settings">
			<div class="fairy-post-bubble-setting-title">位置</div>
			<label class="fairy-post-bubble-setting-row" title="相对角色画布中心的像素偏移">
				<span>X</span>
				<input type="number" data-bubble-setting="posX" step="1" inputmode="decimal" value="${bubble.headDraft.posX}" aria-label="气泡中心偏移 X">
				<span class="fairy-post-bubble-setting-unit">px</span>
			</label>
			<label class="fairy-post-bubble-setting-row" title="角色画布中的像素位置">
				<span>Y</span>
				<input type="number" data-bubble-setting="posY" step="1" inputmode="decimal" value="${bubble.headDraft.posY}" aria-label="气泡位置 Y">
				<span class="fairy-post-bubble-setting-unit">px</span>
			</label>
			<div class="fairy-post-bubble-setting-title">大小</div>
			<label class="fairy-post-bubble-setting-row" title="相对原图 256×256 的比例">
				<span>X</span>
				<input type="number" data-bubble-setting="scaleX" step="0.0001" min="${MIN_HEAD_SCALE}" max="${MAX_HEAD_SCALE}" inputmode="decimal" value="${bubble.headDraft.scaleX}" aria-label="气泡大小 X 比例">
				<span class="fairy-post-bubble-setting-unit">×</span>
			</label>
			<label class="fairy-post-bubble-setting-row" title="相对原图 256×256 的比例">
				<span>Y</span>
				<input type="number" data-bubble-setting="scaleY" step="0.0001" min="${MIN_HEAD_SCALE}" max="${MAX_HEAD_SCALE}" inputmode="decimal" value="${bubble.headDraft.scaleY}" aria-label="气泡大小 Y 比例">
				<span class="fairy-post-bubble-setting-unit">×</span>
			</label>
		</div>
		<button type="button" data-bubble-action="confirm-settings" disabled title="确认并发送位置与大小设置">确认更改</button>
		<button type="button" class="fairy-post-bubble-delete" data-bubble-action="delete" title="删除当前气泡">删除气泡</button>
	</div>
</div>
<div class="fairy-post-bubble-placement" hidden>
	<button type="button" data-bubble-place="cancel" title="取消图片放置">取消</button>
	<button type="button" data-bubble-place="back" title="返回裁剪" hidden>上一步</button>
	<span class="fairy-post-bubble-placement-step">1/2 裁剪</span>
	<button type="button" data-bubble-place="confirm" title="下一步">下一步</button>
</div>
<div id="${TOOLBAR_ID}" class="fairy-post-bubble-toolbar">
	<button type="button" data-bubble-action="close" title="关闭气泡面板">×</button>
	<button type="button" data-bubble-menu="image" aria-expanded="false" title="插入图片">
		<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
			<rect x="3" y="4" width="14" height="14" rx="2" fill="none" stroke="currentColor" stroke-width="1.7"/>
			<circle cx="7.5" cy="8.5" r="1.3" fill="currentColor"/>
			<path d="m4 16 4-4 3 3 2-2 4 4" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/>
			<path d="M18 15v6M15 18h6" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/>
		</svg>
	</button>
	<button type="button" data-bubble-menu="tool" aria-expanded="false" title="选择工具">画笔</button>
	<button type="button" data-bubble-menu="size" aria-expanded="false" title="线条粗细">3px</button>
	<button type="button" data-bubble-menu="color" aria-expanded="false" title="颜色"><span class="fairy-post-swatch"></span>颜色</button>
	<div id="${SIZE_METER_ID}" class="fairy-post-bubble-size-meter" title="裁剪后内容 PNG Base64 大小" role="progressbar" aria-valuemin="0" aria-valuemax="${BUBBLE_SIZE_LIMIT}" aria-valuenow="0">
		<div id="${SIZE_TRACK_ID}" class="fairy-post-bubble-size-track"><div id="${SIZE_FILL_ID}" class="fairy-post-bubble-size-fill"></div></div>
		<div id="${SIZE_TEXT_ID}" class="fairy-post-bubble-size-text">0.0KB/${formatKb(BUBBLE_SIZE_LIMIT)}</div>
	</div>
	<button type="button" data-bubble-action="undo" disabled title="撤销上一步">撤销 0/${HISTORY_LIMIT}</button>
	<button type="button" data-bubble-action="clear" title="清空画板">清空画板</button>
	<button type="button" data-bubble-action="save" disabled title="保存气泡">保存气泡</button>

	<div class="fairy-post-menu" data-menu-panel="tool" hidden>
		${TOOL_DEFS.map((tool) => `<button type="button" data-bubble-tool="${tool.id}">${tool.name}</button>`).join("")}
	</div>
	<div class="fairy-post-menu" data-menu-panel="size" hidden>
		${BRUSH_SIZES.map((size) => `<button type="button" data-bubble-size="${size}"><span class="fairy-post-size-line" style="height:${size}px"></span>${size}px</button>`).join("")}
	</div>
	<div class="fairy-post-menu" data-menu-panel="color" hidden>
		${BRUSH_COLORS.map((color) => `<button type="button" class="fairy-post-color-option" data-bubble-color="${color.value}" style="--swatch:${color.value}" title="${color.name}" aria-label="${color.name}"></button>`).join("")}
	</div>
	<div class="fairy-post-menu" data-menu-panel="image" hidden>
		<button type="button" class="fairy-post-export-option" data-bubble-image-source="export">导出当前画板</button>
		<button type="button" data-bubble-image-source="current">导入当前气泡</button>
		<button type="button" data-bubble-image-source="file">导入本地文件</button>
		<button type="button" data-bubble-image-source="clipboard">导入剪贴板</button>
		<button type="button" data-bubble-image-source="url">导入外部链接</button>
		<div class="fairy-post-image-url" data-bubble-image-url-box hidden>
			<input type="url" inputmode="url" spellcheck="false" placeholder="https://example.com/image.png">
			<button type="button" data-bubble-image-url-load>插入</button>
		</div>
	</div>
</div>
<div id="${STATUS_ID}" class="fairy-post-bubble-status" hidden><span></span></div>
<input id="${IMAGE_INPUT_ID}" type="file" accept="${IMAGE_FILE_ACCEPT}" tabindex="-1">`;

	document.body.appendChild(panel);
	bubble.panel = panel;
	bubble.canvas = panel.querySelector(`#${CANVAS_ID}`);
	bubble.ctx = bubble.canvas?.getContext("2d") || null;
	bubble.preview = panel.querySelector(`#${PREVIEW_ID}`);
	bubble.previewCtx = bubble.preview?.getContext("2d") || null;
	bubble.toolbar = panel.querySelector(`#${TOOLBAR_ID}`);
	bubble.stage = panel.querySelector(".fairy-post-bubble-stage");
	bubble.stageCtx = bubble.stage?.getContext("2d") || null;
	bubble.placementBar = panel.querySelector(".fairy-post-bubble-placement");
	bubble.imageInput = panel.querySelector(`#${IMAGE_INPUT_ID}`);

	if (!bubble.canvas || !bubble.ctx || !bubble.preview || !bubble.previewCtx || !bubble.toolbar
		|| !bubble.stage || !bubble.stageCtx || !bubble.placementBar) {
		panel.remove();
		bubble.panel = null;
		return null;
	}

	bubble.ctx.imageSmoothingEnabled = true;
	bubble.previewCtx.clearRect(0, 0, BOARD_SIZE, BOARD_SIZE);
	bubble.preview.style.backgroundColor = "transparent";
	restoreBubblePreviewContent();
	if (bubble.imageInput) {
		bubble.imageInput.addEventListener("change", () => {
			const file = bubble.imageInput?.files?.[0];
			if (bubble.imageInput) bubble.imageInput.value = "";
			if (file) void insertBubbleImageFromFile(file);
		});
	}

	panel.addEventListener("click", onBubblePanelClick);
	panel.addEventListener("input", onBubbleSettingsInput);
	panel.addEventListener("change", onBubbleSettingsChange);
	bubble.toolbar.addEventListener("click", onBubbleToolbarClick);
	bubble.canvas.addEventListener("pointerdown", onBubblePointerDown);
	bubble.canvas.addEventListener("pointermove", onBubblePointerMove);
	bubble.canvas.addEventListener("pointerup", onBubblePointerUp);
	bubble.canvas.addEventListener("pointercancel", onBubblePointerUp);
	bubble.canvas.addEventListener("contextmenu", (event) => event.preventDefault());
	if (bubble.stage) {
		bubble.stage.addEventListener("pointerdown", onBubbleStagePointerDown);
		bubble.stage.addEventListener("pointermove", onBubbleStagePointerMove);
		bubble.stage.addEventListener("pointerup", onBubbleStagePointerUp);
		bubble.stage.addEventListener("pointercancel", onBubbleStagePointerUp);
		bubble.stage.addEventListener("contextmenu", (event) => event.preventDefault());
	}

	const urlInput = panel.querySelector(".fairy-post-image-url input");
	urlInput?.addEventListener("keydown", (event) => {
		if (event.key !== "Enter") return;
		event.preventDefault();
		event.stopPropagation();
		void insertBubbleImageFromUrl();
	});

	bubble.documentPointerHandler = (event) => {
		if (!bubble.panel || bubble.panel.hidden) return;
		const target = event.target instanceof Element ? event.target : null;
		if (!target) return;
		if (!bubble.toolbar?.contains(target)) closeBubbleMenus();
	};
	document.addEventListener("pointerdown", bubble.documentPointerHandler, true);

	renderBubbleToolbarState();
	updateBubbleSizeMeter();
	updateBubbleHeadConfirmButton();
	return panel;
}

function onBubblePanelClick(event) {
	const target = event.target instanceof Element ? event.target : null;
	if (!target) return;
	const placeAction = target.closest("[data-bubble-place]")?.dataset.bubblePlace;
	if (placeAction) {
		handleBubblePlacementAction(placeAction);
		return;
	}
	if (target.closest("[data-bubble-text-confirm]")) {
		commitBubbleText();
		return;
	}
	if (target.closest("[data-bubble-text-cancel]")) {
		cancelBubbleText();
		return;
	}
	const action = target.closest("[data-bubble-action]")?.dataset.bubbleAction;
	if (action === "delete") {
		deleteBubblePreview();
	} else if (action === "confirm-settings") {
		confirmBubbleHeadSettings();
	}
}

function onBubbleToolbarClick(event) {
	const target = event.target instanceof Element ? event.target : null;
	if (!target) return;
	if (bubble.placement) return;
	if (bubble.textEditor) commitBubbleText();

	const action = target.closest("[data-bubble-action]")?.dataset.bubbleAction;
	if (action === "close") {
		closeBubblePanel();
		return;
	}
	if (action === "undo") {
		undoBubble();
		return;
	}
	if (action === "clear") {
		clearBubbleBoard();
		return;
	}
	if (action === "save") {
		saveBubblePreview();
		return;
	}

	const menuButton = target.closest("[data-bubble-menu]");
	if (menuButton) {
		const name = menuButton.dataset.bubbleMenu;
		const menu = bubble.toolbar?.querySelector(`.fairy-post-menu[data-menu-panel="${name}"]`);
		if (!menu) return;
		const open = menu.hidden;
		closeBubbleMenus();
		menu.hidden = !open;
		menuButton.setAttribute("aria-expanded", open ? "true" : "false");
		if (!menu.hidden && bubble.toolbar) {
			menu.style.right = "auto";
			const maxLeft = Math.max(6, bubble.toolbar.clientWidth - menu.offsetWidth - 6);
			menu.style.left = `${Math.max(6, Math.min(menuButton.offsetLeft, maxLeft))}px`;
		}
		return;
	}

	const imageUrlLoad = target.closest("[data-bubble-image-url-load]");
	if (imageUrlLoad && imageUrlLoad.closest(".fairy-post-menu")) {
		void insertBubbleImageFromUrl();
		return;
	}

	const imageSource = target.closest("[data-bubble-image-source]");
	if (imageSource && imageSource.closest(".fairy-post-menu")) {
		const source = imageSource.dataset.bubbleImageSource;
		if (source === "url") {
			const box = imageSource.closest(".fairy-post-menu")?.querySelector("[data-bubble-image-url-box]");
			if (box) {
				box.hidden = false;
				box.querySelector("input")?.focus();
			}
			return;
		}
		closeBubbleMenus();
		if (source === "export") void exportBubbleBoard();
		else if (source === "current") void importBubbleFromCurrent();
		else if (source === "clipboard") void insertBubbleImageFromClipboard();
		else if (source === "file") bubble.imageInput?.click();
		return;
	}

	const toolOption = target.closest("[data-bubble-tool]");
	if (toolOption && toolOption.closest(".fairy-post-menu")) {
		bubble.tool = toolOption.dataset.bubbleTool || "brush";
		closeBubbleMenus();
		updateBubbleSizeMenu();
		renderBubbleToolbarState();
		return;
	}

	const sizeOption = target.closest("[data-bubble-size]");
	if (sizeOption && sizeOption.closest(".fairy-post-menu")) {
		const size = Number(sizeOption.dataset.bubbleSize);
		if (BRUSH_SIZES.includes(size)) bubble.size = size;
		closeBubbleMenus();
		renderBubbleToolbarState();
		return;
	}

	const textSizeOption = target.closest("[data-bubble-text-size]");
	if (textSizeOption && textSizeOption.closest(".fairy-post-menu")) {
		const size = Number(textSizeOption.dataset.bubbleTextSize);
		if (TEXT_SIZES.includes(size)) bubble.textSize = size;
		closeBubbleMenus();
		renderBubbleToolbarState();
		return;
	}

	const colorOption = target.closest("[data-bubble-color]");
	if (colorOption && colorOption.closest(".fairy-post-menu")) {
		bubble.color = colorOption.dataset.bubbleColor || DEFAULT_BRUSH_COLOR;
		closeBubbleMenus();
		updateBubbleColorButton();
	}
}

function showBubbleTextPlacementUi() {
	bubble.panel?.classList.add("is-placing");
	const bar = bubble.placementBar;
	if (!bar) return;
	bar.hidden = false;
	const step = bar.querySelector(".fairy-post-bubble-placement-step");
	const back = bar.querySelector('[data-bubble-place="back"]');
	const confirm = bar.querySelector('[data-bubble-place="confirm"]');
	if (step) step.textContent = "输入、拖动与旋转";
	if (back) back.hidden = true;
	if (confirm) {
		confirm.textContent = "确定文字";
		confirm.title = "将文字写入画板";
	}
}

function hideBubbleTextPlacementUi() {
	if (bubble.placement) return;
	bubble.panel?.classList.remove("is-placing");
	if (bubble.placementBar) bubble.placementBar.hidden = true;
}

function updateBubbleTextGeometry(editor) {
	if (!editor) return;
	editor.overlay.style.left = `${editor.x}px`;
	editor.overlay.style.top = `${editor.y}px`;
	editor.overlay.style.width = `${editor.boxW}px`;
	editor.overlay.style.height = `${editor.boxH}px`;
	editor.overlay.style.transform = `rotate(${editor.rotation}deg)`;
	editor.content.style.fontFamily = editor.fontFamily;
	editor.content.style.fontSize = `${editor.fontSize}px`;
	editor.content.style.color = editor.color;
	editor.content.style.lineHeight = `${editor.lineHeight}px`;
	editor.content.style.padding = `${TEXT_PAD}px`;
}

function measureBubbleTextEditor(editor) {
	if (!editor || !bubble.ctx) return;
	let raw = String(editor.content.innerText || "").replace(/\r/g, "").replace(/\u00a0/g, " ");
	raw = raw.replace(/\n+$/, "");
	const lines = raw.length ? raw.split("\n") : [""];
	const ctx = bubble.ctx;
	ctx.save();
	ctx.font = `${editor.fontSize}px ${editor.fontFamily}`;
	let maxWidth = 0;
	for (const line of lines) {
		maxWidth = Math.max(maxWidth, ctx.measureText(line).width);
	}
	ctx.restore();
	editor.lineHeight = Math.round(editor.fontSize * 1.25);
	editor.lines = lines;
	editor.boxW = Math.min(BOARD_SIZE, Math.max(64, Math.ceil(maxWidth) + TEXT_PAD * 2));
	editor.boxH = Math.min(BOARD_SIZE, Math.max(
		editor.lineHeight + TEXT_PAD * 2,
		lines.length * editor.lineHeight + TEXT_PAD * 2
	));
	editor.x = clamp(editor.x, 0, Math.max(0, BOARD_SIZE - editor.boxW));
	editor.y = clamp(editor.y, 0, Math.max(0, BOARD_SIZE - editor.boxH));
	updateBubbleTextGeometry(editor);
}

function cancelBubbleText() {
	if (!bubble.textEditor) return;
	const editor = bubble.textEditor;
	bubble.textEditor = null;
	editor.overlay.remove();
	hideBubbleTextPlacementUi();
}

function commitBubbleText() {
	if (!bubble.textEditor) return;
	const editor = bubble.textEditor;
	bubble.textEditor = null;
	const text = String(editor.content.innerText || "");
	editor.overlay.remove();
	hideBubbleTextPlacementUi();
	if (!text.trim()) return;

	pushBubbleHistory();
	const ctx = bubble.ctx;
	if (!ctx) return;
	ctx.save();
	ctx.translate(editor.x + editor.boxW / 2, editor.y + editor.boxH / 2);
	ctx.rotate(editor.rotation * Math.PI / 180);
	ctx.font = `${editor.fontSize}px ${editor.fontFamily}`;
	ctx.fillStyle = editor.color;
	ctx.textAlign = "left";
	ctx.textBaseline = "middle";
	const lines = editor.lines?.length ? editor.lines : text.split(/\r?\n/);
	for (let i = 0; i < lines.length; i++) {
		ctx.fillText(
			lines[i],
			-editor.boxW / 2 + TEXT_PAD,
			-editor.boxH / 2 + TEXT_PAD + i * editor.lineHeight + editor.lineHeight / 2
		);
	}
	ctx.restore();
	setBubbleDirty(true);
	scheduleBubbleSizeUpdate();
}

function startBubbleText(point) {
	if (bubble.placement) return;
	commitBubbleText();
	closeBubbleMenus();
	const board = bubble.panel?.querySelector(".fairy-post-bubble-board");
	if (!board) return;

	const overlay = document.createElement("div");
	overlay.className = "fairy-post-bubble-text-overlay";
	overlay.innerHTML = `
<div class="fairy-post-bubble-text-drag" title="拖动文字">拖动</div>
<div class="fairy-post-bubble-text-content" contenteditable="true" spellcheck="false" data-placeholder="输入文字"></div>
<button type="button" class="fairy-post-bubble-text-rotate" title="拖动旋转文字">↻</button>`;
	const content = overlay.querySelector(".fairy-post-bubble-text-content");
	const dragHandle = overlay.querySelector(".fairy-post-bubble-text-drag");
	const rotateHandle = overlay.querySelector(".fairy-post-bubble-text-rotate");

	const editor = {
		overlay,
		content,
		x: point.x,
		y: point.y,
		color: bubble.color,
		fontSize: bubble.textSize,
		fontFamily: getBubbleFontFamily(),
		lines: [""],
		rotation: 0,
		boxW: 64,
		boxH: 38,
		lineHeight: Math.round(bubble.textSize * 1.25),
		drag: null,
		rotate: null,
	};
	bubble.textEditor = editor;
	overlay.style.color = bubble.color;
	board.appendChild(overlay);
	measureBubbleTextEditor(editor);

	content.addEventListener("keydown", (event) => {
		if ((event.ctrlKey || event.metaKey) && event.key === "Enter") {
			event.preventDefault();
			event.stopPropagation();
			commitBubbleText();
		}
	});
	content.addEventListener("input", () => measureBubbleTextEditor(editor));
	content.addEventListener("paste", (event) => {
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
		measureBubbleTextEditor(editor);
	});

	dragHandle.addEventListener("pointerdown", (event) => {
		if (event.pointerType === "mouse" && event.button !== 0) return;
		event.preventDefault();
		event.stopPropagation();
		editor.drag = {
			startClientX: event.clientX,
			startClientY: event.clientY,
			startX: editor.x,
			startY: editor.y,
		};
		try {
			dragHandle.setPointerCapture(event.pointerId);
		} catch {
			/* ignore */
		}
	});
	dragHandle.addEventListener("pointermove", (event) => {
		if (!editor.drag) return;
		event.preventDefault();
		event.stopPropagation();
		editor.x = clamp(
			editor.drag.startX + (event.clientX - editor.drag.startClientX),
			0,
			Math.max(0, BOARD_SIZE - editor.boxW)
		);
		editor.y = clamp(
			editor.drag.startY + (event.clientY - editor.drag.startClientY),
			0,
			Math.max(0, BOARD_SIZE - editor.boxH)
		);
		updateBubbleTextGeometry(editor);
	});
	const endDrag = (event) => {
		if (!editor.drag) return;
		editor.drag = null;
		try {
			dragHandle.releasePointerCapture(event.pointerId);
		} catch {
			/* ignore */
		}
	};
	dragHandle.addEventListener("pointerup", endDrag);
	dragHandle.addEventListener("pointercancel", endDrag);

	rotateHandle.addEventListener("pointerdown", (event) => {
		if (event.pointerType === "mouse" && event.button !== 0) return;
		event.preventDefault();
		event.stopPropagation();
		const rect = overlay.getBoundingClientRect();
		const centerX = rect.left + rect.width / 2;
		const centerY = rect.top + rect.height / 2;
		editor.rotate = {
			centerX,
			centerY,
			startAngle: Math.atan2(event.clientY - centerY, event.clientX - centerX),
			startRotation: editor.rotation,
		};
		try {
			rotateHandle.setPointerCapture(event.pointerId);
		} catch {
			/* ignore */
		}
	});
	rotateHandle.addEventListener("pointermove", (event) => {
		if (!editor.rotate) return;
		event.preventDefault();
		event.stopPropagation();
		const angle = Math.atan2(
			event.clientY - editor.rotate.centerY,
			event.clientX - editor.rotate.centerX
		);
		let delta = angle - editor.rotate.startAngle;
		while (delta > Math.PI) delta -= Math.PI * 2;
		while (delta < -Math.PI) delta += Math.PI * 2;
		editor.rotation = editor.rotate.startRotation + delta * 180 / Math.PI;
		updateBubbleTextGeometry(editor);
	});
	const endRotate = (event) => {
		if (!editor.rotate) return;
		editor.rotate = null;
		try {
			rotateHandle.releasePointerCapture(event.pointerId);
		} catch {
			/* ignore */
		}
	};
	rotateHandle.addEventListener("pointerup", endRotate);
	rotateHandle.addEventListener("pointercancel", endRotate);

	showBubbleTextPlacementUi();
	content.focus();
}

function getBubblePoint(event) {
	const rect = bubble.canvas.getBoundingClientRect();
	if (!rect.width || !rect.height) return { x: 0, y: 0 };
	return {
		x: clamp((event.clientX - rect.left) * BOARD_SIZE / rect.width, 0, BOARD_SIZE),
		y: clamp((event.clientY - rect.top) * BOARD_SIZE / rect.height, 0, BOARD_SIZE),
	};
}

function drawBubbleDot(point) {
	const ctx = bubble.ctx;
	if (!ctx) return;
	ctx.beginPath();
	ctx.arc(point.x, point.y, bubble.size / 2, 0, Math.PI * 2);
	ctx.fillStyle = bubble.color;
	ctx.fill();
}

function drawBubbleSegment(point) {
	const ctx = bubble.ctx;
	if (!ctx) return;
	ctx.beginPath();
	ctx.moveTo(bubble.lastX, bubble.lastY);
	ctx.lineTo(point.x, point.y);
	ctx.strokeStyle = bubble.color;
	ctx.lineWidth = bubble.size;
	ctx.lineCap = "round";
	ctx.lineJoin = "round";
	ctx.stroke();
	bubble.lastX = point.x;
	bubble.lastY = point.y;
}

function drawBubbleShape(start, end) {
	const ctx = bubble.ctx;
	if (!ctx) return;
	const left = Math.min(start.x, end.x);
	const top = Math.min(start.y, end.y);
	const width = Math.abs(end.x - start.x);
	const height = Math.abs(end.y - start.y);

	ctx.save();
	ctx.strokeStyle = bubble.color;
	ctx.fillStyle = bubble.color;
	ctx.lineWidth = bubble.size;
	ctx.lineCap = "round";
	ctx.lineJoin = "round";

	if (bubble.tool === "line") {
		if (width > 0.01 || height > 0.01) {
			ctx.beginPath();
			ctx.moveTo(start.x, start.y);
			ctx.lineTo(end.x, end.y);
			ctx.stroke();
		}
	} else if (bubble.tool === "rect") {
		if (width > 0.01 || height > 0.01) ctx.strokeRect(left, top, width, height);
	} else if (bubble.tool === "circle") {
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

function hexToRgba(hex) {
	const match = /^#([0-9a-f]{6})$/i.exec(String(hex));
	if (!match) return [0, 0, 0, 255];
	const value = Number.parseInt(match[1], 16);
	return [(value >> 16) & 255, (value >> 8) & 255, value & 255, 255];
}

function floodFillBubble(point) {
	const ctx = bubble.ctx;
	if (!ctx) return;
	const imageData = ctx.getImageData(0, 0, BOARD_SIZE, BOARD_SIZE);
	const data = imageData.data;
	const sx = Math.floor(point.x);
	const sy = Math.floor(point.y);
	if (sx < 0 || sy < 0 || sx >= BOARD_SIZE || sy >= BOARD_SIZE) return;
	const start = (sy * BOARD_SIZE + sx) * 4;
	const target = [data[start], data[start + 1], data[start + 2], data[start + 3]];
	const fill = hexToRgba(bubble.color);
	if (Math.abs(target[0] - fill[0]) <= 2
		&& Math.abs(target[1] - fill[1]) <= 2
		&& Math.abs(target[2] - fill[2]) <= 2
		&& target[3] === 255) {
		return;
	}
	const tolerance = 32;
	const total = BOARD_SIZE * BOARD_SIZE;
	const visited = new Uint8Array(total);
	const stack = [sy * BOARD_SIZE + sx];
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
		const y = Math.floor(pixelIndex / BOARD_SIZE);
		let left = pixelIndex - y * BOARD_SIZE;
		let right = left;
		while (left > 0
			&& !visited[y * BOARD_SIZE + left - 1]
			&& matches(y * BOARD_SIZE + left - 1)) {
			left -= 1;
		}
		while (right < BOARD_SIZE - 1
			&& !visited[y * BOARD_SIZE + right + 1]
			&& matches(y * BOARD_SIZE + right + 1)) {
			right += 1;
		}
		for (let x = left; x <= right; x++) {
			const index = y * BOARD_SIZE + x;
			visited[index] = 1;
			const offset = index * 4;
			data[offset] = fill[0];
			data[offset + 1] = fill[1];
			data[offset + 2] = fill[2];
			data[offset + 3] = 255;
		}
		for (let x = left; x <= right; x++) {
			if (y > 0) {
				const above = (y - 1) * BOARD_SIZE + x;
				if (!visited[above] && matches(above)) stack.push(above);
			}
			if (y < BOARD_SIZE - 1) {
				const below = (y + 1) * BOARD_SIZE + x;
				if (!visited[below] && matches(below)) stack.push(below);
			}
		}
	}
	ctx.putImageData(imageData, 0, 0);
	setBubbleDirty(true);
	scheduleBubbleSizeUpdate();
}

function onBubblePointerDown(event) {
	if (!bubble.ctx || bubble.imageLoading) return;
	if (bubble.placement) return;
	if (event.pointerType === "mouse" && event.button !== 0) return;
	event.preventDefault();
	event.stopPropagation();
	closeBubbleMenus();
	if (bubble.textEditor) commitBubbleText();
	const point = getBubblePoint(event);

	if (bubble.tool === "text") {
		startBubbleText(point);
		return;
	}

	if (bubble.tool === "bucket") {
		pushBubbleHistory();
		floodFillBubble(point);
		return;
	}

	try {
		bubble.canvas.setPointerCapture?.(event.pointerId);
	} catch {
		/* ignore */
	}

	bubble.drawing = true;
	bubble.startX = point.x;
	bubble.startY = point.y;
	bubble.lastX = point.x;
	bubble.lastY = point.y;

	if (bubble.tool === "brush") {
		pushBubbleHistory();
		drawBubbleDot(point);
		setBubbleDirty(true);
		scheduleBubbleSizeUpdate();
		return;
	}

	try {
		bubble.snapshot = bubble.ctx.getImageData(0, 0, BOARD_SIZE, BOARD_SIZE);
	} catch {
		bubble.snapshot = null;
		bubble.drawing = false;
	}
}

function onBubblePointerMove(event) {
	if (!bubble.drawing || !bubble.ctx) return;
	event.preventDefault();
	event.stopPropagation();
	const points = typeof event.getCoalescedEvents === "function"
		? event.getCoalescedEvents()
		: null;
	const events = points && points.length ? points : [event];

	if (bubble.tool === "brush") {
		for (const item of events) drawBubbleSegment(getBubblePoint(item));
		scheduleBubbleSizeUpdate();
		return;
	}
	if (!bubble.snapshot) return;
	const point = getBubblePoint(events[events.length - 1]);
	bubble.ctx.putImageData(bubble.snapshot, 0, 0);
	drawBubbleShape({ x: bubble.startX, y: bubble.startY }, point);
}

function onBubblePointerUp(event) {
	if (!bubble.drawing) return;
	const cancelled = event.type === "pointercancel";
	if (bubble.tool !== "brush") {
		if (bubble.ctx && bubble.snapshot) {
			bubble.ctx.putImageData(bubble.snapshot, 0, 0);
			if (!cancelled) {
				const point = getBubblePoint(event);
				drawBubbleShape({ x: bubble.startX, y: bubble.startY }, point);
				const moved = Math.abs(point.x - bubble.startX) > 0.5 || Math.abs(point.y - bubble.startY) > 0.5;
				if (moved) {
					pushBubbleHistory(bubble.snapshot, bubble.dirty);
					setBubbleDirty(true);
				}
			}
		}
		bubble.snapshot = null;
	}
	bubble.drawing = false;
	try {
		bubble.canvas.releasePointerCapture?.(event.pointerId);
	} catch {
		/* ignore */
	}
	scheduleBubbleSizeUpdate();
}

function undoBubble() {
	if (!bubble.ctx || bubble.textEditor) return;
	const entry = bubble.history.pop();
	if (!entry) {
		updateBubbleUndoButton();
		return;
	}
	try {
		bubble.ctx.putImageData(entry.imageData, 0, 0);
	} catch {
		/* ignore */
	}
	setBubbleDirty(entry.dirty);
	updateBubbleUndoButton();
	scheduleBubbleSizeUpdate();
}

function clearBubbleBoard() {
	cancelBubbleText();
	if (!bubble.ctx) return;
	bubble.ctx.clearRect(0, 0, BOARD_SIZE, BOARD_SIZE);
	bubble.history.length = 0;
	updateBubbleUndoButton();
	setBubbleDirty(false);
	scheduleBubbleSizeUpdate();
}

function saveBubblePreview() {
	if (!bubble.canvas || !bubble.previewCtx) return;
	let contentBase64 = "";
	let clipped = null;
	try {
		clipped = createBubbleClippedCanvas();
		if (!clipped) throw new Error("裁剪失败");
		contentBase64 = clipped.toDataURL("image/png").split(",")[1] || "";
	} catch {
		setBubbleStatus("图片编码失败");
		return;
	}
	if (!contentBase64) {
		setBubbleStatus("图片编码失败");
		return;
	}
	if (contentBase64.length > BUBBLE_SIZE_LIMIT) {
		setBubbleStatus("气泡内容超过120KB，无法保存");
		return;
	}
	try {
		bubble.previewCtx.clearRect(0, 0, BOARD_SIZE, BOARD_SIZE);
		bubble.previewCtx.drawImage(clipped, 0, 0);
	} catch {
		setBubbleStatus("保存失败");
		return;
	}
	const image = new Image();
	image.decoding = "async";
	image.onload = () => {
		if (bubble.savedContentImage === image) {
			rebuildBubbleCharacter(selfMemberNumber());
		}
	};
	image.src = `data:image/png;base64,${contentBase64}`;
	bubble.savedContentBase64 = contentBase64;
	bubble.savedContentImage = image;
	announceBubble();
	setBubbleStatus("");
}

async function importBubbleFromCurrent() {
	if (!bubble.savedContentBase64) {
		setBubbleStatus("当前没有气泡内容");
		return;
	}
	try {
		const bytes = base64ToBytes(bubble.savedContentBase64);
		await startBubbleImagePlacement(new Blob([bytes], { type: "image/png" }));
	} catch (error) {
		console.warn("[FairyPost] bubble current-content import failed", error);
		setBubbleStatus(error?.message || "导入失败");
	}
}

async function exportBubbleBoard() {
	if (!bubble.canvas) {
		setBubbleStatus("导出失败");
		return;
	}
	try {
		const result = await saveCanvasImage(bubble.canvas, {
			suggestedName: "FairyPost-bubble",
		});
		if (!result?.cancelled) setBubbleStatus("已导出当前画板");
	} catch (error) {
		console.warn("[FairyPost] bubble export failed", error);
		setBubbleStatus("导出失败");
	}
}

function deleteBubblePreview() {
	if (!bubble.previewCtx) return;
	bubble.previewCtx.clearRect(0, 0, BOARD_SIZE, BOARD_SIZE);
	bubble.savedContentBase64 = "";
	bubble.savedContentImage = null;
	rebuildBubbleCharacter(selfMemberNumber());
	announceBubble();
	setBubbleStatus("");
}

function fitBubbleImageRect(width, height) {
	const pad = STAGE_PAD;
	const available = BOARD_SIZE - pad * 2;
	const scale = Math.min(available / width, available / height);
	const w = Math.max(1, width * scale);
	const h = Math.max(1, height * scale);
	return {
		x: (BOARD_SIZE - w) / 2,
		y: (BOARD_SIZE - h) / 2,
		w,
		h,
	};
}

function getBubbleStagePoint(event) {
	const rect = bubble.stage.getBoundingClientRect();
	if (!rect.width || !rect.height) return { x: 0, y: 0 };
	return {
		x: clamp((event.clientX - rect.left) * BOARD_SIZE / rect.width, 0, BOARD_SIZE),
		y: clamp((event.clientY - rect.top) * BOARD_SIZE / rect.height, 0, BOARD_SIZE),
	};
}

function getBubblePlacementRect() {
	const placement = bubble.placement;
	if (!placement) return { x: 0, y: 0, w: 0, h: 0 };
	return {
		x: placement.x,
		y: placement.y,
		w: placement.croppedW * placement.scale,
		h: placement.croppedH * placement.scale,
	};
}

function getBubbleImageDragRect() {
	const placement = bubble.placement;
	if (!placement) return null;
	if (placement.stage === 1) return placement.crop;
	return getBubblePlacementRect();
}

function hitBubbleImageCorner(rect, point) {
	const radius = 16;
	const corners = [
		[rect.x, rect.y, "lt"],
		[rect.x + rect.w, rect.y, "rt"],
		[rect.x, rect.y + rect.h, "lb"],
		[rect.x + rect.w, rect.y + rect.h, "rb"],
	];
	for (const [x, y, name] of corners) {
		if (Math.hypot(point.x - x, point.y - y) <= radius) return name;
	}
	return null;
}

function drawBubbleStageHandles(ctx, rect) {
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

function renderBubbleStage() {
	const placement = bubble.placement;
	const ctx = bubble.stageCtx;
	if (!placement || !ctx || !bubble.stage) return;
	ctx.clearRect(0, 0, BOARD_SIZE, BOARD_SIZE);
	ctx.drawImage(bubble.canvas, 0, 0);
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
		ctx.fillRect(0, 0, BOARD_SIZE, crop.y);
		ctx.fillRect(0, crop.y + crop.h, BOARD_SIZE, BOARD_SIZE - crop.y - crop.h);
		ctx.fillRect(0, crop.y, crop.x, crop.h);
		ctx.fillRect(crop.x + crop.w, crop.y, BOARD_SIZE - crop.x - crop.w, crop.h);
		drawBubbleStageHandles(ctx, crop);
	} else if (placement.croppedCanvas) {
		const rect = getBubblePlacementRect();
		ctx.drawImage(placement.croppedCanvas, rect.x, rect.y, rect.w, rect.h);
		drawBubbleStageHandles(ctx, rect);
	}
}

function updateBubblePlacementBar() {
	const placement = bubble.placement;
	const bar = bubble.placementBar;
	if (!bar || !placement) return;
	const step = bar.querySelector(".fairy-post-bubble-placement-step");
	const back = bar.querySelector('[data-bubble-place="back"]');
	const confirm = bar.querySelector('[data-bubble-place="confirm"]');
	if (step) step.textContent = placement.stage === 1 ? "1/2 裁剪" : "2/2 位置与缩放";
	if (back) back.hidden = placement.stage !== 2;
	if (confirm) {
		confirm.textContent = placement.stage === 1 ? "下一步" : "确定放置";
		confirm.title = placement.stage === 1 ? "确认裁剪并进入位置调整" : "确认放置";
	}
}

function showBubblePlacementUi() {
	bubble.panel?.classList.add("is-placing");
	if (bubble.stage) bubble.stage.hidden = false;
	if (bubble.placementBar) bubble.placementBar.hidden = false;
	updateBubblePlacementBar();
}

function hideBubblePlacementUi() {
	bubble.panel?.classList.remove("is-placing");
	if (bubble.stage) bubble.stage.hidden = true;
	if (bubble.placementBar) bubble.placementBar.hidden = true;
	bubble.placementDrag = null;
}

function cancelBubbleImagePlacement() {
	const placement = bubble.placement;
	if (!placement) return;
	try {
		placement.cleanup?.();
	} catch {
		/* ignore */
	}
	bubble.placement = null;
	bubble.stageCtx?.clearRect(0, 0, BOARD_SIZE, BOARD_SIZE);
	hideBubblePlacementUi();
}

function confirmBubbleCrop() {
	const placement = bubble.placement;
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
		setBubbleStatus("裁剪失败");
		return;
	}
	croppedCtx.drawImage(placement.source, sx, sy, sw, sh, 0, 0, cw, ch);
	placement.croppedCanvas = cropped;
	placement.croppedW = cw;
	placement.croppedH = ch;
	placement.stage = 2;
	placement.stageChangedAt = Date.now();
	const maxScale = Math.min(BOARD_SIZE / cw, BOARD_SIZE / ch);
	placement.maxScale = Math.max(0.01, maxScale);
	placement.minScale = Math.max(0.01, placement.maxScale * 0.2);
	placement.scale = Math.min(1, placement.maxScale);
	placement.x = (BOARD_SIZE - cw * placement.scale) / 2;
	placement.y = (BOARD_SIZE - ch * placement.scale) / 2;
	placement.drag = null;
	updateBubblePlacementBar();
	renderBubbleStage();
}

function backToBubbleCrop() {
	const placement = bubble.placement;
	if (!placement || placement.stage !== 2) return;
	placement.stage = 1;
	placement.croppedCanvas = null;
	placement.croppedW = 0;
	placement.croppedH = 0;
	placement.drag = null;
	placement.stageChangedAt = Date.now();
	updateBubblePlacementBar();
	renderBubbleStage();
}

function commitBubbleImagePlacement() {
	const placement = bubble.placement;
	if (!placement || placement.stage !== 2 || !placement.croppedCanvas) return;
	const rect = getBubblePlacementRect();
	const ctx = bubble.ctx;
	if (!ctx) return;
	pushBubbleHistory();
	ctx.save();
	ctx.drawImage(placement.croppedCanvas, rect.x, rect.y, rect.w, rect.h);
	ctx.restore();
	setBubbleDirty(true);
	scheduleBubbleSizeUpdate();
	try {
		placement.cleanup?.();
	} catch {
		/* ignore */
	}
	bubble.placement = null;
	bubble.stageCtx?.clearRect(0, 0, BOARD_SIZE, BOARD_SIZE);
	hideBubblePlacementUi();
	setBubbleStatus("");
}

function handleBubblePlacementAction(action) {
	if (bubble.textEditor) {
		if (action === "cancel") cancelBubbleText();
		else if (action === "confirm") commitBubbleText();
		return;
	}
	const placement = bubble.placement;
	if (!placement) return;
	if (action === "cancel") {
		cancelBubbleImagePlacement();
	} else if (action === "back") {
		backToBubbleCrop();
	} else if (action === "confirm") {
		if (placement.stage === 1) confirmBubbleCrop();
		else commitBubbleImagePlacement();
	}
}

function onBubbleStagePointerDown(event) {
	const placement = bubble.placement;
	if (!placement) return;
	if (event.pointerType === "mouse" && event.button !== 0) return;
	event.preventDefault();
	event.stopPropagation();
	const point = getBubbleStagePoint(event);

	if (placement.stage === 1) {
		const corner = hitBubbleImageCorner(placement.crop, point);
		if (!corner) return;
		placement.drag = {
			type: "crop",
			corner,
			startCrop: { ...placement.crop },
		};
	} else {
		const rect = getBubblePlacementRect();
		const corner = hitBubbleImageCorner(rect, point);
		const inside = point.x >= rect.x && point.x <= rect.x + rect.w
			&& point.y >= rect.y && point.y <= rect.y + rect.h;
		if (corner) {
			placement.drag = {
				type: "scale",
				corner,
				startRect: { ...rect },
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
	try {
		bubble.stage.setPointerCapture?.(event.pointerId);
	} catch {
		/* ignore */
	}
}

function onBubbleStagePointerMove(event) {
	const placement = bubble.placement;
	const drag = placement?.drag;
	if (!placement || !drag) return;
	event.preventDefault();
	event.stopPropagation();
	const point = getBubbleStagePoint(event);

	if (drag.type === "crop") {
		const imageRect = placement.imageRect;
		const start = drag.startCrop;
		const minW = Math.max(1, Math.min(CROP_MIN_SIZE, imageRect.w));
		const minH = Math.max(1, Math.min(CROP_MIN_SIZE, imageRect.h));
		let left = start.x;
		let top = start.y;
		let right = start.x + start.w;
		let bottom = start.y + start.h;
		if (drag.corner.includes("l")) left = clamp(point.x, imageRect.x, right - minW);
		if (drag.corner.includes("r")) right = clamp(point.x, left + minW, imageRect.x + imageRect.w);
		if (drag.corner.includes("t")) top = clamp(point.y, imageRect.y, bottom - minH);
		if (drag.corner.includes("b")) bottom = clamp(point.y, top + minH, imageRect.y + imageRect.h);
		placement.crop = { x: left, y: top, w: right - left, h: bottom - top };
	} else if (drag.type === "pan") {
		const rect = getBubblePlacementRect();
		const maxX = Math.max(0, BOARD_SIZE - rect.w);
		const maxY = Math.max(0, BOARD_SIZE - rect.h);
		placement.x = clamp(drag.startX + (point.x - drag.startPoint.x), 0, maxX);
		placement.y = clamp(drag.startY + (point.y - drag.startPoint.y), 0, maxY);
	} else if (drag.type === "scale") {
		const rect = drag.startRect;
		const anchor = {
			lt: { x: rect.x + rect.w, y: rect.y + rect.h },
			rt: { x: rect.x, y: rect.y + rect.h },
			lb: { x: rect.x + rect.w, y: rect.y },
			rb: { x: rect.x, y: rect.y },
		}[drag.corner];
		if (anchor) {
			const scaleX = Math.abs(point.x - anchor.x) / placement.croppedW;
			const scaleY = Math.abs(point.y - anchor.y) / placement.croppedH;
			const scale = clamp(Math.max(scaleX, scaleY), placement.minScale, placement.maxScale);
			const w = placement.croppedW * scale;
			const h = placement.croppedH * scale;
			let x = anchor.x;
			let y = anchor.y;
			if (drag.corner.includes("l")) x = anchor.x - w;
			if (drag.corner.includes("t")) y = anchor.y - h;
			placement.scale = scale;
			placement.x = clamp(x, 0, Math.max(0, BOARD_SIZE - w));
			placement.y = clamp(y, 0, Math.max(0, BOARD_SIZE - h));
		}
	}
	renderBubbleStage();
}

function onBubbleStagePointerUp(event) {
	const placement = bubble.placement;
	if (!placement || !placement.drag) return;
	placement.drag = null;
	try {
		bubble.stage.releasePointerCapture?.(event.pointerId);
	} catch {
		/* ignore */
	}
}

async function startBubbleImagePlacement(blob) {
	if (!blob || (blob.type && !blob.type.startsWith("image/"))) throw new Error("不是图片文件");
	if (blob.size > MAX_IMAGE_FILE_BYTES) throw new Error("图片文件太大");
	if (String(blob.type || "").toLowerCase().startsWith("image/svg")
		|| String(blob.name || "").toLowerCase().endsWith(".svg")) {
		throw new Error("暂不支持 SVG 图片");
	}
	if (bubble.placement) cancelBubbleImagePlacement();
	if (bubble.textEditor) commitBubbleText();
	bubble.imageLoading = true;
	let loaded = null;
	try {
		loaded = await decodeImageSource(blob);
		const source = loaded.source;
		const width = Number(source.naturalWidth || source.width) || 0;
		const height = Number(source.naturalHeight || source.height) || 0;
		if (!width || !height) throw new Error("图片尺寸无效");
		if (width * height > MAX_IMAGE_PIXELS) throw new Error("图片像素尺寸太大");
		const imageRect = fitBubbleImageRect(width, height);
		bubble.placement = {
			source,
			cleanup: loaded.cleanup,
			sourceW: width,
			sourceH: height,
			imageRect,
			crop: { ...imageRect },
			croppedCanvas: null,
			croppedW: 0,
			croppedH: 0,
			stage: 1,
			x: 0,
			y: 0,
			scale: 1,
			minScale: 1,
			maxScale: 1,
			drag: null,
			stageChangedAt: Date.now(),
		};
		bubble.imageLoading = false;
		showBubblePlacementUi();
		renderBubbleStage();
	} catch (error) {
		loaded?.cleanup?.();
		throw error;
	} finally {
		bubble.imageLoading = false;
	}
}

async function insertBubbleImageFromFile(file) {
	try {
		closeBubbleMenus();
		await startBubbleImagePlacement(file);
	} catch (error) {
		console.warn("[FairyPost] bubble image file failed", error);
		setBubbleStatus(error?.message || "图片插入失败");
	}
}

async function insertBubbleImageFromClipboard() {
	try {
		closeBubbleMenus();
		if (!navigator.clipboard || typeof navigator.clipboard.read !== "function") {
			throw new Error("剪贴板不可用");
		}
		const items = await navigator.clipboard.read();
		let blob = null;
		for (const item of items) {
			const type = item.types.find((value) => value.startsWith("image/"));
			if (type) {
				blob = await item.getType(type);
				break;
			}
		}
		if (!blob) throw new Error("剪贴板中没有图片");
		await startBubbleImagePlacement(blob);
	} catch (error) {
		console.warn("[FairyPost] bubble clipboard image failed", error);
		setBubbleStatus(error?.message || "剪贴板图片读取失败");
	}
}

async function insertBubbleImageFromUrl() {
	const input = bubble.panel?.querySelector(".fairy-post-image-url input");
	const url = String(input?.value || "").trim();
	if (!/^https?:\/\//i.test(url)) {
		setBubbleStatus("请输入 http:// 或 https:// 图片链接");
		return;
	}
	try {
		closeBubbleMenus();
		const response = await fetch(url, { mode: "cors", cache: "no-store" });
		if (!response.ok) throw new Error(`HTTP ${response.status}`);
		const blob = await response.blob();
		await startBubbleImagePlacement(blob);
	} catch (error) {
		console.warn("[FairyPost] bubble url image failed", error);
		setBubbleStatus(error?.message || "外部图片加载失败");
	}
}

export function openBubblePanel() {
	closeOtherPanelsForBubble();
	const panel = ensureBubblePanel();
	if (!panel) return;
	resetBubbleHeadDraft();
	panel.hidden = false;
	state.bubbleLauncher?.setAttribute("aria-expanded", "true");
	closeBubbleMenus();
	renderBubbleToolbarState();
	updateBubbleSizeMeter();
	void loadBubbleBackground();
	positionBubblePanel();
	requestAnimationFrame(() => {
		if (bubble.panel && !bubble.panel.hidden) positionBubblePanel();
	});
}

export function closeBubblePanel() {
	if (!bubble.panel) return;
	cancelBubbleText();
	cancelBubbleImagePlacement();
	closeBubbleMenus();
	discardBubbleHeadDraft();
	bubble.panel.hidden = true;
	state.bubbleLauncher?.setAttribute("aria-expanded", "false");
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
	return Boolean(bubble.panel?.contains(target) || state.bubbleLauncher?.contains(target));
}

export function cleanupBubbleUi() {
	closeBubblePanel();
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
