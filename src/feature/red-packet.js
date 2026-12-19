import {
	MOD_VERSION,
	PROTO,
	ACTION_PLACEHOLDER,
	RED_PACKET_CONTENT,
	RED_PACKET_CLAIM_CONTENT,
	RED_PACKET_RESULT_CONTENT,
	RED_PACKET_REJECT_CONTENT,
	RED_PACKET_PANEL_ID,
	RED_PACKET_TOTAL_ID,
	RED_PACKET_COUNT_ID,
	RED_PACKET_SEND_ID,
	RED_PACKET_STATUS_ID,
	MAX_RED_PACKET_COUNT,
} from "../constants.js";
import { currentMoney, changeMoney } from "../core/account.js";
import { getNickname, getChatTime, appendChatCard } from "../core/utils.js";
import { makeTransferId, isTransferId } from "../protocol.js";

export function createRedPacketFeature(ctx) {
	let panel = null;
	const outgoingRedPackets = new Map();
	const incomingRedPackets = new Map();
	const claimedRedPacketIds = new Set();

	function createRedPacketPanel() {
		if (panel) return;
		ctx.ui.injectStyle();

		const panelElement = document.createElement("div");
		panelElement.id = RED_PACKET_PANEL_ID;
		panelElement.hidden = true;
		panelElement.innerHTML = `
	<div class="fairy-post-redpacket-header">
	<span>红包</span>
	<button type="button" class="fairy-post-redpacket-close" data-redpacket-action="close" title="关闭红包面板">×</button>
	</div>
	<div class="fairy-post-redpacket-field">
	<label for="${RED_PACKET_TOTAL_ID}">总金额（$）</label>
	<input id="${RED_PACKET_TOTAL_ID}" type="number" min="1" step="1" inputmode="numeric" placeholder="0">
	</div>
	<div class="fairy-post-redpacket-field">
	<label for="${RED_PACKET_COUNT_ID}">个数</label>
	<input id="${RED_PACKET_COUNT_ID}" type="number" min="1" max="${MAX_RED_PACKET_COUNT}" step="1" inputmode="numeric" value="1">
	</div>
	<div class="fairy-post-redpacket-available">可用金额：$0</div>
	<div class="fairy-post-redpacket-actions">
	<button type="button" class="fairy-post-redpacket-send" id="${RED_PACKET_SEND_ID}" data-redpacket-action="send">发送红包</button>
	</div>
	<div id="${RED_PACKET_STATUS_ID}" class="fairy-post-redpacket-status" hidden></div>`;

		document.body.appendChild(panelElement);
		panel = panelElement;

		panelElement.addEventListener("click", (event) => {
			const target = event.target instanceof Element ? event.target : null;
			const button = target?.closest("[data-redpacket-action]");
			if (!button) return;
			const action = button.dataset.redpacketAction;
			if (action === "close") closeRedPacketPanel();
			else if (action === "send") void sendRedPacket();
		});

		panelElement.addEventListener("input", () => updateRedPacketPanel());
		updateRedPacketPanel();
	}

	function setRedPacketStatus(text) {
		if (!panel) return;
		const status = panel.querySelector(`#${RED_PACKET_STATUS_ID}`);
		if (!status) return;
		status.textContent = String(text || "");
		status.hidden = !text;
		if (!panel.hidden) positionRedPacketPanel();
	}

	function redPacketFormValue() {
		if (!panel) return { total: 0, count: 0, valid: false };
		const total = Math.floor(Number(panel.querySelector(`#${RED_PACKET_TOTAL_ID}`)?.value));
		const count = Math.floor(Number(panel.querySelector(`#${RED_PACKET_COUNT_ID}`)?.value));
		const money = currentMoney();
		const valid = Number.isFinite(total) && Number.isFinite(count)
			&& total >= count && total > 0 && count >= 1
			&& count <= MAX_RED_PACKET_COUNT && total <= money;
		return { total, count, valid };
	}

	function updateRedPacketPanel() {
		if (!panel) return;
		const available = panel.querySelector(".fairy-post-redpacket-available");
		const send = panel.querySelector(`#${RED_PACKET_SEND_ID}`);
		if (available) available.textContent = `可用金额：$${currentMoney()}`;
		if (send) send.disabled = ctx.busy.isSending() || !redPacketFormValue().valid;
	}

	function positionRedPacketPanel() {
		const anchor = ctx.ui.getPanelAnchor("redpacket");
		if (!panel || panel.hidden || !anchor) return;

		const rect = anchor.getBoundingClientRect();
		const width = panel.offsetWidth || 360;
		const height = panel.offsetHeight || 190;
		let left = rect.left;
		left = Math.max(8, Math.min(left, window.innerWidth - width - 8));

		let bottom = window.innerHeight - rect.top + 8;
		const maxBottom = window.innerHeight - height - 8;
		if (Number.isFinite(maxBottom)) bottom = Math.min(bottom, maxBottom);
		bottom = Math.max(8, bottom);

		panel.style.left = `${Math.round(left)}px`;
		panel.style.top = "auto";
		panel.style.bottom = `${Math.round(bottom)}px`;
	}

	function openRedPacketPanel() {
		ctx.panels.closeAll("redpacket");
		if (!panel) createRedPacketPanel();
		if (!panel) return;

		ctx.ui.closeMenus();
		setRedPacketStatus("");
		updateRedPacketPanel();
		panel.hidden = false;
		panel.style.visibility = "hidden";
		ctx.ui.getLauncher("redpacket")?.setAttribute("aria-expanded", "true");

		requestAnimationFrame(() => {
			if (!panel || panel.hidden) return;
			positionRedPacketPanel();
			panel.style.visibility = "";
		});
	}

	function closeRedPacketPanel() {
		if (!panel) return;
		panel.hidden = true;
		panel.style.visibility = "";
		ctx.ui.getLauncher("redpacket")?.setAttribute("aria-expanded", "false");
	}

	function toggleRedPacketPanel() {
		if (panel && !panel.hidden) {
			closeRedPacketPanel();
		} else {
			openRedPacketPanel();
		}
	}

	function randomNormal() {
		let u = 0;
		let v = 0;
		while (u === 0) u = Math.random();
		while (v === 0) v = Math.random();
		return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
	}

	function randomTruncatedNormal(mean, std, upper) {
		if (!(mean > 0) || !(std > 0)) return 0;
		for (let i = 0; i < 100; i++) {
			const value = mean + std * randomNormal();
			if (value >= 0 && value <= upper) return value;
		}
		return Math.max(0, Math.min(upper, mean));
	}

	function splitRedPacket(total, count) {
		if (count <= 1) return [total];

		const available = Math.max(0, total - count);
		const unit = Math.floor(available / count);
		const x = [];

		if (unit > 0) {
			for (let i = 0; i < count; i++) {
				x.push(randomTruncatedNormal(unit / 2, unit / 6, unit));
			}
		} else {
			for (let i = 0; i < count; i++) x.push(0);
		}

		let xTotal = x.reduce((sum, value) => sum + value, 0);
		if (xTotal > available) {
			const scale = available / xTotal;
			for (let i = 0; i < x.length; i++) x[i] *= scale;
			xTotal = available;
		}
		const yTotal = Math.max(0, available - xTotal);
		const cuts = yTotal > 0
			? Array.from({ length: count - 1 }, () => Math.random() * yTotal).sort((a, b) => a - b)
			: [];
		const points = [0, ...cuts, yTotal];
		const raw = [];

		for (let i = 0; i < count; i++) {
			raw.push(1 + x[i] + (points[i + 1] - points[i]));
		}

		const amounts = raw.map((value) => Math.floor(value));
		let used = amounts.reduce((sum, value) => sum + value, 0);
		const fractions = raw
			.map((value, index) => ({ index, fraction: value - Math.floor(value) }))
			.sort((a, b) => b.fraction - a.fraction);

		for (let i = 0; used < total; i++) {
			amounts[fractions[i % count].index] += 1;
			used += 1;
		}

		for (let i = amounts.length - 1; i > 0; i--) {
			const j = Math.floor(Math.random() * (i + 1));
			[amounts[i], amounts[j]] = [amounts[j], amounts[i]];
		}
		return amounts;
	}

	async function sendRedPacket() {
		if (ctx.busy.isSending()) return;
		const { total, count, valid } = redPacketFormValue();
		if (!valid) {
			const money = currentMoney();
			if (count > MAX_RED_PACKET_COUNT) setRedPacketStatus(`个数不能超过${MAX_RED_PACKET_COUNT}`);
			else if (total > money) setRedPacketStatus("总金额不能超过可用金额");
			else if (total < count) setRedPacketStatus("总金额不能低于红包个数");
			else setRedPacketStatus("请填写有效的总金额和个数");
			return;
		}
		if (!window.ChatRoomData || typeof ServerSend !== "function") {
			setRedPacketStatus("当前不在聊天室");
			return;
		}

		const amounts = splitRedPacket(total, count);
		const id = makeTransferId();
		const senderName = getNickname(window.Player);
		const record = {
			id,
			total,
			count,
			amounts,
			claimed: new Map(),
			claimCount: 0,
			createdAt: Date.now(),
			senderName,
		};

		ctx.busy.setSending(true);
		updateRedPacketPanel();
		setRedPacketStatus("正在发放...");
		let deducted = false;

		try {
			changeMoney(-total);
			deducted = true;
			outgoingRedPackets.set(id, record);

			ServerSend("ChatRoomChat", {
				Type: "Action",
				Content: ACTION_PLACEHOLDER,
				Dictionary: [{
					Tag: ACTION_PLACEHOLDER,
					Text: `${senderName}发放了${count}个红包，里面总共放了$${total}！`,
				}],
			});

			ServerSend("ChatRoomChat", {
				Type: "Hidden",
				Content: RED_PACKET_CONTENT,
				Dictionary: [{
					Tag: RED_PACKET_CONTENT,
					V: PROTO,
					MV: MOD_VERSION,
					ID: id,
					N: count,
					Total: total,
				}],
			});

			const selfMember = Number(window.Player?.MemberNumber) || 0;
			const ownPacket = {
				id,
				total,
				count,
				sender: window.Player,
				senderMemberNumber: selfMember,
				senderName,
				settled: new Map(),
			};
			incomingRedPackets.set(id, ownPacket);
			createRedPacketCard(ownPacket);

			if (panel) {
				const totalInput = panel.querySelector(`#${RED_PACKET_TOTAL_ID}`);
				const countInput = panel.querySelector(`#${RED_PACKET_COUNT_ID}`);
				if (totalInput) totalInput.value = "";
				if (countInput) countInput.value = "1";
			}
			closeRedPacketPanel();
		} catch (error) {
			console.error("[FairyPost] red packet send failed", error);
			if (deducted) changeMoney(total);
			outgoingRedPackets.delete(id);
			setRedPacketStatus("红包发放失败");
		} finally {
			ctx.busy.setSending(false);
			updateRedPacketPanel();
			ctx.ui.refreshSendingState();
		}
	}

	function cleanupRedPacketPanel() {
		panel?.remove();
		panel = null;
	}

	function sendRedPacketReject(member, id, reason) {
		try {
			ServerSend("ChatRoomChat", {
				Type: "Hidden",
				Content: RED_PACKET_REJECT_CONTENT,
				Target: member,
				Dictionary: [{
					Tag: RED_PACKET_REJECT_CONTENT,
					V: PROTO,
					MV: MOD_VERSION,
					ID: id,
					To: member,
					R: reason,
				}],
			});
		} catch (error) {
			console.warn("[FairyPost] red packet reject failed", error);
		}
	}

	function createRedPacketCard(entry) {
		const card = document.createElement("div");
		card.className = "ChatMessage ChatMessageAction";
		card.dataset.time = getChatTime();
		card.dataset.sender = String(entry.senderMemberNumber);
		card.dataset.fairyPost = "redpacket";
		card.style.maxWidth = "100%";
		card.style.padding = "4px 0";
		card.style.setProperty("--label-color", entry.sender?.LabelColor || "#888888");

		const row = document.createElement("div");
		row.className = "fairy-post-redpacket-row";

		const icon = document.createElement("div");
		icon.className = "fairy-post-redpacket-icon";
		icon.textContent = "🧧";

		const info = document.createElement("div");
		info.className = "fairy-post-redpacket-info";

		const title = document.createElement("div");
		title.className = "fairy-post-redpacket-title";
		title.textContent = "红包";

		const meta = document.createElement("div");
		meta.className = "fairy-post-redpacket-meta";
		meta.textContent = `$${entry.total} / ${entry.count}个`;

		const button = document.createElement("button");
		button.type = "button";
		button.className = "fairy-post-redpacket-claim";
		button.textContent = "抢红包";

		const note = document.createElement("div");
		note.className = "fairy-post-redpacket-note";
		note.hidden = true;

		info.append(title, meta);
		row.append(icon, info, button);
		card.append(row, note);

		try {
			appendChatCard(card);
		} catch (error) {
			console.warn("[FairyPost] append red packet card failed", error);
			document.getElementById("TextAreaChatLog")?.appendChild(card);
		}

		entry.card = card;
		entry.button = button;
		entry.note = note;
		entry.claiming = false;
		entry.claimed = false;
		entry.rejected = false;
		entry.timer = null;

		button.addEventListener("click", (event) => {
			event.preventDefault();
			event.stopPropagation();
			claimRedPacket(entry);
		});
	}

	function clearRedPacketTimer(packet) {
		if (packet?.timer) {
			clearTimeout(packet.timer);
			packet.timer = null;
		}
	}

	function sendRedPacketClaim(packet) {
		claimedRedPacketIds.add(packet.id);
		ServerSend("ChatRoomChat", {
			Type: "Hidden",
			Content: RED_PACKET_CLAIM_CONTENT,
			Target: packet.senderMemberNumber,
			Dictionary: [{
				Tag: RED_PACKET_CLAIM_CONTENT,
				V: PROTO,
				MV: MOD_VERSION,
				ID: packet.id,
				To: packet.senderMemberNumber,
			}],
		});
	}

	function scheduleRedPacketRetry(packet, attempt) {
		const delays = [500, 1000, 2000, 4000];
		const delay = delays[attempt];
		if (!Number.isFinite(delay)) {
			packet.timer = setTimeout(() => {
				if (!packet.claiming || packet.claimed || packet.rejected) return;
				packet.claiming = false;
				if (packet.button) {
					packet.button.disabled = false;
					packet.button.textContent = "抢红包";
				}
				if (packet.note) {
					packet.note.hidden = false;
					packet.note.textContent = "请求超时，请重试";
				}
			}, 4000);
			return;
		}

		packet.timer = setTimeout(() => {
			if (!packet.claiming || packet.claimed || packet.rejected) return;
			try {
				sendRedPacketClaim(packet);
			} catch (error) {
				console.warn("[FairyPost] red packet retry failed", error);
			}
			scheduleRedPacketRetry(packet, attempt + 1);
		}, delay);
	}

	function claimRedPacket(entry) {
		if (!entry || entry.claimed || entry.rejected || entry.claiming) return;
		if (!window.ChatRoomData || typeof ServerSend !== "function") return;
		if (entry.senderMemberNumber === Number(window.Player?.MemberNumber)) {
			const outgoing = outgoingRedPackets.get(entry.id);
			if (!outgoing) {
				if (entry.button) {
					entry.button.disabled = true;
					entry.button.textContent = "已过期";
				}
				if (entry.note) {
					entry.note.hidden = false;
					entry.note.textContent = "红包记录已失效";
				}
				return;
			}

			const share = assignRedPacketShare(outgoing, entry.senderMemberNumber);
			if (!share) {
				entry.rejected = true;
				if (entry.button) {
					entry.button.disabled = true;
					entry.button.textContent = "已抢完";
				}
				if (entry.note) {
					entry.note.hidden = false;
					entry.note.textContent = "红包已经抢完";
				}
				return;
			}
			settleRedPacketClaim(entry, share.index, entry.count, share.amount);
			return;
		}

		entry.claiming = true;
		if (entry.button) {
			entry.button.disabled = true;
			entry.button.textContent = "请求中...";
		}
		if (entry.note) {
			entry.note.hidden = true;
			entry.note.textContent = "";
		}

		try {
			sendRedPacketClaim(entry);
		} catch (error) {
			console.warn("[FairyPost] red packet claim failed, retrying", error);
			if (entry.note) {
				entry.note.hidden = false;
				entry.note.textContent = "请求发送失败，正在重试";
			}
		}

		scheduleRedPacketRetry(entry, 0);
	}

	function handleRedPacketEnvelope(data, sender) {
		if (!sender || !window.ChatRoomData) return;
		const member = Number(sender.MemberNumber) || 0;
		if (!member || member === Number(window.Player?.MemberNumber)) return;

		const entry = Array.isArray(data.Dictionary)
			? data.Dictionary.find((item) => item && item.Tag === RED_PACKET_CONTENT)
			: null;
		if (!entry || entry.V !== PROTO || !isTransferId(entry.ID)) return;

		const total = Number(entry.Total);
		const count = Number(entry.N);
		if (!Number.isInteger(total) || !Number.isInteger(count)) return;
		if (total < 1 || count < 1 || count > MAX_RED_PACKET_COUNT || total < count) return;
		if (incomingRedPackets.has(entry.ID)) return;

		const packet = {
			id: entry.ID,
			total,
			count,
			sender,
			senderMemberNumber: member,
			senderName: getNickname(sender),
			settled: new Map(),
		};
		incomingRedPackets.set(packet.id, packet);
		createRedPacketCard(packet);
	}

	function assignRedPacketShare(packet, member) {
		if (!packet) return null;
		const previous = packet.claimed.get(member);
		if (previous) return previous;
		if (packet.claimCount >= packet.count) return null;

		const index = packet.claimCount + 1;
		const amount = packet.amounts[index - 1];
		if (!Number.isInteger(amount) || amount < 1) return null;

		packet.claimed.set(member, { index, amount });
		packet.claimCount += 1;
		return { index, amount };
	}

	function sendRedPacketResult(member, id, index, count, amount) {
		try {
			ServerSend("ChatRoomChat", {
				Type: "Hidden",
				Content: RED_PACKET_RESULT_CONTENT,
				Target: member,
				Dictionary: [{
					Tag: RED_PACKET_RESULT_CONTENT,
					V: PROTO,
					MV: MOD_VERSION,
					ID: id,
					To: member,
					I: index,
					N: count,
					A: amount,
				}],
			});
		} catch (error) {
			console.warn("[FairyPost] red packet result failed", error);
		}
	}

	function handleRedPacketClaim(data, sender) {
		if (!sender) return;
		const member = Number(sender.MemberNumber) || 0;
		if (!member || member === Number(window.Player?.MemberNumber)) return;

		const entry = Array.isArray(data.Dictionary)
			? data.Dictionary.find((item) => item && item.Tag === RED_PACKET_CLAIM_CONTENT)
			: null;
		if (!entry || entry.V !== PROTO || !isTransferId(entry.ID)) return;
		if (Number(entry.To) !== Number(window.Player?.MemberNumber)) return;

		const packet = outgoingRedPackets.get(entry.ID);
		if (!packet) return;

		const share = assignRedPacketShare(packet, member);
		if (!share) {
			sendRedPacketReject(member, entry.ID, "finished");
			return;
		}
		sendRedPacketResult(member, entry.ID, share.index, packet.count, share.amount);

		setTimeout(() => {
			if (outgoingRedPackets.get(entry.ID) === packet) {
				sendRedPacketResult(member, entry.ID, share.index, packet.count, share.amount);
			}
		}, 300);
	}

	function settleRedPacketClaim(packet, index, count, amount) {
		const settledKey = `${packet.id}:${index}`;
		if (!packet.settled) packet.settled = new Map();
		if (packet.settled.has(settledKey)) {
			clearRedPacketTimer(packet);
			packet.claimed = true;
			packet.rejected = false;
			packet.claiming = false;
			if (packet.button) {
				packet.button.disabled = true;
				packet.button.textContent = `已领取 $${packet.settled.get(settledKey)}`;
			}
			if (packet.note) {
				packet.note.hidden = false;
				packet.note.textContent = `获得 $${packet.settled.get(settledKey)}`;
			}
			return;
		}

		packet.settled.set(settledKey, amount);
		packet.claimed = true;
		packet.rejected = false;
		packet.claiming = false;
		clearRedPacketTimer(packet);

		changeMoney(amount);
		if (packet.button) {
			packet.button.disabled = true;
			packet.button.textContent = `已领取 $${amount}`;
		}
		if (packet.note) {
			packet.note.hidden = false;
			packet.note.textContent = `获得 $${amount}`;
		}

		const claimant = getNickname(window.Player);
		const remaining = count - index;
		try {
			ServerSend("ChatRoomChat", {
				Type: "Action",
				Content: ACTION_PLACEHOLDER,
				Dictionary: [{
					Tag: ACTION_PLACEHOLDER,
					Text: `${claimant} 领取了 ${packet.senderName} 的红包，获得了$${amount}，红包剩余${remaining}/${count}个。`,
				}],
			});
		} catch (error) {
			console.warn("[FairyPost] red packet action failed", error);
		}
	}

	function handleRedPacketResult(data, sender) {
		if (!sender || !window.ChatRoomData) return;
		const member = Number(sender.MemberNumber) || 0;

		const entry = Array.isArray(data.Dictionary)
			? data.Dictionary.find((item) => item && item.Tag === RED_PACKET_RESULT_CONTENT)
			: null;
		if (!entry || entry.V !== PROTO || !isTransferId(entry.ID)) return;
		if (Number(entry.To) !== Number(window.Player?.MemberNumber)) return;

		const packet = incomingRedPackets.get(entry.ID);
		if (!packet || packet.senderMemberNumber !== member) return;

		const index = Number(entry.I);
		const count = Number(entry.N);
		const amount = Number(entry.A);
		if (!Number.isInteger(index) || !Number.isInteger(count) || !Number.isInteger(amount)) return;
		if (index < 1 || index > count || count !== packet.count || amount < 1) return;

		if (!claimedRedPacketIds.has(entry.ID)) return;
		claimedRedPacketIds.delete(entry.ID);
		settleRedPacketClaim(packet, index, count, amount);
	}

	function handleRedPacketReject(data, sender) {
		if (!sender) return;
		const member = Number(sender.MemberNumber) || 0;

		const entry = Array.isArray(data.Dictionary)
			? data.Dictionary.find((item) => item && item.Tag === RED_PACKET_REJECT_CONTENT)
			: null;
		if (!entry || entry.V !== PROTO || !isTransferId(entry.ID)) return;
		if (Number(entry.To) !== Number(window.Player?.MemberNumber)) return;

		const packet = incomingRedPackets.get(entry.ID);
		if (!packet || packet.senderMemberNumber !== member || packet.claimed || packet.rejected) return;

		claimedRedPacketIds.delete(entry.ID);
		packet.rejected = true;
		packet.claiming = false;
		clearRedPacketTimer(packet);
		if (packet.button) {
			packet.button.disabled = true;
			packet.button.textContent = entry.R === "duplicate" ? "不能重复领取" : "已抢完";
		}
		if (packet.note) {
			packet.note.hidden = false;
			packet.note.textContent = entry.R === "duplicate" ? "不能重复领取" : "红包已经抢完";
		}
	}

	function cleanupRedPackets() {
		for (const entry of incomingRedPackets.values()) {
			clearRedPacketTimer(entry);
		}
		incomingRedPackets.clear();
		outgoingRedPackets.clear();
		claimedRedPacketIds.clear();
	}

	return {
		routes: [
			[RED_PACKET_CONTENT, handleRedPacketEnvelope],
			[RED_PACKET_CLAIM_CONTENT, handleRedPacketClaim],
			[RED_PACKET_RESULT_CONTENT, handleRedPacketResult],
			[RED_PACKET_REJECT_CONTENT, handleRedPacketReject],
		],
		panel: {
			isOpen: () => Boolean(panel && !panel.hidden),
			close: closeRedPacketPanel,
			position: positionRedPacketPanel,
			tick: updateRedPacketPanel,
			isTarget: (target) => Boolean(
				panel?.contains(target) || ctx.ui.getLauncher("redpacket")?.contains(target)
			),
		},
		open: openRedPacketPanel,
		close: closeRedPacketPanel,
		toggle: toggleRedPacketPanel,
		isOpen: () => Boolean(panel && !panel.hidden),
		updatePanel: updateRedPacketPanel,
		cleanup() {
			closeRedPacketPanel();
			cleanupRedPacketPanel();
			cleanupRedPackets();
		},
	};
}
