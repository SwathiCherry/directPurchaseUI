import { useState, useMemo } from 'react';
import { Save, X, Printer, FileText, ChevronRight, Upload } from 'lucide-react';
import { HeaderSection } from './components/sections/HeaderSection';
import { DeliveryInfoSection } from './components/sections/DeliveryInfoSection';
import { DetailsSection } from './components/sections/DetailsSection';
import { LineItemsTable } from './components/sections/LineItemsTable';
import { TotalsFooter } from './components/sections/TotalsFooter';
import { Button } from './components/ui/Button';
import { InvoiceUploadModal } from './components/sections/InvoiceUploadModal';
import type { FieldTag } from './components/ui/FormField';
import type { DirectPurchaseForm, LineItem } from './types';

const emptyForm: DirectPurchaseForm = {
  directPurchaseDate: '',
  port: '',
  vessel: '',
  requestedBy: '',
  equipment: '',
  model: '',
  vendor: '',
  vendorPic: '',
  picEmail: '',
  currency: '',
  exRate: '',
  discPct: '',
  gstPct: '',
  remarks: '',
  accountDate: '',
  supplierInvoiceNo: '',
  jobReferenceNo: '',
  supplierInvoiceAmt: '',
  location: '',
  deliveredDate: '',
  supplyBoatCo: '',
  supplyBoat: '',
  contactPic: '',
  additionalInfo: '',
  additionalInfo2: '',
};

