// Thin, module-scoped wrapper around a single RTCPeerConnection - mirrors
// lib/socket.ts's module-scoped socket singleton. useCall.ts owns the
// lifecycle (one call at a time), so a singleton keeps call sites simple
// rather than threading a connection instance through every function.

let pc: RTCPeerConnection | null = null;
let localStream: MediaStream | null = null;

function iceServers(): RTCIceServer[] {
  const servers: RTCIceServer[] = [
    {
      urls:
        (import.meta.env.VITE_STUN_SERVER as string | undefined) ?? "stun:stun.l.google.com:19302",
    },
  ];
  const turnUrl = import.meta.env.VITE_TURN_SERVER as string | undefined;
  if (turnUrl) {
    servers.push({
      urls: turnUrl,
      username: import.meta.env.VITE_TURN_USERNAME as string | undefined,
      credential: import.meta.env.VITE_TURN_CREDENTIAL as string | undefined,
    });
  }
  return servers;
}

export function createPeerConnection(config?: RTCConfiguration): RTCPeerConnection {
  pc = new RTCPeerConnection({ iceServers: iceServers(), ...config });
  return pc;
}

function requirePc(): RTCPeerConnection {
  if (!pc)
    throw new Error("Peer connection has not been created - call createPeerConnection() first");
  return pc;
}

export async function createOffer(): Promise<RTCSessionDescriptionInit> {
  const connection = requirePc();
  const offer = await connection.createOffer();
  await connection.setLocalDescription(offer);
  return offer;
}

export async function createAnswer(
  offer: RTCSessionDescriptionInit,
): Promise<RTCSessionDescriptionInit> {
  const connection = requirePc();
  await connection.setRemoteDescription(new RTCSessionDescription(offer));
  const answer = await connection.createAnswer();
  await connection.setLocalDescription(answer);
  return answer;
}

// Not in the original function list, but required to complete the
// handshake: the offering side has to apply the answer it gets back before
// ICE candidates can connect anything.
export async function applyAnswer(answer: RTCSessionDescriptionInit): Promise<void> {
  await requirePc().setRemoteDescription(new RTCSessionDescription(answer));
}

export async function addIceCandidate(candidate: RTCIceCandidateInit): Promise<void> {
  await requirePc().addIceCandidate(new RTCIceCandidate(candidate));
}

export async function getUserMedia(video: boolean, audio: boolean): Promise<MediaStream> {
  localStream = await navigator.mediaDevices.getUserMedia({ video, audio });
  const connection = requirePc();
  for (const track of localStream.getTracks()) connection.addTrack(track, localStream);
  return localStream;
}

export async function getDisplayMedia(): Promise<MediaStream> {
  return navigator.mediaDevices.getDisplayMedia({ video: true });
}

export function onTrack(callback: (stream: MediaStream) => void): void {
  requirePc().ontrack = (event) => {
    if (event.streams[0]) callback(event.streams[0]);
  };
}

export function onIceCandidate(callback: (candidate: RTCIceCandidate) => void): void {
  requirePc().onicecandidate = (event) => {
    if (event.candidate) callback(event.candidate);
  };
}

export function getLocalStream(): MediaStream | null {
  return localStream;
}

// Used by startScreenShare/stopScreenShare in useCall.ts to swap the
// outgoing video track without renegotiating the whole connection.
export function replaceVideoTrack(newTrack: MediaStreamTrack): void {
  const sender = requirePc()
    .getSenders()
    .find((s) => s.track?.kind === "video");
  sender?.replaceTrack(newTrack);
}

export function closePeerConnection(): void {
  localStream?.getTracks().forEach((track) => track.stop());
  localStream = null;
  pc?.close();
  pc = null;
}
