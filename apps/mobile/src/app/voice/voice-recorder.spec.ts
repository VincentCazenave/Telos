import { LIMITS } from '@telos/shared';
import { VoiceRecorder } from './voice-recorder';

class FakeRecorder {
  static isTypeSupported = (t: string) => t === 'audio/webm';
  state: 'inactive' | 'recording' = 'inactive';
  mimeType = 'audio/webm';
  ondataavailable: ((e: { data: Blob }) => void) | null = null;
  onstop: (() => void) | null = null;
  start(): void {
    this.state = 'recording';
  }
  stop(): void {
    this.state = 'inactive';
    this.ondataavailable?.({ data: new Blob(['x'.repeat(2000)]) });
    this.onstop?.();
  }
}

describe('VoiceRecorder', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    (globalThis as unknown as { MediaRecorder: unknown }).MediaRecorder = FakeRecorder;
    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      value: { getUserMedia: () => Promise.resolve({ getTracks: () => [] }) },
    });
  });

  afterEach(() => jest.useRealTimers());

  it('limite un récit à 2 minutes et prévient l’écran', async () => {
    expect(LIMITS.voiceMaxSeconds).toBe(120);
    const recorder = new VoiceRecorder();
    const onLimit = jest.fn();
    await recorder.start(onLimit);
    jest.advanceTimersByTime((LIMITS.voiceMaxSeconds - 1) * 1000);
    expect(onLimit).not.toHaveBeenCalled();
    jest.advanceTimersByTime(1000);
    expect(onLimit).toHaveBeenCalledTimes(1);
    expect(recorder.seconds()).toBe(LIMITS.voiceMaxSeconds);
    // Le minuteur est coupé : pas de second appel, et l'enregistrement reste récupérable.
    jest.advanceTimersByTime(5000);
    expect(onLimit).toHaveBeenCalledTimes(1);
    const blob = await recorder.stop();
    expect(blob.size).toBe(2000);
    expect(recorder.recording()).toBe(false);
  });
});
