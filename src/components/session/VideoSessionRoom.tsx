import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import {
  ArrowLeft,
  AlertTriangle,
  Check,
  Clock,
  Copy,
  FileText,
  ExternalLink,
  MessageSquare,
  Mic,
  MicOff,
  MonitorUp,
  PhoneOff,
  Send,
  ShieldCheck,
  Video,
  VideoOff,
  Wifi,
  WifiOff,
} from "lucide-react";
import { toast } from "sonner";
import { CompleteReviewDialog } from "@/components/exchange/CompleteReviewDialog";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import type { ExchangeRequest } from "@/lib/exchanges";
import { isDemoMode } from "@/lib/mock-data";
import { getSessionIceServers } from "@/lib/turn-credentials.functions";

interface VideoSessionRoomProps {
  request: ExchangeRequest;
  currentUserId?: string;
  onSessionCompleted?: () => void;
}

type ChatMessage = { sender: string; text: string; time: string };
type PeerStatus = "idle" | "connecting" | "connected" | "disconnected" | "failed";
type SignalPayload =
  | { type: "ping" | "bye"; senderId: string }
  | { type: "description"; sdp: RTCSessionDescriptionInit; senderId: string }
  | { type: "candidate"; candidate: RTCIceCandidateInit; senderId: string };
type OutboundSignal =
  | { type: "ping" | "bye" }
  | { type: "description"; sdp: RTCSessionDescriptionInit }
  | { type: "candidate"; candidate: RTCIceCandidateInit };
type ChatPayload = { senderId: string; senderName: string; text: string; time: string };

interface DiagnosticResult {
  title: string;
  description: string;
  action?: "open_tab" | "check_permissions" | "close_other_apps";
}

function isEmbeddedIframe() {
  try {
    return typeof window !== "undefined" && window.self !== window.top;
  } catch {
    return true;
  }
}

function diagnoseMediaError(
  error: unknown,
  device: "camera" | "microphone" | "screen",
): DiagnosticResult {
  console.warn(`[VideoSessionRoom] ${device} acquisition failed:`, error);
  const errorName =
    typeof DOMException !== "undefined" && error instanceof DOMException
      ? error.name
      : ((error as { name?: string } | null)?.name ?? "");
  const deviceLabel =
    device === "camera" ? "Camera" : device === "microphone" ? "Microphone" : "Screen";

  if (isEmbeddedIframe()) {
    return {
      title: "Preview Frame Restrictions",
      description:
        "Embedded preview frames often block camera and screen access. Open this room in a dedicated tab to use media devices.",
      action: "open_tab",
    };
  }
  if (errorName === "NotAllowedError" || errorName === "PermissionDeniedError") {
    if (device === "screen")
      return {
        title: "Screen Share Cancelled",
        description: "Screen selection was cancelled or permission was denied in your browser.",
      };
    return {
      title: `${deviceLabel} Permission Denied`,
      description:
        "Access was blocked. Use the permissions control in your browser’s address bar to allow access, then try again.",
      action: "check_permissions",
    };
  }
  if (errorName === "NotReadableError" || errorName === "TrackStartError") {
    return {
      title: `${deviceLabel} In Use`,
      description: `Another app or browser tab may already be using this ${device === "screen" ? "display" : "device"}. Close it and try again.`,
      action: "close_other_apps",
    };
  }
  if (errorName === "NotFoundError" || errorName === "DevicesNotFoundError") {
    return {
      title: device === "screen" ? "No Screen Available" : `No ${deviceLabel} Found`,
      description:
        device === "camera"
          ? "Your system did not detect a connected webcam."
          : device === "microphone"
            ? "Your system did not detect an audio input device."
            : "Your browser did not detect a screen that can be shared.",
    };
  }
  if (errorName === "SecurityError") {
    return {
      title: "Security Policy Block",
      description:
        "Media capture is blocked by the browser security policy. Open the room in a dedicated tab and check browser permissions.",
      action: "open_tab",
    };
  }
  if (errorName === "OverconstrainedError") {
    return {
      title: "Device Constraint Error",
      description: `The requested ${device} settings are not supported by your device.`,
    };
  }
  return {
    title: `Could Not Access ${deviceLabel}`,
    description:
      error instanceof Error && error.message
        ? error.message
        : "Check your browser and system permissions, then try again.",
  };
}

const BASE_ICE_SERVERS: RTCIceServer[] = [
  { urls: "stun:stun.l.google.com:19302" },
  { urls: "stun:stun1.l.google.com:19302" },
  { urls: "stun:stun.cloudflare.com:3478" },
];

const RTC_CONFIG: Omit<RTCConfiguration, "iceServers"> = {
  iceCandidatePoolSize: 10,
};

function parseSignal(payload: unknown): SignalPayload | null {
  if (!payload || typeof payload !== "object") return null;
  const signal = payload as Record<string, unknown>;
  if (typeof signal["senderId"] !== "string") return null;
  if (signal["type"] === "ping" || signal["type"] === "bye")
    return { type: signal["type"], senderId: signal["senderId"] };
  if (signal["type"] === "description" && signal["sdp"] && typeof signal["sdp"] === "object") {
    const sdp = signal["sdp"] as RTCSessionDescriptionInit;
    if (typeof sdp.sdp === "string" && (sdp.type === "offer" || sdp.type === "answer")) {
      return { type: "description", sdp, senderId: signal["senderId"] };
    }
  }
  if (
    signal["type"] === "candidate" &&
    signal["candidate"] &&
    typeof signal["candidate"] === "object"
  ) {
    return {
      type: "candidate",
      candidate: signal["candidate"] as RTCIceCandidateInit,
      senderId: signal["senderId"],
    };
  }
  return null;
}

