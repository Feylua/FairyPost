import {
	DEFAULT_CLEAR_HISTORY_ON_CLEAR,
	DEFAULT_DOODLE_SCALE_PERCENT,
	DEFAULT_EMOJI_MAX_HEIGHT,
	DEFAULT_HISTORY_LIMIT_MODE,
	DEFAULT_PALETTE_MODE,
	DEFAULT_SIZE_CONTROL_MODE,
	DEFAULT_UI_MODE,
	HISTORY_LIMIT_MODES,
	PALETTE_MODES,
	SIZE_CONTROL_MODES,
	UI_MODES,
	getFairyPostSettings,
	resetFairyPostSettings,
	updateFairyPostClearHistoryOnClear,
	updateFairyPostDefaultUiMode,
	updateFairyPostDoodleScale,
	updateFairyPostEmojiMaxHeight,
	updateFairyPostFunctionIcon,
	updateFairyPostHistoryLimitMode,
	updateFairyPostPaletteMode,
	updateFairyPostSizeControlMode,
} from "../core/settings.js";
import { FUNCTION_ICONS } from "../core/function-icons.js";

const SETTING_IDENTIFIER = "FairyPost";
const REGISTER_RETRY_MS = 250;
const MAX_REGISTER_ATTEMPTS = 240;

const OPTION_START_X = 300;
const OPTION_STRIDE = 300;
const OPTION_HEIGHT = 64;
const INPUT_WIDTH_REFERENCE = 240;
const TAB_DEFS = [
	{ key: "display", label: "界面与显示" },
	{ key: "board", label: "画板设置" },
];
const TAB_BUTTON_Y = 150;
const TAB_BUTTON_WIDTH = 280;
const TAB_BUTTON_HEIGHT = 60;
const TAB_BUTTON_GAP = 20;
const RESET_BUTTON = Object.freeze({
	x: 1500,
	y: TAB_BUTTON_Y,
	width: 280,
	height: TAB_BUTTON_HEIGHT,
});
const RESET_CONFIRM_MESSAGE = "是否重置FairyPost的所有偏好设置？";
const RESET_DIALOG = Object.freeze({
	width: 820,
	height: 230,
	buttonWidth: 180,
	buttonHeight: 60,
	buttonGap: 40,
	messageY: 95,
	buttonY: 145,
});
const CONTENT_VIEW_TOP = 230;
const CONTENT_BOTTOM_GAP = 50;
const CONTENT_ERROR_BOTTOM_PADDING = 24;
const SETTINGS_PANEL_BOTTOM = 940;
const SETTINGS_PANEL_RIGHT = 1950;
const SCROLLBAR_WIDTH = 20;
const SCROLLBAR_RIGHT_MARGIN = 24;
const SCROLLBAR_MIN_THUMB = 48;
const SCROLLBAR_HIT_PADDING = 6;

const FUNCTION_VISIBILITY_SECTION = {
	title: "显示的功能图标",
	description: "(将哪些功能显示在聊天快捷栏中)",
	titleY: 870,
	descriptionY: 902,
	gridY: 926,
	rowGap: 76,
	columns: 5,
	hitWidth: 280,
	errorY: 1100,
};

const DEFAULT_UI_SECTION = {
	key: "defaultUiMode",
	title: "默认UI样式",
	description: "登陆时默认的UI样式，刷新生效",
	titleY: 270,
	descriptionY: 302,
	optionY: 326,
	errorY: 420,
	options: [
		{ label: "嵌入UI", value: UI_MODES.embedded },
		{ label: "悬浮UI", value: UI_MODES.floating },
	],
	hitWidths: [280, 280],
	defaultValue: DEFAULT_UI_MODE,
	read(settings) {
		return settings.defaultUiMode;
	},
	save(value) {
		return updateFairyPostDefaultUiMode(value);
	},
};

const EMOJI_MAX_HEIGHT_OPTIONS = [
	{ mode: "unlimited", label: "无限制" },
	{ mode: "small", label: "小(64px)" },
	{ mode: "medium", label: "中(128px)" },
	{ mode: "large", label: "大(256px)" },
	{ mode: "custom", label: "自定义" },
];

const DOODLE_SCALE_OPTIONS = [
	{ mode: "original", label: "原始(100%)" },
	{ mode: "half", label: "一半(50%)" },
	{ mode: "custom", label: "自定义" },
];

