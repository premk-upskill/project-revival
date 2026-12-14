import { describe, expect, it } from "vitest";
import { parseCloudflareIceServers } from "@/lib/turn-credentials.server";

describe("TURN relay credential parsing", () => {
  it("keeps Cloudflare STUN and authenticated TURN servers", () => {
    const servers = parseCloudflareIceServers({
      iceServers: [
        { urls: ["stun:stun.cloudflare.com:3478"] },
        {
          urls: [
            "turn:turn.cloudflare.com:3478?transport=udp",
            "turns:turn.cloudflare.com:443?transport=tcp",
          ],
          username: "temporary-user",
          credential: "temporary-password",
        },
      ],
    });

    expect(servers).toHaveLength(2);
    expect(servers[1]?.username).toBe("temporary-user");
  });

  it("rejects TURN URLs outside the configured provider", () => {
    expect(
      parseCloudflareIceServers({
        iceServers: [
          {
            urls: ["turn:attacker.example:3478"],
            username: "user",
            credential: "password",
          },
        ],
      }),
    ).toEqual([]);
  });

  it("requires credentials on a TURN server, not only STUN", () => {
    expect(
      parseCloudflareIceServers({
        iceServers: [
          { urls: ["stun:stun.cloudflare.com:3478"], username: "user", credential: "pass" },
          { urls: ["turn:turn.cloudflare.com:3478"] },
        ],
      }),
    ).toEqual([]);
  });
});
