import { Link } from "react-router-dom";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  FaSearch,
  FaFileExcel,
  FaUserPlus,
  FaChevronDown,
  FaSort,
  FaSortUp,
  FaSortDown,
  FaTrash,
  FaDownload,
  FaSync,
} from "react-icons/fa";

import CommonListLayout from "../Components/CommonListLayout";
import CommonPageHeader from "../Components/CommonPageHeader";
import CommonSearch from "../Components/CommonSearch";
import CommonSelect from "../Components/CommonSelect";
import CommonTable from "../Components/CommonTable";
import CommonPagination from "../Components/CommonPagination";
import MultiSelect from "../Components/MultiSelect";
import ContactBookModal from "../Components/ContactBookModal";
import ImportContactBookModal from "../Components/ImportContactBookModal";
import { ContactPerson, InstagramLink } from "../Components/ContactAvatar";
import "../assets/CSS/ContactBookTags.css";
import {
  getContactBookApi,
  getContactBookFiltersApi,
  deleteContactBookApi,
  exportContactBookApi,
  syncCityLifestyleApi,
} from "../services/contactBookService";
import { confirmDialog } from "../utilits/appSwal";
import { saveBlob } from "../utilits/download";
import { formatDateTime } from "../utilits/dateFormat";
import { showError, showSuccess } from "../utilits/toast";
import { getErrorText } from "../utilits/apiError";
import { ALL_ROWS, ALL_ROWS_OPTION } from "../utilits/rowsPerPage";

// Same look as the Contact Book of Parv.
import "../assets/CSS/ContactList.css";
import "../assets/CSS/MemberList.css";
import "../assets/CSS/ContactBook.css";
import "../assets/CSS/SourceTagColors.css";

// Sidebar -> "Contact Book". Same fields, filters and look as the Contact Book
// of Parv, and it shows Parv, Let's Run AND Achieve
// contacts (Source column + the All / Parv / Let's Run / Achieve
// tabs). The same number in two apps = one row with two tags.
const ROWS_PER_PAGE_OPTIONS = [5, 10, 20, 50, 100].map((n) => ({ value: n, label: String(n) }));
ROWS_PER_PAGE_OPTIONS.push(ALL_ROWS_OPTION);

const SOURCE_TABS = [
  { value: "", label: "All", countKey: "all", tone: "src-all" },
  { value: "cl", label: "Parv", countKey: "cl", tone: "src-cl" },
  { value: "cafe", label: "Achieve", countKey: "cafe", tone: "src-cafe" },
  { value: "lr", label: "Let's Run", countKey: "lr", tone: "src-lr" },
  { value: "creator", label: "City Lifestyle", countKey: "creator", tone: "src-creator" },
  { value: "sparkle", label: "Sparkle", countKey: "sparkle", tone: "src-sparkle" },
];

const TAG_LABEL = { cl: "Parv", lr: "Let's Run", cafe: "Achieve", creator: "City Lifestyle", sparkle: "Sparkle" };

const STATUS_OPTIONS = [
  { value: "", label: "All Status" },
  { value: "Active", label: "Active" },
  { value: "Inactive", label: "Inactive" },
];

const SORTABLE_COLUMNS = ["name", "mobile", "companyName", "designation", "profession", "area", "email", "city", "state", "lastRegisteredAt"];

const dash = (value) => (value === undefined || value === null || String(value).trim() === "" ? "-" : value);

