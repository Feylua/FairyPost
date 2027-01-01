import {
	BUBBLE_SIZE_LIMIT,
	BRUSH_COLORS,
	BRUSH_SIZES,
	TOOL_DEFS,
	TEXT_SIZES,
} from "../constants.js";
import {
	clamp,
	uiRem,
} from "../core/utils.js";
import {
	getHistoryStepLimit,
	getPaletteMode,
	getSizeControlMode,
} from "../core/settings.js";
import {
	formatUndoButtonText,
	trimHistory,
} from "../core/history.js";
import {
	advancedSizeMenuMarkup,
	bindAdvancedSizeMenu,
	getSizeSpec,
} from "../ui/size-controls.js";
import {
	advancedPaletteMenuMarkup,
	bindAdvancedPaletteMenu,
} from "../ui/color-palette.js";
import {
	BUBBLE_MASK_PATH,
} from "./bubble-mask.js";
import {
	BOARD_SIZE,
	MAX_HEAD_SCALE,
	MIN_HEAD_SCALE,
	SIZE_FILL_ID,
	SIZE_METER_ID,
	SIZE_TEXT_ID,
	STATUS_ID,
	bubble,
	formatKb,
	selfMemberNumber,
} from "./base.js";
import {
	sendBubbleHeadSettings,
} from "./protocol.js";
import {
	rebuildBubbleCharacter,
} from "./render.js";

export function getBubbleFontFamily() {
	try {
		const family = getComputedStyle(document.body).fontFamily;
		if (family) return family;
	} catch {

	}
	return "Arial, Helvetica, sans-serif";
}

export function closeBubbleMenus() {
	if (!bubble.toolbar) return;
	for (const menu of bubble.toolbar.querySelectorAll(".fairy-post-menu")) {
		menu.hidden = true;
	}
	for (const button of bubble.toolbar.querySelectorAll("[data-bubble-menu]")) {
		button.setAttribute("aria-expanded", "false");
	}
}

