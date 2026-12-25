import {
	BUBBLE_LAUNCHER_ID,
	DEFAULT_BRUSH_WIDTH,
	DEFAULT_BRUSH_COLOR,
	DEFAULT_TEXT_SIZE,
} from "../constants.js";

export const BUBBLE_ICON_REPO = "Feylua/FairyPost";
export const BUBBLE_ICON_BRANCH = "main";
export const BUBBLE_ICON_PATH = "icon/bubble.png";

export const BOARD_SIZE = 256;
export const BUBBLE_IMAGE_SIZE = BOARD_SIZE;
export const BASE_CHARACTER_CANVAS_WIDTH = 500;
export const BASE_CHARACTER_CENTER_X = BASE_CHARACTER_CANVAS_WIDTH / 2;

export const DEFAULT_HEAD_SETTINGS = {
	posX: 0,
	posY: -100,
	scaleX: 1,
	scaleY: 1,
};
export const MIN_HEAD_SCALE = 0.01;
export const MAX_HEAD_SCALE = 10;
export const HISTORY_LIMIT = 3;
export const TOOLBAR_ID = "fairy-post-bubble-toolbar";
export const CANVAS_ID = "fairy-post-bubble-canvas";
export const PREVIEW_ID = "fairy-post-bubble-preview";
export const IMAGE_INPUT_ID = "fairy-post-bubble-image-input";
export const SIZE_METER_ID = "fairy-post-bubble-size-meter";
export const SIZE_TRACK_ID = "fairy-post-bubble-size-track";
export const SIZE_FILL_ID = "fairy-post-bubble-size-fill";
export const SIZE_TEXT_ID = "fairy-post-bubble-size-text";
export const STATUS_ID = "fairy-post-bubble-status";

export const bubble = {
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
	visible: true,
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
	layerEnabled: false,
};

export function formatKb(value) {
	return `${(Math.max(0, value) / 1024).toFixed(1)}KB`;
}

export function selfMemberNumber() {
	return Number(window.Player?.MemberNumber) || 0;
}

export function isInRoom() {
	return Boolean(window.ChatRoomData) && typeof window.ServerSend === "function";
}

export function getBubbleLauncher() {
	return document.getElementById(BUBBLE_LAUNCHER_ID);
}
