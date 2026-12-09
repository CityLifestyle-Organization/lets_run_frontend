import { useEffect, useState } from "react";
import CommonListLayout from "../Components/CommonListLayout";
import CommonPageHeader from "../Components/CommonPageHeader";
import RunReport from "../Components/RunReport";
import FormSwitch from "../Components/FormSwitch";
import RunPicker, { optionLabel } from "../Components/RunPicker";
import { getRunEventsApi } from "../services/runRegistrationService";

// Sidebar -> "Run Report": the entries of ONE run at a time (pick the run in the
// select: "Let's Run 10.0 - 06 Dec 2026", "Let's Run 9.0 - 29 Nov 2026", ...),
// or "All runs" together. Opens on the run that is open now.
// Three views inside: Registered | Scanned | Registered, Not Scanned
import "../assets/CSS/CompanyCategory.css";
import "../assets/CSS/RunReportPage.css";

export default function RunReportPage() {
  const [runs, setRuns] = useState([]);
  const [eventId, setEventId] = useState("");
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    getRunEventsApi()
      .then((res) => {
        if (cancelled) return;
        const data = res?.data || {};
        setRuns(Array.isArray(data.options) ? data.options : []);
        setEventId(data.defaultValue || "");
      })
      .catch(() => {
        // select unavailable -> show every run together, like before
      })
      .finally(() => {
        if (!cancelled) setReady(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const options = runs.map((opt) => ({
    value: opt.value,
    label: optionLabel(opt).replace(/\s*\(Expired\)\s*$/i, ""),
    expired: Boolean(opt.expired) || /\(Expired\)\s*$/i.test(optionLabel(opt)),
  }));

  return (
    <CommonListLayout
      pageClassName="companyCategoryPage__page"
      mainAreaClassName="companyCategoryPage__mainArea"
      contentClassName="companyCategoryPage__content"
      headerTitle="Run Report"
    >
      <CommonPageHeader
        containerClassName="companyCategoryPage__topRow"
        title="Run Report"
        titleClassName="companyCategoryPage__pageTitle"
        titleStyle={{ textAlign: "start", display: "block" }}
        actions={
          <div className="runReportPage__actions">
            {options.length > 0 && (
              <RunPicker value={eventId} options={options} onChange={setEventId} />
            )}
            {/* Open / Close the public Let's Run form (/lets-run) - no code change needed */}
            <FormSwitch name="letsRun" label="Registration (/lets-run)" />
          </div>
        }
      />

      <div className="companyCategoryPage__tableCard appCard">
        {ready ? <RunReport eventId={eventId} /> : null}
      </div>
    </CommonListLayout>
  );
}