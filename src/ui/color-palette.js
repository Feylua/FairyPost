import { clamp } from "../core/utils.js";

export const HUE_BOARD_SIZE = 132;

const DEFAULT_PALETTE_STATE = Object.freeze({ x: 0.5, y: 0.5, brightness: 0 });
const WHITE_PALETTE_STATE = Object.freeze({ x: 0.5, y: 0.5, brightness: 1 });

function clampUnit(value) {
	const numeric = Number(value);
	if (!Number.isFinite(numeric)) return 0;
	return clamp(numeric, 0, 1);
}

export function normalizeHexColor(value) {
	const text = String(value ?? "").trim();
	const match = /^#?([0-9a-f]{6})$/i.exec(text);
	return match ? `#${match[1].toLowerCase()}` : null;
}

export function hexToRgb(hex) {
	const normalized = normalizeHexColor(hex);
	if (!normalized) return null;
	const value = Number.parseInt(normalized.slice(1), 16);
	return {
		r: (value >> 16) & 0xff,
		g: (value >> 8) & 0xff,
		b: value & 0xff,
	};
}

export function rgbToHex(rgb) {
	const toByte = (value) => Math.round(clamp(Number(value) || 0, 0, 255))
		.toString(16)
		.padStart(2, "0");
	return `#${toByte(rgb?.r)}${toByte(rgb?.g)}${toByte(rgb?.b)}`;
}

export function huePointToFullColor(x, y) {
	const px = clampUnit(x);
	const py = clampUnit(y);
	const max = Math.max(px, py);
	const denominator = px + py + 1 - max;
	const rawR = px / denominator;
	const rawG = py / denominator;
	const rawB = (1 - max) / denominator;
	const rawMax = Math.max(rawR, rawG, rawB);
	const scale = rawMax > 0 ? 255 / rawMax : 0;
	return {
		r: rawR * scale,
		g: rawG * scale,
		b: rawB * scale,
	};
}

export function huePointToColor(x, y, brightness) {
	const full = huePointToFullColor(x, y);
	const factor = clampUnit(brightness);
	return {
		r: full.r * factor,
		g: full.g * factor,
		b: full.b * factor,
	};
}

export function palettePositionFromColor(hex) {
	const rgb = hexToRgb(hex);
	if (!rgb) return null;
	const maxChannel = Math.max(rgb.r, rgb.g, rgb.b);
	if (maxChannel <= 0) return null;
	const r = rgb.r / maxChannel;
	const g = rgb.g / maxChannel;
	const b = rgb.b / maxChannel;
	const sum = r + g + b;
	const redShare = r / sum;
	const greenShare = g / sum;
	const minRedGreen = Math.min(redShare, greenShare);
	const denominator = 1 - minRedGreen;
	if (denominator <= 0) return null;
	return {
		x: clampUnit(redShare / denominator),
		y: clampUnit(greenShare / denominator),
		brightness: clampUnit(maxChannel / 255),
	};
}

function paletteStateFromColor(hex) {
	const normalized = normalizeHexColor(hex) || "#000000";
	const position = palettePositionFromColor(normalized);
	return {
		color: normalized,
		x: position?.x ?? DEFAULT_PALETTE_STATE.x,
		y: position?.y ?? DEFAULT_PALETTE_STATE.y,
		brightness: position?.brightness ?? DEFAULT_PALETTE_STATE.brightness,
	};
}

function rgbCss(rgb) {
	return `rgb(${Math.round(rgb.r)}, ${Math.round(rgb.g)}, ${Math.round(rgb.b)})`;
}

function brightnessGradient(x, y) {
	const full = huePointToFullColor(x, y);
	return `linear-gradient(to bottom, ${rgbCss(full)}, rgb(0, 0, 0))`;
}

export function advancedPaletteMenuMarkup(color) {
	const state = paletteStateFromColor(color);
	const hex = state.color.slice(1).toUpperCase();
	return `<div class="fairy-post-palette" data-palette-root>
		<div class="fairy-post-palette-hue-wrap">
			<canvas class="fairy-post-palette-hue" data-palette-hue width="${HUE_BOARD_SIZE}" height="${HUE_BOARD_SIZE}" role="img" aria-label="色相板"></canvas>
			<span class="fairy-post-palette-hue-marker" data-palette-hue-marker style="left:${(state.x * 100).toFixed(2)}%;top:${(state.y * 100).toFixed(2)}%"></span>
		</div>
		<div class="fairy-post-palette-brightness-wrap">
			<div class="fairy-post-palette-brightness-gradient" data-palette-brightness-gradient style="background:${brightnessGradient(state.x, state.y)}"></div>
			<input type="range" class="fairy-post-palette-brightness" data-palette-brightness min="0" max="1" step="0.001" value="${state.brightness.toFixed(3)}" aria-label="亮度" aria-orientation="vertical" aria-valuetext="${Math.round(state.brightness * 100)}%">
		</div>
		<label class="fairy-post-palette-hex">
			<span>#</span>
			<input type="text" class="fairy-post-palette-hex-input" data-palette-hex maxlength="7" value="${hex}" spellcheck="false" autocomplete="off" autocapitalize="characters" aria-label="十六进制 RGB 颜色代码">
		</label>
		<button type="button" class="fairy-post-palette-white" data-palette-white title="白色" aria-label="白色"></button>
	</div>`;
}

