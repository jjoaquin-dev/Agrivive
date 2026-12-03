import { describe, expect, test } from "bun:test";
import { addLiveSocket, dispatchLiveNotice, removeLiveSocket, type LiveSocket } from "./index";

function makeSocket() {
  const sent: string[] = [];
  const socket: LiveSocket = { send: (data) => sent.push(data) };
  return { socket, sent };
}

describe("live-events admin and accreditation routing", () => {
  test("isolates accreditation/report/audit events between applicants and admins", () => {
    const applicant = makeSocket();
    const otherUser = makeSocket();
    const admin = makeSocket();

    addLiveSocket(applicant.socket, { userId: "user-1", isBuyerOrSeller: true, isAdmin: false, isSuperAdmin: false });
    addLiveSocket(otherUser.socket, { userId: "user-2", isBuyerOrSeller: true, isAdmin: false, isSuperAdmin: false });
    addLiveSocket(admin.socket, { userId: "admin-1", isBuyerOrSeller: false, isAdmin: true, isSuperAdmin: false });

    try {
      dispatchLiveNotice({ k: "accreditation", id: "app-1", u: "user-1" });
      dispatchLiveNotice({ k: "report", id: "rep-1" });
      dispatchLiveNotice({ k: "audit", id: "aud-1" });
      dispatchLiveNotice({ k: "feature", key: "accreditation" });

      expect(applicant.sent).toEqual([
        JSON.stringify({ type: "accreditation.changed", applicationId: "app-1" }),
        JSON.stringify({ type: "feature.changed", key: "accreditation" }),
      ]);
      expect(otherUser.sent).toEqual([
        JSON.stringify({ type: "feature.changed", key: "accreditation" }),
      ]);
      expect(admin.sent).toEqual([
        JSON.stringify({ type: "accreditation.changed", applicationId: "app-1" }),
        JSON.stringify({ type: "report.changed", reportId: "rep-1" }),
        JSON.stringify({ type: "audit.changed", auditId: "aud-1" }),
        JSON.stringify({ type: "feature.changed", key: "accreditation" }),
      ]);
    } finally {
      removeLiveSocket(applicant.socket);
      removeLiveSocket(otherUser.socket);
      removeLiveSocket(admin.socket);
    }
  });
});