const SETTING_SECTIONS = [
	{
		key: "emoji",
		title: "表情包图片最大高度",
		description: "(只影响本地聊天框中表情包的显示高度)",
		titleY: 470,
		descriptionY: 502,
		optionY: 526,
		errorY: 620,
		options: EMOJI_MAX_HEIGHT_OPTIONS,
		hitWidths: [280, 280, 280, 280, 210],
		inputId: "fairy-post-emoji-max-height-input",
		inputCenterX: 1765,
		inputUnit: "px",
		inputUnitX: 1820,
		defaultMode: "large",
		defaultDraft: DEFAULT_EMOJI_MAX_HEIGHT,
		invalidMessage: "请输入大于 0 的整数像素值",
		read(settings) {
			return {
				mode: settings.emojiMaxHeightMode,
				value: settings.emojiMaxHeight,
			};
		},
		save(mode, value) {
			return updateFairyPostEmojiMaxHeight(mode, value);
		},
	},
	{
		key: "doodle",
		title: "涂鸦显示大小",
		description: "(只影响本地聊天框中涂鸦的大小)",
		titleY: 670,
		descriptionY: 702,
		optionY: 726,
		errorY: 820,
		options: DOODLE_SCALE_OPTIONS,
		hitWidths: [280, 280, 210],
		inputId: "fairy-post-doodle-scale-input",
		inputCenterX: 1165,
		inputUnit: "%",
		inputUnitX: 1220,
		defaultMode: "original",
		defaultDraft: DEFAULT_DOODLE_SCALE_PERCENT,
		invalidMessage: "请输入大于 0 的整数百分比",
		read(settings) {
			return {
				mode: settings.doodleScaleMode,
				value: settings.doodleScalePercent,
			};
		},
		save(mode, value) {
			return updateFairyPostDoodleScale(mode, value);
		},
	},
];

const SIZE_CONTROL_SECTION = {
	key: "sizeControlMode",
	title: "笔尖与字号功能",
	description: "简易版提供预制数值，高级版可自由调节",
	titleY: 270,
	descriptionY: 302,
	optionY: 326,
	errorY: 420,
	options: [
		{ label: "简易", value: SIZE_CONTROL_MODES.simple },
		{ label: "高级", value: SIZE_CONTROL_MODES.advanced },
	],
	hitWidths: [280, 280],
	defaultValue: DEFAULT_SIZE_CONTROL_MODE,
	read(settings) {
		return settings.sizeControlMode;
	},
	save(value) {
		return updateFairyPostSizeControlMode(value);
	},
};

const CLEAR_HISTORY_SECTION = {
	key: "clearHistory",
	title: "清空功能",
	description: "清空画板时是否清空历史记录",
	titleY: 870,
	descriptionY: 902,
	optionY: 926,
	errorY: 1020,
	options: [
		{ label: "清空历史", value: true },
		{ label: "只清空画板", value: false },
	],
	hitWidths: [280, 280],
	defaultValue: DEFAULT_CLEAR_HISTORY_ON_CLEAR,
	read(settings) {
		return settings.clearHistoryOnClear !== false;
	},
	save(value) {
		return updateFairyPostClearHistoryOnClear(value);
	},
};

const UNDO_FUNCTION_SECTION = {
	key: "historyLimitMode",
	title: "撤销功能",
	description: "记录的历史步数，可能导致内存占用增加",
	titleY: 670,
	descriptionY: 702,
	optionY: 726,
	errorY: 820,
	options: [
		{ label: "无限制", value: HISTORY_LIMIT_MODES.unlimited },
		{ label: "10次", value: HISTORY_LIMIT_MODES.ten },
		{ label: "3次", value: HISTORY_LIMIT_MODES.three },
	],
	hitWidths: [280, 280, 280],
	defaultValue: DEFAULT_HISTORY_LIMIT_MODE,
	read(settings) {
		return settings.historyLimitMode;
	},
	save(value) {
		return updateFairyPostHistoryLimitMode(value);
	},
};

const PALETTE_FUNCTION_SECTION = {
	key: "paletteMode",
	title: "调色板功能",
	description: "简易版提供预制颜色，高级版可自由调节",
	titleY: 470,
	descriptionY: 502,
	optionY: 526,
	errorY: 620,
	options: [
		{ label: "简易", value: PALETTE_MODES.simple },
		{ label: "高级", value: PALETTE_MODES.advanced },
	],
	hitWidths: [280, 280],
	defaultValue: DEFAULT_PALETTE_MODE,
	read(settings) {
		return settings.paletteMode;
	},
	save(value) {
		return updateFairyPostPaletteMode(value);
	},
};

function parsePositiveInteger(value) {
	const text = String(value ?? "").trim();
	if (!/^\d+$/.test(text)) return null;
	const number = Number(text);
	return Number.isSafeInteger(number) && number > 0 ? number : null;
}

function getSmallerFont(currentFont) {
	const font = String(currentFont || "");
	const sizeMatch = /(\d+(?:\.\d+)?)px/.exec(font);
	if (!sizeMatch) return font;
	const size = Math.max(1, Math.round(Number(sizeMatch[1]) * (30 / 36)));
	return font.replace(sizeMatch[0], `${size}px`);
}

function getExtensionSettingsRegistry() {
	try {
		if (typeof PreferenceExtensionsSettings !== "undefined"
			&& PreferenceExtensionsSettings
			&& typeof PreferenceExtensionsSettings === "object") {
			return PreferenceExtensionsSettings;
		}
	} catch {

	}
	return null;
}

function getContentViewport() {
	const height = Number(MainCanvas?.height) || 1000;
	const top = CONTENT_VIEW_TOP;
	const bottom = Math.max(top, height - CONTENT_BOTTOM_GAP);
	return { top, bottom, height: bottom - top };
}

