import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import Sidebar from "../Components/Sidebar";
import Header from "../Components/Header";
import DashboardCard from "../Components/DashboardCard";
import RunPicker, { optionLabel } from "../Components/RunPicker";
import { getRunEventsApi, getRunSummaryApi } from "../services/runRegistrationService";
import { getErrorText } from "../utilits/apiError";
import "../assets/CSS/DashboardPage.css";
import "../assets/CSS/DashboardResponsive.css";

const EMPTY = {
  total: 0,
  notRegistered: 0,
  registered: 0,
  scanned: 0,
  notScanned: 0,
  distance: { 5: { registered: 0, scanned: 0 }, 10: { registered: 0, scanned: 0 } },
  rsvp: { reminderSent: 0, yes: 0, no: 0, noResponse: 0, notSent: 0 },
};

// Let's Run dashboard: numbers of ONE run (pick it at the top) or all runs together.
export default function DashboardPage() {
  const [runs, setRuns] = useState([]);
  const [eventId, setEventId] = useState("");
  const [runsReady, setRunsReady] = useState(false);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // 1) the list of runs (+ which one is open now)
  useEffect(() => {
    let cancelled = false;
    getRunEventsApi()
      .then((res) => {
        if (cancelled) return;
        const d = res?.data || {};
        setRuns(Array.isArray(d.options) ? d.options : []);
        setEventId(d.defaultValue || "");
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setRunsReady(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // 2) numbers of the picked run
  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await getRunSummaryApi(eventId || undefined);
      const d = res?.data || {};
      setData({
        ...EMPTY,
        ...d,
        distance: { ...EMPTY.distance, ...(d.distance || {}) },
        rsvp: { ...EMPTY.rsvp, ...(d.rsvp || {}) },
      });
    } catch (e) {
      setError(getErrorText(e, "Failed to load the dashboard."));
    } finally {
      setLoading(false);
    }
  }, [eventId]);

  useEffect(() => {
    if (runsReady) load();
  }, [runsReady, load]);

  const options = useMemo(
    () =>
      runs.map((opt) => ({
        value: opt.value,
        label: optionLabel(opt).replace(/\s*\(Expired\)\s*$/i, ""),
        expired: Boolean(opt.expired) || /\(Expired\)\s*$/i.test(optionLabel(opt)),
      })),
    [runs]
  );
  const current = options.find((o) => o.value === eventId);
  const d = data || EMPTY;

  const sections = [
    {
      key: "booking",
      title: "Registration",
      subtitle: "People added and registered for this run",
      to: "/run-report",
      linkLabel: "View Run Report",
      cards: [
        { key: "total", title: "Total Added", value: d.total, info: "Everyone added for this run, registered or not." },
        { key: "registered", title: "Registered", value: d.registered, info: "People who registered and got their QR pass." },
        { key: "notRegistered", title: "Not Registered", value: d.notRegistered, info: "People who got the link but have not registered yet." },
      ],
    },
    {
      key: "entry",
      title: "Entry (Gate)",
      subtitle: "Who came in at the gate",
      to: "/run-report",
      linkLabel: "View Run Report",
      cards: [
        { key: "scanned", title: "Scanned", value: d.scanned, info: "Registered people whose QR was scanned at the gate." },
        { key: "notScanned", title: "Registered, Not Scanned", value: d.notScanned, info: "Registered people who have not been scanned yet." },
      ],
    },
    {
      key: "attendance",
      title: "Attendance Confirmation",
      subtitle: `Reminders sent: ${d.rsvp.reminderSent}`,
      to: "/run-report",
      linkLabel: "View Run Report",
      cards: [
        { key: "yes", title: "Attending (Yes)", value: d.rsvp.yes, info: "Tapped Yes on the attendance reminder (WhatsApp)." },
        { key: "no", title: "Not Attending (No)", value: d.rsvp.no, info: "Tapped No on the attendance reminder (WhatsApp)." },
        { key: "noResponse", title: "No Response", value: d.rsvp.noResponse, info: "Reminder sent, no answer yet." },
      ],
    },
  ];

  return (
    <div className="dashboardPage appPage">
      <Sidebar />

      <div className="mainArea appMain">
        <Header title="Dashboard" />

        <div className="content appContent">
          <div className="dashboardPage-topRow">
            <div>
              <h1 className="pageDashboardTitle appPageTitle">Dashboard</h1>
              <p className="pageSubtitle" style={{ margin: 0 }}>Let's Run</p>
            </div>
            {options.length > 0 && <RunPicker value={eventId} options={options} onChange={setEventId} />}
          </div>

          <div className="dashboardPage-body">
            {error && (
              <div className="dashboardErrorBar">
                <span className="dashboardError">{error}</span>
                <button type="button" className="dashboardRetryBtn" onClick={load}>
                  Retry
                </button>
              </div>
            )}

            {loading && !data ? (
              <div className="dashSections">
                {sections.map((s) => (
                  <section className={`dashSection dashSection--${s.key}`} key={s.key}>
                    <div className="card card--compact cardSkeleton">
                      <div className="skeletonBlock skeletonAmount" />
                      <div className="skeletonBlock skeletonRow" style={{ marginBottom: 0 }} />
                    </div>
                  </section>
                ))}
              </div>
            ) : error && !data ? null : (
              <>
                <section className="eventInfoCard">
                  <div className="eventInfoCard__head">
                    <span className="eventInfoCard__tag">{eventId ? "Selected Run" : "All Runs"}</span>
                    <h2 className="eventInfoCard__title">{current?.label || "All runs together"}</h2>
                  </div>
                </section>

                <div className="dashSections">
                  {sections.map((section) => (
                    <section className={`dashSection dashSection--${section.key}`} key={section.key}>
                      <div className="dashSection__head">
                        <div>
                          <h2 className="dashSection__title">{section.title}</h2>
                          <p className="dashSection__sub">{section.subtitle}</p>
                        </div>
                        <Link className="dashSection__link" to={section.to}>
                          {section.linkLabel} &rarr;
                        </Link>
                      </div>

                      <div className="dashSection__cards">
                        {section.cards.map((card) => (
                          <DashboardCard
                            key={card.key}
                            compact
                            title={card.title}
                            amountValue={String(card.value ?? 0)}
                            amountLabel={card.title}
                            hideBody
                            infoText={card.info}
                          />
                        ))}
                      </div>
                    </section>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
