import { useState, useEffect } from 'react';
import { Plus, Trash2, Save, X, Pencil } from 'lucide-react';
import { FormField } from '../ui/FormField';
import { Input } from '../ui/Input';
import { Select, OptionSelect } from '../ui/Select';
import { Checkbox } from '../ui/Checkbox';
import { Button } from '../ui/Button';
import { UOM_OPTIONS, GL_CODES, IMPA_CODES } from '../../data/mockData';
import type { DetailEntryForm, LineItem } from '../../types';

interface DetailsSectionProps {
  onAddItem: (item: Omit<LineItem, 'id'>) => void;
  nextSerial: number;
  editingItem: LineItem | null;
  onSaveEdit: (id: string, changes: Partial<LineItem>) => void;
  onCancelEdit: () => void;
}

const emptyForm: DetailEntryForm = {
  serialNo: '',
  impaCode: '',
  description: '',
  qty: '',
  uom: '',
  unitPrice: '',
  glCodeDescription: '',
  glCode: '',
  discPct: '',
  amount: '',
  discAmt: '',
  amtAftDisc: '',
  remarks: '',
  mapGlCodeToAll: false,
};

interface ValidationErrors {
  description?: string;
  qty?: string;
  unitPrice?: string;
}

function validate(form: DetailEntryForm): ValidationErrors {
  const errors: ValidationErrors = {};
  if (!form.description.trim()) errors.description = 'Description is required';
  const qty = parseFloat(form.qty);
  if (!form.qty || isNaN(qty) || qty <= 0) errors.qty = 'Enter a valid quantity';
  const unitPrice = parseFloat(form.unitPrice);
  if (!form.unitPrice || isNaN(unitPrice) || unitPrice < 0) errors.unitPrice = 'Enter a valid unit price';
  return errors;
}

function lineItemToForm(item: LineItem): DetailEntryForm {
  return {
    serialNo: String(item.serialNo),
    impaCode: item.impaCode,
    description: item.description,
    qty: String(item.qty),
    uom: item.uom,
    unitPrice: String(item.unitPrice),
    glCodeDescription: '',
    glCode: item.glCode,
    discPct: String(item.discPct),
    amount: String(item.amt),
    discAmt: String(item.discountAmt),
    amtAftDisc: String(item.amtAftDisc),
    remarks: item.remarks,
    mapGlCodeToAll: false,
  };
}

function formToLineItemValues(form: DetailEntryForm) {
  const qty = parseFloat(form.qty) || 0;
  const unitPrice = parseFloat(form.unitPrice) || 0;
  const amt = +(qty * unitPrice).toFixed(2);
  const discPct = parseFloat(form.discPct) || 0;
  const discountAmt = +(amt * (discPct / 100)).toFixed(2);
  const amtAftDisc = +(amt - discountAmt).toFixed(2);
  return { qty, unitPrice, amt, discPct, discountAmt, amtAftDisc };
}