function getSectionContentBottom(section) {
	const config = section?.config || {};
	let bottom = 0;
	if (Number.isFinite(config.optionY)) {
		bottom = Math.max(bottom, config.optionY + OPTION_HEIGHT);
	}
	if (Number.isFinite(config.gridY)) {
		const columns = Math.max(1, Number(config.columns) || 1);
		const rows = Math.max(1, Math.ceil(FUNCTION_ICONS.length / columns));
		const rowGap = Number(config.rowGap) || 0;
		bottom = Math.max(bottom, config.gridY + (rows - 1) * rowGap + OPTION_HEIGHT);
	}
	if (Number.isFinite(config.errorY)) {
		bottom = Math.max(bottom, config.errorY + CONTENT_ERROR_BOTTOM_PADDING);
	}
	return bottom;
}

function getSectionsContentBottom(sections) {
	let bottom = 0;
	for (const section of sections) {
		bottom = Math.max(bottom, getSectionContentBottom(section));
	}
	return bottom;
}

function isMouseInContentRect(x, y, width, height, scrollOffset = 0) {
	const contentY = MouseY + (Number(scrollOffset) || 0);
	return MouseX >= x && MouseX <= x + width
		&& contentY >= y && contentY <= y + height;
}

function getCanvasPoint(event) {
	const canvas = MainCanvas?.canvas;
	const rect = canvas?.getBoundingClientRect?.();
	if (rect && rect.width > 0 && rect.height > 0) {
		const width = Number(MainCanvas.width) || 2000;
		const height = Number(MainCanvas.height) || 1000;
		return {
			x: ((event.clientX - rect.left) / rect.width) * width,
			y: ((event.clientY - rect.top) / rect.height) * height,
		};
	}
	if (typeof MouseX === "number" && typeof MouseY === "number") {
		return { x: MouseX, y: MouseY };
	}
	return null;
}

function normalizeWheelDelta(event) {
	const delta = Number(event?.deltaY) || 0;
	if (!delta) return 0;
	if (event.deltaMode === 1) return delta * 32;
	if (event.deltaMode === 2) return delta * 600;
	return delta;
}

