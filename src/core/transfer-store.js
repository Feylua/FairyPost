export const incomingTransfers = new Map();
export const outgoingTransfers = new Map();
export const completedTransfers = new Set();

export function forgetOutgoingTransfer(transferId) {
	if (transferId) outgoingTransfers.delete(transferId);
}

export function getTransferStats() {
	return {
		incoming: incomingTransfers.size,
		outgoing: outgoingTransfers.size,
	};
}
