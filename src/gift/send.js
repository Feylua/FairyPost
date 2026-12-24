import {
	ACTION_PLACEHOLDER,
	GIFT_BEEP_CHUNK_CHARS,
	GIFT_BEEP_BURST,
	GIFT_BEEP_BURST_PAUSE_MS,
	GIFT_BEEP_MESSAGE_LIMIT,
	GIFT_BEEP_TYPE,
	GIFT_CONTENT,
	MAX_GIFT_B64_CHARS,
	MAX_GIFT_BEEP_CHUNKS,
	MOD_VERSION,
	PROTO,
} from "../constants.js";
import {
	getNickname,
} from "../core/utils.js";
import {
	giftState,
	makeGiftId,
} from "./base.js";
import {
	compressGiftPayload,
} from "./payload.js";
import {
	trackGiftDelivery,
} from "./transport.js";
import {
	closeGiftPanel,
	renderGiftPanel,
	setGiftStatus,
} from "./ui.js";

export async function sendGiftBeep(target, giftId, data, senderName) {
	const member = Number(target?.MemberNumber) || 0;
	if (!member || !giftId || typeof data !== "string" || !data) {
		throw new Error("Invalid gift beep payload");
	}
	const count = Math.ceil(data.length / GIFT_BEEP_CHUNK_CHARS);
	if (count < 1 || count > MAX_GIFT_BEEP_CHUNKS) {
		throw new Error("Gift data is too large for beep transport");
	}
	for (let index = 0; index < count; index++) {
		const chunk = data.slice(index * GIFT_BEEP_CHUNK_CHARS, (index + 1) * GIFT_BEEP_CHUNK_CHARS);
		const message = JSON.stringify({
			V: PROTO,
			MV: MOD_VERSION,
			ID: giftId,
			I: index,
			N: count,
			L: data.length,
			S: senderName,
			D: chunk,
		});
		if (message.length > GIFT_BEEP_MESSAGE_LIMIT) {
			throw new Error("Gift beep chunk exceeds the message limit");
		}
		window.ServerSend("AccountBeep", {
			MemberNumber: member,
			BeepType: GIFT_BEEP_TYPE,
			IsSecret: true,
			Message: message,
		});
		const sent = index + 1;
		if (sent < count && sent % GIFT_BEEP_BURST === 0) {
			await new Promise((resolve) => window.setTimeout(resolve, GIFT_BEEP_BURST_PAUSE_MS));
		}
	}
}

export async function sendGift() {
	if (giftState.giftSending) return;
	const target = giftState.giftDraft.target;
	const item = giftState.giftDraft.item;
	if (!target) {
		setGiftStatus("请先选择赠送对象", true);
		return;
	}
	if (!item) {
		setGiftStatus("请先选择赠送物品", true);
		return;
	}
	const targetSource = giftState.giftDraft.targetSource === "online" ? "online" : "room";
	if (typeof window.ServerSend !== "function" || (targetSource === "room" && !window.ChatRoomData)) {
		setGiftStatus("当前不在房间中", true);
		return;
	}
	if (!window.Player) {
		setGiftStatus("玩家数据尚未加载", true);
		return;
	}
	const payload = {
		Kind: item.kind,
		Name: item.name || (item.kind === "outfit" ? "套装" : "制作物品"),
		Data: item.data,
	};
	const data = compressGiftPayload(payload);
	if (!data || data.length > MAX_GIFT_B64_CHARS) {
		setGiftStatus("礼物数据过大，无法发送", true);
		return;
	}
	const giftId = makeGiftId();
	giftState.giftSending = true;
	const sendButton = giftState.giftPanel?.querySelector('[data-gift-action="send"]');
	if (sendButton) sendButton.disabled = true;
	setGiftStatus(targetSource === "online" ? "正在通过 beep 发送..." : "正在发送...");
	try {
		if (targetSource === "online") {
			await sendGiftBeep(target, giftId, data, getNickname(window.Player));
		} else {
			const senderName = getNickname(window.Player);
			const targetName = getNickname(target);
			const actionText = `${senderName} 向 ${targetName} 赠送了${item.kind === "outfit" ? "一套衣服" : "一件物品"}`;
			window.ServerSend("ChatRoomChat", {
				Type: "Action",
				Content: ACTION_PLACEHOLDER,
				Dictionary: [{ Tag: ACTION_PLACEHOLDER, Text: actionText }],
			});
			window.ServerSend("ChatRoomChat", {
				Type: "Hidden",
				Content: GIFT_CONTENT,
				Target: target.MemberNumber,
				Dictionary: [{
					Tag: GIFT_CONTENT,
					V: PROTO,
					MV: MOD_VERSION,
					ID: giftId,
					Kind: item.kind,
					Name: payload.Name,
					D: data,
				}],
			});
		}
		trackGiftDelivery(giftId, target);
		giftState.giftDraft.target = null;
		giftState.giftDraft.item = null;
		giftState.giftDraft.targetSource = null;
		giftState.giftDraft.status = "";
		renderGiftPanel();
		setGiftStatus("");
		closeGiftPanel();
	} catch (error) {
		console.warn("[FairyPost] gift send failed", error);
		setGiftStatus("发送失败", true);
	} finally {
		giftState.giftSending = false;
		if (sendButton) sendButton.disabled = false;
	}
}
