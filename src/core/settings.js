import {
	DEFAULT_FUNCTION_ICON_VISIBILITY,
	FUNCTION_ICON_KEYS,
} from "./function-icons.js";
import { USE_V2_UI } from "../constants.js";

const EXTENSION_SETTINGS_KEY = "FairyPost";

export const EMOJI_MAX_HEIGHT_MODES = Object.freeze({
	unlimited: 0,
	small: 64,
	medium: 128,
	large: 256,
});

export const DEFAULT_EMOJI_MAX_HEIGHT_MODE = "large";
export const DEFAULT_EMOJI_MAX_HEIGHT = EMOJI_MAX_HEIGHT_MODES[DEFAULT_EMOJI_MAX_HEIGHT_MODE];

export const DOODLE_SCALE_MODES = Object.freeze({
	original: 100,
	half: 50,
});

export const DEFAULT_DOODLE_SCALE_MODE = "original";
export const DEFAULT_DOODLE_SCALE_PERCENT = DOODLE_SCALE_MODES[DEFAULT_DOODLE_SCALE_MODE];
export const DEFAULT_CLEAR_HISTORY_ON_CLEAR = true;
export const SIZE_CONTROL_MODES = Object.freeze({
	simple: "simple",
	advanced: "advanced",
});
export const DEFAULT_SIZE_CONTROL_MODE = SIZE_CONTROL_MODES.simple;
export const HISTORY_LIMIT_MODES = Object.freeze({
	unlimited: "unlimited",
	ten: "10",
	three: "3",
});
export const DEFAULT_HISTORY_LIMIT_MODE = HISTORY_LIMIT_MODES.three;
export const PALETTE_MODES = Object.freeze({
	simple: "simple",
	advanced: "advanced",
});
export const DEFAULT_PALETTE_MODE = PALETTE_MODES.simple;
export const UI_MODES = Object.freeze({
	embedded: "embedded",
	floating: "floating",
});
export const DEFAULT_UI_MODE = USE_V2_UI ? UI_MODES.embedded : UI_MODES.floating;

const settingsListeners = new Set();

function normalizePositiveHeight(value) {
	const height = Number(value);
	if (!Number.isSafeInteger(height) || height < 1) return null;
	return height;
}

function normalizePositivePercent(value) {
	const percent = Number(value);
	if (!Number.isSafeInteger(percent) || percent < 1) return null;
	return percent;
}

function deriveEmojiSetting(value) {
	if (value === 0 || value === "0") return { mode: "unlimited", value: 0 };
	const height = normalizePositiveHeight(value);
	if (height == null) {
		return { mode: DEFAULT_EMOJI_MAX_HEIGHT_MODE, value: DEFAULT_EMOJI_MAX_HEIGHT };
	}
	if (height === EMOJI_MAX_HEIGHT_MODES.small) return { mode: "small", value: height };
	if (height === EMOJI_MAX_HEIGHT_MODES.medium) return { mode: "medium", value: height };
	if (height === EMOJI_MAX_HEIGHT_MODES.large) return { mode: "large", value: height };
	return { mode: "custom", value: height };
}

function normalizeEmojiSetting(raw) {
	const source = raw && typeof raw === "object" ? raw : null;
	const mode = source?.emojiMaxHeightMode;
	if (mode === "custom") {
		const height = normalizePositiveHeight(source.emojiMaxHeight);
		if (height != null) return { mode: "custom", value: height };
	}
	if (mode === "unlimited") return { mode: "unlimited", value: 0 };
	if (mode === "small") return { mode: "small", value: EMOJI_MAX_HEIGHT_MODES.small };
	if (mode === "medium") return { mode: "medium", value: EMOJI_MAX_HEIGHT_MODES.medium };
	if (mode === "large") return { mode: "large", value: EMOJI_MAX_HEIGHT_MODES.large };
	return deriveEmojiSetting(source?.emojiMaxHeight);
}

