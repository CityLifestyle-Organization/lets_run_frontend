import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";

import RunTicket from "../Components/RunTicket";
import { getPublicInvitationApi } from "../services/publicInvitationService";
import { getErrorText } from "../utilits/apiError";

// Public pass page opened from the WhatsApp link:  /ticket?qr=<8-digit Invitation ID>
export default function Ticket() {
  const [searchParams] = useSearchParams();
  const invitationId = searchParams.get("qr") || "";

  const [loading, setLoading] = useState(Boolean(invitationId));
  const [invite, setInvite] = useState(null);
  const [error, setError] = useState(invitationId ? "" : "This pass link is not valid.");

  useEffect(() => {
    if (!invitationId) return undefined;

    let cancelled = false;
    setLoading(true);
    setError("");
    setInvite(null);

    getPublicInvitationApi(invitationId)
      .then((res) => {
        if (!cancelled) setInvite(res?.data || null);
      })
      .catch((e) => {
        if (!cancelled) setError(getErrorText(e, "We could not open this pass. Please try again."));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [invitationId]);

  if (loading) {
    return (
      <div className="passLoading">
        <span className="passLoading__spinner" aria-hidden="true" />
        <p>Loading your pass…</p>
      </div>
    );
  }

  if (invite) return <RunTicket invite={invite} />;

  return (
    <div className="passLoading">
      <p>{error || "This pass link is not valid."}</p>
    </div>
  );
}
