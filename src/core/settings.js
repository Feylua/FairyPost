import {
	DEFAULT_FUNCTION_ICON_VISIBILITY,
	FUNCTION_ICON_KEYS,
} from "./function-icons.js";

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

export function subscribeFairyPostSettings(listener) {
	if (typeof listener !== "function") return () => {};
	settingsListeners.add(listener);
	return () => settingsListeners.delete(listener);
}
