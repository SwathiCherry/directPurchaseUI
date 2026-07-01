import { useState } from 'react';
import { ChevronDown, ChevronRight } from 'lucide-react';
import { FormField } from '../ui/FormField';
import { Input } from '../ui/Input';
import { Select } from '../ui/Select';
import { PORTS, VESSELS } from '../../data/mockData';
import type { DirectPurchaseForm } from '../../types';
import type { FieldTag } from '../ui/FormField';

interface DeliveryInfoSectionProps {
  form: DirectPurchaseForm;
  onChange: (field: keyof DirectPurchaseForm, value: string) => void;
  highlightedFields?: string[];
  fieldStatus?: Record<string, FieldTag>;
}

export function DeliveryInfoSection({ form, onChange, highlightedFields = [], fieldStatus = {} }: DeliveryInfoSectionProps) {
  const [open, setOpen] = useState(false);

  return (
    <div className="bg-white border border-gray-200 rounded-md overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="w-full flex items-center gap-1.5 px-3 py-2 bg-gray-50 hover:bg-gray-100 transition-colors"
      >
        {open ? <ChevronDown size={14} className="text-gray-600" /> : <ChevronRight size={14} className="text-gray-600" />}
        <span className="text-xs font-semibold text-gray-700">Delivery Info</span>
      </button>
      {open && (
        <div className="p-3 grid grid-cols-1 md:grid-cols-3 gap-x-4 gap-y-2">
          <FormField label="Account Date" highlight={highlightedFields.includes('accountDate')} tag={fieldStatus.accountDate}>
            <Input type="date" value={form.accountDate} onChange={(e) => onChange('accountDate', e.target.value)} />
          </FormField>
          <FormField label="Supplier Invoice No." highlight={highlightedFields.includes('supplierInvoiceNo')} tag={fieldStatus.supplierInvoiceNo}>
            <Input value={form.supplierInvoiceNo} onChange={(e) => onChange('supplierInvoiceNo', e.target.value)} />
          </FormField>
          <FormField label="Job Reference No." highlight={highlightedFields.includes('jobReferenceNo')} tag={fieldStatus.jobReferenceNo}>
            <Input value={form.jobReferenceNo} onChange={(e) => onChange('jobReferenceNo', e.target.value)} />
          </FormField>
          <FormField label="Supplier Invoice Amt" highlight={highlightedFields.includes('supplierInvoiceAmt')} tag={fieldStatus.supplierInvoiceAmt}>
            <Input type="number" step="0.01" value={form.supplierInvoiceAmt} onChange={(e) => onChange('supplierInvoiceAmt', e.target.value)} />
          </FormField>
          <FormField label="Location">
            <Select options={PORTS} placeholder="-- Select --" value={form.location} onChange={(e) => onChange('location', e.target.value)} />
          </FormField>
          <FormField label="Delivered Date" highlight={highlightedFields.includes('deliveredDate')} tag={fieldStatus.deliveredDate}>
            <Input type="date" value={form.deliveredDate} onChange={(e) => onChange('deliveredDate', e.target.value)} />
          </FormField>
          <FormField label="Supply Boat Co.">
            <Input value={form.supplyBoatCo} onChange={(e) => onChange('supplyBoatCo', e.target.value)} />
          </FormField>
          <FormField label="Supply Boat">
            <Select options={VESSELS} placeholder="-- Select --" value={form.supplyBoat} onChange={(e) => onChange('supplyBoat', e.target.value)} />
          </FormField>
          <FormField label="Contact PIC">
            <Input value={form.contactPic} onChange={(e) => onChange('contactPic', e.target.value)} />
          </FormField>
          <FormField label="Additional Info">
            <Input value={form.additionalInfo} onChange={(e) => onChange('additionalInfo', e.target.value)} />
          </FormField>
          <FormField label="Additional Info 2" className="md:col-span-2">
            <Input value={form.additionalInfo2} onChange={(e) => onChange('additionalInfo2', e.target.value)} />
          </FormField>
        </div>
      )}
    </div>
  );
}
