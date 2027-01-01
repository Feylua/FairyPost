import {
	TEXT_PAD,
} from "../constants.js";
import {
	clamp,
	uiRem,
} from "../core/utils.js";
import {
	BOARD_SIZE,
	bubble,
} from "./base.js";
import {
	closeBubbleMenus,
	getBubbleFontFamily,
	pushBubbleHistory,
	scheduleBubbleSizeUpdate,
	setBubbleDirty,
} from "./ui.js";

export function showBubbleTextPlacementUi() {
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

export function hideBubbleTextPlacementUi() {
	if (bubble.placement) return;
	bubble.panel?.classList.remove("is-placing");
	if (bubble.placementBar) bubble.placementBar.hidden = true;
}

export function updateBubbleTextGeometry(editor) {
	if (!editor) return;
	editor.overlay.style.left = uiRem(editor.x);
	editor.overlay.style.top = uiRem(editor.y);
	editor.overlay.style.width = uiRem(editor.boxW);
	editor.overlay.style.height = uiRem(editor.boxH);
	editor.overlay.style.transform = `rotate(${editor.rotation}deg)`;
	editor.content.style.fontFamily = editor.fontFamily;
	editor.content.style.fontSize = uiRem(editor.fontSize);
	editor.content.style.color = editor.color;
	editor.content.style.lineHeight = uiRem(editor.lineHeight);
	editor.content.style.padding = uiRem(TEXT_PAD);
}

export function measureBubbleTextEditor(editor) {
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

export function cancelBubbleText() {
	if (!bubble.textEditor) return;
	const editor = bubble.textEditor;
	bubble.textEditor = null;
	editor.overlay.remove();
	hideBubbleTextPlacementUi();
}

export function commitBubbleText() {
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

export function startBubbleText(point) {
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

		}
		measureBubbleTextEditor(editor);
	});

	dragHandle.addEventListener("pointerdown", (event) => {
		if (event.pointerType === "mouse" && event.button !== 0) return;
		event.preventDefault();
		event.stopPropagation();
		const board = bubble.panel?.querySelector(".fairy-post-bubble-board");
		const rect = board?.getBoundingClientRect();
		editor.drag = {
			startClientX: event.clientX,
			startClientY: event.clientY,
			startX: editor.x,
			startY: editor.y,
			scale: rect && rect.width ? BOARD_SIZE / rect.width : 1,
		};
		try {
			dragHandle.setPointerCapture(event.pointerId);
		} catch {

		}
	});
	dragHandle.addEventListener("pointermove", (event) => {
		if (!editor.drag) return;
		event.preventDefault();
		event.stopPropagation();
		editor.x = clamp(
			editor.drag.startX + (event.clientX - editor.drag.startClientX) * editor.drag.scale,
			0,
			Math.max(0, BOARD_SIZE - editor.boxW)
		);
		editor.y = clamp(
			editor.drag.startY + (event.clientY - editor.drag.startClientY) * editor.drag.scale,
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

		}
	};
	rotateHandle.addEventListener("pointerup", endRotate);
	rotateHandle.addEventListener("pointercancel", endRotate);

	showBubbleTextPlacementUi();
	content.focus();
}