function parseChat(payload: unknown): ChatPayload | null {
  if (!payload || typeof payload !== "object") return null;
  const chat = payload as Record<string, unknown>;
  if (
    typeof chat["senderId"] !== "string" ||
    typeof chat["senderName"] !== "string" ||
    typeof chat["text"] !== "string" ||
    typeof chat["time"] !== "string" ||
    !chat["text"].trim() ||
    chat["text"].length > 2000
  )
    return null;
  return {
    senderId: chat["senderId"],
    senderName: chat["senderName"].slice(0, 80),
    text: chat["text"],
    time: chat["time"],
  };
}

function formatElapsed(totalSeconds: number) {
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return hours > 0
    ? `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`
    : `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

function stopTracks(stream: MediaStream | null) {
  stream?.getTracks().forEach((track) => track.stop());
}

function currentTime() {
  return new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

export function VideoSessionRoom({
  request,
  currentUserId,
  onSessionCompleted,
}: VideoSessionRoomProps) {
  const isProvider = request.provider_id === currentUserId;
  const partner = isProvider ? request.requester : request.provider;
  const partnerName = partner?.full_name || "Exchange partner";
  const localName =
    (isProvider ? request.provider : request.requester)?.full_name || "Exchange partner";
  const partnerInitials = partnerName
    .split(/\s+/)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
  const skillName = request.skill?.name || "Skill session";
  const userId = currentUserId ?? "";
  const partnerId = isProvider ? request.requester_id : request.provider_id;
  const isPolite = userId.localeCompare(partnerId) > 0;
  const loadTurnIceServers = useServerFn(getSessionIceServers);
  const localVideoRef = useRef<HTMLVideoElement>(null);
  const remoteVideoRef = useRef<HTMLVideoElement>(null);
  const remoteAudioRef = useRef<HTMLAudioElement>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const screenStreamRef = useRef<MediaStream | null>(null);
  const screenTrackRef = useRef<MediaStreamTrack | null>(null);
  const remoteStreamRef = useRef<MediaStream | null>(null);
  const peerConnectionRef = useRef<RTCPeerConnection | null>(null);
  const channelRef = useRef<ReturnType<typeof supabase.channel> | null>(null);
  const videoSenderRef = useRef<RTCRtpSender | null>(null);
  const audioSenderRef = useRef<RTCRtpSender | null>(null);
  const pendingCandidatesRef = useRef<RTCIceCandidateInit[]>([]);
  const makingOfferRef = useRef(false);
  const ignoreOfferRef = useRef(false);
  const isSettingRemoteAnswerPendingRef = useRef(false);
  const heartbeatRef = useRef<number | null>(null);
  const sendSignalRef = useRef<(signal: OutboundSignal) => Promise<void>>(async () => {});
  const negotiateRef = useRef<() => void>(() => {});
  const wasConnectedRef = useRef(false);

  const [elapsed, setElapsed] = useState(0);
  const [isAudioMuted, setIsAudioMuted] = useState(false);
  const [isVideoOff, setIsVideoOff] = useState(false);
  const [isScreenSharing, setIsScreenSharing] = useState(false);
  const [hasCamera, setHasCamera] = useState(false);
  const [hasMic, setHasMic] = useState(false);
  const [peerStatus, setPeerStatus] = useState<PeerStatus>("idle");
  const [realtimeReady, setRealtimeReady] = useState(false);
  const [hasRemoteVideo, setHasRemoteVideo] = useState(false);
  const [deviceWarning, setDeviceWarning] = useState<string | null>(null);
  const [isInsecureOrigin, setIsInsecureOrigin] = useState(false);
  const [mediaMessage, setMediaMessage] = useState("Checking camera and microphone…");
  const [activeTab, setActiveTab] = useState<"notes" | "chat">("notes");
  const [notes, setNotes] = useState("");
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [message, setMessage] = useState("");
  const [isReviewOpen, setIsReviewOpen] = useState(false);
  const [copiedNotes, setCopiedNotes] = useState(false);

  useEffect(() => {
    const timer = window.setInterval(() => setElapsed((seconds) => seconds + 1), 1000);
    const hostname = window.location.hostname;
    setIsInsecureOrigin(
      !window.isSecureContext && hostname !== "localhost" && hostname !== "127.0.0.1",
    );
    if (isEmbeddedIframe()) {
      setDeviceWarning(
        "Preview Frame Restrictions: Embedded preview frames often block camera and screen access. Open this room in a dedicated tab to use media devices.",
      );
    }
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!isReviewOpen) return;
    void sendSignalRef.current({ type: "bye" }).catch(() => {});
    if (heartbeatRef.current !== null) window.clearInterval(heartbeatRef.current);
    heartbeatRef.current = null;
    stopTracks(screenStreamRef.current);
    stopTracks(localStreamRef.current);
    screenStreamRef.current = null;
    localStreamRef.current = null;
    peerConnectionRef.current?.close();
    peerConnectionRef.current = null;
    if (channelRef.current) void supabase.removeChannel(channelRef.current);
    channelRef.current = null;
    setIsScreenSharing(false);
  }, [isReviewOpen]);

  useEffect(() => {
    let mounted = true;
    let subscribed = false;
    let turnConfigured = false;
    let lastIceRestartAt = 0;
    let signalQueue = Promise.resolve();
    const localVideoElement = localVideoRef.current;
    const remoteVideoElement = remoteVideoRef.current;
    const remoteAudioElement = remoteAudioRef.current;

    if (!userId || !partnerId) {
      setPeerStatus("failed");
      setMediaMessage("Could not identify both exchange participants.");
      return;
    }

    const channel = supabase.channel(`webrtc-session-${request.id}`, {
      config: { broadcast: { self: false } },
    });
    channelRef.current = channel;

    async function broadcastSignal(signal: OutboundSignal) {
      if (!mounted) return;
      const result = await channel.send({
        type: "broadcast",
        event: "signal",
        payload: { ...signal, senderId: userId },
      });
      if (result !== "ok") throw new Error("Could not send session signal");
    }
    sendSignalRef.current = broadcastSignal;

    function stopHeartbeat() {
      if (heartbeatRef.current !== null) window.clearInterval(heartbeatRef.current);
      heartbeatRef.current = null;
    }

    function startHeartbeat() {
      if (!subscribed) return;
      stopHeartbeat();
      const pc = peerConnectionRef.current;
      if (pc?.connectionState !== "connected")
        void broadcastSignal({ type: "ping" }).catch(() => {});
      heartbeatRef.current = window.setInterval(() => {
        if (peerConnectionRef.current?.connectionState !== "connected") {
          void broadcastSignal({ type: "ping" }).catch(() => {});
        }
      }, 2000);
    }

    function restartIce(pc: RTCPeerConnection) {
      if (Date.now() - lastIceRestartAt < 5000) return;
      lastIceRestartAt = Date.now();
      setPeerStatus("connecting");
      startHeartbeat();
      try {
        pc.restartIce();
      } catch (error) {
        console.warn("[WebRTC] ICE restart failed:", error);
      }
    }

    async function flushCandidates(pc: RTCPeerConnection) {
      const pending = pendingCandidatesRef.current.splice(0);
      for (const candidate of pending) {
        try {
          await pc.addIceCandidate(candidate);
        } catch (error) {
          console.warn("[WebRTC] Failed to add buffered ICE candidate:", error);
        }
      }
    }

    async function negotiate() {
      const pc = peerConnectionRef.current;
      if (!pc || !subscribed || makingOfferRef.current || pc.signalingState !== "stable") return;
      makingOfferRef.current = true;
      try {
        await pc.setLocalDescription();
        if (pc.localDescription)
          await broadcastSignal({ type: "description", sdp: pc.localDescription.toJSON() });
      } catch (error) {
        console.warn("[WebRTC] Negotiation failed:", error);
        if (mounted) setPeerStatus("failed");
      } finally {
        makingOfferRef.current = false;
      }
    }
    negotiateRef.current = () => {
      void negotiate();
    };

    function queueSignal(payload: unknown) {
      const signal = parseSignal(payload);
      if (!signal || signal.senderId !== partnerId) return;
      signalQueue = signalQueue
        .then(async () => {
          const pc = peerConnectionRef.current;
          if (!pc || !mounted) return;
          if (signal.type === "ping") {
            if (!pc.remoteDescription && pc.signalingState === "stable") await negotiate();
            return;
          }
          if (signal.type === "bye") {
            pc.close();
            setPeerStatus("disconnected");
            return;
          }
          if (signal.type === "description") {
            const readyForOffer =
              !makingOfferRef.current &&
              (pc.signalingState === "stable" || isSettingRemoteAnswerPendingRef.current);
            const offerCollision = signal.sdp.type === "offer" && !readyForOffer;
            ignoreOfferRef.current = !isPolite && offerCollision;
            if (ignoreOfferRef.current) return;

            isSettingRemoteAnswerPendingRef.current = signal.sdp.type === "answer";
            await pc.setRemoteDescription(signal.sdp);
            isSettingRemoteAnswerPendingRef.current = false;
            await flushCandidates(pc);
            if (signal.sdp.type === "offer") {
              await pc.setLocalDescription();
              if (pc.localDescription)
                await broadcastSignal({ type: "description", sdp: pc.localDescription.toJSON() });
            }
            return;
          }
          if (signal.type === "candidate") {
            try {
              if (pc.remoteDescription) await pc.addIceCandidate(signal.candidate);
              else pendingCandidatesRef.current.push(signal.candidate);
            } catch (error) {
              if (!ignoreOfferRef.current)
                console.warn("[WebRTC] Ignored ICE candidate error:", error);
            }
          }
        })
        .catch((error) => {
          console.error("Session signaling failed", error);
          if (mounted) {
            setPeerStatus("failed");
            toast.error("Could not establish the video connection.");
          }
        });
    }

    channel.on("broadcast", { event: "signal" }, ({ payload }) => queueSignal(payload));
    channel.on("broadcast", { event: "chat" }, ({ payload }) => {
      const incoming = parseChat(payload);
      if (!incoming || incoming.senderId !== partnerId) return;
      setChatMessages((items) => [
        ...items,
        { sender: incoming.senderName, text: incoming.text, time: incoming.time },
      ]);
    });

    async function connect() {
      try {
        if (typeof RTCPeerConnection === "undefined")
          throw new Error("WebRTC is unavailable in this browser");
        let relayIceServers: RTCIceServer[] = [];
        if (!isDemoMode()) {
          try {
            const relay = await loadTurnIceServers({ data: { requestId: request.id } });
            relayIceServers = relay.iceServers;
            turnConfigured = relayIceServers.some((server) => {
              const urls = Array.isArray(server.urls) ? server.urls : [server.urls];
              return urls.some((url) => url.startsWith("turn:") || url.startsWith("turns:"));
            });
            if (!turnConfigured && relay.error && mounted) setDeviceWarning(relay.error);
          } catch (error) {
            console.warn("Could not load TURN relay credentials", error);
            if (mounted)
              setDeviceWarning(
                "TURN relay credentials are unavailable. Direct connections may fail on restricted networks.",
              );
          }
        }
        if (!mounted) return;
        const pc = new RTCPeerConnection({
          ...RTC_CONFIG,
          iceServers: [...BASE_ICE_SERVERS, ...relayIceServers],
        });
        peerConnectionRef.current = pc;
        pc.ontrack = (event) => {
          if (!mounted) return;
          const [stream] = event.streams;
          if (stream) remoteStreamRef.current = stream;
          else {
            remoteStreamRef.current ??= new MediaStream();
            remoteStreamRef.current.addTrack(event.track);
          }
          if (event.track.kind === "video") {
            setHasRemoteVideo(event.track.readyState === "live");
            event.track.onmute = () => setHasRemoteVideo(false);
            event.track.onunmute = () => setHasRemoteVideo(true);
            event.track.onended = () => setHasRemoteVideo(false);
            if (remoteVideoRef.current) remoteVideoRef.current.srcObject = remoteStreamRef.current;
          }
          if (event.track.kind === "audio" && remoteAudioRef.current) {
            remoteAudioRef.current.srcObject = remoteStreamRef.current;
            void remoteAudioRef.current.play().catch(() => {});
          }
        };
        pc.onicecandidate = (event) => {
          if (event.candidate)
            void broadcastSignal({ type: "candidate", candidate: event.candidate.toJSON() }).catch(
              () => {},
            );
        };
        pc.onconnectionstatechange = () => {
          if (!mounted) return;
          const state = pc.connectionState;
          if (state === "connected") {
            setPeerStatus("connected");
            stopHeartbeat();
            if (!wasConnectedRef.current) toast.success("Connected to your partner");
            wasConnectedRef.current = true;
          } else if (state === "failed") {
            setPeerStatus("failed");
            if (!turnConfigured) {
              setDeviceWarning(
                "TURN relay is unavailable. Configure TURN_KEY_ID and TURN_KEY_API_TOKEN as server secrets to support restrictive networks.",
              );
            }
            restartIce(pc);
          } else if (state === "disconnected") {
            setPeerStatus("disconnected");
            startHeartbeat();
          } else if (state === "closed") setPeerStatus("disconnected");
          else setPeerStatus("connecting");
        };
        pc.oniceconnectionstatechange = () => {
          if (pc.iceConnectionState === "failed") {
            console.warn("[WebRTC] ICE connection failed; restarting ICE.");
            if (!turnConfigured) {
              setDeviceWarning(
                "TURN relay is unavailable. Configure TURN_KEY_ID and TURN_KEY_API_TOKEN as server secrets to support restrictive networks.",
              );
            }
            restartIce(pc);
          }
        };
        pc.onnegotiationneeded = () => {
          void negotiate();
        };

        // Keep both media m-lines in the initial offer so later camera/mic activation
        // can use replaceTrack without renegotiating the peer connection.
        videoSenderRef.current = pc.addTransceiver("video", { direction: "sendrecv" }).sender;
        audioSenderRef.current = pc.addTransceiver("audio", { direction: "sendrecv" }).sender;

        let initialStream: MediaStream | null = null;
        let combinedError: unknown;
        let microphoneError: unknown;
        let cameraError: unknown;
        if (navigator.mediaDevices?.getUserMedia) {
          try {
            initialStream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
          } catch (error) {
            combinedError = error;
            const tracks: MediaStreamTrack[] = [];
            try {
              const audioOnly = await navigator.mediaDevices.getUserMedia({ audio: true });
              tracks.push(...audioOnly.getAudioTracks());
            } catch (error) {
              microphoneError = error;
            }
            try {
              const videoOnly = await navigator.mediaDevices.getUserMedia({ video: true });
              tracks.push(...videoOnly.getVideoTracks());
            } catch (error) {
              cameraError = error;
            }
            if (tracks.length) initialStream = new MediaStream(tracks);
          }
        } else {
          combinedError = new DOMException("Media devices unavailable", "SecurityError");
          microphoneError = combinedError;
          cameraError = combinedError;
        }
        if (!mounted) {
          stopTracks(initialStream);
          return;
        }
        if (initialStream) {
          localStreamRef.current = initialStream;
          const cameraTrack = initialStream.getVideoTracks()[0];
          const microphoneTrack = initialStream.getAudioTracks()[0];
          setHasCamera(Boolean(cameraTrack));
          setHasMic(Boolean(microphoneTrack));
          if (!cameraTrack && cameraError) {
            const diagnostic = diagnoseMediaError(cameraError, "camera");
            setDeviceWarning(`${diagnostic.title}: ${diagnostic.description}`);
          }
          if (!microphoneTrack && microphoneError) {
            const diagnostic = diagnoseMediaError(microphoneError, "microphone");
            setDeviceWarning((current) =>
              current
                ? `${current} ${diagnostic.title}: ${diagnostic.description}`
                : `${diagnostic.title}: ${diagnostic.description}`,
            );
          }
          if (cameraTrack) {
            await videoSenderRef.current.replaceTrack(cameraTrack);
            if (localVideoRef.current) localVideoRef.current.srcObject = initialStream;
          }
          if (microphoneTrack) await audioSenderRef.current.replaceTrack(microphoneTrack);
          setMediaMessage(
            cameraTrack && microphoneTrack
              ? "Camera and microphone are ready."
              : cameraTrack
                ? "Camera is ready. Microphone is off."
                : "Microphone is ready. Camera is off.",
          );
        } else {
          setHasCamera(false);
          setHasMic(false);
          setMediaMessage(
            "Camera and microphone are off. Turn them on below or share your screen.",
          );
          const cameraDiagnostic = diagnoseMediaError(cameraError ?? combinedError, "camera");
          const microphoneDiagnostic = diagnoseMediaError(
            microphoneError ?? combinedError,
            "microphone",
          );
          setDeviceWarning(
            `${cameraDiagnostic.title}: ${cameraDiagnostic.description} ${microphoneDiagnostic.title}: ${microphoneDiagnostic.description}`,
          );
        }
        setPeerStatus("connecting");
        channel.subscribe((status) => {
          if (!mounted) return;
          if (status === "SUBSCRIBED") {
            subscribed = true;
            setRealtimeReady(true);
            startHeartbeat();
            void negotiate();
          } else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT" || status === "CLOSED") {
            setRealtimeReady(false);
            setPeerStatus("failed");
          }
        });
      } catch (error) {
        console.error("Could not initialize WebRTC", error);
        if (mounted) {
          setPeerStatus("failed");
          setMediaMessage(
            "Live connection is unavailable. You can still use session notes and review.",
          );
        }
      }
    }

    void connect();
    return () => {
      mounted = false;
      void channel
        .send({ type: "broadcast", event: "signal", payload: { type: "bye", senderId: userId } })
        .catch(() => {});
      stopHeartbeat();
      if (screenTrackRef.current) screenTrackRef.current.onended = null;
      stopTracks(screenStreamRef.current);
      stopTracks(localStreamRef.current);
      peerConnectionRef.current?.close();
      peerConnectionRef.current = null;
      channelRef.current = null;
      void supabase.removeChannel(channel);
      if (localVideoElement) localVideoElement.srcObject = null;
      if (remoteVideoElement) remoteVideoElement.srcObject = null;
      if (remoteAudioElement) remoteAudioElement.srcObject = null;
    };
  }, [request.id, userId, partnerId, isPolite, loadTurnIceServers]);

  function reconnect() {
    const pc = peerConnectionRef.current;
    if (!pc) {
      toast.error("The session connection is not ready yet. Reload the room and try again.");
      return;
    }
    pendingCandidatesRef.current = [];
    try {
      pc.restartIce();
      setPeerStatus("connecting");
      void sendSignalRef.current({ type: "ping" }).catch(() => {});
      negotiateRef.current();
    } catch (error) {
      console.warn("[WebRTC] Manual reconnect failed:", error);
      setPeerStatus("failed");
      toast.error("Could not restart the connection. Please reload the room.");
    }
  }

  async function toggleAudio() {
    const tracks = localStreamRef.current?.getAudioTracks() ?? [];
    if (tracks.length === 0) {
      try {
        if (!navigator.mediaDevices?.getUserMedia)
          throw new DOMException("Microphone access is unavailable", "SecurityError");
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        const track = stream.getAudioTracks()[0];
        if (!track) throw new DOMException("No microphone was selected", "NotFoundError");
        const localStream = localStreamRef.current ?? new MediaStream();
        localStream.addTrack(track);
        localStreamRef.current = localStream;
        let sender = audioSenderRef.current;
        if (!sender && peerConnectionRef.current) {
          sender = peerConnectionRef.current.addTransceiver("audio", {
            direction: "sendrecv",
          }).sender;
          audioSenderRef.current = sender;
        }
        await sender?.replaceTrack(track);
        setHasMic(true);
        setIsAudioMuted(false);
        setMediaMessage("Microphone is ready.");
        setDeviceWarning(null);
      } catch (error) {
        const diagnostic = diagnoseMediaError(error, "microphone");
        setDeviceWarning(`${diagnostic.title}: ${diagnostic.description}`);
        toast.error(diagnostic.title, { description: diagnostic.description });
      }
      return;
    }
    const nextMuted = !isAudioMuted;
    tracks.forEach((track) => {
      track.enabled = !nextMuted;
    });
    setIsAudioMuted(nextMuted);
  }

  async function toggleVideo() {
    const tracks = localStreamRef.current?.getVideoTracks() ?? [];
    if (tracks.length === 0) {
      try {
        if (!navigator.mediaDevices?.getUserMedia)
          throw new DOMException("Camera access is unavailable", "SecurityError");
        const stream = await navigator.mediaDevices.getUserMedia({ video: true });
        const track = stream.getVideoTracks()[0];
        if (!track) throw new DOMException("No camera was selected", "NotFoundError");
        const localStream = localStreamRef.current ?? new MediaStream();
        localStream.addTrack(track);
        localStreamRef.current = localStream;
        let sender = videoSenderRef.current;
        if (!sender && peerConnectionRef.current) {
          sender = peerConnectionRef.current.addTransceiver("video", {
            direction: "sendrecv",
          }).sender;
          videoSenderRef.current = sender;
        }
        await sender?.replaceTrack(track);
        if (localVideoRef.current) localVideoRef.current.srcObject = localStream;
        setHasCamera(true);
        setIsVideoOff(false);
        setMediaMessage("Camera is ready.");
        setDeviceWarning(null);
      } catch (error) {
        const diagnostic = diagnoseMediaError(error, "camera");
        setDeviceWarning(`${diagnostic.title}: ${diagnostic.description}`);
        toast.error(diagnostic.title, { description: diagnostic.description });
      }
      return;
    }
    const nextVideoOff = !isVideoOff;
    tracks.forEach((track) => {
      track.enabled = !nextVideoOff;
    });
    setIsVideoOff(nextVideoOff);
  }

  async function toggleScreenShare() {
    if (isScreenSharing) {
      if (screenTrackRef.current) screenTrackRef.current.onended = null;
      stopTracks(screenStreamRef.current);
      screenTrackRef.current = null;
      screenStreamRef.current = null;
      await videoSenderRef.current?.replaceTrack(
        localStreamRef.current?.getVideoTracks()[0] ?? null,
      );
      if (localVideoRef.current) localVideoRef.current.srcObject = localStreamRef.current;
      setIsScreenSharing(false);
      return;
    }

    try {
      if (typeof navigator === "undefined" || !navigator.mediaDevices?.getDisplayMedia)
        throw new DOMException("Display media unavailable", "SecurityError");
      const stream = await navigator.mediaDevices.getDisplayMedia({ video: true });
      const track = stream.getVideoTracks()[0];
      if (!track) {
        stopTracks(stream);
        throw new DOMException("No screen was selected", "NotFoundError");
      }

      screenStreamRef.current = stream;
      screenTrackRef.current = track;
      let sender = videoSenderRef.current;
      if (!sender && peerConnectionRef.current) {
        sender = peerConnectionRef.current.addTransceiver("video", {
          direction: "sendrecv",
        }).sender;
        videoSenderRef.current = sender;
      }
      await sender?.replaceTrack(track);
      if (localVideoRef.current) localVideoRef.current.srcObject = stream;
      setIsScreenSharing(true);
      setDeviceWarning(null);
      track.onended = () => {
        screenStreamRef.current = null;
        screenTrackRef.current = null;
        void videoSenderRef.current?.replaceTrack(
          localStreamRef.current?.getVideoTracks()[0] ?? null,
        );
        if (localVideoRef.current) localVideoRef.current.srcObject = localStreamRef.current;
        setIsScreenSharing(false);
      };
    } catch (error) {
      const diagnostic = diagnoseMediaError(error, "screen");
      if (diagnostic.title === "Screen Share Cancelled") return;
      setDeviceWarning(`${diagnostic.title}: ${diagnostic.description}`);
      toast.info(diagnostic.title, { description: diagnostic.description });
    }
  }

  async function sendMessage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmedMessage = message.trim();
    if (!trimmedMessage) return;
    if (!realtimeReady || !userId) {
      toast.info("Chat will be available when session signaling connects.");
      return;
    }
    const time = currentTime();
    const payload: ChatPayload = {
      senderId: userId,
      senderName: localName,
      text: trimmedMessage.slice(0, 2000),
      time,
    };
    try {
      const result = await channelRef.current?.send({ type: "broadcast", event: "chat", payload });
      if (result !== "ok") throw new Error("Chat channel unavailable");
      setChatMessages((current) => [...current, { sender: "You", text: payload.text, time }]);
      setMessage("");
    } catch {
      toast.error("Could not send your message. Please try again.");
    }
  }

  async function copyNotes() {
    if (!notes.trim()) return;
    try {
      if (!navigator.clipboard?.writeText) throw new Error("Clipboard is unavailable");
      await navigator.clipboard.writeText(notes);
      setCopiedNotes(true);
      toast.success("Session notes copied");
      window.setTimeout(() => setCopiedNotes(false), 1800);
    } catch {
      toast.error("Could not access the clipboard in this browser.");
    }
  }

  return (
    <div className="flex min-h-[calc(100dvh-11rem)] flex-col bg-background text-foreground">
      <header className="flex min-h-16 shrink-0 items-center justify-between gap-3 border-b border-border px-3 sm:px-6">
        <div className="flex min-w-0 items-center gap-2 sm:gap-3">
          <Button
            variant="ghost"
            size="icon"
            asChild
            aria-label="Back to requests"
            className="shrink-0"
          >
            <Link to="/requests">
              <ArrowLeft className="h-4 w-4" />
            </Link>
          </Button>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="truncate font-display text-base font-semibold sm:text-lg">
                {skillName}
              </h1>
              <Badge
                variant="outline"
                className="gap-1.5 border-sky-400/20 bg-sky-400/10 text-sky-200"
              >
                <span className="h-1.5 w-1.5 rounded-full bg-sky-300" /> Session room
              </Badge>
            </div>
            <p className="truncate text-xs text-muted-foreground">
              with {partnerName}
              {request.offered_skill?.name ? ` · trading ${request.offered_skill.name}` : ""}
            </p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-2 sm:gap-3">
          <div
            className="inline-flex items-center gap-1.5 rounded-md border border-border bg-card px-2.5 py-1.5 font-mono text-xs font-semibold sm:px-3 sm:text-sm"
            aria-label={`Session elapsed ${formatElapsed(elapsed)}`}
          >
            <Clock className="h-3.5 w-3.5 text-primary" />
            {formatElapsed(elapsed)}
          </div>
          <Button
            variant="destructive"
            size="sm"
            onClick={() => setIsReviewOpen(true)}
            className="gap-1.5 px-2.5 sm:px-3"
          >
            <PhoneOff className="h-4 w-4" />
            <span className="hidden sm:inline">End session & review</span>
            <span className="sm:hidden">End</span>
          </Button>
        </div>
      </header>

      <div className="flex min-h-0 flex-1 flex-col overflow-hidden lg:flex-row">
        <main className="flex min-h-0 flex-1 flex-col p-3 sm:p-5">
          {isInsecureOrigin && (
            <div
              role="alert"
              className="mb-3 flex items-start gap-2 rounded-lg border border-red-500/30 bg-red-500/10 px-3.5 py-3 text-sm text-red-200"
            >
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
              <p>
                <strong>Insecure connection detected.</strong> Browsers disable camera, microphone,
                and WebRTC on HTTP network addresses. Use <code>http://localhost:8080</code> for
                same-device testing or open the published HTTPS URL.
              </p>
            </div>
          )}
          {deviceWarning && (
            <div
              role="alert"
              className="mb-3 flex items-start justify-between gap-3 rounded-lg border border-amber-500/20 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-200"
            >
              <div className="flex items-start gap-2">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
                <div>
                  <p className="font-medium">{deviceWarning}</p>
                  {isEmbeddedIframe() && (
                    <a
                      href={typeof window !== "undefined" ? window.location.href : "#"}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-1 inline-flex items-center gap-1 font-semibold text-amber-300 underline underline-offset-2 hover:text-amber-100"
                    >
                      Open room in dedicated tab <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setDeviceWarning(null)}
                className="text-amber-400 hover:text-amber-200"
                aria-label="Dismiss warning"
              >
                ×
              </button>
            </div>
          )}
          <div className="grid min-h-[22rem] flex-1 grid-cols-1 gap-3 sm:min-h-[26rem] sm:gap-4 lg:grid-cols-2">
            <section className="relative flex min-h-44 flex-col items-center justify-center overflow-hidden rounded-xl border border-border bg-[#080a10] p-5 text-center">
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_45%,oklch(0.68_0.2_255_/_14%),transparent_66%)]"
              />
              <video
                ref={remoteVideoRef}
                autoPlay
                playsInline
                aria-label={`${partnerName}'s video`}
                className={`absolute inset-0 h-full w-full object-cover ${hasRemoteVideo ? "block" : "hidden"}`}
              />
              <div
                className={`relative flex flex-col items-center ${hasRemoteVideo ? "hidden" : ""}`}
              >
                <Avatar className="h-20 w-20 border border-sky-300/20 ring-4 ring-sky-300/5 sm:h-24 sm:w-24">
                  {partner?.avatar_url ? (
                    <AvatarImage src={partner.avatar_url} alt={partnerName} />
                  ) : null}
                  <AvatarFallback className="bg-sky-300/10 text-2xl font-semibold text-sky-200 motion-safe:animate-pulse motion-reduce:animate-none">
                    {partnerInitials}
                  </AvatarFallback>
                </Avatar>
                <h2 className="mt-4 text-base font-semibold">{partnerName}</h2>
                <p className="mt-1 max-w-xs text-xs leading-relaxed text-muted-foreground">
                  {peerStatus === "connected"
                    ? "Connected to your partner."
                    : peerStatus === "failed"
                      ? "Connection failed. Check your network and reload the room."
                      : "Connecting to your partner…"}
                </p>
                <Badge
                  variant="outline"
                  className="mt-3 gap-1.5 border-white/10 bg-white/[0.03] text-muted-foreground"
                >
                  {peerStatus === "connected" ? (
                    <Wifi className="h-3 w-3 text-emerald-400" />
                  ) : (
                    <WifiOff className="h-3 w-3" />
                  )}
                  {peerStatus === "connected"
                    ? "Partner connected"
                    : peerStatus === "failed"
                      ? "Connection unavailable"
                      : "Connecting"}
                </Badge>
                {(peerStatus === "failed" || (peerStatus !== "connected" && elapsed >= 15)) && (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={reconnect}
                    className="mt-3"
                  >
                    Reconnect
                  </Button>
                )}
              </div>
              <span className="absolute bottom-3 left-3 rounded-md bg-black/60 px-2 py-1 text-xs font-medium text-white">
                {partnerName}
              </span>
            </section>

            <section className="relative flex min-h-44 flex-col items-center justify-center overflow-hidden rounded-xl border border-border bg-[#080a10] p-4">
              <audio
                ref={remoteAudioRef}
                autoPlay
                playsInline
                className="sr-only"
                aria-label={`${partnerName}'s audio`}
              />
              <video
                ref={localVideoRef}
                autoPlay
                playsInline
                muted
                aria-label={isScreenSharing ? "Your shared screen preview" : "Your camera preview"}
                className={`absolute inset-0 h-full w-full object-cover ${isScreenSharing || (hasCamera && !isVideoOff) ? "block" : "hidden"}`}
              />
              {!isScreenSharing && (!hasCamera || isVideoOff) && (
                <div className="flex flex-col items-center text-center">
                  <Avatar className="h-20 w-20 border border-border bg-secondary text-2xl sm:h-24 sm:w-24">
                    <AvatarFallback className="bg-secondary text-foreground">You</AvatarFallback>
                  </Avatar>
                  <p className="mt-3 max-w-xs text-xs text-muted-foreground">
                    {isVideoOff ? "Your camera is off" : mediaMessage}
                  </p>
                </div>
              )}
              <div className="absolute bottom-3 left-3 flex items-center gap-2 rounded-md bg-black/65 px-2 py-1 text-xs font-medium text-white backdrop-blur">
                <span>{isScreenSharing ? "Your screen" : "You"}</span>
                {isAudioMuted && <MicOff className="h-3 w-3 text-red-300" />}
              </div>
              {(hasCamera || isScreenSharing) && (
                <Badge
                  variant="outline"
                  className="absolute right-3 top-3 border-white/10 bg-black/50 text-white/80"
                >
                  {isScreenSharing ? "Screen sharing" : "Camera preview"}
                </Badge>
              )}
            </section>
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-center gap-2 rounded-xl border border-border bg-card/80 p-2.5 backdrop-blur sm:mt-4 sm:gap-3">
            <Button
              variant={isAudioMuted ? "destructive" : "secondary"}
              size="icon"
              onClick={toggleAudio}
              aria-label={!hasMic || isAudioMuted ? "Turn microphone on" : "Mute microphone"}
              title={!hasMic || isAudioMuted ? "Turn microphone on" : "Mute microphone"}
            >
              {!hasMic || isAudioMuted ? (
                <MicOff className="h-4 w-4" />
              ) : (
                <Mic className="h-4 w-4" />
              )}
            </Button>
            <Button
              variant={isVideoOff && hasCamera ? "destructive" : "secondary"}
              size="icon"
              onClick={toggleVideo}
              aria-label={!hasCamera || isVideoOff ? "Turn camera on" : "Turn camera off"}
              title={!hasCamera || isVideoOff ? "Turn camera on" : "Turn camera off"}
            >
              {!hasCamera || isVideoOff ? (
                <VideoOff className="h-4 w-4" />
              ) : (
                <Video className="h-4 w-4" />
              )}
            </Button>
            <Button
              variant={isScreenSharing ? "default" : "secondary"}
              size="icon"
              onClick={toggleScreenShare}
              aria-label={isScreenSharing ? "Stop sharing screen" : "Share screen"}
              title={isScreenSharing ? "Stop sharing screen" : "Share screen"}
            >
              <MonitorUp className="h-4 w-4" />
            </Button>
            <span className="mx-1 h-6 w-px bg-border" />
            <Button
              variant="destructive"
              size="sm"
              onClick={() => setIsReviewOpen(true)}
              className="gap-2"
            >
              <PhoneOff className="h-4 w-4" />
              <span>End session & review</span>
            </Button>
          </div>
          <p className="mt-2 flex items-center justify-center gap-1.5 text-center text-[11px] text-muted-foreground">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
            Peer-to-peer media connection ·{" "}
            {peerStatus === "connected" ? "connected" : "waiting for partner"}
          </p>
        </main>

        <aside className="flex max-h-[34vh] min-h-56 flex-col border-t border-border bg-card lg:max-h-none lg:min-h-0 lg:w-80 lg:border-l lg:border-t-0 xl:w-96">
          <div className="flex gap-1 border-b border-border p-2">
            <Button
              type="button"
              size="sm"
              variant={activeTab === "notes" ? "secondary" : "ghost"}
              onClick={() => setActiveTab("notes")}
              aria-pressed={activeTab === "notes"}
              className="flex-1 gap-1.5 text-xs"
            >
              <FileText className="h-3.5 w-3.5" />
              Notes
            </Button>
            <Button
              type="button"
              size="sm"
              variant={activeTab === "chat" ? "secondary" : "ghost"}
              onClick={() => setActiveTab("chat")}
              aria-pressed={activeTab === "chat"}
              className="flex-1 gap-1.5 text-xs"
            >
              <MessageSquare className="h-3.5 w-3.5" />
              In-call chat
            </Button>
          </div>

          {activeTab === "notes" ? (
            <div className="flex min-h-0 flex-1 flex-col p-3 sm:p-4">
              <div className="flex items-center justify-between gap-2 pb-2">
                <div>
                  <h2 className="text-sm font-semibold">Session notes</h2>
                  <p className="text-[11px] text-muted-foreground">Private to this browser tab</p>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={copyNotes}
                  disabled={!notes.trim()}
                  className="h-7 gap-1 px-2 text-xs"
                >
                  {copiedNotes ? (
                    <Check className="h-3.5 w-3.5 text-emerald-400" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                  {copiedNotes ? "Copied" : "Copy"}
                </Button>
              </div>
              <Textarea
                aria-label="Private session notes"
                placeholder="Write down key ideas, practice steps, or questions for your partner…"
                value={notes}
                onChange={(event) => setNotes(event.target.value)}
                className="min-h-28 flex-1 resize-none font-mono text-xs leading-relaxed"
              />
              <p className="mt-2 text-[11px] text-muted-foreground">
                Notes are not shared or saved to your account.
              </p>
            </div>
          ) : (
            <div className="flex min-h-0 flex-1 flex-col">
              <div className="flex-1 space-y-3 overflow-y-auto p-3 sm:p-4" aria-live="polite">
                {chatMessages.map((chatMessage, index) => (
                  <div
                    key={`${chatMessage.time}-${index}`}
                    className={`flex flex-col ${chatMessage.sender === "You" ? "items-end" : "items-start"}`}
                  >
                    <div className="flex items-center gap-2 text-[10px] text-muted-foreground">
                      <span className="font-semibold">{chatMessage.sender}</span>
                      <span>{chatMessage.time}</span>
                    </div>
                    <p
                      className={`mt-1 max-w-[90%] rounded-lg px-3 py-2 text-xs leading-relaxed ${chatMessage.sender === "You" ? "bg-primary text-primary-foreground" : "bg-secondary text-secondary-foreground"}`}
                    >
                      {chatMessage.text}
                    </p>
                  </div>
                ))}
              </div>
              <form onSubmit={sendMessage} className="flex gap-2 border-t border-border p-3">
                <Input
                  aria-label="Message to your partner"
                  placeholder="Message your partner…"
                  value={message}
                  onChange={(event) => setMessage(event.target.value)}
                  maxLength={2000}
                  className="h-9 text-xs"
                />
                <Button
                  type="submit"
                  size="icon"
                  className="h-9 w-9 shrink-0"
                  aria-label="Send message"
                  disabled={!message.trim() || !realtimeReady}
                >
                  <Send className="h-4 w-4" />
                </Button>
              </form>
              <p className="px-3 pb-2 text-center text-[10px] text-muted-foreground">
                {realtimeReady
                  ? "Messages are shared live with your exchange partner."
                  : "Connecting to session chat…"}
              </p>
            </div>
          )}
        </aside>
      </div>

      <CompleteReviewDialog
        open={isReviewOpen}
        onOpenChange={setIsReviewOpen}
        requestId={request.id}
        revieweeName={partnerName}
        onSuccess={() => onSessionCompleted?.()}
      />
    </div>
  );
}
