import {
	BUBBLE_PANEL_ID,
	BUBBLE_SIZE_LIMIT,
	MORE_LAUNCHER_ID,
	V2_TOOLBAR_ID,
	BRUSH_SIZES,
	BRUSH_COLORS,
	TOOL_DEFS,
	DEFAULT_BRUSH_COLOR,
	TEXT_SIZES,
	IMAGE_FILE_ACCEPT,
} from "../constants.js";
import { uiPx, uiRem } from "../core/utils.js";
import {
	BUBBLE_MASK_PATH,
} from "./bubble-mask.js";
import {
	BOARD_SIZE,
	CANVAS_ID,
	HISTORY_LIMIT,
	IMAGE_INPUT_ID,
	MAX_HEAD_SCALE,
	MIN_HEAD_SCALE,
	PREVIEW_ID,
	SIZE_FILL_ID,
	SIZE_METER_ID,
	SIZE_TEXT_ID,
	SIZE_TRACK_ID,
	STATUS_ID,
	TOOLBAR_ID,
	bubble,
	formatKb,
	getBubbleLauncher,
} from "./base.js";
import {
	deleteBubblePreview,
	exportBubbleBoard,
	importBubbleFromCurrent,
	saveBubblePreview,
	toggleBubbleVisibility,
} from "./actions.js";
import {
	cancelBubbleImagePlacement,
	handleBubblePlacementAction,
	insertBubbleImageFromClipboard,
	insertBubbleImageFromFile,
	insertBubbleImageFromUrl,
	onBubbleStagePointerDown,
	onBubbleStagePointerMove,
	onBubbleStagePointerUp,
} from "./placement.js";
import {
	cancelBubbleText,
	commitBubbleText,
} from "./text.js";
import {
	clearBubbleBoard,
	copyBubbleBoardToClipboard,
	onBubblePointerDown,
	onBubblePointerMove,
	onBubblePointerUp,
	undoBubble,
} from "./tools.js";
import {
	closeBubbleMenus,
	confirmBubbleHeadSettings,
	discardBubbleHeadDraft,
	onBubbleSettingsChange,
	onBubbleSettingsInput,
	renderBubbleToolbarState,
	restoreBubblePreviewContent,
	updateBubbleColorButton,
	updateBubbleColorMenu,
	updateBubbleHeadConfirmButton,
	updateBubbleSizeMenu,
	updateBubbleSizeMeter,
} from "./ui.js";
import { createBoardContextMenu } from "../feature/board-context-menu.js";

const boardContextMenu = createBoardContextMenu({
	pluginId: "fairy-post-bubble-board",
	contextType: "fairyPostBubbleBoard",
	copy: copyBubbleBoardToClipboard,
	paste: insertBubbleImageFromClipboard,
});

function onBubbleBoardContextMenu(event) {
	event.preventDefault();
	event.stopPropagation();
	boardContextMenu.show(event);
}

export function cleanupBubbleBoardContextMenu() {
	boardContextMenu.cleanup();
}

export function ensureBubblePanel() {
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
		<div class="fairy-post-bubble-settings-box">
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
		</div>
		<div class="fairy-post-bubble-delete-row">
			<button type="button" data-bubble-action="toggle-visibility" title="隐藏气泡（气泡仍保留在预览区）">隐藏</button>
			<button type="button" class="fairy-post-bubble-delete" data-bubble-action="delete" title="删除当前气泡">删除</button>
		</div>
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
	<button type="button" data-bubble-menu="color" aria-expanded="false" title="调色板"><span class="fairy-post-swatch"></span>颜色</button>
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
		${BRUSH_SIZES.map((size) => `<button type="button" data-bubble-size="${size}"><span class="fairy-post-size-line" style="height:${uiRem(size)}"></span>${size}px</button>`).join("")}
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
	bubble.canvas.addEventListener("contextmenu", onBubbleBoardContextMenu);
	if (bubble.stage) {
		bubble.stage.addEventListener("pointerdown", onBubbleStagePointerDown);
		bubble.stage.addEventListener("pointermove", onBubbleStagePointerMove);
		bubble.stage.addEventListener("pointerup", onBubbleStagePointerUp);
		bubble.stage.addEventListener("pointercancel", onBubbleStagePointerUp);
		bubble.stage.addEventListener("contextmenu", onBubbleBoardContextMenu);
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

export function onBubblePanelClick(event) {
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
	} else if (action === "toggle-visibility") {
		toggleBubbleVisibility();
	} else if (action === "confirm-settings") {
		confirmBubbleHeadSettings();
	}
}

export function onBubbleToolbarClick(event) {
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
		if (open && name === "size") updateBubbleSizeMenu();
		if (open && name === "color") updateBubbleColorMenu();
		closeBubbleMenus();
		menu.hidden = !open;
		menuButton.setAttribute("aria-expanded", open ? "true" : "false");
		if (!menu.hidden && bubble.toolbar) {
			menu.style.right = "auto";
		const maxLeft = Math.max(uiPx(6), bubble.toolbar.clientWidth - menu.offsetWidth - uiPx(6));
		menu.style.left = `${Math.max(uiPx(6), Math.min(menuButton.offsetLeft, maxLeft))}px`;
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

export function getBubbleAnchor() {
	const usable = (element) => {
		if (!element || element.hidden) return false;
		const style = window.getComputedStyle(element);
		return style.display !== "none" && style.visibility !== "hidden";
	};
	const v2Button = document.querySelector(`#${V2_TOOLBAR_ID} [data-v2-panel="bubble"]`);
	if (v2Button) {
		if (usable(v2Button)) return v2Button;
		const moreButton = document.querySelector(`#${V2_TOOLBAR_ID} [data-v2-more]`);
		if (usable(moreButton)) return moreButton;
	}
	const launcher = getBubbleLauncher();
	if (usable(launcher)) return launcher;
	const moreLauncher = document.getElementById(MORE_LAUNCHER_ID);
	if (usable(moreLauncher)) return moreLauncher;
	return launcher;
}

export function positionBubblePanel() {
	const panel = bubble.panel;
	if (!panel || panel.hidden) return;
	const anchor = getBubbleAnchor();
	if (!anchor) return;
		const rect = anchor.getBoundingClientRect();
		const panelWidth = panel.offsetWidth || uiPx(668);
		const edge = uiPx(8);
		panel.style.left = `${Math.max(edge, Math.min(rect.left, window.innerWidth - panelWidth - edge))}px`;
		panel.style.top = "auto";
		panel.style.bottom = `${Math.max(edge, window.innerHeight - rect.top + edge)}px`;
		panel.style.maxHeight = `${Math.max(uiPx(180), rect.top - uiPx(16))}px`;
}

export function positionBubblePanelUi() {
	positionBubblePanel();
}

export function closeBubblePanel() {
	if (!bubble.panel) return;
	cancelBubbleText();
	cancelBubbleImagePlacement();
	closeBubbleMenus();
	discardBubbleHeadDraft();
	bubble.panel.hidden = true;
	getBubbleLauncher()?.setAttribute("aria-expanded", "false");
}
