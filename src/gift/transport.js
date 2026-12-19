import {
	GIFT_ACK_BEEP_TYPE,
	GIFT_BEEP_QUERY_TIMEOUT_MS,
	GIFT_ACK_CONTENT,
	GIFT_DELIVERY_TIMEOUT_MS,
	MOD_VERSION,
	PROTO,
} from "../constants.js";
import {
	getNickname,
} from "../core/utils.js";
import {
	giftState,
	selfMemberNumber,
} from "./base.js";

export function sendGiftChatNotice(text) {
	try {
		if (typeof window.ChatRoomSendLocal === "function") {
			window.ChatRoomSendLocal(String(text));
		}
	} catch (error) {
		console.warn("[FairyPost] gift delivery notice failed", error);
	}
}

export function completeGiftDelivery(giftId, member) {
	const id = typeof giftId === "string" ? giftId.trim() : "";
	const targetMember = Number(member) || 0;
	if (!id || !targetMember) return false;
	const pending = giftState.pendingGiftDeliveries.get(id);
	if (!pending || pending.targetMemberNumber !== targetMember) return false;
	clearTimeout(pending.timer);
	giftState.pendingGiftDeliveries.delete(id);
	sendGiftChatNotice(`${pending.targetName}#${pending.targetMemberNumber} 已收到你的礼物`);
	return true;
}

export function trackGiftDelivery(giftId, target) {
	const member = Number(target?.MemberNumber) || 0;
	if (!giftId || !member) return;
	const previous = giftState.pendingGiftDeliveries.get(giftId);
	if (previous) clearTimeout(previous.timer);
	const targetName = getNickname(target);
	const timer = window.setTimeout(() => {
		const pending = giftState.pendingGiftDeliveries.get(giftId);
		if (!pending) return;
		giftState.pendingGiftDeliveries.delete(giftId);
		sendGiftChatNotice(
			`${pending.targetName}#${pending.targetMemberNumber} 未收到你的礼物，可能是插件版本不兼容或网络波动`,
		);
	}, GIFT_DELIVERY_TIMEOUT_MS);
	giftState.pendingGiftDeliveries.set(giftId, {
		targetName,
		targetMemberNumber: member,
		timer,
	});
}

export function parseGiftBeepMessage(message) {
	if (typeof message !== "string" || !message) return null;
	try {
		const value = JSON.parse(message);
		return value && typeof value === "object" && !Array.isArray(value) ? value : null;
	} catch {
		return null;
	}
}

export function isGiftBeepVersionCompatible(value) {
	const current = /^(\d+)\.(\d+)\.(\d+)/.exec(String(MOD_VERSION || ""));
	const version = /^(\d+)\.(\d+)\.(\d+)/.exec(String(value || ""));
	return Boolean(current && version && current[1] === version[1] && current[2] === version[2]);
}

export function sendGiftAck(member, giftId, transport = "chat") {
	const target = Number(member) || 0;
	const id = typeof giftId === "string" ? giftId.trim() : "";
	if (!target || !id) return;
	if (transport === "beep") {
		try {
			window.ServerSend("AccountBeep", {
				MemberNumber: target,
				BeepType: GIFT_ACK_BEEP_TYPE,
				IsSecret: true,
				Message: JSON.stringify({
					V: PROTO,
					MV: MOD_VERSION,
					ID: id,
					K: "delivered",
				}),
			});
		} catch (error) {
			console.warn("[FairyPost] gift beep ack failed", error);
		}
		return;
	}
	try {
		window.ServerSend("ChatRoomChat", {
			Type: "Hidden",
			Content: GIFT_ACK_CONTENT,
			Target: target,
			Dictionary: [{
				Tag: GIFT_ACK_CONTENT,
				V: PROTO,
				MV: MOD_VERSION,
				ID: id,
				To: target,
				K: "delivered",
			}],
		});
	} catch (error) {
		console.warn("[FairyPost] gift ack failed", error);
	}
}

export function handleGiftAckPacket(data, sender) {
	if (!data || data.Content !== GIFT_ACK_CONTENT) return false;
	const entry = Array.isArray(data.Dictionary)
		? data.Dictionary.find((item) => item && item.Tag === GIFT_ACK_CONTENT)
		: null;
	if (!entry || entry.V !== PROTO) return true;
	const member = Number(sender?.MemberNumber) || 0;
	if (!member || member === selfMemberNumber()) return true;
	if (entry.To != null && Number(entry.To) !== selfMemberNumber()) return true;
	const giftId = typeof entry.ID === "string" ? entry.ID.trim() : "";
	if (!giftId) return true;
	completeGiftDelivery(giftId, member);
	return true;
}

export function handleGiftBeepAck(data) {
	const member = Number(data?.MemberNumber) || 0;
	if (!member || member === selfMemberNumber()) return;
	const message = parseGiftBeepMessage(data.Message);
	if (!message || Number(message.V) !== PROTO || !isGiftBeepVersionCompatible(message.MV)) return;
	if (message.K != null && message.K !== "delivered") return;
	const giftId = typeof message.ID === "string" ? message.ID.trim() : "";
	if (!giftId) return;
	completeGiftDelivery(giftId, member);
}

export function normalizeOnlineFriends(result) {
	if (!Array.isArray(result)) return [];
	const self = selfMemberNumber();
	const friendNames = window.Player?.FriendNames;
	const friends = new Map();
	for (const entry of result) {
		const member = Number(entry?.MemberNumber) || 0;
		if (!member || member === self) continue;
		const fallback = typeof friendNames?.get === "function" ? friendNames.get(member) : "";
		const name = String(entry?.MemberName || fallback || `#${member}`);
		friends.set(member, {
			MemberNumber: member,
			Nickname: name,
			Name: name,
			IsOnline: true,
		});
	}
	return [...friends.values()].sort((a, b) => a.Nickname.localeCompare(b.Nickname));
}

export function finishOnlineFriendRequest(friends, error = null) {
	if (giftState.onlineFriendRequestTimer) {
		clearTimeout(giftState.onlineFriendRequestTimer);
		giftState.onlineFriendRequestTimer = null;
	}
	giftState.onlineFriendRequestInFlight = false;
	const waiters = giftState.onlineFriendWaiters.splice(0);
	for (const waiter of waiters) {
		if (error) waiter.reject(error);
		else waiter.resolve(friends);
	}
}

export function handleGiftAccountQueryResult(data) {
	if (!data || data.Query !== "OnlineFriends") return false;
	if (!giftState.onlineFriendRequestInFlight) return true;
	if (!Array.isArray(data.Result)) {
		finishOnlineFriendRequest([], new Error("Invalid online friend result"));
		return true;
	}
	finishOnlineFriendRequest(normalizeOnlineFriends(data.Result));
	return true;
}

export function requestOnlineFriends() {
	return new Promise((resolve, reject) => {
		giftState.onlineFriendWaiters.push({ resolve, reject });
		if (giftState.onlineFriendRequestInFlight) return;
		giftState.onlineFriendRequestInFlight = true;
		giftState.onlineFriendRequestTimer = window.setTimeout(() => {
			finishOnlineFriendRequest([], new Error("Online friend query timed out"));
		}, GIFT_BEEP_QUERY_TIMEOUT_MS);
		try {
			if (typeof window.ServerSend !== "function") {
				throw new Error("ServerSend is unavailable");
			}
			window.ServerSend("AccountQuery", { Query: "OnlineFriends" });
		} catch (error) {
			finishOnlineFriendRequest([], error instanceof Error ? error : new Error(String(error)));
		}
	});
}
