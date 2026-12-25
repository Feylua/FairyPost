import {
	clamp,
} from "../core/utils.js";

export const SIZE_LEVEL_STEP = 0.001;

export const BRUSH_SIZE_SPEC = Object.freeze({
	kind: "brush",
	label: "笔尖粗细",
	min: 1,
	max: 25,
	levelMax: 4,
});

export const TEXT_SIZE_SPEC = Object.freeze({
	kind: "text",
	label: "字号",
	min: 1,
	max: 100,
	levelMax: 9,
});

export function getSizeSpec(kind) {
	return kind === "text" ? TEXT_SIZE_SPEC : BRUSH_SIZE_SPEC;
}

export function normalizeSizeValue(value, spec) {
	const numeric = Number(value);
	if (!Number.isFinite(numeric)) return spec.min;
	return clamp(Math.round(numeric), spec.min, spec.max);
}

export function sizeLevelToPx(level, spec) {
	const numeric = Number(level);
	const clamped = clamp(Number.isFinite(numeric) ? numeric : 0, 0, spec.levelMax);
	return clamp(Math.round((1 + clamped) ** 2), spec.min, spec.max);
}

export function sizePxToLevel(value, spec) {
	const px = normalizeSizeValue(value, spec);
	return clamp(Math.sqrt(px) - 1, 0, spec.levelMax);
}

export function advancedSizeMenuMarkup(spec, value) {
	const px = normalizeSizeValue(value, spec);
	const level = sizePxToLevel(px, spec);
	return `<div class="fairy-post-size-advanced" data-size-kind="${spec.kind}">
		<div class="fairy-post-size-slider-wrap">
			<input type="range" class="fairy-post-size-range" data-size-range aria-label="${spec.label}" aria-orientation="vertical" aria-valuetext="${px}px" min="0" max="${spec.levelMax}" step="${SIZE_LEVEL_STEP}" value="${level.toFixed(3)}">
		</div>
		<label class="fairy-post-size-number">
			<input type="number" class="fairy-post-size-input" data-size-input aria-label="${spec.label}" min="${spec.min}" max="${spec.max}" step="1" inputmode="numeric" value="${px}">
		</label>
	</div>`;
}

export function bindAdvancedSizeMenu(menu, spec, callbacks = {}) {
	const range = menu.querySelector("[data-size-range]");
	const input = menu.querySelector("[data-size-input]");
	if (!range || !input) return;

	const getValue = typeof callbacks.getValue === "function"
		? callbacks.getValue
		: () => spec.min;
	const setValue = typeof callbacks.setValue === "function"
		? callbacks.setValue
		: () => {};

	function readCurrent() {
		return normalizeSizeValue(getValue(), spec);
	}

	function syncControls(value, source) {
		const px = normalizeSizeValue(value, spec);
		if (source !== "range") range.value = String(sizePxToLevel(px, spec));
		if (source !== "input") input.value = String(px);
		range.setAttribute("aria-valuetext", `${px}px`);
		setValue(px);
	}

	range.addEventListener("input", () => {
		syncControls(sizeLevelToPx(Number(range.value), spec), "range");
	});
	range.addEventListener("change", () => {
		syncControls(sizeLevelToPx(Number(range.value), spec), "range");
	});

	input.addEventListener("input", () => {
		const raw = input.value.trim();
		if (!/^\d+$/.test(raw)) return;
		const px = Number(raw);
		if (px < spec.min || px > spec.max) return;
		syncControls(px, "input");
	});
	input.addEventListener("change", () => {
		const raw = input.value.trim();
		const parsed = raw === "" ? Number.NaN : Number(raw);
		syncControls(
			Number.isFinite(parsed) ? Math.round(parsed) : readCurrent(),
			"",
		);
	});
	input.addEventListener("keydown", (event) => {
		if (event.key !== "Enter") return;
		event.preventDefault();
		event.stopPropagation();
		input.blur();
	});

	const initial = readCurrent();
	input.value = String(initial);
	range.value = String(sizePxToLevel(initial, spec));
	range.setAttribute("aria-valuetext", `${initial}px`);
}