function createSettingSection(config) {
	let input = null;
	let scrollOffset = 0;
	const state = {
		mode: config.defaultMode,
		customDraft: config.defaultDraft,
		error: "",
	};

	function applyInputWidth() {
		if (!input) return;
		input.style.width = "4ch";
		input.style.minWidth = "0";
		input.style.boxSizing = "content-box";
		input.style.paddingLeft = "0";
		input.style.paddingRight = "0";
	}

	function positionInput() {
		if (!input) return;
		const viewport = getContentViewport();
		const rowTop = config.optionY - scrollOffset;
		const rowBottom = rowTop + OPTION_HEIGHT;
		const visible = rowTop >= viewport.top && rowBottom <= viewport.bottom;
		if (typeof ElementPosition === "function") {
			if (visible) {
				ElementPosition(
					config.inputId,
					config.inputCenterX,
					config.optionY + OPTION_HEIGHT / 2 - scrollOffset,
					INPUT_WIDTH_REFERENCE,
				);
			} else {
				ElementPosition(config.inputId, -999, -999, INPUT_WIDTH_REFERENCE);
			}
		}
		applyInputWidth();
	}

	function setInputVisible(visible) {
		if (!input) return;
		input.hidden = !visible;
		input.style.display = visible ? "" : "none";
		if (visible) {
			positionInput();
		} else if (typeof ElementPosition === "function") {
			ElementPosition(config.inputId, -999, -999, INPUT_WIDTH_REFERENCE);
		}
		applyInputWidth();
	}

	function removeInput() {
		if (!input) return;
		input.removeEventListener("input", onInputDraft);
		input.removeEventListener("change", onInputChange);
		input.removeEventListener("keydown", onInputKeyDown);
		if (typeof ElementRemove === "function") {
			ElementRemove(config.inputId);
		} else {
			input.remove();
		}
		input = null;
	}

	function createInput() {
		removeInput();
		if (typeof ElementRemove === "function") {
			ElementRemove(config.inputId);
		} else {
			document.getElementById(config.inputId)?.remove();
		}
		try {
			if (typeof ElementCreateInput === "function") {
				input = ElementCreateInput(config.inputId, "text", String(state.customDraft));
			} else {
				input = document.createElement("input");
				input.id = config.inputId;
				input.type = "text";
				input.value = String(state.customDraft);
				input.className = "HideOnPopup";
				document.body.appendChild(input);
			}
		} catch (error) {
			console.warn(`[FairyPost] failed to create ${config.key} setting input`, error);
			input = null;
			return;
		}
		if (!input) return;
		input.setAttribute("inputmode", "numeric");
		input.setAttribute("autocomplete", "off");
		input.addEventListener("input", onInputDraft);
		input.addEventListener("change", onInputChange);
		input.addEventListener("keydown", onInputKeyDown);
		setInputVisible(state.mode === "custom");
	}

	function onInputDraft() {
		if (!input || state.mode !== "custom") return;
		const value = parsePositiveInteger(input.value);
		if (value != null) {
			state.customDraft = value;
			state.error = "";
		}
	}

	function onInputChange() {
		if (state.mode !== "custom") return;
		applyCustomInput();
	}

	function onInputKeyDown(event) {
		if (event.key !== "Enter") return;
		event.preventDefault();
		event.stopPropagation();
		applyCustomInput();
		input?.blur();
	}

	function applyCustomInput() {
		if (!input) return false;
		const value = parsePositiveInteger(input.value);
		if (value == null) {
			state.error = config.invalidMessage;
			return false;
		}
		state.mode = "custom";
		state.customDraft = value;
		state.error = "";
		input.value = String(value);
		if (!config.save("custom", value)) {
			state.error = "设置保存失败";
			return false;
		}
		return true;
	}

	function selectMode(mode) {
		state.error = "";
		if (mode === "custom") {
			if (state.mode === "custom") {
				input?.focus?.();
				return;
			}
			state.mode = "custom";
			if (input) {
				input.value = String(state.customDraft);
				setInputVisible(true);
				input.focus?.();
				input.select?.();
			}
			if (!config.save("custom", state.customDraft)) {
				state.error = "设置保存失败";
			}
			return;
		}

		state.mode = mode;
		setInputVisible(false);
		if (input && document.activeElement === input) input.blur();
		if (!config.save(mode)) {
			state.error = "设置保存失败";
		}
	}

	function load(settings) {
		const current = config.read(settings);
		state.mode = current.mode;
		if (current.mode === "custom") {
			state.customDraft = current.value;
		} else {
			state.customDraft = current.value > 0 ? current.value : config.defaultDraft;
		}
		state.error = "";
		createInput();
	}

	function draw(previousFont) {
		DrawText(config.title, OPTION_START_X, config.titleY, "Black", "Gray");
		MainCanvas.font = getSmallerFont(previousFont);
		DrawText(config.description, OPTION_START_X, config.descriptionY, "Gray", "Silver");
		MainCanvas.font = previousFont;

		for (let index = 0; index < config.options.length; index++) {
			const option = config.options[index];
			const x = OPTION_START_X + index * OPTION_STRIDE;
			DrawCheckbox(
				x,
				config.optionY,
				OPTION_HEIGHT,
				OPTION_HEIGHT,
				option.label,
				state.mode === option.mode,
			);
		}

		if (state.mode === "custom" && input && !input.hidden) {
			DrawText(
				config.inputUnit,
				config.inputUnitX,
				config.optionY + OPTION_HEIGHT / 2,
				"Black",
				"Gray",
			);
		}
		if (state.error) {
			DrawText(state.error, OPTION_START_X, config.errorY, "Red", "Gray");
		}
	}

	function click(scrollOffsetValue = 0) {
		for (let index = 0; index < config.options.length; index++) {
			const x = OPTION_START_X + index * OPTION_STRIDE;
			if (isMouseInContentRect(x, config.optionY, config.hitWidths[index], OPTION_HEIGHT, scrollOffsetValue)) {
				selectMode(config.options[index].mode);
				return true;
			}
		}
		return false;
	}

	function exit() {
		if (state.mode === "custom") applyCustomInput();
	}

	function unload() {
		removeInput();
	}

	function resize() {
		if (state.mode === "custom") positionInput();
	}

	function setScrollOffset(value) {
		scrollOffset = Number(value) || 0;
		if (state.mode === "custom") positionInput();
	}

	return {
		config,
		state,
		load,
		draw,
		click,
		exit,
		unload,
		resize,
		setScrollOffset,
	};
}

function createFunctionVisibilitySection(config) {
	const state = {
		visibility: {},
		error: "",
	};

	function itemPosition(index) {
		return {
			x: OPTION_START_X + (index % config.columns) * OPTION_STRIDE,
			y: config.gridY + Math.floor(index / config.columns) * config.rowGap,
		};
	}

	function load(settings) {
		state.visibility = { ...settings.functionIcons };
		state.error = "";
	}

	function draw(previousFont) {
		DrawText(config.title, OPTION_START_X, config.titleY, "Black", "Gray");
		MainCanvas.font = getSmallerFont(previousFont);
		DrawText(config.description, OPTION_START_X, config.descriptionY, "Gray", "Silver");
		MainCanvas.font = previousFont;

		FUNCTION_ICONS.forEach((item, index) => {
			const { x, y } = itemPosition(index);
			DrawCheckbox(
				x,
				y,
				OPTION_HEIGHT,
				OPTION_HEIGHT,
				item.label,
				state.visibility[item.key] !== false,
			);
		});

		if (state.error) {
			DrawText(state.error, OPTION_START_X, config.errorY, "Red", "Gray");
		}
	}

	function click(scrollOffsetValue = 0) {
		for (let index = 0; index < FUNCTION_ICONS.length; index++) {
			const item = FUNCTION_ICONS[index];
			const { x, y } = itemPosition(index);
			if (!isMouseInContentRect(x, y, config.hitWidth, OPTION_HEIGHT, scrollOffsetValue)) continue;
			state.error = "";
			const next = state.visibility[item.key] === false;
			const saved = updateFairyPostFunctionIcon(item.key, next);
			if (!saved) {
				state.error = "设置保存失败";
				return true;
			}
			state.visibility = { ...saved.functionIcons };
			return true;
		}
		return false;
	}

	function exit() {

	}

	function unload() {

	}

	function resize() {

	}

	return {
		config,
		state,
		load,
		draw,
		click,
		exit,
		unload,
		resize,
	};
}

