import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { FaSearch, FaFileExcel, FaChevronDown, FaTrash, FaEdit } from "react-icons/fa";

import CommonListLayout from "../Components/CommonListLayout";
import CommonPageHeader from "../Components/CommonPageHeader";
import CommonSearch from "../Components/CommonSearch";
import CommonSelect from "../Components/CommonSelect";
import CommonTable from "../Components/CommonTable";
import CommonPagination from "../Components/CommonPagination";
import EditContactBookModal from "../Components/EditContactBookModal";
import {
  getContactBookApi,
  deleteContactBookApi,
  exportContactBookApi,
} from "../services/contactBookService";
import { confirmDialog } from "../utilits/appSwal";
import { saveBlob } from "../utilits/download";
import { formatDateTime } from "../utilits/dateFormat";
import { showError, showSuccess } from "../utilits/toast";
import { getErrorText } from "../utilits/apiError";
import { ALL_ROWS, ALL_ROWS_OPTION } from "../utilits/rowsPerPage";

// Same table / search / button styles as the Run Report page.
import "../assets/CSS/CompanyCategory.css";
import "../assets/CSS/FormLinks.css";
import "../assets/CSS/RunRegistration.css";

// Sidebar -> "Contact Book": everybody who registered for Let's Run, one row
// per mobile number. Added automatically on registration; the same number with
// a different name is merged into the same row (names joined with " / ").
const ROWS_PER_PAGE_OPTIONS = [5, 10, 20, 50, 100].map((n) => ({ value: n, label: String(n) }));
ROWS_PER_PAGE_OPTIONS.push(ALL_ROWS_OPTION);

