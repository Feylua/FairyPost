import {
	MAX_CHUNKS,
	MAX_VOICE_B64_CHARS,
	MAX_VOICE_BYTES,
	VOICE_AUDIO_ID,
	VOICE_CLEAR_ID,
	VOICE_PANEL_ID,
	VOICE_RECORD_ID,
	VOICE_SEND_ID,
	VOICE_STATUS_ID,
	VOICE_TIME_ID,
} from "../constants.js";
import { arrayBufferToBase64, getNickname, uiPx } from "../core/utils.js";
import { makeTransferId, sendChunkedTransfer, splitBase64 } from "../protocol.js";
import { rememberOutgoing } from "./transfer.js";

export function createVoiceFeature(ctx) {
	let panelRoot = null;
	let voiceClip = null;
	let voiceRecording = null;
	let voiceTimer = null;

	function createVoicePanel() {
		if (panelRoot) return;
		ctx.ui.injectStyle();

		const panel = document.createElement("div");
		panel.id = VOICE_PANEL_ID;
		panel.hidden = true;
		panel.innerHTML = `
	<div class="fairy-post-voice-header">
	<span>语音</span>
	<button type="button" class="fairy-post-voice-close" data-voice-action="close" title="关闭语音面板">×</button>
	</div>
	<div class="fairy-post-voice-preview">
	<div id="${VOICE_TIME_ID}">未录制语音</div>
	<audio id="${VOICE_AUDIO_ID}" controls preload="metadata" hidden></audio>
	</div>
	<div class="fairy-post-voice-actions">
	<button type="button" id="${VOICE_RECORD_ID}" data-voice-action="record">开始录音</button>
	<button type="button" id="${VOICE_CLEAR_ID}" data-voice-action="clear">清除</button>
	<button type="button" id="${VOICE_SEND_ID}" data-voice-action="send" disabled>发送</button>
	</div>
	<div id="${VOICE_STATUS_ID}" class="fairy-post-voice-status" hidden></div>`;

		document.body.appendChild(panel);
		panelRoot = panel;

		panel.addEventListener("click", (event) => {
			const target = event.target instanceof Element ? event.target : null;
			const button = target?.closest("[data-voice-action]");
			if (!button) return;

			const action = button.dataset.voiceAction;
			if (action === "close") {
				closeVoicePanel();
			} else if (action === "record") {
				if (voiceRecording) stopVoiceRecording(false);
				else void startVoiceRecording();
			} else if (action === "clear") {
				clearVoiceClip();
			} else if (action === "send") {
				void sendVoice();
			}
		});

		updateVoicePanelState();
	}

	function setVoiceStatus(text) {
		if (!panelRoot) return;
		const status = panelRoot.querySelector(`#${VOICE_STATUS_ID}`);
		if (!status) return;
		status.textContent = String(text || "");
		status.hidden = !text;
		if (panelRoot && !panelRoot.hidden) positionVoicePanel();
	}

	function updateVoicePanelState() {
		if (!panelRoot) return;

		const time = panelRoot.querySelector(`#${VOICE_TIME_ID}`);
		const audio = panelRoot.querySelector(`#${VOICE_AUDIO_ID}`);
		const record = panelRoot.querySelector(`#${VOICE_RECORD_ID}`);
		const clear = panelRoot.querySelector(`#${VOICE_CLEAR_ID}`);
		const send = panelRoot.querySelector(`#${VOICE_SEND_ID}`);

		const recording = voiceRecording;
		const clip = voiceClip;

		if (time) {
			if (recording) {
				const elapsed = (performance.now() - recording.startedAt) / 1000;
				time.textContent = `录音中（${elapsed.toFixed(2)}秒）`;
			} else if (clip) {
				time.textContent = `音频时间（${clip.duration.toFixed(2)}秒）`;
			} else {
				time.textContent = "未录制语音";
			}
		}

		if (audio) {
			if (clip) {
				if (audio.dataset.url !== clip.url) {
					audio.src = clip.url;
					audio.dataset.url = clip.url;
				}
				audio.hidden = false;
			} else {
				audio.pause();
				audio.removeAttribute("src");
				audio.removeAttribute("data-url");
				audio.load();
				audio.hidden = true;
			}
		}

		if (record) {
			record.textContent = recording ? "停止录音" : "开始录音";
			record.classList.toggle("recording", Boolean(recording));
			record.disabled = ctx.busy.isSending();
		}
		if (clear) clear.disabled = ctx.busy.isSending() || (!recording && !clip);
		if (send) send.disabled = ctx.busy.isSending() || Boolean(recording) || !clip;
	}

	function positionVoicePanel() {
		const anchor = ctx.ui.getPanelAnchor("voice");
		if (!panelRoot || panelRoot.hidden || !anchor) return;

		const rect = anchor.getBoundingClientRect();
		const width = panelRoot.offsetWidth || uiPx(420);
		const height = panelRoot.offsetHeight || uiPx(190);
		const edge = uiPx(8);

		let left = rect.left;
		left = Math.max(edge, Math.min(left, window.innerWidth - width - edge));

		let bottom = window.innerHeight - rect.top + edge;
		const maxBottom = window.innerHeight - height - edge;
		if (Number.isFinite(maxBottom)) bottom = Math.min(bottom, maxBottom);
		bottom = Math.max(edge, bottom);

		panelRoot.style.left = `${Math.round(left)}px`;
		panelRoot.style.top = "auto";
		panelRoot.style.bottom = `${Math.round(bottom)}px`;
	}

	function openVoicePanel() {
		ctx.panels.closeAll("voice");
		if (!panelRoot) createVoicePanel();
		if (!panelRoot) return;

		ctx.ui.closeMenus();
		panelRoot.hidden = false;
		panelRoot.style.visibility = "hidden";
		ctx.ui.getLauncher("voice")?.setAttribute("aria-expanded", "true");
		updateVoicePanelState();

		requestAnimationFrame(() => {
			if (!panelRoot || panelRoot.hidden) return;
			positionVoicePanel();
			panelRoot.style.visibility = "";
		});
	}

	function closeVoicePanel() {
		if (!panelRoot) return;
		if (voiceRecording) stopVoiceRecording(false);
		panelRoot.hidden = true;
		panelRoot.style.visibility = "";
		ctx.ui.getLauncher("voice")?.setAttribute("aria-expanded", "false");
	}

	function toggleVoicePanel() {
		if (panelRoot && !panelRoot.hidden) {
			closeVoicePanel();
		} else {
			openVoicePanel();
		}
	}

	function clearVoiceClip() {
		if (voiceRecording) stopVoiceRecording(true);
		if (voiceClip?.url) URL.revokeObjectURL(voiceClip.url);
		voiceClip = null;
		setVoiceStatus("");
		updateVoicePanelState();
	}

	function pickVoiceMime() {
		if (typeof MediaRecorder === "undefined") return "";
		const candidates = [
			"audio/webm;codecs=opus",
			"audio/ogg;codecs=opus",
			"audio/webm",
			"audio/mp4",
		];
		return candidates.find((type) => {
			try {
				return MediaRecorder.isTypeSupported(type);
			} catch {
				return false;
			}
		}) || "";
	}

	async function startVoiceRecording() {
		if (voiceRecording || ctx.busy.isSending()) return;
		if (!navigator.mediaDevices || typeof navigator.mediaDevices.getUserMedia !== "function"
			|| typeof MediaRecorder === "undefined") {
			setVoiceStatus("当前浏览器不支持录音");
			return;
		}

		clearVoiceClip();

		let stream;
		try {
			stream = await navigator.mediaDevices.getUserMedia({ audio: true });
		} catch (error) {
			console.warn("[FairyPost] microphone failed", error);
			setVoiceStatus("无法访问麦克风，请允许录音权限");
			return;
		}

		let recorder;
		try {
			const mime = pickVoiceMime();
			recorder = mime
				? new MediaRecorder(stream, { mimeType: mime })
				: new MediaRecorder(stream);
		} catch (error) {
			console.warn("[FairyPost] recorder failed", error);
			stream.getTracks().forEach((track) => track.stop());
			setVoiceStatus("无法启动录音");
			return;
		}

		const recording = {
			recorder,
			stream,
			chunks: [],
			startedAt: performance.now(),
			mime: recorder.mimeType || "audio/webm",
			cancelled: false,
		};
		voiceRecording = recording;

		recorder.addEventListener("dataavailable", (event) => {
			if (event.data && event.data.size > 0) recording.chunks.push(event.data);
		});
		recorder.addEventListener("stop", () => finishVoiceRecording(recording), { once: true });
		recorder.addEventListener("error", () => {
			setVoiceStatus("录音失败");
			stopVoiceRecording(true);
		}, { once: true });

		try {
			recorder.start(250);
		} catch (error) {
			console.warn("[FairyPost] recorder start failed", error);
			stream.getTracks().forEach((track) => track.stop());
			voiceRecording = null;
			setVoiceStatus("无法启动录音");
			updateVoicePanelState();
			return;
		}

		voiceTimer = setInterval(() => updateVoicePanelState(), 100);
		setVoiceStatus("");
		updateVoicePanelState();
	}

	function stopVoiceRecording(cancel) {
		const recording = voiceRecording;
		if (!recording) return;
		recording.cancelled = Boolean(cancel);
		try {
			if (recording.recorder.state !== "inactive") recording.recorder.stop();
			else finishVoiceRecording(recording);
		} catch {
			finishVoiceRecording(recording);
		}
	}

	function finishVoiceRecording(recording) {
		if (!recording || voiceRecording !== recording) return;

		voiceRecording = null;
		if (voiceTimer) {
			clearInterval(voiceTimer);
			voiceTimer = null;
		}
		try {
			recording.stream.getTracks().forEach((track) => track.stop());
		} catch {

		}

		if (recording.cancelled) {
			updateVoicePanelState();
			return;
		}

		const duration = (performance.now() - recording.startedAt) / 1000;
		const blob = new Blob(recording.chunks, { type: recording.mime || "audio/webm" });
		if (!blob.size) {
			setVoiceStatus("没有录到音频");
			updateVoicePanelState();
			return;
		}
		if (blob.size > MAX_VOICE_BYTES) {
			setVoiceStatus("语音太大，请录制更短的语音");
			updateVoicePanelState();
			return;
		}

		if (voiceClip?.url) URL.revokeObjectURL(voiceClip.url);
		voiceClip = {
			blob,
			url: URL.createObjectURL(blob),
			duration: Math.max(0.01, duration),
			mime: blob.type || recording.mime || "audio/webm",
			size: blob.size,
		};
		setVoiceStatus("");
		updateVoicePanelState();
	}

	async function sendVoice() {
		const clip = voiceClip;
		if (!clip || voiceRecording || ctx.busy.isSending()) return;
		if (!window.ChatRoomData || typeof ServerSend !== "function") {
			setVoiceStatus("当前不在聊天室");
			return;
		}
		if (clip.size > MAX_VOICE_BYTES) {
			setVoiceStatus("语音太大，无法发送");
			return;
		}

		ctx.busy.setSending(true);
		updateVoicePanelState();
		setVoiceStatus("正在发送...");

		try {
			const buffer = await clip.blob.arrayBuffer();
			if (!buffer || buffer.byteLength <= 0 || buffer.byteLength > MAX_VOICE_BYTES) {
				setVoiceStatus("语音大小无效");
				return;
			}

			const base64 = arrayBufferToBase64(buffer);
			if (base64.length > MAX_VOICE_B64_CHARS) {
				setVoiceStatus("语音太大，无法发送");
				return;
			}

			const chunks = splitBase64(base64);
			if (chunks.length > MAX_CHUNKS) {
				setVoiceStatus("语音太大，无法发送");
				return;
			}

			const record = {
				id: makeTransferId(),
				kind: "voice",
				chunks,
				total: base64.length,
				count: chunks.length,
				mime: clip.mime,
				size: buffer.byteLength,
				duration: clip.duration,
				createdAt: Date.now(),
				lastResendAt: 0,
			};
			rememberOutgoing(record);

			const nickname = getNickname(Player);
			await sendChunkedTransfer(record, `${nickname}发送了一条语音`);
			clearVoiceClip();
			closeVoicePanel();
		} catch (error) {
			console.error("[FairyPost] voice send failed", error);
			setVoiceStatus("语音发送失败");
		} finally {
			ctx.busy.setSending(false);
			updateVoicePanelState();
			ctx.ui.refreshSendingState();
		}
	}

	function cleanupVoicePanel() {
		if (voiceTimer) {
			clearInterval(voiceTimer);
			voiceTimer = null;
		}
		const recording = voiceRecording;
		if (recording) {
			recording.cancelled = true;
			try {
				if (recording.recorder.state !== "inactive") recording.recorder.stop();
			} catch {

			}
			try {
				recording.stream.getTracks().forEach((track) => track.stop());
			} catch {

			}
			voiceRecording = null;
		}
		if (voiceClip?.url) URL.revokeObjectURL(voiceClip.url);
		voiceClip = null;
		panelRoot?.remove();
		panelRoot = null;
	}

	return {
		panel: {
			isOpen: () => Boolean(panelRoot && !panelRoot.hidden),
			close: closeVoicePanel,
			position: positionVoicePanel,
			isTarget: (target) => Boolean(
				panelRoot?.contains(target) || ctx.ui.getLauncher("voice")?.contains(target)
			),
		},
		open: openVoicePanel,
		close: closeVoicePanel,
		toggle: toggleVoicePanel,
		isOpen: () => Boolean(panelRoot && !panelRoot.hidden),
		cleanup() {
			closeVoicePanel();
			cleanupVoicePanel();
		},
	};
}
