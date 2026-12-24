import {
	DEFAULT_DOODLE_SCALE_PERCENT,
	DEFAULT_EMOJI_MAX_HEIGHT,
	getFairyPostSettings,
	updateFairyPostDoodleScale,
	updateFairyPostEmojiMaxHeight,
	updateFairyPostFunctionIcon,
} from "../core/settings.js";
import { FUNCTION_ICONS } from "../core/function-icons.js";

const SETTING_IDENTIFIER = "FairyPost";
const REGISTER_RETRY_MS = 250;
const MAX_REGISTER_ATTEMPTS = 240;

const OPTION_START_X = 300;
const OPTION_STRIDE = 300;
const OPTION_HEIGHT = 64;
const INPUT_WIDTH_REFERENCE = 240;

const FUNCTION_VISIBILITY_SECTION = {
	title: "显示的功能图标",
	description: "(将哪些功能显示在聊天快捷栏中)",
	titleY: 600,
	descriptionY: 632,
	gridY: 656,
	rowGap: 76,
	columns: 5,
	hitWidth: 280,
	errorY: 830,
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
		titleY: 200,
		descriptionY: 232,
		optionY: 256,
		errorY: 350,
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
		titleY: 400,
		descriptionY: 432,
		optionY: 456,
		errorY: 550,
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

function createSettingSection(config) {
	let input = null;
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
		if (typeof ElementPosition === "function") {
			ElementPosition(
				config.inputId,
				config.inputCenterX,
				config.optionY + OPTION_HEIGHT / 2,
				INPUT_WIDTH_REFERENCE,
			);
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

	function click() {
		for (let index = 0; index < config.options.length; index++) {
			const x = OPTION_START_X + index * OPTION_STRIDE;
			if (MouseIn(x, config.optionY, config.hitWidths[index], OPTION_HEIGHT)) {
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

	function click() {
		for (let index = 0; index < FUNCTION_ICONS.length; index++) {
			const item = FUNCTION_ICONS[index];
			const { x, y } = itemPosition(index);
			if (!MouseIn(x, y, config.hitWidth, OPTION_HEIGHT)) continue;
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

export function createPreferenceSettingsFeature(app) {
	let registeredSetting = null;
	let registerTimer = null;
	let registerAttempts = 0;
	const sections = [
		...SETTING_SECTIONS.map((config) => createSettingSection(config)),
		createFunctionVisibilitySection(FUNCTION_VISIBILITY_SECTION),
	];

	function load() {
		app.panels?.closeAll?.();
		app.ui?.closeMenus?.();
		const settings = getFairyPostSettings();
		for (const section of sections) {
			section.load(settings);
		}
	}

	function run() {
		if (typeof MainCanvas === "undefined" || !MainCanvas) return;
		const previousAlign = MainCanvas.textAlign;
		const previousFont = MainCanvas.font;
		try {
			MainCanvas.textAlign = "left";
			DrawText("FairyPost 设置", OPTION_START_X, 125, "Black", "Gray");
			for (const section of sections) {
				section.draw(previousFont);
			}
			DrawButton(1815, 75, 90, 90, "", "White", "Icons/Exit.png", "返回");
		} finally {
			MainCanvas.font = previousFont;
			MainCanvas.textAlign = previousAlign;
		}
	}

	function click() {
		if (MouseIn(1815, 75, 90, 90)) {
			PreferenceExit();
			return;
		}
		for (const section of sections) {
			if (section.click()) return;
		}
	}

	function exit() {
		for (const section of sections) {
			section.exit();
		}
	}

	function unload() {
		for (const section of sections) {
			section.unload();
		}
	}

	function resize() {
		for (const section of sections) {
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
		for (const section of sections) {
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