function createBoardOptionSection(config) {
	const state = {
		selected: config.defaultValue,
		error: "",
	};

	function load(settings) {
		state.selected = config.read(settings);
		state.error = "";
	}

	function draw(previousFont) {
		DrawText(config.title, OPTION_START_X, config.titleY, "Black", "Gray");
		MainCanvas.font = getSmallerFont(previousFont);
		DrawText(config.description, OPTION_START_X, config.descriptionY, "Gray", "Silver");
		MainCanvas.font = previousFont;

		config.options.forEach((option, index) => {
			DrawCheckbox(
				OPTION_START_X + index * OPTION_STRIDE,
				config.optionY,
				OPTION_HEIGHT,
				OPTION_HEIGHT,
				option.label,
				state.selected === option.value,
			);
		});

		if (state.error) {
			DrawText(state.error, OPTION_START_X, config.errorY, "Red", "Gray");
		}
	}

	function click(scrollOffsetValue = 0) {
		for (let index = 0; index < config.options.length; index++) {
			const hit = isMouseInContentRect(
				OPTION_START_X + index * OPTION_STRIDE,
				config.optionY,
				config.hitWidths[index],
				OPTION_HEIGHT,
				scrollOffsetValue,
			);
			if (!hit) continue;
			state.error = "";
			const saved = config.save(config.options[index].value);
			if (!saved) {
				state.error = "设置保存失败";
				return true;
			}
			state.selected = config.read(saved);
			return true;
		}
		return false;
	}

	function exit() {

	}

	function unload() {

	}

	function resize() {

	}

	return {
		config,
		state,
		load,
		draw,
		click,
		exit,
		unload,
		resize,
	};
}

