import { FormField } from '../ui/FormField';
import { Select } from '../ui/Select';
import { Input } from '../ui/Input';
import { Checkbox } from '../ui/Checkbox';
import { PORTS, VESSELS, EMPLOYEES, EQUIPMENT_LIST, MODELS, VENDORS, VENDOR_PICS, CURRENCIES, GST_OPTIONS } from '../../data/mockData';
import type { DirectPurchaseForm } from '../../types';
import type { FieldTag } from '../ui/FormField';

interface HeaderSectionProps {
  form: DirectPurchaseForm;
  onChange: (field: keyof DirectPurchaseForm, value: string) => void;
  highlightedFields?: string[];
  fieldStatus?: Record<string, FieldTag>;
}

export function HeaderSection({ form, onChange, highlightedFields = [], fieldStatus = {} }: HeaderSectionProps) {
  return (
    <div className="bg-white border border-gray-200 rounded-md p-3">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-x-4 gap-y-2">
        <FormField label="Direct Purchase Date" required>
          <Input type="date" value={form.directPurchaseDate} onChange={(e) => onChange('directPurchaseDate', e.target.value)} />
        </FormField>
        <FormField label="Port" required>
          <Select options={PORTS} placeholder="-- Select --" value={form.port} onChange={(e) => onChange('port', e.target.value)} />
        </FormField>
        <FormField label="Vessel" required>
          <Select options={VESSELS} placeholder="-- Select --" value={form.vessel} onChange={(e) => onChange('vessel', e.target.value)} />
        </FormField>
        <FormField label="Requested By" required>
          <Select options={EMPLOYEES} placeholder="-- Select --" value={form.requestedBy} onChange={(e) => onChange('requestedBy', e.target.value)} />
        </FormField>
        <FormField label="Equipment">
          <Select options={EQUIPMENT_LIST} placeholder="-- Select --" value={form.equipment} onChange={(e) => onChange('equipment', e.target.value)} />
        </FormField>
        <FormField label="Model">
          <Select options={MODELS} placeholder="-- Select --" value={form.model} onChange={(e) => onChange('model', e.target.value)} />
        </FormField>
        <FormField label="Vendor" required highlight={highlightedFields.includes('vendor')} tag={fieldStatus.vendor}>
          <Select options={VENDORS} placeholder="-- Select --" value={form.vendor} onChange={(e) => onChange('vendor', e.target.value)} />
        </FormField>
        <FormField label="Vendor PIC">
          <Select options={VENDOR_PICS} placeholder="-- Select --" value={form.vendorPic} onChange={(e) => onChange('vendorPic', e.target.value)} />
        </FormField>
        <FormField label="PIC Email">
          <Input type="email" placeholder="email@example.com" value={form.picEmail} onChange={(e) => onChange('picEmail', e.target.value)} />
        </FormField>
        <FormField label="Currency" required highlight={highlightedFields.includes('currency')} tag={fieldStatus.currency}>
          <Select options={CURRENCIES} placeholder="-- Select --" value={form.currency} onChange={(e) => onChange('currency', e.target.value)} />
        </FormField>
        <FormField label="Ex. Rate" required>
          <Input type="number" step="0.0001" placeholder="0.0000" value={form.exRate} onChange={(e) => onChange('exRate', e.target.value)} />
        </FormField>
        <FormField label="Disc %">
          <Input type="number" step="0.01" placeholder="0.00" value={form.discPct} onChange={(e) => onChange('discPct', e.target.value)} />
        </FormField>
        <FormField label="GST" required>
          <Select options={GST_OPTIONS} value={form.gstPct} onChange={(e) => onChange('gstPct', e.target.value)} />
        </FormField>
        <FormField label="Remarks" className="md:col-span-2" highlight={highlightedFields.includes('remarks')} tag={fieldStatus.remarks}>
          <Input placeholder="Enter remarks" value={form.remarks} onChange={(e) => onChange('remarks', e.target.value)} />
        </FormField>
        <div className="flex items-end pb-1">
          <Checkbox label="Map GL Code to All" />
        </div>
      </div>
    </div>
  );
}