export default function ContactBook() {
  const [members, setMembers] = useState([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [counts, setCounts] = useState({ all: 0, cl: 0, lr: 0 });
  const [connected, setConnected] = useState({ cl: true, cafe: true, creator: true, sparkle: true });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const [currentPage, setCurrentPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [searchTerm, setSearchTerm] = useState("");
  const [search, setSearch] = useState("");
  const [source, setSource] = useState("");
  const [status, setStatus] = useState("");
  const [professionFilter, setProfessionFilter] = useState([]);
  const [referenceFilter, setReferenceFilter] = useState([]);
  const [eventTagFilter, setEventTagFilter] = useState([]);
  const [eventTags, setEventTags] = useState([]);
  const [professions, setProfessions] = useState([]);
  const [references, setReferences] = useState([]);
  // Default = Full Name A -> Z (click a column heading to sort by it).
  const [sortBy, setSortBy] = useState("name");
  const [sortOrder, setSortOrder] = useState("asc");

  const [refreshKey, setRefreshKey] = useState(0);
  const [exporting, setExporting] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [selected, setSelected] = useState({});
  const [selectingAll, setSelectingAll] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [isImportOpen, setIsImportOpen] = useState(false);
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [editContact, setEditContact] = useState(null);

  // Row "Action" dropdown (same as Parv).
  const [openActionMenuId, setOpenActionMenuId] = useState(null);
  const actionMenuRef = useRef(null);

  // Nothing ticked, or EVERY value ticked ("Select all") = no filter, so every
  // contact shows. Otherwise one "|" joined param.
  const joined = (ticked, all) =>
    ticked.length === 0 || (all.length > 0 && ticked.length >= all.length) ? undefined : ticked.join("|");

  const filters = useMemo(
    () => ({
      search: search || undefined,
      source: source || undefined,
      status: status || undefined,
      profession: joined(professionFilter, professions),
      reference: joined(referenceFilter, references),
      eventTag: eventTagFilter.length ? eventTagFilter.join("|~|") : undefined,
    }),
    [search, source, status, professionFilter, referenceFilter, professions, references, eventTagFilter]
  );

  // Debounced search box.
  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(searchTerm.trim());
      setCurrentPage(1);
    }, 400);
    return () => clearTimeout(timer);
  }, [searchTerm]);

  // Options of the Company Category / References filters.
  useEffect(() => {
    getContactBookFiltersApi()
      .then((res) => {
        setProfessions(res?.data?.professions || []);
        setReferences(res?.data?.references || []);
        setEventTags(res?.data?.eventTags || []);
      })
      .catch(() => {
        setProfessions([]);
        setReferences([]);
      });
  }, [refreshKey]);

  useEffect(() => {
    setSelected({});
  }, [filters]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    getContactBookApi({ ...filters, page: currentPage, limit: rowsPerPage, sortBy, sortOrder })
      .then((res) => {
        if (cancelled) return;
        const data = res?.data || {};
        setMembers(data.items || []);
        setTotal(data.total || 0);
        setTotalPages(data.totalPages || 1);
        if (data.summary) setCounts(data.summary);
        if (data.connected) setConnected(data.connected);
        setError(false);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(true);
        showError(getErrorText(err, "Failed to load the Contact Book."));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [filters, currentPage, rowsPerPage, sortBy, sortOrder, refreshKey]);

  useEffect(() => {
    if (!loading && currentPage > totalPages) setCurrentPage(Math.max(1, totalPages));
  }, [loading, currentPage, totalPages]);

  // Close the row Action menu on an outside click.
  useEffect(() => {
    if (!openActionMenuId) return undefined;
    const onDown = (e) => {
      if (actionMenuRef.current && !actionMenuRef.current.contains(e.target)) setOpenActionMenuId(null);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [openActionMenuId]);

  const selectedCount = Object.keys(selected).length;

  // ---------- export / sync ----------
  const handleExportCsv = async () => {
    if (!total || exporting) return;
    setExporting(true);
    try {
      const ids = selectedCount > 0 ? Object.keys(selected).join(",") : undefined;
      // Same order as the screen (sort column + direction).
      const { blob, fileName } = await exportContactBookApi({ ...filters, ids, sortBy, sortOrder });
      saveBlob(blob, fileName);
      showSuccess("CSV downloaded");
    } catch (err) {
      showError(getErrorText(err, "Failed to export CSV"));
    } finally {
      setExporting(false);
    }
  };

  const handleSync = async () => {
    if (syncing) return;
    setSyncing(true);
    try {
      const res = await syncCityLifestyleApi();
      showSuccess(res?.message || "Contacts synced.");
      setRefreshKey((k) => k + 1);
    } catch (err) {
      showError(getErrorText(err, "Unable to sync the other contact books."));
    } finally {
      setSyncing(false);
    }
  };

  // ---------- sorting ----------
  const toggleSort = (key) => {
    if (sortBy === key) setSortOrder((o) => (o === "asc" ? "desc" : "asc"));
    else {
      setSortBy(key);
      setSortOrder("asc");
    }
    setCurrentPage(1);
  };

  const renderSortableHeader = (label, key) => (
    <button type="button" className="contactBook__sortButton" onClick={() => toggleSort(key)}>
      {label}
      {sortBy === key ? (
        sortOrder === "asc" ? (
          <FaSortUp className="contactBook__sortIcon contactBook__sortIcon--active" />
        ) : (
          <FaSortDown className="contactBook__sortIcon contactBook__sortIcon--active" />
        )
      ) : (
        <FaSort className="contactBook__sortIcon" />
      )}
    </button>
  );

  // ---------- selection ----------
  const allOnPageSelected = members.length > 0 && members.every((m) => selected[m._id]);
  const someOnPageSelected = !allOnPageSelected && members.some((m) => selected[m._id]);

  const toggleOne = useCallback((id) => {
    setSelected((prev) => {
      const next = { ...prev };
      if (next[id]) delete next[id];
      else next[id] = true;
      return next;
    });
  }, []);

  const toggleAllOnPage = useCallback(() => {
    setSelected((prev) => {
      const next = { ...prev };
      if (members.length > 0 && members.every((m) => next[m._id])) {
        members.forEach((m) => delete next[m._id]);
      } else {
        members.forEach((m) => {
          next[m._id] = true;
        });
      }
      return next;
    });
  }, [members]);

  const selectEverything = async () => {
    if (selectingAll) return;
    setSelectingAll(true);
    try {
      const res = await getContactBookApi({ ...filters, page: 1, limit: ALL_ROWS });
      const next = {};
      (res?.data?.items || []).forEach((m) => {
        next[m._id] = true;
      });
      setSelected(next);
    } catch (err) {
      showError(getErrorText(err, "Unable to select all contacts."));
    } finally {
      setSelectingAll(false);
    }
  };

  // ---------- delete ----------
  const deleteIds = async (ids, title, text) => {
    if (ids.length === 0 || deleting) return;
    const confirmed = await confirmDialog({ title, text, confirmText: "Yes, delete", tone: "danger" });
    if (!confirmed) return;

    setDeleting(true);
    try {
      const res = await deleteContactBookApi(ids);
      showSuccess(res?.message || "Deleted.");
      setSelected({});
      if (ids.length >= members.length && currentPage > 1) setCurrentPage(currentPage - 1);
      setRefreshKey((k) => k + 1);
    } catch (err) {
      showError(getErrorText(err, "Unable to delete."));
    } finally {
      setDeleting(false);
    }
  };

  const handleDeleteSelected = () => {
    const ids = Object.keys(selected);
    deleteIds(
      ids,
      `Delete ${ids.length} ${ids.length === 1 ? "contact" : "contacts"}?`,
      "Let's Run contacts are deleted. A contact that is also in Parv / Achieve keeps only that tag, and a Parv / Achieve-only contact is not deleted here. Run Report entries are not touched."
    );
  };

  const handleDeleteOne = (member) => {
    setOpenActionMenuId(null);
    deleteIds([member._id], "Delete this contact?", `${member.name} will be deleted from the Contact Book. Run Report entries are not touched.`);
  };

  const startIndex = (currentPage - 1) * rowsPerPage;
  const endIndex = Math.min(startIndex + members.length, total);

  const professionOptions = professions.map((p) => ({ value: p, label: p }));
  const referenceOptions = references.map((r) => ({ value: r, label: r }));

  // ---------- table (same order and names as Parv) ----------
  const columns = useMemo(() => {
    const sortableColumn = (key, label, extra = {}) => {
      const isSortable = SORTABLE_COLUMNS.includes(key);
      return {
        key,
        label: isSortable ? renderSortableHeader(label, key) : label,
        ...(isSortable ? { sortable: false } : { sortable: false }),
        ...extra,
      };
    };

    return [
      {
        // Serial number 1, 2, 3 ... continues on the next pages (page 2 of 10 rows starts at 11).
        key: "serial",
        label: "No.",
        sortable: false,
        render: (m, rowIndex) => startIndex + rowIndex + 1,
      },
      {
        key: "select",
        sortable: false,
        headerClassName: "contactPage__checkCol",
        cellClassName: "contactPage__checkCol",
        label: (
          <input
            type="checkbox"
            className="contactPage__checkbox"
            aria-label="Select all contacts on this page"
            checked={allOnPageSelected}
            ref={(el) => {
              if (el) el.indeterminate = someOnPageSelected;
            }}
            onChange={toggleAllOnPage}
            disabled={members.length === 0}
          />
        ),
        render: (m) => (
          <input
            type="checkbox"
            className="contactPage__checkbox"
            aria-label={`Select ${m.name}`}
            checked={!!selected[m._id]}
            onChange={() => toggleOne(m._id)}
          />
        ),
      },
      sortableColumn("name", "Full Name", {
        cellClassName: "contactPage__contactName",
        render: (m) => <ContactPerson name={m.name} image={m.profileImage} zoom />,
      }),
      // Instagram link right next to the name.
      sortableColumn("instagramId", "Instagram Link", { render: (m) => <InstagramLink id={m.instagramId} /> }),
      // Where the contact comes from. Both tags when the number is in both.
      sortableColumn("tags", "Source", {
        render: (m) =>
          m.tags?.length ? (
            <span className="contactBook__tags">
              {m.tags.map((t) => (
                <span key={t} className={`contactBook__tag contactBook__tag--${t}`}>
                  {TAG_LABEL[t] || t}
                </span>
              ))}
            </span>
          ) : (
            "-"
          ),
      }),
      {
        key: "eventTags",
        label: "Event Tags",
        sortable: false,
        render: (m) =>
          m.eventTags?.length ? (
            <span className="contactBook__tags">
              {m.eventTags.map((t) => (
                <span key={t} className="contactBook__tag contactBook__tag--event">
                  {t}
                </span>
              ))}
            </span>
          ) : (
            "-"
          ),
      },
      sortableColumn("memberStatus", "Status", {
        render: (m) => (
          <span className={`memberPage__status ${m.memberStatus === "Inactive" ? "memberPage__status--inactive" : ""}`}>
            {m.memberStatus || "Active"}
          </span>
        ),
      }),
      sortableColumn("mobile", "WhatsApp Number", { render: (m) => m.mobile || "-" }),
      sortableColumn("companyName", "Company Name", { render: (m) => dash(m.companyName) }),
      sortableColumn("designation", "Designation", { render: (m) => dash(m.designation) }),
      sortableColumn("profession", "Company Category", { render: (m) => dash(m.profession) }),
      sortableColumn("address", "Address", { render: (m) => dash(m.address) }),
      sortableColumn("area", "Area", { render: (m) => dash(m.area) }),
      sortableColumn("relationship", "Relationship", { render: (m) => m.relationship || "Single" }),
      sortableColumn("spouseName", "Spouse Name", {
        render: (m) => <ContactPerson name={m.spouseName} image={m.spouseProfileImage} />,
      }),
      sortableColumn("spouseMobile", "Spouse Mobile Number", { render: (m) => dash(m.spouseMobile) }),
      sortableColumn("spouseInstagramId", "Spouse Instagram Link", { render: (m) => <InstagramLink id={m.spouseInstagramId} /> }),
      sortableColumn("spouseProfession", "Spouse Category", { render: (m) => dash(m.spouseProfession) }),
      sortableColumn("references", "Reference", { render: (m) => (m.references?.length ? m.references.join(", ") : "-") }),
      sortableColumn("email", "Email", { render: (m) => dash(m.email) }),
      sortableColumn("city", "City", { render: (m) => dash(m.city) }),
      sortableColumn("state", "State", { render: (m) => dash(m.state) }),
      sortableColumn("sourceNote", "Source Note", { render: (m) => dash(m.sourceNote) }),
      sortableColumn("remark", "Remark", { render: (m) => dash(m.remark) }),
      // Let's Run extras
      sortableColumn("registrationCount", "Runs", { render: (m) => m.registrationCount || 0 }),
      sortableColumn("lastRegisteredAt", "Last Registered", { render: (m) => formatDateTime(m.lastRegisteredAt) }),
      {
        key: "action",
        label: "Actions",
        sortable: false,
        headerClassName: "contactPage__actionCol",
        cellClassName: "contactPage__actionCol",
        render: (m) => (
          <div className="contactAction__wrapper" ref={openActionMenuId === m._id ? actionMenuRef : null}>
            <button
              type="button"
              className="contactAction__button"
              onClick={() => setOpenActionMenuId((id) => (id === m._id ? null : m._id))}
              disabled={deleting}
            >
              Action
              <FaChevronDown className="contactAction__icon" />
            </button>

            <div className={`contactAction__menu ${openActionMenuId === m._id ? "contactAction__menuOpen" : ""}`}>
              <button
                type="button"
                className="contactAction__item contactAction__itemEdit"
                onClick={() => {
                  setOpenActionMenuId(null);
                  setEditContact(m);
                }}
              >
                Edit
              </button>
              <button type="button" className="contactAction__item contactAction__itemDelete" onClick={() => handleDeleteOne(m)}>
                Delete
              </button>
            </div>
          </div>
        ),
      },
    ];
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [members, selected, allOnPageSelected, someOnPageSelected, openActionMenuId, deleting, sortBy, sortOrder, currentPage, rowsPerPage]);

  return (
    <CommonListLayout
      pageClassName="contactPage__page"
      mainAreaClassName="contactPage__mainArea"
      contentClassName="contactPage__content"
      headerTitle="Contact Book"
      outsideMainArea={
        <>
          {isImportOpen && (
            <ImportContactBookModal
              connected={connected}
              onClose={() => setIsImportOpen(false)}
              onImported={() => setRefreshKey((k) => k + 1)}
            />
          )}
          {isAddOpen && (
            <ContactBookModal
              contact={null}
              connected={connected}
              onClose={() => setIsAddOpen(false)}
              onSaved={() => setRefreshKey((k) => k + 1)}
            />
          )}
          {editContact && (
            <ContactBookModal
              contact={editContact}
              connected={connected}
              onClose={() => setEditContact(null)}
              onSaved={() => setRefreshKey((k) => k + 1)}
            />
          )}
        </>
      }
    >
      <CommonPageHeader
        containerClassName="contactPage__topRow"
        title="Contact Book"
        titleClassName="contactPage__pageTitle"
        titleStyle={{ textAlign: "start", display: "block" }}
        breadcrumb={
          <div className="contactPage__breadcrumb">
            <Link to="/dashboard" className="appBreadcrumbLink">Dashboard</Link>
            <span>-</span>
            <span className="contactPage__breadcrumbActive">Contact Book</span>
          </div>
        }
        actions={
          <div className="contactPage__headerActions">
            <button type="button" className="contactPage__createButton" onClick={() => setIsAddOpen(true)}>
              <FaUserPlus />
              Add Contact
            </button>

            <button type="button" className="contactPage__createButton" onClick={handleExportCsv} disabled={!total || exporting}>
              <FaDownload />
              {exporting ? "Exporting..." : `Export CSV (${selectedCount > 0 ? selectedCount : total})`}
            </button>

            <button type="button" className="contactPage__createButton" onClick={() => setIsImportOpen(true)}>
              <FaFileExcel />
              Import CSV
            </button>

            {(connected.cl || connected.cafe || connected.creator || connected.sparkle) && (
              <button type="button" className="contactPage__createButton" onClick={handleSync} disabled={syncing}>
                <FaSync />
                {syncing ? "Syncing..." : "Sync Contacts"}
              </button>
            )}
          </div>
        }
      />

      <div className="contactPage__tableCard appCard">
        <div className="contactPage__statusTabs" role="tablist">
          {SOURCE_TABS.map((tab) => (
            <button
              key={tab.countKey}
              type="button"
              role="tab"
              aria-selected={source === tab.value}
              className={`contactPage__statusTab contactPage__statusTab--${tab.tone} ${
                source === tab.value ? "contactPage__statusTabActive" : ""
              }`}
              onClick={() => {
                setSource(tab.value);
                setCurrentPage(1);
              }}
            >
              {tab.label}
              <span className="contactPage__statusTabCount">{counts[tab.countKey] ?? 0}</span>
            </button>
          ))}
        </div>

        {selectedCount > 0 && (
          <div className="contactPage__bulkBar">
            <span className="contactPage__bulkCount">{selectedCount} selected</span>

            <div className="contactPage__bulkButtons">
              <button
                type="button"
                className="contactPage__bulkBtn contactPage__bulkBtn--reject"
                onClick={handleDeleteSelected}
                disabled={deleting}
              >
                <FaTrash /> {deleting ? "Deleting..." : `Delete selected (${selectedCount})`}
              </button>

              {total > selectedCount && (
                <button
                  type="button"
                  className="contactPage__bulkBtn contactPage__bulkBtn--pending"
                  onClick={selectEverything}
                  disabled={selectingAll}
                >
                  {selectingAll ? "Selecting..." : `Select all ${total}`}
                </button>
              )}

              <button type="button" className="contactPage__bulkBtn contactPage__bulkBtn--clear" onClick={() => setSelected({})}>
                Clear
              </button>
            </div>
          </div>
        )}

        <div className="contactPage__tableControls">
          <CommonSelect
            className="contactPage__rowsSelect"
            value={rowsPerPage}
            onChange={(e) => {
              setRowsPerPage(Number(e.target.value));
              setCurrentPage(1);
            }}
            options={ROWS_PER_PAGE_OPTIONS}
          />

          <CommonSearch
            containerClassName="contactPage__searchBox"
            inputClassName="contactPage__searchInput"
            icon={<FaSearch />}
            type="text"
            placeholder="Search name, mobile, company..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />

          {/* Several categories / references can be ticked at once. */}
          <MultiSelect
            value={professionFilter}
            onChange={(next) => {
              setProfessionFilter(next);
              setCurrentPage(1);
            }}
            placeholder="All Company Categories"
            searchPlaceholder="Search category..."
            options={professionOptions}
          />

          <MultiSelect
            value={referenceFilter}
            onChange={(next) => {
              setReferenceFilter(next);
              setCurrentPage(1);
            }}
            placeholder="All References"
            searchPlaceholder="Search reference..."
            options={referenceOptions}
          />

          <MultiSelect
            value={eventTagFilter}
            onChange={(next) => {
              setEventTagFilter(next);
              setCurrentPage(1);
            }}
            placeholder="All Event Tags"
            searchPlaceholder="Search event tag..."
            options={eventTags.map((t) => ({ value: t, label: t }))}
          />

          <CommonSelect
            className="contactPage__filterSelect"
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setCurrentPage(1);
            }}
            options={STATUS_OPTIONS}
          />
        </div>

        <div className="contactPage__tableWrapper">
          <CommonTable
            columns={columns}
            data={members}
            rowKey="_id"
            loading={loading && members.length === 0}
            loadingMessage="Loading contacts..."
            error={error}
            errorMessage="Failed to load contacts."
            emptyMessage="No contacts found. Use Add Contact or Import CSV to add contacts."
            stateCellClassName="contactPage__stateCell"
            stateCellStyle={{}}
            rowClassName={(m) => (openActionMenuId === m._id ? "contactPage__rowActive" : "")}
            tableClassName="contactPage__table"
            thContentClassName="contactPage__thContent"
            sortIconClassName="contactPage__sortIcon"
          />
        </div>

        <CommonPagination
          currentPage={currentPage}
          totalPages={totalPages}
          rangeStart={total === 0 ? 0 : startIndex + 1}
          rangeEnd={endIndex}
          totalItems={total}
          showControls={total > rowsPerPage}
          onPageSelect={(page) => setCurrentPage(page)}
          onPrevious={() => setCurrentPage((p) => Math.max(p - 1, 1))}
          onNext={() => setCurrentPage((p) => Math.min(p + 1, totalPages))}
          prevDisabled={currentPage === 1}
          nextDisabled={currentPage === totalPages}
        />
      </div>
    </CommonListLayout>
  );
}
