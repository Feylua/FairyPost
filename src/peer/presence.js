import { MOD_VERSION } from "../constants.js";
import { FOLDER_ICON, FOLDER_ICON_INCOMPATIBLE } from "./icon.js";
import { uiPx } from "../core/utils.js";

export const PRESENCE_CONTENT = "FairyPostPresence";

const presenceState = {
	presence: new Map(),
	iconRects: [],
	lastIconAt: new Map(),
	drawnPeers: new Set(),
	peerTooltip: null,
	peerStatusDraws: 0,
	peerDrawStats: { status: 0, errors: 0 },
};

const FOLDER_X = 260;
const FOLDER_Y = 5;
const FOLDER_SIZE = 35;
let initialPresenceTimer = null;

function selfMemberNumber() {
	return Number(window.Player?.MemberNumber) || 0;
}

function isInRoom() {
	return Boolean(window.ChatRoomData);
}

function isChatRoom() {
	return Boolean(window.ChatRoomData) && Boolean(document.getElementById("TextAreaChatLog"));
}

function iconsVisible() {
	const value = typeof window.ChatRoomHideIconState !== "undefined"
		? window.ChatRoomHideIconState
		: 0;
	return typeof value !== "number" || value === 0;
}

function cleanVersion(value) {
	if (typeof value !== "string") return "";
	return value.trim().slice(0, 20);
}

function parseVersion(value) {
	const match = /^(\d+)\.(\d+)\.(\d+)/.exec(String(value || ""));
	if (!match) return null;
	return {
		major: Number(match[1]),
		minor: Number(match[2]),
		patch: Number(match[3]),
	};
}

const SELF_VERSION = parseVersion(MOD_VERSION);

function isCompatibleVersion(value) {
	const peer = parseVersion(value);
	if (!peer || !SELF_VERSION) return false;
	return peer.major === SELF_VERSION.major
		&& peer.minor === SELF_VERSION.minor;
}

export function markPeer(memberNumber, version) {
	const member = Number(memberNumber) || 0;
	if (!member || member === selfMemberNumber()) return;

	const previous = presenceState.presence.get(member);
	presenceState.presence.set(member, {
		version: cleanVersion(version) || previous?.version || "",
	});
}

function sendPresence(target = 0) {
	if (!isInRoom() || typeof window.ServerSend !== "function") return;

	const entry = {
		Tag: PRESENCE_CONTENT,
		K: "hello",
		V: MOD_VERSION,
		MV: MOD_VERSION,
	};
	const message = {
		Type: "Hidden",
		Content: PRESENCE_CONTENT,
		Dictionary: [entry],
	};
	if (target) {
		entry.To = target;
		message.Target = target;
	}

	try {
		window.ServerSend("ChatRoomChat", message);
	} catch (error) {
		console.warn("[FairyPost] presence send failed", error);
	}
}

export function announcePresence() {
	if (!isInRoom()) return;
	sendPresence();
}

export function handlePresence(data, sender) {
	if (!data || data.Content !== PRESENCE_CONTENT) return false;

	const member = Number(sender?.MemberNumber) || 0;
	if (!member || member === selfMemberNumber()) return true;

	const entry = Array.isArray(data.Dictionary)
		? data.Dictionary.find((item) => item && item.Tag === PRESENCE_CONTENT)
		: null;
	if (!entry || entry.K !== "hello") return true;
	markPeer(member, entry.V);
	return true;
}

function ensureTooltip() {
	let element = document.getElementById("fairy-post-peer-tooltip");
	if (!element) {
		element = document.createElement("div");
		element.id = "fairy-post-peer-tooltip";
		element.className = "fairy-post-peer-tooltip";
		element.hidden = true;
		document.body.appendChild(element);
	}
	presenceState.peerTooltip = element;
	return element;
}

export function hidePeerTooltip() {
	const element = presenceState.peerTooltip || document.getElementById("fairy-post-peer-tooltip");
	if (element) element.hidden = true;
}

