import {
	BUBBLE_SIZE_LIMIT,
	BUBBLE_CONTENT,
	BUBBLE_SETTINGS_CONTENT,
	PROTO,
	BASE64_RE,
} from "../constants.js";
import {
	bubble,
	selfMemberNumber,
} from "./base.js";
import {
	readBubbleHeadSettings,
} from "./protocol.js";
import {
	rebuildBubbleCharacter,
} from "./render.js";

export function removeBubbleImageKey(imageKey) {
	const cached = bubble.imageCache.get(imageKey);
	bubble.imageCache.delete(imageKey);
	if (!cached?.image) return;
	cached.image.onerror = null;
	try {
		cached.image.src = "";
	} catch {

	}
}

export function removeBubbleRemote(member) {
	const entry = bubble.remoteBubbles.get(member);
	if (!entry) return;
	bubble.remoteBubbles.delete(member);
	if (entry.imageKey) removeBubbleImageKey(entry.imageKey);
	rebuildBubbleCharacter(member);
}

export function cleanupUnreferencedBubbleImages() {
	const referenced = new Set();
	for (const [member, entry] of bubble.remoteBubbles) {
		if (entry.imageKey && bubble.imageCache.has(entry.imageKey)) {
			referenced.add(entry.imageKey);
		} else {
			bubble.remoteBubbles.delete(member);
		}
	}
	for (const key of Array.from(bubble.imageCache.keys())) {
		if (!referenced.has(key)) removeBubbleImageKey(key);
	}
}

export function getVisibleBubbleMembers() {
	if (!window.ChatRoomData) return new Set();
	const list = Array.isArray(window.ChatRoomCharacter)
		? window.ChatRoomCharacter
		: (Array.isArray(window.ChatRoomCharacterDrawlist) ? window.ChatRoomCharacterDrawlist : null);
	if (!list) return null;
	const visible = new Set();
	for (const C of list) {
		const member = Number(C?.MemberNumber) || 0;
		if (member && member !== selfMemberNumber()) visible.add(member);
	}
	return visible;
}

export function syncBubbleRemoteVisibility(now = Date.now()) {
	const visible = getVisibleBubbleMembers();
	if (!visible) return;
	for (const [member, entry] of bubble.remoteBubbles) {
		if (visible.has(member)) {
			entry.awaySince = null;
		} else if (!entry.awaySince) {
			entry.awaySince = now;
		}
	}
}

export function markAllBubbleRemoteAway(now = Date.now()) {
	for (const entry of bubble.remoteBubbles.values()) {
		if (!entry.awaySince) entry.awaySince = now;
	}
}

export function pruneBubbleRemoteCache(now = Date.now()) {
	syncBubbleRemoteVisibility(now);
	for (const [member, entry] of Array.from(bubble.remoteBubbles)) {
		if (entry.awaySince && now - entry.awaySince >= 60_000) {
			removeBubbleRemote(member);
		}
	}
	cleanupUnreferencedBubbleImages();
}

export function cleanupBubbleImageCache() {
	syncBubbleRemoteVisibility();
	const visible = getVisibleBubbleMembers();
	if (visible) {
		for (const member of Array.from(bubble.remoteBubbles.keys())) {
			if (!visible.has(member)) removeBubbleRemote(member);
		}
	}
	cleanupUnreferencedBubbleImages();
}

export function handleBubblePacket(data, sender) {
	if (!data || data.Content !== BUBBLE_CONTENT) return false;
	const member = Number(sender?.MemberNumber) || 0;
	if (!member || member === selfMemberNumber()) return true;

	const entry = Array.isArray(data.Dictionary)
		? data.Dictionary.find((item) => item && item.Tag === BUBBLE_CONTENT)
		: null;
	if (!entry || entry.V !== PROTO) return true;

	const base64 = typeof entry.D === "string" ? entry.D : "";
	if (!entry.Has || !base64) {
		removeBubbleRemote(member);
		return true;
	}
	if (base64.length > BUBBLE_SIZE_LIMIT || !BASE64_RE.test(base64)) return true;

	const settings = readBubbleHeadSettings(entry);
	removeBubbleRemote(member);
	const imageKey = `${member}:${++bubble.imageSequence}`;
	const image = new Image();
	image.decoding = "async";
	image.onload = () => {
		if (bubble.imageCache.get(imageKey)?.image === image) {
			rebuildBubbleCharacter(member);
		}
	};
	image.onerror = () => {
		if (bubble.remoteBubbles.get(member)?.imageKey === imageKey) {
			removeBubbleRemote(member);
		} else if (bubble.imageCache.get(imageKey)?.image === image) {
			removeBubbleImageKey(imageKey);
		}
	};
	image.src = `data:image/png;base64,${base64}`;
	bubble.imageCache.set(imageKey, { image, receivedAt: Date.now() });
	bubble.remoteBubbles.set(member, {
		imageKey,
		...settings,
		awaySince: null,
		at: Date.now(),
	});
	return true;
}

export function handleBubbleSettingsPacket(data, sender) {
	if (!data || data.Content !== BUBBLE_SETTINGS_CONTENT) return false;
	const member = Number(sender?.MemberNumber) || 0;
	if (!member || member === selfMemberNumber()) return true;

	const entry = Array.isArray(data.Dictionary)
		? data.Dictionary.find((item) => item && item.Tag === BUBBLE_SETTINGS_CONTENT)
		: null;
	if (!entry || entry.V !== PROTO) return true;
	if (!entry.Has) {
		removeBubbleRemote(member);
		return true;
	}

	const current = bubble.remoteBubbles.get(member);
	if (!current) return true;
	if (!bubble.imageCache.has(current.imageKey)) {
		bubble.remoteBubbles.delete(member);
		return true;
	}
	Object.assign(current, readBubbleHeadSettings(entry), { awaySince: null });
	rebuildBubbleCharacter(member);
	return true;
}