function drawHueBoard(canvas) {
	const context = canvas?.getContext?.("2d");
	if (!context) return;
	const width = canvas.width;
	const height = canvas.height;
	const image = context.createImageData(width, height);
	const data = image.data;
	let offset = 0;
	for (let y = 0; y < height; y += 1) {
		const py = height > 1 ? y / (height - 1) : 0;
		for (let x = 0; x < width; x += 1) {
			const px = width > 1 ? x / (width - 1) : 0;
			const color = huePointToFullColor(px, py);
			data[offset] = Math.round(color.r);
			data[offset + 1] = Math.round(color.g);
			data[offset + 2] = Math.round(color.b);
			data[offset + 3] = 255;
			offset += 4;
		}
	}
	context.putImageData(image, 0, 0);
}

export function bindAdvancedPaletteMenu(menu, callbacks = {}) {
	const hueCanvas = menu.querySelector("[data-palette-hue]");
	const hueMarker = menu.querySelector("[data-palette-hue-marker]");
	const brightnessInput = menu.querySelector("[data-palette-brightness]");
	const brightnessLayer = menu.querySelector("[data-palette-brightness-gradient]");
	const hexInput = menu.querySelector("[data-palette-hex]");
	const whiteButton = menu.querySelector("[data-palette-white]");
	if (!hueCanvas || !hueMarker || !brightnessInput || !brightnessLayer || !hexInput || !whiteButton) {
		return;
	}

	const getColor = typeof callbacks.getColor === "function"
		? callbacks.getColor
		: () => "#000000";
	const setColor = typeof callbacks.setColor === "function"
		? callbacks.setColor
		: () => {};
	let state = paletteStateFromColor(getColor());
	let currentHex = state.color;
	let huePointerId = null;

	function syncVisuals({ updateHex = true } = {}) {
		hueMarker.style.left = `${(state.x * 100).toFixed(2)}%`;
		hueMarker.style.top = `${(state.y * 100).toFixed(2)}%`;
		brightnessLayer.style.background = brightnessGradient(state.x, state.y);
		brightnessInput.value = state.brightness.toFixed(3);
		brightnessInput.setAttribute("aria-valuetext", `${Math.round(state.brightness * 100)}%`);
		if (updateHex) {
			hexInput.value = currentHex.slice(1).toUpperCase();
		}
	}

	function applyState(nextState, options = {}) {
		state = {
			x: clampUnit(nextState.x),
			y: clampUnit(nextState.y),
			brightness: clampUnit(nextState.brightness),
		};
		currentHex = normalizeHexColor(options.color)
			|| rgbToHex(huePointToColor(state.x, state.y, state.brightness));
		syncVisuals({ updateHex: options.updateHex !== false });
		setColor(currentHex);
	}

	function updateHueFromPointer(event) {
		const rect = hueCanvas.getBoundingClientRect();
		if (!rect.width || !rect.height) return;
		applyState({
			x: (event.clientX - rect.left) / rect.width,
			y: (event.clientY - rect.top) / rect.height,
			brightness: state.brightness,
		});
	}

	hueCanvas.addEventListener("pointerdown", (event) => {
		if (event.button !== 0) return;
		huePointerId = event.pointerId;
		try {
			hueCanvas.setPointerCapture(event.pointerId);
		} catch {

		}
		event.preventDefault();
		updateHueFromPointer(event);
	});
	hueCanvas.addEventListener("pointermove", (event) => {
		if (huePointerId !== event.pointerId) return;
		event.preventDefault();
		updateHueFromPointer(event);
	});
	const endHuePointer = (event) => {
		if (huePointerId !== event.pointerId) return;
		huePointerId = null;
		try {
			hueCanvas.releasePointerCapture(event.pointerId);
		} catch {

		}
	};
	hueCanvas.addEventListener("pointerup", endHuePointer);
	hueCanvas.addEventListener("pointercancel", endHuePointer);

	const onBrightnessInput = () => {
		applyState({
			x: state.x,
			y: state.y,
			brightness: brightnessInput.value,
		});
	};
	brightnessInput.addEventListener("input", onBrightnessInput);
	brightnessInput.addEventListener("change", onBrightnessInput);

	function applyHexInput(canonicalize) {
		const parsed = normalizeHexColor(hexInput.value);
		if (!parsed) {
			if (canonicalize) hexInput.value = currentHex.slice(1).toUpperCase();
			return;
		}
		if (parsed === "#000000") {
			applyState({
				x: state.x,
				y: state.y,
				brightness: 0,
			}, {
				color: parsed,
				updateHex: false,
			});
		} else {
			const position = palettePositionFromColor(parsed);
			if (!position) {
				if (canonicalize) hexInput.value = currentHex.slice(1).toUpperCase();
				return;
			}
			applyState(position, {
				color: parsed,
				updateHex: false,
			});
		}
		if (canonicalize) hexInput.value = currentHex.slice(1).toUpperCase();
	}
	hexInput.addEventListener("input", () => applyHexInput(false));
	hexInput.addEventListener("change", () => applyHexInput(true));
	hexInput.addEventListener("blur", () => applyHexInput(true));
	hexInput.addEventListener("keydown", (event) => {
		if (event.key !== "Enter") return;
		event.preventDefault();
		event.stopPropagation();
		hexInput.blur();
	});

	whiteButton.addEventListener("click", (event) => {
		event.preventDefault();
		applyState({ ...WHITE_PALETTE_STATE }, { color: "#ffffff" });
	});

	drawHueBoard(hueCanvas);
	syncVisuals();
}