export function updatePeerTooltip() {
	const element = ensureTooltip();
	const canvas = (typeof window.MainCanvas !== "undefined" ? window.MainCanvas : null)?.canvas
		?? document.getElementById("MainCanvas");

	if (!presenceState.iconRects.length || !isChatRoom() || !canvas) {
		element.hidden = true;
		return;
	}

	const mouseX = Number(window.MouseX);
	const mouseY = Number(window.MouseY);
	if (!Number.isFinite(mouseX) || !Number.isFinite(mouseY)) {
		element.hidden = true;
		return;
	}

	const hit = presenceState.iconRects.find((rect) => (
		mouseX >= rect.x && mouseX <= rect.x + rect.size
		&& mouseY >= rect.y && mouseY <= rect.y + rect.size
	));
	if (!hit) {
		element.hidden = true;
		return;
	}

	element.replaceChildren();
	const label = document.createElement("div");
	label.textContent = hit.version ? `FairyPost v${hit.version}` : "FairyPost";
	element.appendChild(label);
	if (hit.incompatible) {
		const warning = document.createElement("div");
		warning.className = "fairy-post-peer-tooltip-warning";
		warning.textContent = "与你的版本不兼容";
		element.appendChild(warning);
	}
	element.hidden = false;

	const bounds = canvas.getBoundingClientRect();
	const scaleX = bounds.width / (canvas.width || 2000);
	const scaleY = bounds.height / (canvas.height || 1000);
	const pageX = bounds.left + mouseX * scaleX;
	const pageY = bounds.top + mouseY * scaleY;

	const edge = uiPx(8);
	const left = Math.min(pageX + uiPx(12), window.innerWidth - element.offsetWidth - edge);
	const top = Math.min(pageY + uiPx(16), window.innerHeight - element.offsetHeight - edge);
	element.style.left = `${Math.max(uiPx(4), left)}px`;
	element.style.top = `${Math.max(uiPx(4), top)}px`;
}

function drawPeerFolder(C, charX, charY, zoom) {
	const stats = presenceState.peerDrawStats;

	try {
		const member = Number(C?.MemberNumber) || 0;
		if (!member) return;

		const isSelf = member === selfMemberNumber();
		if (!isSelf && !presenceState.presence.has(member)) return;
		if (!iconsVisible()) return;

		const x0 = Number(charX);
		const y0 = Number(charY);
		const z = Number(zoom);
		if (!Number.isFinite(x0) || !Number.isFinite(y0) || !Number.isFinite(z)) return;

		const peer = isSelf ? null : presenceState.presence.get(member);
		const version = isSelf ? MOD_VERSION : (peer?.version || "");
		if (!isSelf && !parseVersion(version)) return;
		const incompatible = !isSelf && !isCompatibleVersion(version);
		const now = typeof performance !== "undefined" ? performance.now() : Date.now();
		const last = presenceState.lastIconAt.get(member) || 0;
		if (now - last < 4) return;
		presenceState.lastIconAt.set(member, now);

		const size = FOLDER_SIZE * z;
		const x = x0 + (FOLDER_X - FOLDER_SIZE) * z;
		const y = y0 + FOLDER_Y * z;

		presenceState.iconRects.push({ x, y, size, version, incompatible });
		presenceState.drawnPeers.add(member);

		const icon = (incompatible && FOLDER_ICON_INCOMPATIBLE) || FOLDER_ICON;
		if (icon && typeof window.DrawImageResize === "function") {
			window.DrawImageResize(icon, x, y, size, size);
		}
	} catch (error) {
		stats.errors++;
		console.warn("[FairyPost] peer icon draw failed", error);
	}
}

function onStatusIcons(args, next) {
	presenceState.peerDrawStats.status++;
	presenceState.peerStatusDraws++;
	try {
		drawPeerFolder(args[0], args[1], args[2], args[3]);
	} catch {

	}
	return next(args);
}

function onDrawCharacter(args, next) {
	const result = next(args);
	try {
		if (window.CurrentScreen !== "ChatRoom") return result;
		if (typeof window.ChatRoomCharacterViewIsActive === "function"
			&& !window.ChatRoomCharacterViewIsActive()) return result;
		if (presenceState.peerStatusDraws > 0) return result;
		const C = args[0];
		const list = window.ChatRoomCharacterDrawlist;
		if (!Array.isArray(list) || !list.includes(C)) return result;
		if (iconsVisible()) drawPeerFolder(C, args[1], args[2], args[3]);
	} catch {

	}
	return result;
}

