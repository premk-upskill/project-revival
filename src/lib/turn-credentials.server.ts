const TURN_CREDENTIAL_TTL_SECONDS = 14_400;
const TURN_HOST_PATTERN =
  /^(?:stun|stuns|turn|turns):(?:\/\/)?(?:turn|stun)\.cloudflare\.com(?::\d+)?(?:\?[^\s]*)?$/i;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

export function parseCloudflareIceServers(value: unknown): RTCIceServer[] {
  if (!isRecord(value) || !Array.isArray(value["iceServers"])) return [];

  const servers: RTCIceServer[] = [];
  for (const item of value["iceServers"]) {
    if (!isRecord(item)) continue;
    const rawUrls = item["urls"];
    const urls = (Array.isArray(rawUrls) ? rawUrls : [rawUrls]).filter(
      (url): url is string => typeof url === "string" && TURN_HOST_PATTERN.test(url),
    );
    if (urls.length === 0) continue;

    const server: RTCIceServer = { urls };
    if (typeof item["username"] === "string") server.username = item["username"];
    if (typeof item["credential"] === "string") server.credential = item["credential"];
    servers.push(server);
  }

  return servers.some(
    (server) =>
      !!server.username &&
      !!server.credential &&
      (Array.isArray(server.urls) ? server.urls : [server.urls]).some(
        (url) => url.startsWith("turn:") || url.startsWith("turns:"),
      ),
  )
    ? servers
    : [];
}

export async function generateSessionIceServers(): Promise<{
  iceServers: RTCIceServer[];
  error?: string;
}> {
  const keyId = process.env["TURN_KEY_ID"];
  const keySecret = process.env["TURN_KEY_API_TOKEN"];
  if (!keyId || !keySecret) {
    return {
      iceServers: [],
      error: "TURN relay is not configured. Direct connections may fail on restricted networks.",
    };
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 10_000);
  try {
    const response = await fetch(
      `https://rtc.live.cloudflare.com/v1/turn/keys/${encodeURIComponent(keyId)}/credentials/generate-ice-servers`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${keySecret}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ ttl: TURN_CREDENTIAL_TTL_SECONDS }),
        signal: controller.signal,
      },
    );
    if (!response.ok) {
      console.error("TURN credential request failed", { status: response.status });
      return { iceServers: [], error: "TURN relay credentials could not be issued." };
    }

    const iceServers = parseCloudflareIceServers(await response.json());
    if (iceServers.length === 0) {
      console.error("TURN credential response did not contain valid relay servers");
      return { iceServers: [], error: "TURN relay returned invalid credentials." };
    }
    return { iceServers };
  } catch (error) {
    console.error("TURN credential request failed", {
      reason: error instanceof Error ? error.message : "unknown",
    });
    return { iceServers: [], error: "TURN relay credentials are temporarily unavailable." };
  } finally {
    clearTimeout(timeoutId);
  }
}
