import { fmt } from '../../utils/format';

interface TotalsFooterProps {
  totalQty: number;
  totalAmt: number;
  totalDiscAmt: number;
  totalAmtAftDisc: number;
  gstPct: string;
  gstAmt: number;
  grandTotal: number;
  currency: string;
}

export function TotalsFooter({
  totalQty,
  totalAmt,
  totalDiscAmt,
  totalAmtAftDisc,
  gstPct,
  gstAmt,
  grandTotal,
  currency,
}: TotalsFooterProps) {
  return (
    <div className="bg-white border border-gray-200 rounded-md p-3">
      <div className="flex justify-end">
        <div className="w-full md:w-80 space-y-1">
          <div className="flex justify-between text-xs">
            <span className="text-gray-600">Total Qty</span>
            <span className="font-medium text-gray-800">{fmt(totalQty)}</span>
          </div>
          <div className="flex justify-between text-xs">
            <span className="text-gray-600">Total Amount</span>
            <span className="font-medium text-gray-800">{currency} {fmt(totalAmt)}</span>
          </div>
          <div className="flex justify-between text-xs">
            <span className="text-gray-600">Total Discount</span>
            <span className="font-medium text-gray-800">{currency} {fmt(totalDiscAmt)}</span>
          </div>
          <div className="flex justify-between text-xs">
            <span className="text-gray-600">Amount After Discount</span>
            <span className="font-medium text-gray-800">{currency} {fmt(totalAmtAftDisc)}</span>
          </div>
          <div className="flex justify-between text-xs">
            <span className="text-gray-600">GST ({gstPct || '0%'})</span>
            <span className="font-medium text-gray-800">{currency} {fmt(gstAmt)}</span>
          </div>
          <div className="flex justify-between text-xs pt-1.5 mt-1.5 border-t border-gray-200">
            <span className="font-semibold text-gray-700">Grand Total</span>
            <span className="font-bold text-blue-700 text-sm">{currency} {fmt(grandTotal)}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