export function createPreferenceSettingsFeature(app) {
	let registeredSetting = null;
	let registerTimer = null;
	let registerAttempts = 0;
	const displaySections = [
		createBoardOptionSection(DEFAULT_UI_SECTION),
		...SETTING_SECTIONS.map((config) => createSettingSection(config)),
		createFunctionVisibilitySection(FUNCTION_VISIBILITY_SECTION),
	];
	const boardSections = [
		createBoardOptionSection(SIZE_CONTROL_SECTION),
		createBoardOptionSection(PALETTE_FUNCTION_SECTION),
		createBoardOptionSection(UNDO_FUNCTION_SECTION),
		createBoardOptionSection(CLEAR_HISTORY_SECTION),
	];
	const sectionsByTab = {
		display: displaySections,
		board: boardSections,
	};
	const allSections = [...displaySections, ...boardSections];
	let activeTab = TAB_DEFS[0].key;
	let resetConfirmOpen = false;
	const scrollByTab = Object.fromEntries(TAB_DEFS.map((tab) => [tab.key, 0]));
	let interactionBound = false;
	let scrollbarDrag = null;
	let suppressScrollbarClick = false;

	function getTabRect(index) {
		return {
			x: OPTION_START_X + index * (TAB_BUTTON_WIDTH + TAB_BUTTON_GAP),
			y: TAB_BUTTON_Y,
			width: TAB_BUTTON_WIDTH,
			height: TAB_BUTTON_HEIGHT,
		};
	}

	function getActiveSections() {
		return sectionsByTab[activeTab] || [];
	}

	function getMaxScroll(tabKey) {
		const sections = sectionsByTab[tabKey] || [];
		const contentBottom = getSectionsContentBottom(sections);
		return Math.max(0, contentBottom - getContentViewport().bottom);
	}

	function clampScroll(tabKey, value) {
		const max = getMaxScroll(tabKey);
		return Math.max(0, Math.min(max, Number(value) || 0));
	}

	function applyScrollToActiveSections() {
		const offset = scrollByTab[activeTab] || 0;
		for (const section of getActiveSections()) {
			section.setScrollOffset?.(offset);
		}
	}

	function getScrollbarMetrics() {
		const maxScroll = getMaxScroll(activeTab);
		if (maxScroll <= 0) return null;
		const viewport = getContentViewport();
		const contentBottom = getSectionsContentBottom(getActiveSections());
		const contentHeight = Math.max(viewport.height, contentBottom - viewport.top);
		const trackTop = viewport.top + 8;
		const trackBottom = Math.max(
			trackTop,
			Math.min(viewport.bottom, SETTINGS_PANEL_BOTTOM) - 8,
		);
		const trackHeight = trackBottom - trackTop;
		const thumbHeight = Math.min(
			trackHeight,
			Math.max(
				SCROLLBAR_MIN_THUMB,
				Math.round(trackHeight * (viewport.height / contentHeight)),
			),
		);
		const scroll = scrollByTab[activeTab] || 0;
		const thumbTop = trackTop + Math.round((scroll / maxScroll) * (trackHeight - thumbHeight));
		return {
			x: SETTINGS_PANEL_RIGHT - SCROLLBAR_RIGHT_MARGIN - SCROLLBAR_WIDTH,
			trackTop,
			trackHeight,
			thumbTop,
			thumbHeight,
			width: SCROLLBAR_WIDTH,
		};
	}

	function drawContentScrollbar() {
		const metrics = getScrollbarMetrics();
		if (!metrics) return;
		DrawRect(metrics.x, metrics.trackTop, metrics.width, metrics.trackHeight, "#cccccc");
		DrawRect(metrics.x, metrics.thumbTop, metrics.width, metrics.thumbHeight, "#555555");
	}

	function onWheel(event) {
		if (resetConfirmOpen) return;
		const maxScroll = getMaxScroll(activeTab);
		if (maxScroll <= 0) return;
		const point = getCanvasPoint(event);
		if (!point) return;
		const viewport = getContentViewport();
		if (point.y < viewport.top || point.y > viewport.bottom) return;
		const delta = normalizeWheelDelta(event);
		if (!delta) return;
		event.preventDefault();
		event.stopPropagation();
		const next = clampScroll(activeTab, (scrollByTab[activeTab] || 0) + delta);
		if (next === scrollByTab[activeTab]) return;
		scrollByTab[activeTab] = next;
		applyScrollToActiveSections();
	}

	function isPointInScrollbar(point, metrics) {
		return point.x >= metrics.x - SCROLLBAR_HIT_PADDING
			&& point.x <= metrics.x + metrics.width + SCROLLBAR_HIT_PADDING
			&& point.y >= metrics.trackTop
			&& point.y <= metrics.trackTop + metrics.trackHeight;
	}

	function updateScrollbarFromDrag(point) {
		if (!scrollbarDrag) return;
		const metrics = getScrollbarMetrics();
		const maxScroll = getMaxScroll(activeTab);
		if (!metrics || maxScroll <= 0) {
			scrollbarDrag = null;
			return;
		}
		const range = metrics.trackHeight - metrics.thumbHeight;
		if (range <= 0) return;
		const thumbTop = Math.max(
			metrics.trackTop,
			Math.min(metrics.trackTop + range, point.y - scrollbarDrag.offsetY),
		);
		const next = clampScroll(
			activeTab,
			Math.round(((thumbTop - metrics.trackTop) / range) * maxScroll),
		);
		if (next === scrollByTab[activeTab]) return;
		scrollByTab[activeTab] = next;
		applyScrollToActiveSections();
	}

	function onPointerDown(event) {
		if (resetConfirmOpen) return;
		if (event.button !== 0) return;
		const metrics = getScrollbarMetrics();
		const point = getCanvasPoint(event);
		if (!metrics || !point || !isPointInScrollbar(point, metrics)) {
			suppressScrollbarClick = false;
			return;
		}
		const maxScroll = getMaxScroll(activeTab);
		if (maxScroll <= 0) return;
		const onThumb = point.y >= metrics.thumbTop
			&& point.y <= metrics.thumbTop + metrics.thumbHeight;
		scrollbarDrag = {
			pointerId: event.pointerId,
			offsetY: onThumb ? point.y - metrics.thumbTop : metrics.thumbHeight / 2,
		};
		suppressScrollbarClick = true;
		event.preventDefault();
		event.stopPropagation();
		if (!onThumb) updateScrollbarFromDrag(point);
	}

	function onPointerMove(event) {
		if (!scrollbarDrag || event.pointerId !== scrollbarDrag.pointerId) return;
		if (resetConfirmOpen) {
			scrollbarDrag = null;
			return;
		}
		const point = getCanvasPoint(event);
		if (!point) return;
		event.preventDefault();
		event.stopPropagation();
		updateScrollbarFromDrag(point);
	}

	function onPointerUp(event) {
		if (!scrollbarDrag || event.pointerId !== scrollbarDrag.pointerId) return;
		scrollbarDrag = null;
		event.preventDefault();
		event.stopPropagation();
	}

	function onSuppressScrollbarClick(event) {
		if (!suppressScrollbarClick) return;
		suppressScrollbarClick = false;
		event.preventDefault();
		event.stopPropagation();
		event.stopImmediatePropagation();
	}

	function bindInteractionListeners() {
		if (interactionBound) return;
		window.addEventListener("wheel", onWheel, { passive: false });
		window.addEventListener("pointerdown", onPointerDown, true);
		window.addEventListener("pointermove", onPointerMove, true);
		window.addEventListener("pointerup", onPointerUp, true);
		window.addEventListener("pointercancel", onPointerUp, true);
		window.addEventListener("click", onSuppressScrollbarClick, true);
		interactionBound = true;
	}

	function unbindInteractionListeners() {
		if (!interactionBound) return;
		window.removeEventListener("wheel", onWheel);
		window.removeEventListener("pointerdown", onPointerDown, true);
		window.removeEventListener("pointermove", onPointerMove, true);
		window.removeEventListener("pointerup", onPointerUp, true);
		window.removeEventListener("pointercancel", onPointerUp, true);
		window.removeEventListener("click", onSuppressScrollbarClick, true);
		interactionBound = false;
		scrollbarDrag = null;
		suppressScrollbarClick = false;
	}

	function getResetDialogLayout() {
		const width = Number(MainCanvas?.width) || 2000;
		const height = Number(MainCanvas?.height) || 1000;
		const left = Math.round((width - RESET_DIALOG.width) / 2);
		const top = Math.round((height - RESET_DIALOG.height) / 2);
		const buttonsWidth = RESET_DIALOG.buttonWidth * 2 + RESET_DIALOG.buttonGap;
		const buttonLeft = Math.round((width - buttonsWidth) / 2);
		const buttonTop = top + RESET_DIALOG.buttonY;
		return {
			width,
			height,
			left,
			top,
			cancel: {
				x: buttonLeft,
				y: buttonTop,
				width: RESET_DIALOG.buttonWidth,
				height: RESET_DIALOG.buttonHeight,
			},
			confirm: {
				x: buttonLeft + RESET_DIALOG.buttonWidth + RESET_DIALOG.buttonGap,
				y: buttonTop,
				width: RESET_DIALOG.buttonWidth,
				height: RESET_DIALOG.buttonHeight,
			},
		};
	}

	function drawCenteredButton(x, y, width, height, label, color) {
		const previousAlign = MainCanvas.textAlign;
		const previousFont = MainCanvas.font;
		MainCanvas.textAlign = "center";
		try {
			DrawButton(x, y, width, height, label, color);
		} finally {
			MainCanvas.textAlign = previousAlign;
			MainCanvas.font = previousFont;
		}
	}

	function drawResetButton() {
		drawCenteredButton(
			RESET_BUTTON.x,
			RESET_BUTTON.y,
			RESET_BUTTON.width,
			RESET_BUTTON.height,
			"重置所有设置",
			"#e53935",
		);
	}

	function drawResetConfirmation(previousFont) {
		const layout = getResetDialogLayout();
		const previousAlign = MainCanvas.textAlign;
		const previousFontNow = MainCanvas.font;
		try {
			DrawRect(0, 0, layout.width, layout.height, "rgba(0, 0, 0, 0.5)");
			DrawRect(layout.left, layout.top, RESET_DIALOG.width, RESET_DIALOG.height, "White");
			DrawEmptyRect(layout.left, layout.top, RESET_DIALOG.width, RESET_DIALOG.height, "Black", 2);
			MainCanvas.textAlign = "center";
			MainCanvas.font = previousFont;
			DrawText(RESET_CONFIRM_MESSAGE, layout.width / 2, layout.top + RESET_DIALOG.messageY, "Black", null);
			DrawButton(
				layout.cancel.x,
				layout.cancel.y,
				layout.cancel.width,
				layout.cancel.height,
				"取消",
				"White",
			);
			DrawButton(
				layout.confirm.x,
				layout.confirm.y,
				layout.confirm.width,
				layout.confirm.height,
				"确定",
				"#e53935",
			);
		} finally {
			MainCanvas.textAlign = previousAlign;
			MainCanvas.font = previousFontNow;
		}
	}

	function reloadActiveSections() {
		const settings = getFairyPostSettings();
		const offset = clampScroll(activeTab, scrollByTab[activeTab] || 0);
		scrollByTab[activeTab] = offset;
		for (const section of getActiveSections()) {
			section.unload();
			section.load(settings);
		}
		applyScrollToActiveSections();
	}

	function confirmResetAllSettings() {
		resetFairyPostSettings();
		resetConfirmOpen = false;
		reloadActiveSections();
	}

	function drawTabs() {
		const previousAlign = MainCanvas.textAlign;
		const previousFont = MainCanvas.font;
		MainCanvas.textAlign = "center";
		try {
			TAB_DEFS.forEach((tab, index) => {
				const rect = getTabRect(index);
				const selected = tab.key === activeTab;
				DrawButton(
					rect.x,
					rect.y,
					rect.width,
					rect.height,
					tab.label,
					selected ? "White" : "#cfcfcf",
					null,
					null,
					selected,
				);
			});
		} finally {
			MainCanvas.textAlign = previousAlign;
			MainCanvas.font = previousFont;
		}
	}

	function switchTab(key) {
		if (key === activeTab || !sectionsByTab[key]) return false;
		for (const section of getActiveSections()) {
			section.exit();
			section.unload();
		}
		activeTab = key;
		scrollByTab[key] = clampScroll(key, scrollByTab[key] || 0);
		const settings = getFairyPostSettings();
		for (const section of getActiveSections()) {
			section.load(settings);
		}
		applyScrollToActiveSections();
		return true;
	}

	function clickTabs() {
		for (let index = 0; index < TAB_DEFS.length; index++) {
			const rect = getTabRect(index);
			if (!MouseIn(rect.x, rect.y, rect.width, rect.height)) continue;
			switchTab(TAB_DEFS[index].key);
			return true;
		}
		return false;
	}

	function load() {
		app.panels?.closeAll?.();
		app.ui?.closeMenus?.();
		resetConfirmOpen = false;
		for (const section of allSections) {
			section.unload();
		}
		for (const tab of TAB_DEFS) {
			scrollByTab[tab.key] = 0;
		}
		activeTab = TAB_DEFS[0].key;
		const settings = getFairyPostSettings();
		for (const section of getActiveSections()) {
			section.load(settings);
		}
		applyScrollToActiveSections();
		bindInteractionListeners();
	}

	function run() {
		if (typeof MainCanvas === "undefined" || !MainCanvas) return;
		const previousAlign = MainCanvas.textAlign;
		const previousFont = MainCanvas.font;
		try {
			MainCanvas.textAlign = "left";
			DrawText("FairyPost 设置", OPTION_START_X, 125, "Black", "Gray");
			drawTabs();
			drawResetButton();
			const viewport = getContentViewport();
			const canvasWidth = Number(MainCanvas.width) || 2000;
			MainCanvas.save();
			try {
				MainCanvas.beginPath();
				MainCanvas.rect(0, viewport.top, canvasWidth, viewport.height);
				MainCanvas.clip();
				MainCanvas.translate(0, -(scrollByTab[activeTab] || 0));
				for (const section of getActiveSections()) {
					section.draw(previousFont);
				}
			} finally {
				MainCanvas.restore();
			}
			drawContentScrollbar();
			DrawButton(1815, 75, 90, 90, "", "White", "Icons/Exit.png", "返回");
			if (resetConfirmOpen) drawResetConfirmation(previousFont);
		} finally {
			MainCanvas.font = previousFont;
			MainCanvas.textAlign = previousAlign;
		}
	}

	function click() {
		if (resetConfirmOpen) {
			const layout = getResetDialogLayout();
			if (MouseIn(layout.confirm.x, layout.confirm.y, layout.confirm.width, layout.confirm.height)) {
				confirmResetAllSettings();
				return;
			}
			if (MouseIn(layout.cancel.x, layout.cancel.y, layout.cancel.width, layout.cancel.height)) {
				resetConfirmOpen = false;
			}
			return;
		}
		if (suppressScrollbarClick) {
			suppressScrollbarClick = false;
			return;
		}
		if (MouseIn(RESET_BUTTON.x, RESET_BUTTON.y, RESET_BUTTON.width, RESET_BUTTON.height)) {
			resetConfirmOpen = true;
			return;
		}
		if (MouseIn(1815, 75, 90, 90)) {
			PreferenceExit();
			return;
		}
		if (clickTabs()) return;
		const viewport = getContentViewport();
		if (MouseY >= viewport.top && MouseY <= viewport.bottom) {
			const offset = scrollByTab[activeTab] || 0;
			for (const section of getActiveSections()) {
				if (section.click(offset)) return;
			}
		}
	}

	function exit() {
		if (resetConfirmOpen) {
			resetConfirmOpen = false;
			return false;
		}
		for (const section of allSections) {
			section.exit();
		}
		unbindInteractionListeners();
	}

	function unload() {
		resetConfirmOpen = false;
		unbindInteractionListeners();
		for (const section of allSections) {
			section.unload();
		}
	}

	function resize() {
		const offset = clampScroll(activeTab, scrollByTab[activeTab] || 0);
		scrollByTab[activeTab] = offset;
		applyScrollToActiveSections();
		for (const section of allSections) {
			section.resize();
		}
	}

	function createSetting() {
		return {
			Identifier: SETTING_IDENTIFIER,
			ButtonText: "FairyPost 设置",
			Image: "Icons/Preference.png",
			load,
			run,
			click,
			exit,
			unload,
			resize,
		};
	}

	function register() {
		if (registeredSetting) return;
		if (typeof PreferenceRegisterExtensionSetting !== "function") {
			if (registerAttempts >= MAX_REGISTER_ATTEMPTS) {
				console.warn("[FairyPost] PreferenceRegisterExtensionSetting not found; settings page disabled");
				return;
			}
			registerAttempts += 1;
			registerTimer = window.setTimeout(register, REGISTER_RETRY_MS);
			return;
		}
		registerAttempts = 0;
		const registry = getExtensionSettingsRegistry();
		if (registry && registry[SETTING_IDENTIFIER]) {
			try {
				delete registry[SETTING_IDENTIFIER];
			} catch {

			}
		}
		const setting = createSetting();
		try {
			PreferenceRegisterExtensionSetting(setting);
			registeredSetting = setting;
		} catch (error) {
			console.warn("[FairyPost] failed to register extension settings", error);
		}
	}

	function cleanup() {
		if (registerTimer != null) {
			window.clearTimeout(registerTimer);
			registerTimer = null;
		}
		resetConfirmOpen = false;
		unbindInteractionListeners();
		for (const section of allSections) {
			section.unload();
		}
		if (!registeredSetting) return;
		const registry = getExtensionSettingsRegistry();
		try {
			if (registry && registry[SETTING_IDENTIFIER] === registeredSetting) {
				delete registry[SETTING_IDENTIFIER];
			}
		} catch {

		}
		registeredSetting = null;
	}

	return {
		register,
		cleanup,
	};
}
