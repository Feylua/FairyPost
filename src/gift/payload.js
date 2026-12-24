import {
	MAX_GIFT_B64_CHARS,
} from "../constants.js";

export function compressGiftPayload(payload) {
	const json = JSON.stringify(payload);
	try {
		if (window.LZString && typeof window.LZString.compressToBase64 === "function") {
			return window.LZString.compressToBase64(json);
		}
	} catch {

	}
	return btoa(unescape(encodeURIComponent(json)));
}

export function decompressGiftPayload(value) {
	if (typeof value !== "string" || !value || value.length > MAX_GIFT_B64_CHARS) return null;
	try {
		const json = window.LZString && typeof window.LZString.decompressFromBase64 === "function"
			? window.LZString.decompressFromBase64(value)
			: decodeURIComponent(escape(atob(value)));
		if (typeof json !== "string" || !json) return null;
		return JSON.parse(json);
	} catch {
		return null;
	}
}

export function validGiftPayload(payload) {
	if (!payload || typeof payload !== "object") return false;
	if (payload.Kind !== "outfit" && payload.Kind !== "craft") return false;
	if (typeof payload.Name !== "string" || !payload.Name.trim() || payload.Name.length > 80) return false;
	if (payload.Kind === "outfit") {
		if (!Array.isArray(payload.Data) || payload.Data.length < 1 || payload.Data.length > 100) return false;
		for (const item of payload.Data) {
			if (!item || typeof item !== "object") return false;
			if (typeof item.Group !== "string" || typeof item.Name !== "string") return false;
			if (item.Group.length > 40 || item.Name.length > 80) return false;
		}
		return true;
	}
	return Boolean(
		payload.Data
		&& typeof payload.Data === "object"
		&& typeof payload.Data.Item === "string"
		&& typeof payload.Data.Name === "string"
		&& payload.Data.Item.length <= 80
		&& payload.Data.Name.length <= 80
	);
}