export default function ContactBook() {
  const [items, setItems] = useState([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [listError, setListError] = useState(false);

  const [page, setPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [searchTerm, setSearchTerm] = useState("");
  const [search, setSearch] = useState("");
  const [exporting, setExporting] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  const [selected, setSelected] = useState({});
  const [selectingAll, setSelectingAll] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [editItem, setEditItem] = useState(null);

  // Row "Action" dropdown: { item, top, left }
  const [rowMenu, setRowMenu] = useState(null);
  const rowMenuRef = useRef(null);

  useEffect(() => {
    if (!rowMenu) return undefined;
    const close = (e) => {
      if (e.type === "mousedown" && rowMenuRef.current?.contains(e.target)) return;
      if (e.type === "mousedown" && e.target.closest?.("[data-row-action]")) return;
      setRowMenu(null);
    };
    document.addEventListener("mousedown", close);
    window.addEventListener("scroll", close, true);
    window.addEventListener("resize", close);
    return () => {
      document.removeEventListener("mousedown", close);
      window.removeEventListener("scroll", close, true);
      window.removeEventListener("resize", close);
    };
  }, [rowMenu]);

  const openRowMenu = (e, item) => {
    if (rowMenu?.item._id === item._id) {
      setRowMenu(null);
      return;
    }
    const rect = e.currentTarget.getBoundingClientRect();
    setRowMenu({ item, top: rect.bottom + 6, left: Math.max(8, rect.right - 180) });
  };

  // Debounce the search box.
  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(searchTerm);
      setPage(1);
    }, 500);
    return () => clearTimeout(timer);
  }, [searchTerm]);

  useEffect(() => {
    setSelected({});
  }, [search]);

  useEffect(() => {
    if (!loading && page > totalPages) setPage(Math.max(1, totalPages));
  }, [loading, page, totalPages]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    getContactBookApi({ page, limit: rowsPerPage, search })
      .then((res) => {
        if (cancelled) return;
        const data = res?.data || {};
        setItems(data.items || []);
        setTotal(data.total || 0);
        setTotalPages(data.totalPages || 1);
        setListError(false);
      })
      .catch((err) => {
        if (cancelled) return;
        setListError(true);
        showError(getErrorText(err, "Failed to load the Contact Book."));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [page, rowsPerPage, search, reloadKey]);

  const handleExport = useCallback(async () => {
    setExporting(true);
    try {
      const { blob, fileName } = await exportContactBookApi({ search });
      saveBlob(blob, fileName);
      showSuccess("Contact Book downloaded.");
    } catch (err) {
      showError(getErrorText(err, "Unable to download the Contact Book."));
    } finally {
      setExporting(false);
    }
  }, [search]);

  const selectedCount = Object.keys(selected).length;
  const allOnPage = items.length > 0 && items.every((item) => selected[item._id]);
  const someOnPage = !allOnPage && items.some((item) => selected[item._id]);

  const toggleRow = useCallback((id) => {
    setSelected((prev) => {
      const next = { ...prev };
      if (next[id]) delete next[id];
      else next[id] = true;
      return next;
    });
  }, []);

  const togglePage = useCallback(() => {
    setSelected((prev) => {
      const next = { ...prev };
      if (items.length > 0 && items.every((item) => next[item._id])) {
        items.forEach((item) => delete next[item._id]);
      } else {
        items.forEach((item) => {
          next[item._id] = true;
        });
      }
      return next;
    });
  }, [items]);

  const selectEverything = async () => {
    if (selectingAll) return;
    setSelectingAll(true);
    try {
      const res = await getContactBookApi({ page: 1, limit: ALL_ROWS, search });
      const next = {};
      (res?.data?.items || []).forEach((item) => {
        next[item._id] = true;
      });
      setSelected(next);
    } catch (err) {
      showError(getErrorText(err, "Unable to select all contacts."));
    } finally {
      setSelectingAll(false);
    }
  };

  const deleteIds = async (ids, title, text) => {
    if (ids.length === 0 || deleting) return;
    const confirmed = await confirmDialog({
      title,
      text,
      confirmText: "Yes, delete",
      tone: "danger",
    });
    if (!confirmed) return;

    setDeleting(true);
    try {
      const res = await deleteContactBookApi(ids);
      showSuccess(res?.message || "Deleted.");
      setSelected((prev) => {
        const next = { ...prev };
        ids.forEach((id) => delete next[id]);
        return next;
      });
      if (ids.length >= items.length && page > 1) setPage(page - 1);
      setReloadKey((k) => k + 1);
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
      "The selected contacts will be deleted from the Contact Book. Their Run Report entries are not touched. If the number registers again it is added again."
    );
  };

  const handleDeleteOne = (item) => {
    setRowMenu(null);
    deleteIds(
      [item._id],
      "Delete this contact?",
      `${item.name} will be deleted from the Contact Book. Their Run Report entries are not touched.`
    );
  };

  const startIndex = total === 0 ? 0 : (page - 1) * rowsPerPage;
  const endIndex = Math.min(page * rowsPerPage, total);

  const columns = useMemo(
    () => [
      {
        key: "select",
        sortable: false,
        headerClassName: "runPage__checkCol",
        cellClassName: "runPage__checkCol",
        label: (
          <input
            type="checkbox"
            className="runPage__checkbox"
            aria-label="Select all contacts on this page"
            checked={allOnPage}
            ref={(el) => {
              if (el) el.indeterminate = someOnPage;
            }}
            onChange={togglePage}
            disabled={items.length === 0}
          />
        ),
        render: (item) => (
          <input
            type="checkbox"
            className="runPage__checkbox"
            aria-label={`Select ${item.name}`}
            checked={!!selected[item._id]}
            onChange={() => toggleRow(item._id)}
          />
        ),
      },
      { key: "sr", label: "#", sortable: false, render: (_item, index) => startIndex + index + 1 },
      { key: "name", label: "Name", sortable: false, cellClassName: "companyCategoryPage__categoryName", render: (item) => item.name },
      { key: "mobile", label: "Mobile Number", sortable: false, render: (item) => `+91 ${item.mobile}` },
      { key: "email", label: "Email", sortable: false, render: (item) => item.email || "-" },
      { key: "count", label: "Runs", sortable: false, render: (item) => item.registrationCount || 0 },
      { key: "last", label: "Last Registered", sortable: false, render: (item) => formatDateTime(item.lastRegisteredAt) },
      {
        key: "actions",
        label: "Action",
        sortable: false,
        render: (item) => (
          <button
            type="button"
            data-row-action
            className="runPage__actionButton runPage__actionButton--row"
            onClick={(e) => openRowMenu(e, item)}
            disabled={deleting}
            aria-haspopup="menu"
            aria-expanded={rowMenu?.item._id === item._id}
          >
            Action
            <FaChevronDown />
          </button>
        ),
      },
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [startIndex, items, selected, allOnPage, someOnPage, togglePage, toggleRow, deleting, page, rowMenu]
  );

  return (
    <CommonListLayout
      pageClassName="companyCategoryPage__page"
      mainAreaClassName="companyCategoryPage__mainArea"
      contentClassName="companyCategoryPage__content"
      headerTitle="Contact Book"
    >
      <CommonPageHeader
        containerClassName="companyCategoryPage__topRow"
        title="Contact Book"
        titleClassName="companyCategoryPage__pageTitle"
        titleStyle={{ textAlign: "start", display: "block" }}
      />

      <div className="companyCategoryPage__tableCard appCard">
        <div className="companyCategoryPage__tableControls">
          <CommonSelect
            className="companyCategoryPage__rowsSelect"
            value={rowsPerPage}
            onChange={(e) => {
              setRowsPerPage(Number(e.target.value));
              setPage(1);
            }}
            options={ROWS_PER_PAGE_OPTIONS}
          />

          <CommonSearch
            containerClassName="companyCategoryPage__searchBox"
            inputClassName="companyCategoryPage__searchInput"
            icon={<FaSearch />}
            type="text"
            placeholder="Search name, mobile, email..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") e.preventDefault();
            }}
          />

          <div className="runPage__controlButtons">
            {selectedCount > 0 && (
              <button type="button" className="runPage__bulkButton runPage__bulkButton--delete" onClick={handleDeleteSelected} disabled={deleting}>
                <FaTrash />
                {deleting ? "Deleting..." : `Delete (${selectedCount})`}
              </button>
            )}
            <button type="button" className="runPage__exportButton" onClick={handleExport} disabled={exporting || total === 0}>
              <FaFileExcel />
              {exporting ? "Downloading..." : "Export Contact Book"}
            </button>
          </div>
        </div>

        {selectedCount > 0 && (
          <div className="runPage__selectBar">
            <span className="runPage__selectCount">
              {selectedCount} selected
              {selectedCount < total && (
                <button type="button" className="runPage__selectLink" onClick={selectEverything} disabled={selectingAll}>
                  {selectingAll ? "Selecting..." : `Select all ${total}`}
                </button>
              )}
            </span>
            <button type="button" className="runPage__selectLink" onClick={() => setSelected({})}>
              Clear selection
            </button>
          </div>
        )}

        <div className="formLinks__tableWrapper">
          <CommonTable
            columns={columns}
            data={items}
            rowKey="_id"
            loading={loading && items.length === 0}
            loadingMessage="Loading..."
            error={listError}
            errorMessage="Failed to load the Contact Book."
            emptyMessage="No contacts yet. People are added here when they register."
            tableClassName="companyCategoryPage__table"
            thContentClassName="companyCategoryPage__thContent"
            sortIconClassName="companyCategoryPage__sortIcon"
          />
        </div>

        <CommonPagination
          currentPage={page}
          totalPages={totalPages}
          rangeStart={total === 0 ? 0 : startIndex + 1}
          rangeEnd={endIndex}
          totalItems={total}
          showControls={total > rowsPerPage}
          onPageSelect={(n) => setPage(n)}
          onPrevious={() => page > 1 && setPage(page - 1)}
          onNext={() => page < totalPages && setPage(page + 1)}
          prevDisabled={page === 1 || loading}
          nextDisabled={page >= totalPages || loading}
          pageButtonDisabled={loading}
        />
      </div>

      {rowMenu && (
        <div
          ref={rowMenuRef}
          className="runPage__menu runPage__menu--row"
          role="menu"
          style={{ position: "fixed", top: rowMenu.top, left: rowMenu.left, right: "auto" }}
        >
          <button
            type="button"
            role="menuitem"
            className="runPage__menuItem"
            onClick={() => {
              setEditItem(rowMenu.item);
              setRowMenu(null);
            }}
          >
            <FaEdit />
            Edit
          </button>
          <button type="button" role="menuitem" className="runPage__menuItem runPage__menuItem--danger" onClick={() => handleDeleteOne(rowMenu.item)}>
            <FaTrash />
            Delete
          </button>
        </div>
      )}

      {editItem && (
        <EditContactBookModal item={editItem} onClose={() => setEditItem(null)} onSaved={() => setReloadKey((k) => k + 1)} />
      )}
    </CommonListLayout>
  );
}
