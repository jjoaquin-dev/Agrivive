import Elysia from "elysia";
import { addLiveSocket, handleLiveCommand, removeLiveSocket } from "../../../utils/live-events";
import { readLiveSocketIdentity } from "../../../utils/live-events/socket-user";

/** Sockets that closed while their sign-in was still being checked, so they are never added. */
const closedEarly = new WeakSet<object>();

/**
 * One live socket per open app or tab. Signed-in buyers, sellers, pending applicants, admins, and super admins
 * hear their scoped change events; anyone can watch a product's stock and price with `{ "type": "watch", "productId": "<uuid>" }`.
 */
export const notificationsLiveRoute = new Elysia().ws("/ws/live", {
  // Elysia makes a new wrapper for every event, so the stable Bun socket (`ws.raw`) is the key.
  async open(ws) {
    const identity = await readLiveSocketIdentity(ws.data.request.headers);
    if (closedEarly.has(ws.raw)) return;
    addLiveSocket(ws.raw, identity);
    ws.send(JSON.stringify({
      type: "live.connected",
      signedIn: Boolean(identity),
      isAdmin: Boolean(identity?.isAdmin || identity?.isSuperAdmin),
    }));
  },
  message(ws, message) {
    handleLiveCommand(ws.raw, message);
  },
  close(ws) {
    closedEarly.add(ws.raw);
    removeLiveSocket(ws.raw);
  },
});