export function setBubbleStatus(text) {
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

export function updateBubbleStatus() {

}

export function updateBubbleUndoButton() {
	const limit = getHistoryStepLimit();
	trimHistory(bubble.history, limit);
	if (!bubble.toolbar) return;
	const button = bubble.toolbar.querySelector('[data-bubble-action="undo"]');
	if (!button) return;
	button.textContent = formatUndoButtonText(bubble.history.length, limit);
	button.disabled = bubble.history.length === 0;
}

export function updateBubbleVisibilityButton() {
	const button = bubble.panel?.querySelector('[data-bubble-action="toggle-visibility"]');
	if (!button) return;
	const hidden = bubble.visible === false;
	button.textContent = hidden ? "显示" : "隐藏";
	button.title = hidden
		? "显示气泡"
		: "隐藏气泡（气泡仍保留在预览区）";
	button.disabled = !bubble.savedContentBase64;
}

export function updateBubbleSaveButton() {
	if (!bubble.toolbar) return;
	const button = bubble.toolbar.querySelector('[data-bubble-action="save"]');
	if (button) button.disabled = !bubble.dirty;
}

export function setBubbleDirty(value) {
	bubble.dirty = Boolean(value);
	updateBubbleSaveButton();
}

export function restoreBubblePreviewContent() {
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

export function applyBubbleHeadSetting(key, value) {
	if (!(key in bubble.headDraft) || !Number.isFinite(value)) return false;
	bubble.headDraft[key] = key.startsWith("scale")
		? clamp(value, MIN_HEAD_SCALE, MAX_HEAD_SCALE)
		: value;
	bubble.headSettingsDirty = true;
	return true;
}

export function isBubbleHeadSettingsChanged() {
	const confirmed = bubble.headConfirmed;
	const draft = bubble.headDraft;
	return draft.posX !== confirmed.posX
		|| draft.posY !== confirmed.posY
		|| draft.scaleX !== confirmed.scaleX
		|| draft.scaleY !== confirmed.scaleY;
}

export function updateBubbleHeadConfirmButton() {
	const button = bubble.panel?.querySelector('[data-bubble-action="confirm-settings"]');
	if (button) button.disabled = !isBubbleHeadSettingsChanged();
}

export function syncBubbleHeadSettingInputs() {
	if (!bubble.panel) return;
	for (const input of bubble.panel.querySelectorAll("[data-bubble-setting]")) {
		const key = input.dataset.bubbleSetting;
		if (key in bubble.headDraft) input.value = String(bubble.headDraft[key]);
	}
	updateBubbleHeadConfirmButton();
}

export function resetBubbleHeadDraft() {
	const changed = isBubbleHeadSettingsChanged();
	bubble.headDraft = { ...bubble.headConfirmed };
	bubble.headSettingsDirty = false;
	syncBubbleHeadSettingInputs();
	if (changed) rebuildBubbleCharacter(selfMemberNumber());
}

export function discardBubbleHeadDraft() {
	if (!bubble.headSettingsDirty) return;
	const changed = isBubbleHeadSettingsChanged();
	bubble.headDraft = { ...bubble.headConfirmed };
	bubble.headSettingsDirty = false;
	syncBubbleHeadSettingInputs();
	if (changed) rebuildBubbleCharacter(selfMemberNumber());
}

export function confirmBubbleHeadSettings() {
	if (!isBubbleHeadSettingsChanged()) return;
	bubble.headConfirmed = { ...bubble.headDraft };
	bubble.headSettingsDirty = false;
	syncBubbleHeadSettingInputs();
	sendBubbleHeadSettings();
}

export function onBubbleSettingsInput(event) {
	if (!bubble.panel || bubble.panel.hidden) return;
	const input = event.target?.closest?.("[data-bubble-setting]");
	if (!input || !bubble.panel?.contains(input)) return;
	const key = input.dataset.bubbleSetting;
	if (!applyBubbleHeadSetting(key, input.valueAsNumber)) return;
	updateBubbleHeadConfirmButton();
	rebuildBubbleCharacter(selfMemberNumber());
}

export function onBubbleSettingsChange(event) {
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

export function pushBubbleHistory(snapshot = null, dirtyBefore = bubble.dirty) {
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
	updateBubbleUndoButton();
}

export function scheduleBubbleSizeUpdate() {
	if (bubble.sizeTimer) return;
	bubble.sizeTimer = setTimeout(() => {
		bubble.sizeTimer = null;
		updateBubbleSizeMeter();
	}, 60);
}

export function createBubbleClippedCanvas(source = bubble.canvas) {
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

export function updateBubbleSizeMeter() {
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

export function updateBubbleColorButton() {
	if (!bubble.toolbar) return;
	const button = bubble.toolbar.querySelector('[data-bubble-menu="color"]');
	const swatch = button?.querySelector(".fairy-post-swatch");
	if (swatch) swatch.style.background = bubble.color;
	if (button) {
		button.title = "调色板";
		button.setAttribute("aria-label", "调色板");
	}
	for (const option of bubble.toolbar.querySelectorAll("[data-bubble-color]")) {
		option.classList.toggle("is-active", option.dataset.bubbleColor === bubble.color);
	}
}

export function updateBubbleColorMenu() {
	if (!bubble.toolbar) return;
	const menu = bubble.toolbar.querySelector('.fairy-post-menu[data-menu-panel="color"]');
	if (!menu) return;
	const advanced = getPaletteMode() === "advanced";
	menu.classList.toggle("is-advanced-palette", advanced);
	if (advanced) {
		menu.innerHTML = advancedPaletteMenuMarkup(bubble.color);
		bindAdvancedPaletteMenu(menu, {
			getColor: () => bubble.color,
			setColor: (color) => {
				bubble.color = color;
				updateBubbleColorButton();
			},
		});
	} else {
		menu.innerHTML = BRUSH_COLORS.map((color) => (
			`<button type="button" class="fairy-post-color-option" data-bubble-color="${color.value}" style="--swatch:${color.value}" title="${color.name}" aria-label="${color.name}"></button>`
		)).join("");
	}
	updateBubbleColorButton();
}

export function updateBubbleToolButton() {
	if (!bubble.toolbar) return;
	const button = bubble.toolbar.querySelector('[data-bubble-menu="tool"]');
	if (!button) return;
	const tool = TOOL_DEFS.find((entry) => entry.id === bubble.tool);
	button.textContent = tool?.name || "画笔";
	for (const option of bubble.toolbar.querySelectorAll("[data-bubble-tool]")) {
		option.classList.toggle("is-active", option.dataset.bubbleTool === bubble.tool);
	}
}

export function updateBubbleSizeButton() {
	if (!bubble.toolbar) return;
	const button = bubble.toolbar.querySelector('[data-bubble-menu="size"]');
	if (button) button.textContent = `${bubble.tool === "text" ? bubble.textSize : bubble.size}px`;
}

export function updateBubbleSizeMenu() {
	if (!bubble.toolbar) return;
	const menu = bubble.toolbar.querySelector('.fairy-post-menu[data-menu-panel="size"]');
	if (!menu) return;
	const isText = bubble.tool === "text";
	const advanced = getSizeControlMode() === "advanced";
	menu.classList.toggle("is-advanced-size", advanced);
	if (advanced) {
		const spec = getSizeSpec(isText ? "text" : "brush");
		menu.innerHTML = advancedSizeMenuMarkup(
			spec,
			isText ? bubble.textSize : bubble.size,
		);
		bindAdvancedSizeMenu(menu, spec, {
			getValue: () => (spec.kind === "text" ? bubble.textSize : bubble.size),
			setValue: (value) => {
				if (spec.kind === "text") bubble.textSize = value;
				else bubble.size = value;
				updateBubbleSizeButton();
			},
		});
		return;
	}
	if (isText) {
		menu.innerHTML = TEXT_SIZES
			.map((size) => `<button type="button" data-bubble-text-size="${size}">${size}px</button>`)
			.join("");
	} else {
		menu.innerHTML = BRUSH_SIZES
		.map((size) => `<button type="button" data-bubble-size="${size}"><span class="fairy-post-size-line" style="height:${uiRem(size)}"></span>${size}px</button>`)
			.join("");
	}
	for (const option of menu.querySelectorAll("[data-bubble-size]")) {
		option.classList.toggle("is-active", Number(option.dataset.bubbleSize) === bubble.size);
	}
	for (const option of menu.querySelectorAll("[data-bubble-text-size]")) {
		option.classList.toggle("is-active", Number(option.dataset.bubbleTextSize) === bubble.textSize);
	}
}

export function renderBubbleToolbarState() {
	updateBubbleToolButton();
	updateBubbleSizeButton();
	updateBubbleSizeMenu();
	updateBubbleColorButton();
	updateBubbleUndoButton();
	updateBubbleSaveButton();
	updateBubbleVisibilityButton();
}