function resetPresence() {
	presenceState.presence.clear();
	presenceState.iconRects.length = 0;
	presenceState.drawnPeers.clear();
	presenceState.lastIconAt.clear();
	presenceState.peerStatusDraws = 0;
	hidePeerTooltip();
}

export function cleanupPeerPresence() {
	if (initialPresenceTimer) {
		clearTimeout(initialPresenceTimer);
		initialPresenceTimer = null;
	}
	resetPresence();
	presenceState.peerTooltip?.remove();
	presenceState.peerTooltip = null;
}

export function installPeerHooks(api) {
	const hook = (name, priority, handler) => {
		try {
			api.hookFunction(name, priority, handler);
			return true;
		} catch (error) {
			console.warn(`[FairyPost] peer hook ${name} failed`, error);
			return false;
		}
	};

	const statusInstalled = hook("ChatRoomDrawCharacterStatusIcons", 10, onStatusIcons);
	if (!statusInstalled) {
		hook("ChatRoomCharacterViewDrawOverlay", 10, (args, next) => {
			const result = next(args);
			try {
				drawPeerFolder(args[0], args[1], args[2], args[3]);
			} catch {

			}
			return result;
		});
	}

	hook("DrawCharacter", 10, onDrawCharacter);

	hook("ChatRoomCharacterViewDraw", 10, (args, next) => {
		presenceState.iconRects.length = 0;
		const result = next(args);
		try {
			updatePeerTooltip();
		} catch {

		}
		return result;
	});

	hook("ChatRoomRun", 10, (args, next) => {
		const result = next(args);
		try {
			if (typeof window.ChatRoomMapViewIsActive === "function"
				&& window.ChatRoomMapViewIsActive()) {
				hidePeerTooltip();
			}
		} catch {

		}
		return result;
	});

	hook("ChatRoomSync", 5, (args, next) => {
		if (initialPresenceTimer) {
			clearTimeout(initialPresenceTimer);
			initialPresenceTimer = null;
		}
		const result = next(args);
		Promise.resolve(result)
			.then(() => {

				announcePresence();
			})
			.catch(() => {});
		return result;
	});

	hook("ChatRoomSyncMemberJoin", 10, (args, next) => {
		const result = next(args);
		try {
			const C = args?.[0];
			const member = Number(C?.MemberNumber || C?.SourceMemberNumber || C) || 0;
			if (member && member !== selfMemberNumber()) sendPresence(member);
		} catch {

		}
		return result;
	});

	hook("ChatRoomSyncMemberLeave", 10, (args, next) => {
		try {
			const member = Number(args?.[0]?.SourceMemberNumber) || 0;
			if (member) {
				presenceState.presence.delete(member);
				presenceState.drawnPeers.delete(member);
				presenceState.lastIconAt.delete(member);
			}
		} catch {

		}
		return next(args);
	});

	hook("ChatRoomLeave", 5, (args, next) => {
		if (initialPresenceTimer) {
			clearTimeout(initialPresenceTimer);
			initialPresenceTimer = null;
		}
		resetPresence();
		return next(args);
	});

	hook("ChatRoomUnload", 10, (args, next) => {
		if (!isInRoom()) {
			if (initialPresenceTimer) {
				clearTimeout(initialPresenceTimer);
				initialPresenceTimer = null;
			}
			resetPresence();
		} else {

			presenceState.iconRects.length = 0;
			hidePeerTooltip();
		}
		return next(args);
	});

	initialPresenceTimer = window.setTimeout(() => {
		initialPresenceTimer = null;
		if (isInRoom()) announcePresence();
	}, 1200);
}

export function hasPeer(memberNumber) {
	const member = Number(memberNumber) || 0;
	return Boolean(member && presenceState.presence.has(member));
}

export function getPeerCount() {
	return presenceState.presence.size;
}

export function getPeerIconCount() {
	return presenceState.iconRects.length;
}
