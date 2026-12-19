import {
	bubble,
	isInRoom,
	selfMemberNumber,
} from "./base.js";
import {
	loadBubbleBackground,
} from "./background.js";
import {
	announceBubble,
	sendBubbleState,
} from "./protocol.js";
import {
	markAllBubbleRemoteAway,
	pruneBubbleRemoteCache,
	syncBubbleRemoteVisibility,
} from "./remote.js";
import {
	drawBubbleOnCharacterCanvas,
	drawBubbleOverhead,
	onBubbleCharacterDraw,
	rebuildAllBubbleCharacters,
	rebuildBubbleCharacter,
} from "./render.js";

export function installBubbleHooks(api) {
	const hook = (name, priority, handler) => {
		try {
			api.hookFunction(name, priority, handler);
			return true;
		} catch (error) {
			console.warn(`[FairyPost] bubble hook ${name} failed`, error);
			return false;
		}
	};

	const layerHook = hook("CharacterAppearanceBuildCanvas", 10, (args, next) => {
		const result = next(args);
		if (bubble.layerEnabled) {
			try {
				drawBubbleOnCharacterCanvas(args[0]);
			} catch (error) {
				console.warn("[FairyPost] bubble character layer draw failed", error);
			}
		}
		return result;
	});
	const cropHook = layerHook ? hook("DrawImageEx", 10, onBubbleCharacterDraw) : false;
	bubble.layerEnabled = Boolean(layerHook && cropHook);
	hook("ChatRoomCharacterViewDrawOverlay", 10, (args, next) => {
		try {
			const C = args[0];
			if (!bubble.layerEnabled || !C || bubble.layerStatus.get(C) !== true) {
				drawBubbleOverhead(args[0], args[1], args[2], args[3]);
			}
		} catch (error) {
			console.warn("[FairyPost] bubble overhead draw failed", error);
		}
		return next(args);
	});

	hook("ChatRoomSync", 5, (args, next) => {
		const result = next(args);
		Promise.resolve(result)
			.then(() => {
				syncBubbleRemoteVisibility();
				void loadBubbleBackground();
				announceBubble();
			})
			.catch(() => {});
		return result;
	});

	hook("ChatRoomSyncMemberJoin", 10, (args, next) => {
		const result = next(args);
		try {
			const C = args?.[0];
			const member = Number(C?.MemberNumber || C?.SourceMemberNumber || C) || 0;
			if (member && member !== selfMemberNumber()) {
				const entry = bubble.remoteBubbles.get(member);
				if (entry) {
					entry.awaySince = null;
					rebuildBubbleCharacter(member);
				}
				sendBubbleState(member);
			}
		} catch {

		}
		return result;
	});

	hook("ChatRoomSyncMemberLeave", 10, (args, next) => {
		try {
			const raw = args?.[0];
			const member = Number(raw?.SourceMemberNumber || raw?.MemberNumber || raw) || 0;
			if (member) {
				const entry = bubble.remoteBubbles.get(member);
				if (entry && !entry.awaySince) entry.awaySince = Date.now();
			}
		} catch {

		}
		return next(args);
	});

	hook("ChatRoomUnload", 10, (args, next) => {
		markAllBubbleRemoteAway();
		return next(args);
	});

	hook("ChatRoomLeave", 10, (args, next) => {
		markAllBubbleRemoteAway();
		return next(args);
	});

	if (!bubble.cacheTimer) {
		bubble.cacheTimer = window.setInterval(() => {
			try {
				pruneBubbleRemoteCache();
			} catch {

			}
		}, 10_000);
	}

	rebuildAllBubbleCharacters();
	void loadBubbleBackground();
	setTimeout(() => {
		if (isInRoom()) announceBubble();
	}, 1200);
}
