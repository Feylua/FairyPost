import {
	clamp,
} from "../core/utils.js";
import {
	copyCanvasToClipboard,
} from "../core/image.js";
import {
	getClearHistoryOnClear,
} from "../core/settings.js";
import {
	BOARD_SIZE,
	bubble,
} from "./base.js";
import {
	cancelBubbleText,
	commitBubbleText,
	startBubbleText,
} from "./text.js";
import {
	closeBubbleMenus,
	pushBubbleHistory,
	scheduleBubbleSizeUpdate,
	setBubbleDirty,
	setBubbleStatus,
	updateBubbleUndoButton,
} from "./ui.js";

export function getBubblePoint(event) {
	const rect = bubble.canvas.getBoundingClientRect();
	if (!rect.width || !rect.height) return { x: 0, y: 0 };
	return {
		x: clamp((event.clientX - rect.left) * BOARD_SIZE / rect.width, 0, BOARD_SIZE),
		y: clamp((event.clientY - rect.top) * BOARD_SIZE / rect.height, 0, BOARD_SIZE),
	};
}

export function drawBubbleDot(point) {
	const ctx = bubble.ctx;
	if (!ctx) return;
	ctx.beginPath();
	ctx.arc(point.x, point.y, bubble.size / 2, 0, Math.PI * 2);
	ctx.fillStyle = bubble.color;
	ctx.fill();
}

export function drawBubbleSegment(point) {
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

export function drawBubbleShape(start, end) {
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
	} else if (bubble.tool === "ellipse") {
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

export function hexToRgba(hex) {
	const match = /^#([0-9a-f]{6})$/i.exec(String(hex));
	if (!match) return [0, 0, 0, 255];
	const value = Number.parseInt(match[1], 16);
	return [(value >> 16) & 255, (value >> 8) & 255, value & 255, 255];
}

export function floodFillBubble(point) {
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

export function onBubblePointerDown(event) {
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

export function onBubblePointerMove(event) {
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

export function onBubblePointerUp(event) {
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

	}
	scheduleBubbleSizeUpdate();
}

export function undoBubble() {
	if (!bubble.ctx || bubble.textEditor || bubble.placement) return;
	updateBubbleUndoButton();
	const entry = bubble.history.pop();
	if (!entry) {
		updateBubbleUndoButton();
		return;
	}
	try {
		bubble.ctx.putImageData(entry.imageData, 0, 0);
	} catch {

	}
	setBubbleDirty(entry.dirty);
	updateBubbleUndoButton();
	scheduleBubbleSizeUpdate();
}

export async function copyBubbleBoardToClipboard() {
	if (!bubble.canvas) return;
	try {
		await copyCanvasToClipboard(bubble.canvas);
	} catch (error) {
		console.warn("[FairyPost] bubble clipboard copy failed", error);
		if (error?.name === "NotAllowedError") {
			setBubbleStatus("无法写入剪贴板，请允许权限");
		} else {
			setBubbleStatus(error?.message || "复制失败");
		}
	}
}

export function clearBubbleBoard() {
	cancelBubbleText();
	if (!bubble.ctx) return;
	const clearHistory = getClearHistoryOnClear();
	if (!clearHistory) pushBubbleHistory();
	bubble.ctx.clearRect(0, 0, BOARD_SIZE, BOARD_SIZE);
	if (clearHistory) bubble.history.length = 0;
	updateBubbleUndoButton();
	setBubbleDirty(false);
	scheduleBubbleSizeUpdate();
}
