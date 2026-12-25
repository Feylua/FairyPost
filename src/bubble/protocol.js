import {
	BUBBLE_SIZE_LIMIT,
	BUBBLE_CONTENT,
	BUBBLE_SETTINGS_CONTENT,
	PROTO,
	MOD_VERSION,
} from "../constants.js";
import {
	clamp,
} from "../core/utils.js";
import {
	DEFAULT_HEAD_SETTINGS,
	MAX_HEAD_SCALE,
	MIN_HEAD_SCALE,
	bubble,
	isInRoom,
	selfMemberNumber,
} from "./base.js";

export function sendBubbleState(target = 0) {
	if (!isInRoom()) return false;
	const content = bubble.savedContentBase64 || "";
	const visible = bubble.visible !== false;
	const shown = Boolean(content) && visible;
	if (shown && content.length > BUBBLE_SIZE_LIMIT) return false;
	const member = Number(target) || 0;
	if (member && member === selfMemberNumber()) return false;

	const entry = {
		Tag: BUBBLE_CONTENT,
		V: PROTO,
		MV: MOD_VERSION,
		Has: shown,
		D: shown ? content : "",
		PX: bubble.headConfirmed.posX,
		PY: bubble.headConfirmed.posY,
		SX: bubble.headConfirmed.scaleX,
		SY: bubble.headConfirmed.scaleY,
	};
	const message = {
		Type: "Hidden",
		Content: BUBBLE_CONTENT,
		Dictionary: [entry],
	};
	if (member) {
		entry.To = member;
		message.Target = member;
	}
	try {
		window.ServerSend("ChatRoomChat", message);
		return true;
	} catch (error) {
		console.warn("[FairyPost] bubble packet send failed", error);
		return false;
	}
}

export function announceBubble() {
	return sendBubbleState();
}

export function sendBubbleHeadSettings(target = 0) {
	if (!isInRoom()) return false;
	const member = Number(target) || 0;
	if (member && member === selfMemberNumber()) return false;
	const entry = {
		Tag: BUBBLE_SETTINGS_CONTENT,
		V: PROTO,
		MV: MOD_VERSION,
		Has: Boolean(bubble.savedContentBase64) && bubble.visible !== false,
		PX: bubble.headConfirmed.posX,
		PY: bubble.headConfirmed.posY,
		SX: bubble.headConfirmed.scaleX,
		SY: bubble.headConfirmed.scaleY,
	};
	const message = {
		Type: "Hidden",
		Content: BUBBLE_SETTINGS_CONTENT,
		Dictionary: [entry],
	};
	if (member) {
		entry.To = member;
		message.Target = member;
	}
	try {
		window.ServerSend("ChatRoomChat", message);
		return true;
	} catch (error) {
		console.warn("[FairyPost] bubble settings packet send failed", error);
		return false;
	}
}

export function parseBubbleSetting(value, fallback, min = -Infinity, max = Infinity) {
	const number = Number(value);
	if (!Number.isFinite(number)) return fallback;
	return clamp(number, min, max);
}

export function readBubbleHeadSettings(entry) {
	return {
		posX: parseBubbleSetting(entry.PX, DEFAULT_HEAD_SETTINGS.posX),
		posY: parseBubbleSetting(entry.PY, DEFAULT_HEAD_SETTINGS.posY),
		scaleX: parseBubbleSetting(entry.SX, DEFAULT_HEAD_SETTINGS.scaleX, MIN_HEAD_SCALE, MAX_HEAD_SCALE),
		scaleY: parseBubbleSetting(entry.SY, DEFAULT_HEAD_SETTINGS.scaleY, MIN_HEAD_SCALE, MAX_HEAD_SCALE),
	};
}