function deriveDoodleSetting(value) {
	const percent = normalizePositivePercent(value);
	if (percent == null) {
		return { mode: DEFAULT_DOODLE_SCALE_MODE, value: DEFAULT_DOODLE_SCALE_PERCENT };
	}
	if (percent === DOODLE_SCALE_MODES.original) return { mode: "original", value: percent };
	if (percent === DOODLE_SCALE_MODES.half) return { mode: "half", value: percent };
	return { mode: "custom", value: percent };
}

function normalizeDoodleSetting(raw) {
	const source = raw && typeof raw === "object" ? raw : null;
	const mode = source?.doodleScaleMode;
	if (mode === "custom") {
		const percent = normalizePositivePercent(source.doodleScalePercent);
		if (percent != null) return { mode: "custom", value: percent };
	}
	if (mode === "original") return { mode: "original", value: DOODLE_SCALE_MODES.original };
	if (mode === "half") return { mode: "half", value: DOODLE_SCALE_MODES.half };
	return deriveDoodleSetting(source?.doodleScalePercent);
}

function normalizeFunctionIcons(value) {
	const source = value && typeof value === "object" ? value : null;
	const result = {};
	for (const key of FUNCTION_ICON_KEYS) {
		result[key] = typeof source?.[key] === "boolean"
			? source[key]
			: DEFAULT_FUNCTION_ICON_VISIBILITY[key];
	}
	return result;
}

function normalizeClearHistoryOnClear(value) {
	return typeof value === "boolean" ? value : DEFAULT_CLEAR_HISTORY_ON_CLEAR;
}

function normalizeSizeControlMode(value) {
	return value === SIZE_CONTROL_MODES.advanced
		? SIZE_CONTROL_MODES.advanced
		: DEFAULT_SIZE_CONTROL_MODE;
}

function normalizeHistoryLimitMode(value) {
	if (value === HISTORY_LIMIT_MODES.unlimited
		|| value === HISTORY_LIMIT_MODES.ten
		|| value === HISTORY_LIMIT_MODES.three) {
		return value;
	}
	return DEFAULT_HISTORY_LIMIT_MODE;
}

function normalizeUiMode(value) {
	if (value === UI_MODES.embedded || value === UI_MODES.floating) return value;
	return DEFAULT_UI_MODE;
}

function normalizePaletteMode(value) {
	if (value === PALETTE_MODES.simple || value === PALETTE_MODES.advanced) return value;
	return DEFAULT_PALETTE_MODE;
}

function getRawSettings() {
	const raw = window.Player?.ExtensionSettings?.[EXTENSION_SETTINGS_KEY];
	return raw && typeof raw === "object" ? raw : null;
}

function notifySettings(settings) {
	for (const listener of settingsListeners) {
		try {
			listener(settings);
		} catch (error) {
			console.warn("[FairyPost] settings listener failed", error);
		}
	}
}

function writeSettings(next) {
	const player = window.Player;
	if (!player) return null;
	if (!player.ExtensionSettings || typeof player.ExtensionSettings !== "object") {
		player.ExtensionSettings = {};
	}
	player.ExtensionSettings[EXTENSION_SETTINGS_KEY] = next;

	try {
		if (typeof window.ServerPlayerExtensionSettingsSync === "function") {
			window.ServerPlayerExtensionSettingsSync(EXTENSION_SETTINGS_KEY);
		}
	} catch (error) {
		console.warn("[FairyPost] extension settings sync failed", error);
	}

	const result = getFairyPostSettings();
	notifySettings(result);
	return result;
}

export function getFairyPostSettings() {
	const raw = getRawSettings();
	const emoji = normalizeEmojiSetting(raw);
	const doodle = normalizeDoodleSetting(raw);
	return {
		emojiMaxHeightMode: emoji.mode,
		emojiMaxHeight: emoji.value,
		doodleScaleMode: doodle.mode,
		doodleScalePercent: doodle.value,
		functionIcons: normalizeFunctionIcons(raw?.functionIcons),
		clearHistoryOnClear: normalizeClearHistoryOnClear(raw?.clearHistoryOnClear),
		sizeControlMode: normalizeSizeControlMode(raw?.sizeControlMode),
		historyLimitMode: normalizeHistoryLimitMode(raw?.historyLimitMode),
		paletteMode: normalizePaletteMode(raw?.paletteMode),
		defaultUiMode: normalizeUiMode(raw?.defaultUiMode),
	};
}

