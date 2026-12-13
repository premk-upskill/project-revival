import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link } from "@tanstack/react-router";
import {
  ArrowLeft,
  Check,
  Clock,
  Copy,
  FileText,
  MessageSquare,
  Mic,
  MicOff,
  MonitorUp,
  PhoneOff,
  Send,
  ShieldCheck,
  Video,
  VideoOff,
  WifiOff,
} from "lucide-react";
import { toast } from "sonner";
import { CompleteReviewDialog } from "@/components/exchange/CompleteReviewDialog";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import type { ExchangeRequest } from "@/lib/exchanges";

interface VideoSessionRoomProps {
  request: ExchangeRequest;
  currentUserId?: string;
  onSessionCompleted?: () => void;
}

type ChatMessage = { sender: "Room" | "You"; text: string; time: string };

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

export function VideoSessionRoom({ request, currentUserId, onSessionCompleted }: VideoSessionRoomProps) {
  const isProvider = request.provider_id === currentUserId;
  const partner = isProvider ? request.requester : request.provider;
  const partnerName = partner?.full_name || "Exchange partner";
  const partnerInitials = partnerName.split(/\s+/).map((part) => part[0]).join("").slice(0, 2).toUpperCase();
  const skillName = request.skill?.name || "Skill session";
  const localVideoRef = useRef<HTMLVideoElement>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const screenStreamRef = useRef<MediaStream | null>(null);
  const screenTrackRef = useRef<MediaStreamTrack | null>(null);

  const [elapsed, setElapsed] = useState(0);
  const [isAudioMuted, setIsAudioMuted] = useState(false);
  const [isVideoOff, setIsVideoOff] = useState(false);
  const [isScreenSharing, setIsScreenSharing] = useState(false);
  const [hasMediaPermission, setHasMediaPermission] = useState(false);
  const [mediaMessage, setMediaMessage] = useState("Requesting camera and microphone access…");
  const [activeTab, setActiveTab] = useState<"notes" | "chat">("notes");
  const [notes, setNotes] = useState("");
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([
    { sender: "Room", text: "This room's chat is a local preview. Messages are not sent to your partner.", time: currentTime() },
  ]);
  const [message, setMessage] = useState("");
  const [isReviewOpen, setIsReviewOpen] = useState(false);
  const [copiedNotes, setCopiedNotes] = useState(false);

  useEffect(() => {
    const timer = window.setInterval(() => setElapsed((seconds) => seconds + 1), 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    let mounted = true;

    async function startLocalMedia() {
      try {
        if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
          setMediaMessage("Camera and microphone are unavailable in this browser context.");
          return;
        }

        const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
        if (!mounted) {
          stopTracks(stream);
          return;
        }

        localStreamRef.current = stream;
        setHasMediaPermission(true);
        setMediaMessage("Your camera and microphone are ready.");
        if (localVideoRef.current) localVideoRef.current.srcObject = stream;
      } catch {
        if (mounted) setMediaMessage("Camera or microphone access was denied or is unavailable. You can still join with notes.");
      }
    }

    void startLocalMedia();
    return () => {
      mounted = false;
      if (screenTrackRef.current) screenTrackRef.current.onended = null;
      stopTracks(screenStreamRef.current);
      stopTracks(localStreamRef.current);
      screenStreamRef.current = null;
      localStreamRef.current = null;
    };
  }, []);

  function toggleAudio() {
    const tracks = localStreamRef.current?.getAudioTracks() ?? [];
    if (tracks.length === 0) {
      toast.info("Microphone is unavailable. You can continue without audio.");
      return;
    }
    const nextMuted = !isAudioMuted;
    tracks.forEach((track) => { track.enabled = !nextMuted; });
    setIsAudioMuted(nextMuted);
  }

  function toggleVideo() {
    const tracks = localStreamRef.current?.getVideoTracks() ?? [];
    if (tracks.length === 0) {
      toast.info("Camera is unavailable. You can continue with your avatar.");
      return;
    }
    const nextVideoOff = !isVideoOff;
    tracks.forEach((track) => { track.enabled = !nextVideoOff; });
    setIsVideoOff(nextVideoOff);
  }

  async function toggleScreenShare() {
    if (isScreenSharing) {
      if (screenTrackRef.current) screenTrackRef.current.onended = null;
      stopTracks(screenStreamRef.current);
      screenTrackRef.current = null;
      screenStreamRef.current = null;
      if (localVideoRef.current) localVideoRef.current.srcObject = localStreamRef.current;
      setIsScreenSharing(false);
      return;
    }

    try {
      if (typeof navigator === "undefined" || !navigator.mediaDevices?.getDisplayMedia) {
        toast.info("Screen sharing is unavailable in this browser context.");
        return;
      }
      const stream = await navigator.mediaDevices.getDisplayMedia({ video: true });
      const track = stream.getVideoTracks()[0];
      if (!track) {
        stopTracks(stream);
        toast.info("No screen was selected for sharing.");
        return;
      }

      screenStreamRef.current = stream;
      screenTrackRef.current = track;
      if (localVideoRef.current) localVideoRef.current.srcObject = stream;
      setIsScreenSharing(true);
      track.onended = () => {
        screenStreamRef.current = null;
        screenTrackRef.current = null;
        if (localVideoRef.current) localVideoRef.current.srcObject = localStreamRef.current;
        setIsScreenSharing(false);
      };
    } catch {
      toast.info("Screen sharing was cancelled or is unavailable.");
    }
  }

  function sendMessage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmedMessage = message.trim();
    if (!trimmedMessage) return;
    setChatMessages((current) => [...current, { sender: "You", text: trimmedMessage, time: currentTime() }]);
    setMessage("");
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
          <Button variant="ghost" size="icon" asChild aria-label="Back to requests" className="shrink-0">
            <Link to="/requests"><ArrowLeft className="h-4 w-4" /></Link>
          </Button>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="truncate font-display text-base font-semibold sm:text-lg">{skillName}</h1>
              <Badge variant="outline" className="gap-1.5 border-sky-400/20 bg-sky-400/10 text-sky-200">
                <span className="h-1.5 w-1.5 rounded-full bg-sky-300" /> Session room
              </Badge>
            </div>
            <p className="truncate text-xs text-muted-foreground">with {partnerName}{request.offered_skill?.name ? ` · trading ${request.offered_skill.name}` : ""}</p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-2 sm:gap-3">
          <div className="inline-flex items-center gap-1.5 rounded-md border border-border bg-card px-2.5 py-1.5 font-mono text-xs font-semibold sm:px-3 sm:text-sm" aria-label={`Session elapsed ${formatElapsed(elapsed)}`}>
            <Clock className="h-3.5 w-3.5 text-primary" />{formatElapsed(elapsed)}
          </div>
          <Button variant="destructive" size="sm" onClick={() => setIsReviewOpen(true)} className="gap-1.5 px-2.5 sm:px-3">
            <PhoneOff className="h-4 w-4" /><span className="hidden sm:inline">End session & review</span><span className="sm:hidden">End</span>
          </Button>
        </div>
      </header>

      <div className="flex min-h-0 flex-1 flex-col overflow-hidden lg:flex-row">
        <main className="flex min-h-0 flex-1 flex-col p-3 sm:p-5">
          <div className="grid min-h-[22rem] flex-1 grid-cols-1 gap-3 sm:min-h-[26rem] sm:gap-4 lg:grid-cols-2">
            <section className="relative flex min-h-44 flex-col items-center justify-center overflow-hidden rounded-xl border border-border bg-[#080a10] p-5 text-center">
              <div aria-hidden="true" className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_45%,oklch(0.68_0.2_255_/_14%),transparent_66%)]" />
              <div className="relative flex flex-col items-center">
                <Avatar className="h-20 w-20 border border-sky-300/20 ring-4 ring-sky-300/5 sm:h-24 sm:w-24">
                  {partner?.avatar_url ? <AvatarImage src={partner.avatar_url} alt={partnerName} /> : null}
                  <AvatarFallback className="bg-sky-300/10 text-2xl font-semibold text-sky-200 motion-safe:animate-pulse motion-reduce:animate-none">{partnerInitials}</AvatarFallback>
                </Avatar>
                <h2 className="mt-4 text-base font-semibold">{partnerName}</h2>
                <p className="mt-1 max-w-xs text-xs leading-relaxed text-muted-foreground">Waiting for your partner to join. Remote video and audio are not connected in this room yet.</p>
                <Badge variant="outline" className="mt-3 gap-1.5 border-white/10 bg-white/[0.03] text-muted-foreground"><WifiOff className="h-3 w-3" />Partner not connected</Badge>
              </div>
              <span className="absolute bottom-3 left-3 rounded-md bg-black/60 px-2 py-1 text-xs font-medium text-white">{partnerName}</span>
            </section>

            <section className="relative flex min-h-44 flex-col items-center justify-center overflow-hidden rounded-xl border border-border bg-[#080a10] p-4">
              <video
                ref={localVideoRef}
                autoPlay
                playsInline
                muted
                aria-label={isScreenSharing ? "Your shared screen preview" : "Your camera preview"}
                className={`absolute inset-0 h-full w-full object-cover ${hasMediaPermission && (!isVideoOff || isScreenSharing) ? "block" : "hidden"}`}
              />
              {(!hasMediaPermission || (isVideoOff && !isScreenSharing)) && (
                <div className="flex flex-col items-center text-center">
                  <Avatar className="h-20 w-20 border border-border bg-secondary text-2xl sm:h-24 sm:w-24">
                    <AvatarFallback className="bg-secondary text-foreground">You</AvatarFallback>
                  </Avatar>
                  <p className="mt-3 max-w-xs text-xs text-muted-foreground">{isVideoOff ? "Your camera is off" : mediaMessage}</p>
                </div>
              )}
              <div className="absolute bottom-3 left-3 flex items-center gap-2 rounded-md bg-black/65 px-2 py-1 text-xs font-medium text-white backdrop-blur">
                <span>{isScreenSharing ? "Your screen" : "You"}</span>
                {isAudioMuted && <MicOff className="h-3 w-3 text-red-300" />}
              </div>
              {hasMediaPermission && <Badge variant="outline" className="absolute right-3 top-3 border-white/10 bg-black/50 text-white/80">Local preview</Badge>}
            </section>
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-center gap-2 rounded-xl border border-border bg-card/80 p-2.5 backdrop-blur sm:mt-4 sm:gap-3">
            <Button variant={isAudioMuted ? "destructive" : "secondary"} size="icon" onClick={toggleAudio} aria-label={isAudioMuted ? "Unmute microphone" : "Mute microphone"} title={isAudioMuted ? "Unmute microphone" : "Mute microphone"}>
              {isAudioMuted ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
            </Button>
            <Button variant={isVideoOff ? "destructive" : "secondary"} size="icon" onClick={toggleVideo} aria-label={isVideoOff ? "Turn camera on" : "Turn camera off"} title={isVideoOff ? "Turn camera on" : "Turn camera off"}>
              {isVideoOff ? <VideoOff className="h-4 w-4" /> : <Video className="h-4 w-4" />}
            </Button>
            <Button variant={isScreenSharing ? "default" : "secondary"} size="icon" onClick={toggleScreenShare} aria-label={isScreenSharing ? "Stop sharing screen" : "Share screen"} title={isScreenSharing ? "Stop sharing screen" : "Share screen"}>
              <MonitorUp className="h-4 w-4" />
            </Button>
            <span className="mx-1 h-6 w-px bg-border" />
            <Button variant="destructive" size="sm" onClick={() => setIsReviewOpen(true)} className="gap-2">
              <PhoneOff className="h-4 w-4" /><span>End session & review</span>
            </Button>
          </div>
          <p className="mt-2 flex items-center justify-center gap-1.5 text-center text-[11px] text-muted-foreground"><ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />Your media stays in this browser preview and is not transmitted to your partner.</p>
        </main>

        <aside className="flex max-h-[34vh] min-h-56 flex-col border-t border-border bg-card lg:max-h-none lg:min-h-0 lg:w-80 lg:border-l lg:border-t-0 xl:w-96">
          <div className="flex gap-1 border-b border-border p-2">
            <Button type="button" size="sm" variant={activeTab === "notes" ? "secondary" : "ghost"} onClick={() => setActiveTab("notes")} aria-pressed={activeTab === "notes"} className="flex-1 gap-1.5 text-xs"><FileText className="h-3.5 w-3.5" />Notes</Button>
            <Button type="button" size="sm" variant={activeTab === "chat" ? "secondary" : "ghost"} onClick={() => setActiveTab("chat")} aria-pressed={activeTab === "chat"} className="flex-1 gap-1.5 text-xs"><MessageSquare className="h-3.5 w-3.5" />Chat preview</Button>
          </div>

          {activeTab === "notes" ? (
            <div className="flex min-h-0 flex-1 flex-col p-3 sm:p-4">
              <div className="flex items-center justify-between gap-2 pb-2">
                <div><h2 className="text-sm font-semibold">Session notes</h2><p className="text-[11px] text-muted-foreground">Private to this browser tab</p></div>
                <Button type="button" variant="ghost" size="sm" onClick={copyNotes} disabled={!notes.trim()} className="h-7 gap-1 px-2 text-xs">
                  {copiedNotes ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}{copiedNotes ? "Copied" : "Copy"}
                </Button>
              </div>
              <Textarea
                aria-label="Private session notes"
                placeholder="Write down key ideas, practice steps, or questions for your partner…"
                value={notes}
                onChange={(event) => setNotes(event.target.value)}
                className="min-h-28 flex-1 resize-none font-mono text-xs leading-relaxed"
              />
              <p className="mt-2 text-[11px] text-muted-foreground">Notes are not shared or saved to your account.</p>
            </div>
          ) : (
            <div className="flex min-h-0 flex-1 flex-col">
              <div className="flex-1 space-y-3 overflow-y-auto p-3 sm:p-4" aria-live="polite">
                {chatMessages.map((chatMessage, index) => (
                  <div key={`${chatMessage.time}-${index}`} className={`flex flex-col ${chatMessage.sender === "You" ? "items-end" : "items-start"}`}>
                    <div className="flex items-center gap-2 text-[10px] text-muted-foreground"><span className="font-semibold">{chatMessage.sender}</span><span>{chatMessage.time}</span></div>
                    <p className={`mt-1 max-w-[90%] rounded-lg px-3 py-2 text-xs leading-relaxed ${chatMessage.sender === "You" ? "bg-primary text-primary-foreground" : "bg-secondary text-secondary-foreground"}`}>{chatMessage.text}</p>
                  </div>
                ))}
              </div>
              <form onSubmit={sendMessage} className="flex gap-2 border-t border-border p-3">
                <Input aria-label="Local chat preview message" placeholder="Type a draft message…" value={message} onChange={(event) => setMessage(event.target.value)} className="h-9 text-xs" />
                <Button type="submit" size="icon" className="h-9 w-9 shrink-0" aria-label="Add message to local preview" disabled={!message.trim()}><Send className="h-4 w-4" /></Button>
              </form>
              <p className="px-3 pb-2 text-center text-[10px] text-muted-foreground">Local preview only · messages are not sent</p>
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
