import {
	BOARD_ID,
	BRUSH_COLORS,
	BRUSH_SIZES,
	CANVAS_ID,
	CROP_MIN_SIZE,
	DEFAULT_BOARD_H,
	DEFAULT_BOARD_W,
	DEFAULT_BRUSH_COLOR,
	DEFAULT_BRUSH_WIDTH,
	DEFAULT_TEXT_SIZE,
	HANDLE_RADIUS,
	IMAGE_FILE_ACCEPT,
	IMAGE_INPUT_ID,
	IMAGE_URL_ID,
	IMAGE_URL_LOAD_ID,
	MAX_B64_CHARS,
	MAX_BOARD_H,
	MAX_BOARD_W,
	MAX_CHUNKS,
	MAX_CROP_DIMENSION,
	MAX_IMAGE_FILE_BYTES,
	MAX_IMAGE_PIXELS,
	MIN_BOARD_H,
	MIN_BOARD_W,
	PANEL_ID,
	PLACEMENT_BAR_ID,
	RESIZE_HANDLE_ID,
	SEND_ID,
	SIZE_FILL_ID,
	SIZE_METER_ID,
	SIZE_TEXT_ID,
	SIZE_TRACK_ID,
	STAGE_ID,
	STAGE_PAD,
	STATUS_ID,
	TEXT_CONTENT_ID,
	TEXT_DRAG_ID,
	TEXT_OVERLAY_ID,
	TEXT_PAD,
	TEXT_ROTATE_ID,
	TEXT_SIZES,
	TOOLBAR_ID,
	TOOL_DEFS,
	UNDO_ID,
} from "../constants.js";
import { clamp, formatKb, getNickname, uiPx, uiRem } from "../core/utils.js";
import {
	copyCanvasToClipboard,
	decodeImageSource,
	guessImageMime,
	saveCanvasImage,
} from "../core/image.js";
import {
	getClearHistoryOnClear,
	getHistoryStepLimit,
	getPaletteMode,
	getSizeControlMode,
} from "../core/settings.js";
import { formatUndoButtonText, trimHistory } from "../core/history.js";
import {
	advancedSizeMenuMarkup,
	bindAdvancedSizeMenu,
	getSizeSpec,
	normalizeSizeValue,
} from "../ui/size-controls.js";
import {
	advancedPaletteMenuMarkup,
	bindAdvancedPaletteMenu,
} from "../ui/color-palette.js";
import { makeTransferId, splitBase64, sendChunkedTransfer } from "../protocol.js";
import { createBoardContextMenu } from "./board-context-menu.js";
import { rememberOutgoing } from "./transfer.js";

