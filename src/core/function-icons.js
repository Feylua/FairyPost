export const FUNCTION_ICONS = Object.freeze([
	Object.freeze({ key: "emoji", label: "表情包" }),
	Object.freeze({ key: "bubble", label: "气泡" }),
	Object.freeze({ key: "doodle", label: "涂鸦板" }),
	Object.freeze({ key: "file", label: "文件传输" }),
	Object.freeze({ key: "voice", label: "语音" }),
	Object.freeze({ key: "redpacket", label: "红包" }),
	Object.freeze({ key: "scratchcard", label: "刮刮卡" }),
	Object.freeze({ key: "gift", label: "赠送礼物" }),
	Object.freeze({ key: "receivedGift", label: "接收礼物" }),
	Object.freeze({ key: "share", label: "分享链接" }),
]);

export const FUNCTION_ICON_KEYS = Object.freeze(FUNCTION_ICONS.map((item) => item.key));

export const FUNCTION_ICON_LABELS = Object.freeze(
	Object.fromEntries(FUNCTION_ICONS.map((item) => [item.key, item.label])),
);

export const DEFAULT_FUNCTION_ICON_VISIBILITY = Object.freeze(
	Object.fromEntries(FUNCTION_ICONS.map((item) => [item.key, true])),
);