export function getEmojiMaxHeight() {
	return getFairyPostSettings().emojiMaxHeight;
}

export function getDoodleScalePercent() {
	return getFairyPostSettings().doodleScalePercent;
}

export function getFunctionIconVisibility() {
	return getFairyPostSettings().functionIcons;
}

export function getClearHistoryOnClear() {
	return getFairyPostSettings().clearHistoryOnClear;
}

export function getSizeControlMode() {
	return getFairyPostSettings().sizeControlMode;
}

export function getHistoryLimitMode() {
	return getFairyPostSettings().historyLimitMode;
}

export function getHistoryStepLimit() {
	const mode = getHistoryLimitMode();
	return mode === HISTORY_LIMIT_MODES.unlimited ? null : Number(mode);
}

export function getDefaultUiMode() {
	return getFairyPostSettings().defaultUiMode;
}

export function getPaletteMode() {
	return getFairyPostSettings().paletteMode;
}

export function updateFairyPostEmojiMaxHeight(mode, customValue) {
	const normalized = normalizeEmojiSetting({
		emojiMaxHeightMode: mode,
		emojiMaxHeight: customValue,
	});
	if (mode === "custom" ? normalized.mode !== "custom" : normalized.mode !== mode) return null;

	return writeSettings({
		...getRawSettings(),
		emojiMaxHeightMode: normalized.mode,
		emojiMaxHeight: normalized.value,
	});
}

export function updateFairyPostDoodleScale(mode, customValue) {
	const normalized = normalizeDoodleSetting({
		doodleScaleMode: mode,
		doodleScalePercent: customValue,
	});
	if (mode === "custom" ? normalized.mode !== "custom" : normalized.mode !== mode) return null;

	return writeSettings({
		...getRawSettings(),
		doodleScaleMode: normalized.mode,
		doodleScalePercent: normalized.value,
	});
}

export function updateFairyPostFunctionIcon(key, visible) {
	if (!FUNCTION_ICON_KEYS.includes(key) || typeof visible !== "boolean") return null;
	const raw = getRawSettings();
	const current = normalizeFunctionIcons(raw?.functionIcons);
	const source = raw?.functionIcons && typeof raw.functionIcons === "object"
		? raw.functionIcons
		: {};
	return writeSettings({
		...raw,
		functionIcons: {
			...source,
			...current,
			[key]: visible,
		},
	});
}

export function updateFairyPostClearHistoryOnClear(value) {
	if (typeof value !== "boolean") return null;
	return writeSettings({
		...getRawSettings(),
		clearHistoryOnClear: value,
	});
}

export function updateFairyPostSizeControlMode(mode) {
	if (mode !== SIZE_CONTROL_MODES.simple && mode !== SIZE_CONTROL_MODES.advanced) return null;
	return writeSettings({
		...getRawSettings(),
		sizeControlMode: mode,
	});
}

export function updateFairyPostHistoryLimitMode(mode) {
	if (mode !== HISTORY_LIMIT_MODES.unlimited
		&& mode !== HISTORY_LIMIT_MODES.ten
		&& mode !== HISTORY_LIMIT_MODES.three) {
		return null;
	}
	return writeSettings({
		...getRawSettings(),
		historyLimitMode: mode,
	});
}

export function updateFairyPostDefaultUiMode(mode) {
	if (mode !== UI_MODES.embedded && mode !== UI_MODES.floating) return null;
	return writeSettings({
		...getRawSettings(),
		defaultUiMode: mode,
	});
}

export function updateFairyPostPaletteMode(mode) {
	if (mode !== PALETTE_MODES.simple && mode !== PALETTE_MODES.advanced) return null;
	return writeSettings({
		...getRawSettings(),
		paletteMode: mode,
	});
}

export function resetFairyPostSettings() {
	return writeSettings({});
}

export function subscribeFairyPostSettings(listener) {
	if (typeof listener !== "function") return () => {};
	settingsListeners.add(listener);
	return () => settingsListeners.delete(listener);
}