export function createDoodleFeature(app) {
	const state = {
		panel: null,
		canvas: null,
		ctx: null,
		stage: null,
		stageCtx: null,
		boardW: DEFAULT_BOARD_W,
		boardH: DEFAULT_BOARD_H,
		resizing: null,
		imageInput: null,
		imageLoading: false,
		imageLoadId: 0,
		placement: null,
		textPlacement: null,
		sendBtn: null,
		undoBtn: null,
		history: [],
		drawing: false,
		dirty: false,
		size: DEFAULT_BRUSH_WIDTH,
		textSize: DEFAULT_TEXT_SIZE,
		color: DEFAULT_BRUSH_COLOR,
		tool: "brush",
		startX: 0,
		startY: 0,
		lastX: 0,
		lastY: 0,
		snapshot: null,
		dirtyAtStart: false,
		activeMenu: null,
		sizeMeterTimer: null,
	};
	const boardContextMenu = createBoardContextMenu({
		pluginId: "fairy-post-doodle-board",
		contextType: "fairyPostDoodleBoard",
		copy: copyBoardToClipboard,
		paste: importClipboardImage,
	});

	function onBoardContextMenu(event) {
		event.preventDefault();
		event.stopPropagation();
		boardContextMenu.show(event);
	}

	function togglePanel() {
		if (state.panel && !state.panel.hidden) {
			closePanel();
		} else {
			openPanel();
		}
	}

	function openPanel() {
		app.panels.closeAll("doodle");
		if (!state.panel) createPanel();
		if (!state.panel) return;

		closeMenus();
		clearStatus();
		updateSizeButton();
		updateUndoButton();
		state.panel.hidden = false;
		state.panel.style.visibility = "hidden";
		app.ui.getLauncher("doodle")?.setAttribute("aria-expanded", "true");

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
		app.ui.getLauncher("doodle")?.setAttribute("aria-expanded", "false");
	}

	function positionPanel() {
		const anchor = app.ui.getPanelAnchor("doodle");
		if (!state.panel || state.panel.hidden || !anchor) return;

		const rect = anchor.getBoundingClientRect();
		const width = state.panel.offsetWidth || uiPx(600);
		const height = state.panel.offsetHeight || uiPx(412);
		const edge = uiPx(8);

		let left = rect.left;
		left = Math.max(edge, Math.min(left, window.innerWidth - width - edge));

		let bottom = window.innerHeight - rect.top + edge;
		const maxBottom = window.innerHeight - height - edge;
		if (Number.isFinite(maxBottom)) bottom = Math.min(bottom, maxBottom);
		bottom = Math.max(edge, bottom);

		state.panel.dataset.placement = "above";
		state.panel.style.left = `${Math.round(left)}px`;
		state.panel.style.top = "auto";
		state.panel.style.bottom = `${Math.round(bottom)}px`;
	}

	function createPanel() {
		if (state.panel) return;
		app.ui.injectStyle();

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
	<button type="button" data-menu="color" aria-expanded="false" title="调色板"><span class="fairy-post-swatch"></span>颜色</button>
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
		${BRUSH_SIZES.map((size) => `<button type="button" data-size="${size}"><span class="fairy-post-size-line" style="height:${uiRem(size)}"></span>${size}px</button>`).join("")}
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
			board.style.width = uiRem(state.boardW);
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
					clearCanvasWithHistory();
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
		canvas.addEventListener("contextmenu", onBoardContextMenu);

		stage.addEventListener("pointerdown", onStagePointerDown);
		stage.addEventListener("pointermove", onStagePointerMove);
		stage.addEventListener("pointerup", onStagePointerUp);
		stage.addEventListener("pointercancel", onStagePointerUp);
		stage.addEventListener("contextmenu", onBoardContextMenu);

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
			board.style.width = uiRem(w);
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
		if (state.imageLoading || state.placement || state.textPlacement || app.busy.isSending() || state.drawing) return;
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
		if (state.textPlacement || state.placement || state.imageLoading || app.busy.isSending() || state.resizing) return;

		const { overlay, content, drag, rotate } = getTextOverlayParts();
		if (!overlay || !content || !drag || !rotate) return;

		closeMenus();
		clearStatus();

		const fontSize = normalizeSizeValue(state.textSize, getSizeSpec("text"));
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

		}
	}

	function confirmTextStage1() {
		const placement = state.textPlacement;
		if (!placement || placement.stage !== 1) return;

		measureTextPlacement(placement);
		if (!placement.lines.join("").trim()) {
			app.ui.toast("请输入文字");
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
			app.ui.toast("文字处理失败");
			return;
		}

		outputCtx.drawImage(state.canvas, 0, 0);
		try {
			drawTextPlacement(outputCtx, placement);
		} catch (error) {
			console.warn("[FairyPost] text render failed", error);
			app.ui.toast("文字处理失败");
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
		const maxLeft = Math.max(uiPx(6), toolbar.clientWidth - menu.offsetWidth - uiPx(6));
		menu.style.left = `${Math.max(uiPx(6), Math.min(button.offsetLeft, maxLeft))}px`;
		}
	}

	function toggleMenu(name) {
		const menu = getMenu(name);
		if (!menu) return;
		if (!menu.hidden) {
			closeMenus();
		} else {
			if (name === "size") updateSizeButton();
			if (name === "color") updateColorMenu();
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

	function updateSizeButtonLabel() {
		const button = getMenuButton("size");
		const isText = state.tool === "text";
		const isBucket = state.tool === "bucket";

		if (button) {
			button.hidden = isBucket;
			button.textContent = isText ? `${state.textSize}px` : `${state.size}px`;
			button.title = isText ? "文字大小" : "线条粗细";
		}
	}

	function updateSizeButton() {
		const menu = getMenu("size");
		const isText = state.tool === "text";
		updateSizeButtonLabel();
		if (!menu) return;

		const advanced = getSizeControlMode() === "advanced";
		menu.classList.toggle("is-advanced-size", advanced);
		if (advanced) {
			const spec = getSizeSpec(isText ? "text" : "brush");
			menu.innerHTML = advancedSizeMenuMarkup(
				spec,
				isText ? state.textSize : state.size,
			);
			bindAdvancedSizeMenu(menu, spec, {
				getValue: () => (spec.kind === "text" ? state.textSize : state.size),
				setValue: (value) => {
					if (spec.kind === "text") state.textSize = value;
					else state.size = value;
					updateSizeButtonLabel();
				},
			});
		} else {
			menu.innerHTML = isText
				? TEXT_SIZES.map((size) => `<button type="button" data-text-size="${size}">${size}px</button>`).join("")
		: BRUSH_SIZES.map((size) => `<button type="button" data-size="${size}"><span class="fairy-post-size-line" style="height:${uiRem(size)}"></span>${size}px</button>`).join("");
		}
		menu.hidden = true;
		updateMenuSelections();
	}

	function updateColorButton() {
		const button = getMenuButton("color");
		const swatch = button?.querySelector(".fairy-post-swatch");
		if (swatch) swatch.style.background = state.color;
		if (button) {
			button.title = "调色板";
			button.setAttribute("aria-label", "调色板");
		}
	}

	function updateColorMenu() {
		if (!state.panel) return;
		const menu = getMenu("color");
		if (!menu) return;
		const advanced = getPaletteMode() === "advanced";
		menu.classList.toggle("is-advanced-palette", advanced);
		if (advanced) {
			menu.innerHTML = advancedPaletteMenuMarkup(state.color);
			bindAdvancedPaletteMenu(menu, {
				getColor: () => state.color,
				setColor: (color) => {
					state.color = color;
					updateColorButton();
				},
			});
			return;
		}
		menu.innerHTML = BRUSH_COLORS.map((color) => (
			`<button type="button" class="fairy-post-color-option" data-color="${color.value}" style="--swatch:${color.value}" title="${color.name}" aria-label="${color.name}"></button>`
		)).join("");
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

	async function exportDoodleBoard() {
		if (!state.canvas) {
			app.ui.toast("导出失败");
			return;
		}
		try {
			const result = await saveCanvasImage(state.canvas, {
				suggestedName: "FairyPost-doodle",
			});
			if (!result?.cancelled) app.ui.toast("已导出当前画板");
		} catch (error) {
			console.warn("[FairyPost] doodle export failed", error);
			app.ui.toast("导出失败");
		}
	}

	function openImagePicker() {
		if (state.placement || state.textPlacement || state.imageLoading || app.busy.isSending() || !state.imageInput) return;
		closeMenus();
		clearStatus();
		state.imageInput.value = "";
		state.imageInput.click();
	}

	async function copyBoardToClipboard() {
		if (!state.canvas) return;
		try {
			await copyCanvasToClipboard(state.canvas);
		} catch (error) {
			console.warn("[FairyPost] clipboard copy failed", error);
			if (error?.name === "NotAllowedError") {
				app.ui.toast("无法写入剪贴板，请允许权限");
			} else {
				app.ui.toast(error?.message || "复制失败");
			}
		}
	}

	async function importClipboardImage() {
		if (state.placement || state.textPlacement || state.imageLoading || app.busy.isSending()) return;
		if (!navigator.clipboard || typeof navigator.clipboard.read !== "function") {
			app.ui.toast("当前浏览器不支持读取剪贴板图片");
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

			app.ui.toast("剪贴板中没有图片");
		} catch (error) {
			console.warn("[FairyPost] clipboard read failed", error);
			if (error?.name === "NotAllowedError") {
				app.ui.toast("无法读取剪贴板，请允许权限");
			} else {
				app.ui.toast("剪贴板读取失败");
			}
		}
	}

	async function importImageFromUrl() {
		if (state.placement || state.textPlacement || state.imageLoading || app.busy.isSending()) return;

		const input = state.panel?.querySelector(`#${IMAGE_URL_ID}`);
		const raw = String(input?.value || "").trim();
		if (!raw) {
			app.ui.toast("请填写图片链接");
			input?.focus();
			return;
		}

		let url;
		try {
			url = new URL(raw);
		} catch {
			app.ui.toast("图片链接格式不正确");
			input?.focus();
			return;
		}
		if (url.protocol !== "https:" && url.protocol !== "http:") {
			app.ui.toast("只支持 HTTP/HTTPS 图片链接");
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
				app.ui.toast("图片文件太大");
				return;
			}

			const blob = await response.blob();
			if (!blob.size) {
				app.ui.toast("图片内容为空");
				return;
			}
			if (blob.size > MAX_IMAGE_FILE_BYTES) {
				app.ui.toast("图片文件太大");
				return;
			}

			const declaredType = String(blob.type || "").toLowerCase();
			const mime = declaredType.startsWith("image/")
				? declaredType
				: guessImageMime(url.pathname);
			if (mime === "image/svg+xml" || url.pathname.toLowerCase().endsWith(".svg")) {
				app.ui.toast("暂不支持 SVG 图片");
				return;
			}
			if (!mime.startsWith("image/")) {
				app.ui.toast("链接不是图片");
				return;
			}

			let name = "external-image";
			try {
				name = decodeURIComponent(url.pathname.split("/").filter(Boolean).pop() || name) || name;
			} catch {

			}

			state.imageLoading = false;
			if (state.canvas) state.canvas.style.pointerEvents = "";
			await startImagePlacement(new File([blob], name, { type: mime }));
		} catch (error) {
			console.warn("[FairyPost] external image failed", error);
			app.ui.toast("外部图片加载失败，请确认链接可跨域访问");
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
			app.ui.toast("图片文件太大");
			return;
		}

		const name = String(file.name || "").toLowerCase();
		if (String(file.type || "").toLowerCase().startsWith("image/svg")
			|| name.endsWith(".svg")) {
			app.ui.toast("暂不支持 SVG 图片");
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
			app.ui.toast("图片解码失败");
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
			app.ui.toast("图片尺寸无效");
			return;
		}

		if (sourceWidth * sourceHeight > MAX_IMAGE_PIXELS) {
			state.imageLoading = false;
			state.canvas.style.pointerEvents = "";
			cleanup?.();
			app.ui.toast("图片像素尺寸太大");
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
			app.ui.toast("裁剪失败");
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
			app.ui.toast("图片处理失败");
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
			app.ui.toast("图片编码失败");
			return;
		}

		const base64 = dataUrl.split(",")[1] || "";
		if (!base64) {
			app.ui.toast("图片编码失败");
			return;
		}
		if (base64.length > MAX_B64_CHARS) {
			app.ui.toast("图片太大，请缩小或重新裁剪");
			return;
		}

		pushHistory();
		state.ctx.clearRect(0, 0, state.boardW, state.boardH);
		state.ctx.drawImage(output, 0, 0);
		finishImagePlacement();
	}

	function clearCanvasWithHistory() {
		if (!state.ctx) return;
		if (getClearHistoryOnClear()) {
			resetCanvas();
			return;
		}
		pushHistory();
		resetCanvas(true);
	}

	function resetCanvas(preserveHistory = false) {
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
		if (!preserveHistory) state.history.length = 0;
		updateUndoButton();
		setDirty(false);
		scheduleSizeMeterUpdate();
	}

	function updateUndoButton() {
		const limit = getHistoryStepLimit();
		trimHistory(state.history, limit);
		if (!state.undoBtn) return;
		const count = state.history.length;
		state.undoBtn.textContent = formatUndoButtonText(count, limit);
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
			updateUndoButton();
		} catch (error) {
			console.warn("[FairyPost] history snapshot failed", error);
		}
	}

	function undoCanvas() {
		if (!state.ctx || state.textPlacement || state.placement || state.imageLoading) return;
		updateUndoButton();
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
			state.sendBtn.disabled = !state.dirty || app.busy.isSending();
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
		} else if (state.tool === "ellipse") {
			if (width > 0.01 && height > 0.01) {
				const centerX = left + width / 2;
				const centerY = top + height / 2;
				ctx.beginPath();
				ctx.ellipse(centerX, centerY, width / 2, height / 2, 0, 0, Math.PI * 2);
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
		if (!state.dirty || app.busy.isSending() || state.textPlacement || state.placement) return;
		if (!window.ChatRoomData || typeof ServerSend !== "function") {
			app.ui.toast("当前不在聊天室");
			return;
		}

		const output = trimDoodleForSend();
		const dataUrl = output?.toDataURL("image/png");
		const prefix = "data:image/png;base64,";
		const base64 = typeof dataUrl === "string"
			? (dataUrl.startsWith(prefix) ? dataUrl.slice(prefix.length) : dataUrl.split(",")[1] || "")
			: "";

		if (!base64) {
			app.ui.toast("涂鸦编码失败");
			return;
		}
		if (base64.length > MAX_B64_CHARS) {
			app.ui.toast("涂鸦太大，无法发送");
			return;
		}

		const chunks = splitBase64(base64);
		if (chunks.length > MAX_CHUNKS) {
			app.ui.toast("涂鸦太大，无法发送");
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

		app.busy.setSending(true);
		setDirty(true);

		try {
			const nickname = getNickname(Player);
			await sendChunkedTransfer(record, `${nickname}发送了一张涂鸦`);
			clearStatus();
			closePanel();
		} catch (error) {
			console.error("[FairyPost] send failed", error);
			app.ui.toast("涂鸦发送失败");
		} finally {
			app.busy.setSending(false);
			setDirty(state.dirty);
			app.ui.refreshSendingState();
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
			app.ui.toast("该涂鸦已被清除");
			return;
		}
		if (app.busy.isSending()) return;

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
				app.ui.toast("无法读取该涂鸦");
				return;
			}
			if (loadId !== state.imageLoadId || !state.panel || state.panel.hidden) return;

			const width = Number(image.naturalWidth || image.width || 0);
			const height = Number(image.naturalHeight || image.height || 0);
			if (!width || !height) {
				app.ui.toast("涂鸦内容无效");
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
			app.ui.toast("无法读取该涂鸦");
		} finally {
			if (loadId === state.imageLoadId) {
				state.imageLoading = false;
				if (state.canvas) state.canvas.style.pointerEvents = "";
			}
		}
	}

	function closeActiveMenuOutside(target) {
		if (!state.activeMenu) return;
		const menu = getMenu(state.activeMenu);
		const button = getMenuButton(state.activeMenu);
		const insideMenu = Boolean(menu?.contains(target) || button?.contains(target));
		if (!insideMenu) closeMenus();
	}

	function escape() {
		if (!state.panel || state.panel.hidden) return false;
		if (state.textPlacement) {
			cancelTextPlacement();
			return true;
		}
		if (state.placement) {
			cancelImagePlacement();
			return true;
		}
		if (state.activeMenu) {
			closeMenus();
			return true;
		}
		closePanel();
		return true;
	}

	function updateTextOverlay() {
		if (state.textPlacement) updateTextOverlayGeometry(state.textPlacement);
	}

	function cleanup() {
		closePanel();
		boardContextMenu.cleanup();
		if (state.sizeMeterTimer) {
			clearTimeout(state.sizeMeterTimer);
			state.sizeMeterTimer = null;
		}
		state.panel?.remove();
		state.panel = null;
		state.canvas = null;
		state.ctx = null;
		state.stage = null;
		state.stageCtx = null;
		state.imageInput = null;
		state.sendBtn = null;
		state.undoBtn = null;
		state.history.length = 0;
		state.resizing = null;
	}

	function getState() {
		return {
			open: Boolean(state.panel && !state.panel.hidden),
			boardW: state.boardW,
			boardH: state.boardH,
			dirty: state.dirty,
			imageLoading: state.imageLoading,
			textSize: state.textSize,
			texting: Boolean(state.textPlacement),
			textStage: state.textPlacement?.stage ?? null,
			placementStage: state.placement?.stage ?? null,
		};
	}

	return {
		panel: {
			isOpen: () => Boolean(state.panel && !state.panel.hidden),
			close: closePanel,
			position: positionPanel,
			isTarget: (target) => Boolean(
				state.panel?.contains(target) || app.ui.getLauncher("doodle")?.contains(target)
			),
		},
		open: openPanel,
		close: closePanel,
		toggle: togglePanel,
		isOpen: () => Boolean(state.panel && !state.panel.hidden),
		showStatus,
		closeMenus,
		closeActiveMenuOutside,
		escape,
		updateTextOverlay,
		resetCanvas,
		sendDoodle,
		continueDrawingFromCard,
		copyBoard: copyBoardToClipboard,
		pasteBoard: importClipboardImage,
		undo: undoCanvas,
		cleanup,
		getState,
	};
}
