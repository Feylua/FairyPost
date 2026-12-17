function makeFolderIcon(incompatible, scale = 1) {
	try {
		const canvas = document.createElement("canvas");
		canvas.width = 64;
		canvas.height = 64;
		const ctx = canvas.getContext("2d");
		if (!ctx) return "";

		ctx.clearRect(0, 0, 64, 64);
		if (scale !== 1) {
			ctx.translate(32, 32);
			ctx.scale(scale, scale);
			ctx.translate(-32, -32);
		}
		ctx.lineJoin = "round";
		ctx.lineCap = "round";

		ctx.beginPath();
		ctx.moveTo(6, 18);
		ctx.lineTo(22, 18);
		ctx.lineTo(28, 24);
		ctx.lineTo(58, 24);
		ctx.lineTo(58, 52);
		ctx.lineTo(6, 52);
		ctx.closePath();
		const accent = incompatible ? "#ff6b6b" : "#e6ecff";
		const divider = incompatible ? "rgba(255, 107, 107, 0.55)" : "rgba(230, 236, 255, 0.55)";
		const plus = incompatible ? "#ff4d4d" : "#5b9dff";

		ctx.fillStyle = incompatible ? "rgba(64, 18, 24, 0.94)" : "rgba(28, 28, 36, 0.94)";
		ctx.fill();
		ctx.strokeStyle = accent;
		ctx.lineWidth = 3.5;
		ctx.stroke();

		ctx.beginPath();
		ctx.moveTo(6, 29);
		ctx.lineTo(58, 29);
		ctx.strokeStyle = divider;
		ctx.lineWidth = 2;
		ctx.stroke();

		ctx.beginPath();
		ctx.moveTo(32, 34);
		ctx.lineTo(32, 46);
		ctx.moveTo(26, 40);
		ctx.lineTo(38, 40);
		ctx.strokeStyle = plus;
		ctx.lineWidth = 3;
		ctx.stroke();

		return canvas.toDataURL("image/png");
	} catch {
		return "";
	}
}

export const FOLDER_ICON = typeof document !== "undefined" ? makeFolderIcon(false) : "";
export const FOLDER_ICON_INCOMPATIBLE = typeof document !== "undefined" ? makeFolderIcon(true) : "";
export const FOLDER_MENU_ICON = typeof document !== "undefined" ? makeFolderIcon(false, 0.72) : "";
