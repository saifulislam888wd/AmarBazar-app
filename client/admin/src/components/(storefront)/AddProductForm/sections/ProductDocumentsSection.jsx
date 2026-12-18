import { FileText, Plus, Trash2 } from 'lucide-react';

export default function ProductDocumentsSection({ form, setForm, blankDocument, handleDocumentFileUpload }) {
  return (
    <>
      {/* MULTI-VENDOR DOCUMENTS SECTION (Trade License, Certificate, Warranty, Spec Sheet, Manual) */}
      <section className="rounded-xl border border-amber-200 bg-amber-50/30 p-4 space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="flex items-center gap-2 font-semibold text-slate-800">
              <FileText size={18} className="text-amber-600" /> Vendor & Product Documents (All Types)
            </h3>
            <p className="text-xs text-slate-500">
              Attach warranty certificates, lab/BSTI reports, trade licenses, user manuals, or compliance documents.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setForm((prev) => ({ ...prev, documents: [...prev.documents, blankDocument()] }))}
            className="flex items-center gap-1 rounded-lg border border-amber-300 bg-white px-3 py-1.5 text-xs font-semibold text-amber-800 hover:bg-amber-50"
          >
            <Plus size={14} /> Add Document
          </button>
        </div>

        {form.documents.map((doc) => (
          <div key={doc.id} className="rounded-lg border border-slate-200 bg-white p-3 space-y-2.5">
            <div className="grid gap-2.5 sm:grid-cols-[170px_1fr_auto_auto] items-center">
              <select
                value={doc.docType}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    documents: prev.documents.map((d) => (d.id === doc.id ? { ...d, docType: e.target.value } : d)),
                  }))
                }
                className="rounded-lg border bg-slate-50 p-2 text-xs font-semibold"
              >
                <option value="warranty">Warranty Card / Policy</option>
                <option value="certificate">Quality / BSTI / Organic Cert</option>
                <option value="license">Trade / Seller License</option>
                <option value="manual">User Manual / Guide</option>
                <option value="spec_sheet">Datasheet / Lab Report</option>
                <option value="other">Other Document</option>
              </select>

              <input
                value={doc.title}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    documents: prev.documents.map((d) => (d.id === doc.id ? { ...d, title: e.target.value } : d)),
                  }))
                }
                placeholder="Document title (e.g. Official 1-Year Warranty Doc)"
                className="rounded-lg border p-2 text-xs"
              />

              <label className="cursor-pointer rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100">
                {doc.fileName ? 'Replace File' : 'Upload File'}
                <input
                  hidden
                  type="file"
                  accept=".pdf,.doc,.docx,.xls,.xlsx,.csv,.txt,image/*"
                  onChange={(e) => handleDocumentFileUpload(doc.id, e.target.files)}
                />
              </label>

              <button
                type="button"
                onClick={() =>
                  setForm((prev) => ({ ...prev, documents: prev.documents.filter((d) => d.id !== doc.id) }))
                }
                className="text-red-500 hover:text-red-700 p-1"
              >
                <Trash2 size={16} />
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-3 text-xs">
              <input
                value={doc.url}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    documents: prev.documents.map((d) => (d.id === doc.id ? { ...d, url: e.target.value } : d)),
                  }))
                }
                placeholder="Document URL (auto-filled on upload or paste link)"
                className="flex-1 min-w-[200px] rounded border px-2 py-1 text-xs"
              />
              <input
                value={doc.notes}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    documents: prev.documents.map((d) => (d.id === doc.id ? { ...d, notes: e.target.value } : d)),
                  }))
                }
                placeholder="Notes (validity, reference no.)"
                className="flex-1 min-w-[180px] rounded border px-2 py-1 text-xs"
              />
            </div>
          </div>
        ))}
      </section>
    </>
  );
}
