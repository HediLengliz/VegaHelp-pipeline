/**
 * useLocalAgent
 * ─────────────────────────────────────────────────────────────────────────────
 * Connects to the VegaOps Device Agent running on http://127.0.0.1:7777.
 *
 * Returns:
 *   agentStatus   'checking' | 'online' | 'offline'
 *   hardware      Full hardware snapshot from /api/hardware
 *   live          Live CPU/RAM/disk/battery from /api/hardware/live (refreshes every 3s)
 *   loading       true while first check is in flight
 *   refetch()     Force refresh the full snapshot
 *
 * When syncToBackend=true and the agent is online, the snapshot is also
 * sent to the VegaOps backend via assetService.syncLocalHardware().
 */

import { useState, useEffect, useCallback, useRef } from "react";
import { assetService } from "../services/assetService";

const AGENT_BASE = "http://127.0.0.1:7777"; // nosemgrep: javascript.browser.security.insecure-document-method.insecure-document-method
const LIVE_INTERVAL = 3000; // 3 seconds
const STATUS_TIMEOUT = 2000; // 2 seconds to decide if agent is offline
const SNAPSHOT_TIMEOUT = 40000; // 40 seconds (first snapshot can be slow with app scan)

export function useLocalAgent({ syncToBackend = false, username = null } = {}) {
  const [agentStatus, setAgentStatus] = useState("checking");
  const [hardware, setHardware] = useState(null);
  const [live, setLive] = useState(null);
  const [loading, setLoading] = useState(true);

  const mountedRef = useRef(true);
  const liveTimerRef = useRef(null);

  // ── Check if agent is running ───────────────────────────────────────────────
  const checkAgent = useCallback(async () => {
    try {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), STATUS_TIMEOUT);
      // nosemgrep: typescript.react.security.react-insecure-request.react-insecure-request
      const res = await fetch(`${AGENT_BASE}/api/status`, {
        signal: ctrl.signal,
      });
      clearTimeout(timer);
      return res.ok;
    } catch {
      return false;
    }
  }, []);

  // ── Fetch full hardware snapshot ────────────────────────────────────────────
  const fetchHardware = useCallback(async () => {
    try {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), SNAPSHOT_TIMEOUT);
      // nosemgrep: typescript.react.security.react-insecure-request.react-insecure-request
      const res = await fetch(`${AGENT_BASE}/api/hardware`, {
        signal: ctrl.signal,
      });
      clearTimeout(timer);
      if (!res.ok) throw new Error(`Agent returned ${res.status}`);
      const data = await res.json();
      if (!mountedRef.current) return;
      setHardware(data);

      // Sync to VegaOps backend (fire-and-forget)
      if (syncToBackend) {
        const payload = username ? { ...data, username } : data;
        assetService
          .syncLocalHardware(payload)
          .catch((e) =>
            console.warn("[useLocalAgent] Backend sync failed:", e.message),
          );
      }
    } catch (e) {
      if (e.name !== "AbortError")
        console.warn("[useLocalAgent] Hardware fetch error:", e.message);
    }
  }, [syncToBackend, username]);

  // ── Fetch live metrics (fast, called on interval) ──────────────────────────
  const fetchLive = useCallback(async () => {
    try {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 5000);
      // nosemgrep: typescript.react.security.react-insecure-request.react-insecure-request
      const res = await fetch(`${AGENT_BASE}/api/hardware/live`, {
        signal: ctrl.signal,
      });
      clearTimeout(timer);
      if (!res.ok) return;
      const data = await res.json();
      if (mountedRef.current) setLive(data);
    } catch {
      // Live metrics failing silently is fine
    }
  }, []);

  // ── Manual refetch ──────────────────────────────────────────────────────────
  const refetch = useCallback(() => {
    fetchHardware();
    fetchLive();
  }, [fetchHardware, fetchLive]);

  // ── Main effect ─────────────────────────────────────────────────────────────
  useEffect(() => {
    mountedRef.current = true;

    (async () => {
      setLoading(true);
      const online = await checkAgent();
      if (!mountedRef.current) return;

      setAgentStatus(online ? "online" : "offline");
      setLoading(false);

      if (online) {
        // Fetch full snapshot immediately (non-blocking UI)
        fetchHardware();
        fetchLive();

        // Poll live metrics every 3s
        liveTimerRef.current = setInterval(() => {
          if (mountedRef.current) fetchLive();
        }, LIVE_INTERVAL);
      }
    })();

    return () => {
      mountedRef.current = false;
      if (liveTimerRef.current) clearInterval(liveTimerRef.current);
    };
  }, [checkAgent, fetchHardware, fetchLive]);

  return { agentStatus, hardware, live, loading, refetch };
}

export default useLocalAgent;
