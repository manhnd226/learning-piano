// Mono PCM16, one packet per 64 ms at 16 kHz.
class TutorMic extends AudioWorkletProcessor {
	samples = new Int16Array(1024);
	index = 0;
	process(inputs) {
		const channel = inputs[0]?.[0];
		if (channel)
			for (const sample of channel) {
				this.samples[this.index++] = Math.round(
					Math.min(1, Math.max(-1, sample)) * 32767,
				);
				if (this.index === this.samples.length) {
					this.port.postMessage(this.samples.buffer);
					this.index = 0;
				}
			}
		return true;
	}
}
registerProcessor("tutor-mic", TutorMic);