export function DetailsSection({ onAddItem, nextSerial, editingItem, onSaveEdit, onCancelEdit }: DetailsSectionProps) {
  const [form, setForm] = useState<DetailEntryForm>({ ...emptyForm, serialNo: String(nextSerial) });
  const [errors, setErrors] = useState<ValidationErrors>({});

  const isEditing = editingItem !== null;

  // When entering edit mode, load the item's values into the form.
  // When leaving, reset to the add-mode form for the next serial.
  useEffect(() => {
    if (editingItem) {
      setForm(lineItemToForm(editingItem));
      setErrors({});
    } else {
      setForm({ ...emptyForm, serialNo: String(nextSerial) });
      setErrors({});
    }
  }, [editingItem, nextSerial]);

  const update = (field: keyof DetailEntryForm, value: string | boolean) => {
    setForm((prev) => {
      const next = { ...prev, [field]: value };
      const qty = parseFloat(next.qty) || 0;
      const unitPrice = parseFloat(next.unitPrice) || 0;
      const amount = +(qty * unitPrice).toFixed(2);
      next.amount = amount ? String(amount) : '';
      const discPct = parseFloat(next.discPct) || 0;
      const discAmt = +(amount * (discPct / 100)).toFixed(2);
      next.discAmt = discAmt ? String(discAmt) : '';
      const amtAftDisc = +(amount - discAmt).toFixed(2);
      next.amtAftDisc = amtAftDisc ? String(amtAftDisc) : '';
      return next;
    });
    // Clear field error on edit
    if (field in errors) setErrors((prev) => ({ ...prev, [field]: undefined }));
  };

  const handleImpaChange = (code: string) => {
    const impa = IMPA_CODES.find((i) => i.code === code);
    setForm((prev) => ({ ...prev, impaCode: code, partNo: impa?.partNo ?? '' } as DetailEntryForm));
  };

  const handleGlChange = (code: string) => {
    const gl = GL_CODES.find((g) => g.code === code);
    setForm((prev) => ({ ...prev, glCode: code, glCodeDescription: gl?.description ?? '' }));
  };

  const handleAdd = () => {
    const errs = validate(form);
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      return;
    }
    const v = formToLineItemValues(form);
    onAddItem({
      serialNo: nextSerial,
      impaCode: form.impaCode,
      partNo: (form as DetailEntryForm & { partNo?: string }).partNo ?? '',
      description: form.description,
      glCode: form.glCode,
      uom: form.uom,
      qty: v.qty,
      unitPrice: v.unitPrice,
      amt: v.amt,
      discPct: v.discPct,
      discountAmt: v.discountAmt,
      amtAftDisc: v.amtAftDisc,
      remarks: form.remarks,
    });
    setForm({ ...emptyForm, serialNo: String(nextSerial + 1) });
    setErrors({});
  };

  const handleSaveEdit = () => {
    if (!editingItem) return;
    const errs = validate(form);
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      return;
    }
    const v = formToLineItemValues(form);
    onSaveEdit(editingItem.id, {
      serialNo: parseInt(form.serialNo, 10) || editingItem.serialNo,
      impaCode: form.impaCode,
      partNo: (form as DetailEntryForm & { partNo?: string }).partNo ?? editingItem.partNo,
      description: form.description,
      glCode: form.glCode,
      uom: form.uom,
      qty: v.qty,
      unitPrice: v.unitPrice,
      amt: v.amt,
      discPct: v.discPct,
      discountAmt: v.discountAmt,
      amtAftDisc: v.amtAftDisc,
      remarks: form.remarks,
    });
  };

  const handleClear = () => {
    setForm({ ...emptyForm, serialNo: String(nextSerial) });
    setErrors({});
  };

  return (
    <div className={`bg-white border rounded-md transition-colors ${isEditing ? 'border-blue-300 ring-1 ring-blue-200' : 'border-gray-200'}`}>
      <div className="px-3 py-2 border-b border-gray-200 bg-gray-50 flex items-center gap-2">
        {isEditing ? <Pencil size={12} className="text-blue-500" /> : null}
        <h3 className="text-xs font-semibold text-gray-700">
          {isEditing ? `Details — Editing Item #${editingItem?.serialNo}` : 'Details'}
        </h3>
        {isEditing && (
          <span className="inline-flex px-1.5 py-0.5 rounded text-[10px] font-medium bg-blue-100 text-blue-700 border border-blue-200">
            Edit Mode
          </span>
        )}
      </div>
      <div className="p-3 grid grid-cols-1 md:grid-cols-4 gap-x-4 gap-y-2">
        <FormField label="Serial No.">
          <Input value={form.serialNo} onChange={(e) => update('serialNo', e.target.value)} disabled={isEditing} />
        </FormField>
        <FormField label="IMPA Code">
          <Select options={IMPA_CODES.map((i) => i.code)} placeholder="-- Select --" value={form.impaCode} onChange={(e) => handleImpaChange(e.target.value)} />
        </FormField>
        <FormField label="Description" required className="md:col-span-2" tag={errors.description ? 'none' : 'none'}>
          <Input
            value={form.description}
            onChange={(e) => update('description', e.target.value)}
            placeholder="Enter item description"
            aria-invalid={!!errors.description}
          />
          {errors.description && <span className="text-[10px] text-red-500 mt-0.5 block">{errors.description}</span>}
        </FormField>
        <FormField label="Qty" required>
          <Input
            type="number"
            step="0.01"
            value={form.qty}
            onChange={(e) => update('qty', e.target.value)}
            aria-invalid={!!errors.qty}
          />
          {errors.qty && <span className="text-[10px] text-red-500 mt-0.5 block">{errors.qty}</span>}
        </FormField>
        <FormField label="UOM">
          <Select options={UOM_OPTIONS} placeholder="-- Select --" value={form.uom} onChange={(e) => update('uom', e.target.value)} />
        </FormField>
        <FormField label="Unit Price" required>
          <Input
            type="number"
            step="0.01"
            value={form.unitPrice}
            onChange={(e) => update('unitPrice', e.target.value)}
            aria-invalid={!!errors.unitPrice}
          />
          {errors.unitPrice && <span className="text-[10px] text-red-500 mt-0.5 block">{errors.unitPrice}</span>}
        </FormField>
        <FormField label="GL Code Description">
          <Input value={form.glCodeDescription} onChange={(e) => update('glCodeDescription', e.target.value)} />
        </FormField>
        <FormField label="GL Code">
          <OptionSelect
            options={GL_CODES.map((g) => ({ value: g.code, label: `${g.code} - ${g.description}` }))}
            placeholder="-- Select --"
            value={form.glCode}
            onChange={(e) => handleGlChange(e.target.value)}
          />
        </FormField>
        <FormField label="Disc %">
          <Input type="number" step="0.01" value={form.discPct} onChange={(e) => update('discPct', e.target.value)} />
        </FormField>
        <FormField label="Amount">
          <Input value={form.amount} readOnly align="right" className="bg-gray-50" />
        </FormField>
        <FormField label="Disc Amt">
          <Input value={form.discAmt} readOnly align="right" className="bg-gray-50" />
        </FormField>
        <FormField label="Amt Aft Disc">
          <Input value={form.amtAftDisc} readOnly align="right" className="bg-gray-50" />
        </FormField>
        <FormField label="Remarks" className="md:col-span-2">
          <Input value={form.remarks} onChange={(e) => update('remarks', e.target.value)} />
        </FormField>
        <div className="flex items-end pb-1">
          <Checkbox label="Map GL Code to All" checked={form.mapGlCodeToAll} onChange={(e) => update('mapGlCodeToAll', e.target.checked)} />
        </div>
        <div className="flex items-end gap-1.5 pb-0.5 md:col-span-1">
          {isEditing ? (
            <>
              <Button variant="primary" onClick={handleSaveEdit}>
                <Save size={12} /> Save
              </Button>
              <Button variant="secondary" onClick={onCancelEdit}>
                <X size={12} /> Cancel
              </Button>
            </>
          ) : (
            <>
              <Button variant="primary" onClick={handleAdd}>
                <Plus size={12} /> Add
              </Button>
              <Button variant="secondary" onClick={handleClear}>
                <Trash2 size={12} /> Clear
              </Button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
