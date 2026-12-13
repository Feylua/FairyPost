function makeFolderIcon() {
	try {
		const canvas = document.createElement("canvas");
		canvas.width = 64;
		canvas.height = 64;
		const ctx = canvas.getContext("2d");
		if (!ctx) return "";

		ctx.clearRect(0, 0, 64, 64);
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
		ctx.fillStyle = "rgba(28, 28, 36, 0.94)";
		ctx.fill();
		ctx.strokeStyle = "#e6ecff";
		ctx.lineWidth = 3.5;
		ctx.stroke();

		ctx.beginPath();
		ctx.moveTo(6, 29);
		ctx.lineTo(58, 29);
		ctx.strokeStyle = "rgba(230, 236, 255, 0.55)";
		ctx.lineWidth = 2;
		ctx.stroke();

		ctx.beginPath();
		ctx.moveTo(32, 34);
		ctx.lineTo(32, 46);
		ctx.moveTo(26, 40);
		ctx.lineTo(38, 40);
		ctx.strokeStyle = "#5b9dff";
		ctx.lineWidth = 3;
		ctx.stroke();

		return canvas.toDataURL("image/png");
	} catch {
		return "";
	}
}

export const FOLDER_ICON = typeof document !== "undefined" ? makeFolderIcon() : "";
