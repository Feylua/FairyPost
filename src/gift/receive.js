import {
	GIFT_ACK_BEEP_TYPE,
	GIFT_BEEP_CHUNK_CHARS,
	GIFT_BEEP_RECEIVE_TIMEOUT_MS,
	GIFT_BEEP_TYPE,
	GIFT_CONTENT,
	GIFT_RETENTION_MS,
	MAX_GIFT_B64_CHARS,
	MAX_GIFT_BEEP_CHUNKS,
	MAX_RECEIVED_GIFTS,
	PROTO,
} from "../constants.js";
import {
	getNickname,
} from "../core/utils.js";
import {
	giftState,
	makeGiftId,
	selfMemberNumber,
} from "./base.js";
import {
	decompressGiftPayload,
	validGiftPayload,
} from "./payload.js";
import {
	handleGiftBeepAck,
	isGiftBeepVersionCompatible,
	parseGiftBeepMessage,
	sendGiftAck,
} from "./transport.js";
import {
	closeGiftUi,
	renderReceivedPanel,
	updateGiftBadge,
} from "./ui.js";

export function receiveGiftData(giftId, data, sender, transport) {
	const member = Number(sender?.MemberNumber) || 0;
	if (!member || member === selfMemberNumber()) return true;
	const payload = decompressGiftPayload(data);
	if (!validGiftPayload(payload)) return true;
	const id = `${member}-${giftId || makeGiftId()}`;
	if (!giftState.receivedGifts.some((gift) => gift.id === id)) {
		giftState.receivedGifts.push({
			id,
			kind: payload.Kind,
			data: payload.Data,
			name: payload.Name.trim(),
			senderName: getNickname(sender),
			senderNumber: member,
			receivedAt: Date.now(),
		});
		while (giftState.receivedGifts.length > MAX_RECEIVED_GIFTS) giftState.receivedGifts.shift();
		updateGiftBadge();
		if (giftState.receivedGiftPanel && !giftState.receivedGiftPanel.hidden) renderReceivedPanel();
	}
	sendGiftAck(member, giftId, transport);
	return true;
}

export function handleGiftPacket(data, sender) {
	if (!data || data.Content !== GIFT_CONTENT) return false;
	const entry = Array.isArray(data.Dictionary)
		? data.Dictionary.find((item) => item && item.Tag === GIFT_CONTENT)
		: null;
	if (!entry || entry.V !== PROTO) return true;
	const member = Number(sender?.MemberNumber) || 0;
	if (!member || member === selfMemberNumber()) return true;
	return receiveGiftData(entry.ID, entry.D, sender, "chat");
}

export function handleGiftBeepPacket(data) {
	if (!data || typeof data !== "object") return false;
	if (data.BeepType === GIFT_ACK_BEEP_TYPE) {
		handleGiftBeepAck(data);
		return true;
	}
	if (data.BeepType !== GIFT_BEEP_TYPE) return false;
	const senderMember = Number(data.MemberNumber) || 0;
	if (!senderMember || senderMember === selfMemberNumber()) return true;
	const message = parseGiftBeepMessage(data.Message);
	if (!message || Number(message.V) !== PROTO || !isGiftBeepVersionCompatible(message.MV)) return true;
	const giftId = typeof message.ID === "string" ? message.ID.trim() : "";
	const index = Number(message.I);
	const count = Number(message.N);
	const length = Number(message.L);
	const chunk = typeof message.D === "string" ? message.D : "";
	if (!giftId || !Number.isInteger(index) || !Number.isInteger(count) || !Number.isInteger(length)) {
		return true;
	}
	if (count < 1 || count > MAX_GIFT_BEEP_CHUNKS || index < 0 || index >= count) return true;
	if (length < 1 || length > MAX_GIFT_B64_CHARS) return true;
	if (count !== Math.ceil(length / GIFT_BEEP_CHUNK_CHARS)) return true;
	if (!chunk || chunk.length > GIFT_BEEP_CHUNK_CHARS) return true;
	const key = `${senderMember}:${giftId}`;
	let receive = giftState.pendingBeepGiftReceives.get(key);
	if (!receive) {
		receive = {
			senderMember,
			senderName: String(
				(typeof message.S === "string" && message.S.trim())
					? message.S.trim()
					: (data.MemberName || window.Player?.FriendNames?.get?.(senderMember) || `#${senderMember}`),
			),
			giftId,
			count,
			length,
			chunks: new Array(count),
			received: 0,
			timer: null,
		};
		receive.timer = window.setTimeout(() => {
			if (giftState.pendingBeepGiftReceives.get(key) === receive) giftState.pendingBeepGiftReceives.delete(key);
		}, GIFT_BEEP_RECEIVE_TIMEOUT_MS);
		giftState.pendingBeepGiftReceives.set(key, receive);
	}
	if (receive.count !== count || receive.length !== length) return true;
	if (receive.chunks[index] !== undefined) return true;
	receive.chunks[index] = chunk;
	receive.received++;
	if (receive.received < receive.count) return true;
	clearTimeout(receive.timer);
	giftState.pendingBeepGiftReceives.delete(key);
	const compressed = receive.chunks.join("");
	if (compressed.length !== receive.length) return true;
	const sender = {
		MemberNumber: receive.senderMember,
		Nickname: receive.senderName,
		Name: receive.senderName,
	};
	receiveGiftData(receive.giftId, compressed, sender, "beep");
	return true;
}

export function purgeOldGifts() {
	const cutoff = Date.now() - GIFT_RETENTION_MS;
	const before = giftState.receivedGifts.length;
	giftState.receivedGifts = giftState.receivedGifts.filter((gift) => gift.receivedAt >= cutoff);
	if (giftState.receivedGifts.length !== before) {
		updateGiftBadge();
		if (giftState.receivedGiftPanel && !giftState.receivedGiftPanel.hidden) renderReceivedPanel();
	}
}

export function cleanupGiftUi({ preserveReceived = false } = {}) {
	closeGiftUi();
	for (const pending of giftState.pendingGiftDeliveries.values()) clearTimeout(pending.timer);
	giftState.pendingGiftDeliveries.clear();
	giftState.giftDraft.target = null;
	giftState.giftDraft.item = null;
	giftState.giftDraft.targetSource = null;
	if (!preserveReceived) {
		for (const receive of giftState.pendingBeepGiftReceives.values()) clearTimeout(receive.timer);
		giftState.pendingBeepGiftReceives.clear();
		giftState.receivedGifts = [];
	}
	giftState.giftPanel?.remove();
	giftState.receivedGiftPanel?.remove();
	giftState.giftPicker?.remove();
	giftState.giftConfirm?.remove();
	giftState.giftPanel = null;
	giftState.receivedGiftPanel = null;
	giftState.giftPicker = null;
	giftState.giftConfirm = null;
	updateGiftBadge();
}
