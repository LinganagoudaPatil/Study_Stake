import { useState, useEffect } from "react";

/**
 * Discovers this device's local network IP via WebRTC (e.g. 192.168.1.5).
 * Used so the check-in QR can point to a URL that phones on the same WiFi can reach.
 */
function discoverLocalIP(): Promise<string | null> {
  return new Promise((resolve) => {
    try {
      const pc = new RTCPeerConnection({ iceServers: [] });
      pc.createDataChannel("");
      pc.createOffer().then((offer) => pc.setLocalDescription(offer));
      const timeout = setTimeout(() => {
        pc.close();
        resolve(null);
      }, 5000);
      pc.onicecandidate = (e) => {
        if (!e.candidate) return;
        const match = /([0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3})/.exec(
          e.candidate.candidate
        );
        if (match) {
          const ip = match[1];
          if (
            ip.startsWith("192.168.") ||
            ip.startsWith("10.") ||
            ip.startsWith("172.")
          ) {
            clearTimeout(timeout);
            pc.close();
            resolve(ip);
          }
        }
      };
    } catch {
      resolve(null);
    }
  });
}

/**
 * When on localhost, returns a URL using the machine's local IP so the QR works from phones on same WiFi.
 * Otherwise returns null (use window.location.origin).
 */
export function useLocalNetworkUrl(path: string): {
  localUrl: string | null;
  loading: boolean;
} {
  const [localUrl, setLocalUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const isLocalhost =
    typeof window !== "undefined" &&
    /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(
      window.location.origin
    );

  useEffect(() => {
    if (!isLocalhost || typeof window === "undefined" || !path) {
      setLoading(false);
      return;
    }
    let cancelled = false;
    discoverLocalIP().then((ip) => {
      if (cancelled) return;
      setLoading(false);
      if (ip) {
        const port = window.location.port || "80";
        const protocol = window.location.protocol;
        setLocalUrl(`${protocol}//${ip}:${port}${path.startsWith("/") ? path : `/${path}`}`);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [isLocalhost, path]);

  return { localUrl, loading };
}