function App() {
  const [form, setForm] = useState<DirectPurchaseForm>(emptyForm);
  const [items, setItems] = useState<LineItem[]>([]);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [aiHighlighted, setAiHighlighted] = useState<string[]>([]);
  // Persistent per-field status: 'ai' (populated by AI) or 'modified' (manually edited after AI).
  const [fieldStatus, setFieldStatus] = useState<Record<string, FieldTag>>({});

  const updateForm = (field: keyof DirectPurchaseForm, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    // If a field previously tagged AI is edited, mark it Modified.
    setFieldStatus((prev) => {
      if (prev[field] === 'ai') return { ...prev, [field]: 'modified' };
      return prev;
    });
  };

  const handleApplyAI = (updates: Partial<DirectPurchaseForm>, updatedFields: string[]) => {
    setForm((prev) => ({ ...prev, ...updates }));
    setAiHighlighted(updatedFields);
    setTimeout(() => setAiHighlighted([]), 6000);
    // Tag every AI-populated field persistently as 'ai'.
    setFieldStatus((prev) => {
      const next = { ...prev };
      updatedFields.forEach((f) => { next[f] = 'ai'; });
      return next;
    });
  };

  const handleApplyLineItems = (
    updates: { id: string; changes: Partial<LineItem> }[],
    newItems: LineItem[],
  ) => {
    setItems((prev) => {
      let next = prev.map((item) => {
        const upd = updates.find((u) => u.id === item.id);
        return upd ? { ...item, ...upd.changes } : item;
      });
      if (newItems.length > 0) next = [...next, ...newItems];
      return next;
    });
    // Tag AI-populated items as 'ai'.
    setItemStatus((prev) => {
      const next = { ...prev };
      updates.forEach((u) => { next[u.id] = 'ai'; });
      newItems.forEach((it) => { next[it.id] = 'ai'; });
      return next;
    });
  };

  const addItem = (item: Omit<LineItem, 'id'>) => {
    setItems((prev) => [...prev, { ...item, id: crypto.randomUUID() }]);
  };

  const deleteItem = (id: string) => {
    setItems((prev) => prev.filter((i) => i.id !== id));
    setItemStatus((prev) => {
      const next = { ...prev };
      delete next[id];
      return next;
    });
  };

  const [editingId, setEditingId] = useState<string | null>(null);
  // Per-line-item status: 'ai' (populated by AI) or 'modified' (manually edited after AI).
  const [itemStatus, setItemStatus] = useState<Record<string, FieldTag>>({});

  const startEdit = (id: string) => setEditingId(id);
  const cancelEdit = () => setEditingId(null);

  const saveEdit = (id: string, changes: Partial<LineItem>) => {
    setItems((prev) => prev.map((it) => (it.id === id ? { ...it, ...changes } : it)));
    // If an AI-populated item was edited, mark it Modified.
    setItemStatus((prev) => (prev[id] === 'ai' ? { ...prev, [id]: 'modified' } : prev));
    setEditingId(null);
  };

  const nextSerial = items.length > 0 ? Math.max(...items.map((i) => i.serialNo)) + 1 : 1;

  const totals = useMemo(() => {
    const totalQty = items.reduce((s, i) => s + i.qty, 0);
    const totalAmt = items.reduce((s, i) => s + i.amt, 0);
    const totalDiscAmt = items.reduce((s, i) => s + i.discountAmt, 0);
    const totalAmtAftDisc = items.reduce((s, i) => s + i.amtAftDisc, 0);
    const gstMatch = form.gstPct.match(/(\d+)%/);
    const gstRate = gstMatch ? parseFloat(gstMatch[1]) / 100 : 0;
    const gstAmt = +(totalAmtAftDisc * gstRate).toFixed(2);
    const grandTotal = +(totalAmtAftDisc + gstAmt).toFixed(2);
    return { totalQty, totalAmt, totalDiscAmt, totalAmtAftDisc, gstAmt, grandTotal };
  }, [items, form.gstPct]);

  return (
    <div className="min-h-screen bg-gray-100">
      {/* Top breadcrumb / title bar */}
      <header className="bg-white border-b border-gray-200">
        <div className="max-w-[1400px] mx-auto px-4 py-2.5">
          <div className="flex items-center gap-1.5 text-xs text-gray-500 mb-1.5">
            <span>Procurement</span>
            <ChevronRight size={12} />
            <span>Direct Purchase</span>
            <ChevronRight size={12} />
            <span className="text-gray-700 font-medium">New Direct Purchase Order</span>
          </div>
          <div className="flex items-center justify-between">
            <h1 className="text-lg font-semibold text-gray-800">Direct Purchase Order</h1>
            <Button variant="primary" onClick={() => setUploadOpen(true)}><Upload size={13} /> Upload Invoice</Button>
          </div>
        </div>
      </header>

      <main className="max-w-[1400px] mx-auto px-4 py-4 space-y-3">
        <HeaderSection form={form} onChange={updateForm} highlightedFields={aiHighlighted} fieldStatus={fieldStatus} />
        <DeliveryInfoSection form={form} onChange={updateForm} highlightedFields={aiHighlighted} fieldStatus={fieldStatus} />
        <DetailsSection
          onAddItem={addItem}
          nextSerial={nextSerial}
          editingItem={editingId ? items.find((it) => it.id === editingId) ?? null : null}
          onSaveEdit={saveEdit}
          onCancelEdit={cancelEdit}
        />
        <LineItemsTable
          items={items}
          onDeleteItem={deleteItem}
          onEditItem={startEdit}
          itemStatus={itemStatus}
          editingId={editingId}
        />
        <TotalsFooter
          totalQty={totals.totalQty}
          totalAmt={totals.totalAmt}
          totalDiscAmt={totals.totalDiscAmt}
          totalAmtAftDisc={totals.totalAmtAftDisc}
          gstPct={form.gstPct}
          gstAmt={totals.gstAmt}
          grandTotal={totals.grandTotal}
          currency={form.currency}
        />
        <div className="flex items-center justify-end gap-1.5 pt-1">
          <Button variant="secondary"><Printer size={13} /> Print</Button>
          <Button variant="secondary"><FileText size={13} /> Save Draft</Button>
          <Button variant="secondary" onClick={() => { setForm(emptyForm); setItems([]); setFieldStatus({}); setItemStatus({}); setEditingId(null); }}><X size={13} /> Cancel</Button>
          <Button variant="primary"><Save size={13} /> Submit</Button>
        </div>
      </main>

      <InvoiceUploadModal
        open={uploadOpen}
        onClose={() => setUploadOpen(false)}
        form={form}
        items={items}
        onApply={handleApplyAI}
        onApplyLineItems={handleApplyLineItems}
      />
    </div>
  );
}

export default App;
