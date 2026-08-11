import { Device, type Call } from "@twilio/voice-sdk";

let device: Device | null = null;
let activeCall: Call | null = null;

export function initDevice(accessToken: string): Device {
  if (device) {
    device.updateToken(accessToken);
    return device;
  }
  device = new Device(accessToken, { allowIncomingWhileBusy: false });
  device.register();
  return device;
}

export function makeCall(to: string): Promise<Call> {
  if (!device) throw new Error("Twilio Device has not been initialized - call initDevice() first");
  return device.connect({ params: { To: to } }).then((call) => {
    activeCall = call;
    call.on("disconnect", () => {
      if (activeCall === call) activeCall = null;
    });
    return call;
  });
}

export function acceptCall(connection: Call): void {
  connection.accept();
  activeCall = connection;
  connection.on("disconnect", () => {
    if (activeCall === connection) activeCall = null;
  });
}

export function rejectCall(connection: Call): void {
  connection.reject();
}

export function hangup(): void {
  activeCall?.disconnect();
  activeCall = null;
}

export function onIncoming(callback: (call: Call) => void): () => void {
  if (!device) throw new Error("Twilio Device has not been initialized - call initDevice() first");
  const handler = (call: Call) => callback(call);
  device.on("incoming", handler);
  return () => device?.off("incoming", handler);
}

export type CallStatus = "connecting" | "ringing" | "open" | "closed" | "reconnecting";

export function onStatusChange(callback: (status: CallStatus) => void): () => void {
  if (!activeCall) return () => {};
  const call = activeCall;
  const events: CallStatus[] = ["ringing", "reconnecting"];
  const handlers: Array<[string, () => void]> = [
    ["accept", () => callback("open")],
    ["disconnect", () => callback("closed")],
    ["cancel", () => callback("closed")],
    ["reject", () => callback("closed")],
    ["reconnecting", () => callback("reconnecting")],
    ["reconnected", () => callback("open")],
  ];
  for (const [event, handler] of handlers) call.on(event, handler);
  // "ringing" is a Call event too, but only fires for outbound calls.
  void events;
  return () => {
    for (const [event, handler] of handlers) call.off(event, handler);
  };
}

// The Voice access token is valid for 1 hour (see backend's
// generateAccessToken); the Device SDK emits tokenWillExpire ~10s before
// that so the frontend can fetch a fresh one without dropping the
// connection - see useCall's refreshToken wiring.
export function refreshToken(newAccessToken: string): void {
  device?.updateToken(newAccessToken);
}

export function onTokenWillExpire(callback: () => void): () => void {
  if (!device) return () => {};
  device.on("tokenWillExpire", callback);
  return () => device?.off("tokenWillExpire", callback);
}

export function getActiveCall(): Call | null {
  return activeCall;
}

export function destroyDevice(): void {
  device?.destroy();
  device = null;
  activeCall = null;
}
