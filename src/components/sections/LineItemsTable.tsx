import { useState, useMemo } from 'react';
import { Search, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, Trash2, Pencil, Inbox } from 'lucide-react';
import { Input } from '../ui/Input';
import { Select } from '../ui/Select';
import { Button } from '../ui/Button';
import { ITEMS_PER_PAGE_OPTIONS } from '../../data/mockData';
import type { LineItem } from '../../types';
import type { FieldTag } from '../ui/FormField';

interface LineItemsTableProps {
  items: LineItem[];
  onDeleteItem: (id: string) => void;
  onEditItem: (id: string) => void;
  itemStatus?: Record<string, FieldTag>;
  editingId?: string | null;
}

const fmt = (n: number) =>
  n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export function LineItemsTable({ items, onDeleteItem, onEditItem, itemStatus = {}, editingId }: LineItemsTableProps) {
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (i) =>
        i.description.toLowerCase().includes(q) ||
        i.impaCode.toLowerCase().includes(q) ||
        i.partNo.toLowerCase().includes(q) ||
        i.glCode.toLowerCase().includes(q) ||
        i.remarks.toLowerCase().includes(q)
    );
  }, [items, search]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const start = (currentPage - 1) * pageSize;
  const pageItems = filtered.slice(start, start + pageSize);

  const handleSearch = (v: string) => {
    setSearch(v);
    setPage(1);
  };

  const handlePageSize = (v: string) => {
    setPageSize(Number(v));
    setPage(1);
  };

  return (
    <div className="bg-white border border-gray-200 rounded-md">
      <div className="px-3 py-2 border-b border-gray-200 bg-gray-50 flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-xs font-semibold text-gray-700">Line Items</h3>
        <div className="flex items-center gap-2">
          <div className="relative">
            <Search size={12} className="absolute left-2 top-1/2 -translate-y-1/2 text-gray-400" />
            <Input
              value={search}
              onChange={(e) => handleSearch(e.target.value)}
              placeholder="Search..."
              className="pl-7 w-48"
            />
          </div>
          <span className="text-xs text-gray-500">Items per page</span>
          <Select
            options={ITEMS_PER_PAGE_OPTIONS.map(String)}
            value={String(pageSize)}
            onChange={(e) => handlePageSize(e.target.value)}
            className="w-16"
          />
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-xs border-collapse">
          <thead>
            <tr className="bg-gray-100 text-gray-600 border-b border-gray-200">
              <th className="px-2 py-1.5 text-left font-semibold w-8">No</th>
              <th className="px-2 py-1.5 text-left font-semibold">IMPA Code</th>
              <th className="px-2 py-1.5 text-left font-semibold">Part No</th>
              <th className="px-2 py-1.5 text-left font-semibold min-w-[200px]">Description</th>
              <th className="px-2 py-1.5 text-left font-semibold">GL Code</th>
              <th className="px-2 py-1.5 text-left font-semibold">UOM</th>
              <th className="px-2 py-1.5 text-right font-semibold">Qty</th>
              <th className="px-2 py-1.5 text-right font-semibold">Unit Price</th>
              <th className="px-2 py-1.5 text-right font-semibold">Amt</th>
              <th className="px-2 py-1.5 text-right font-semibold">Disc %</th>
              <th className="px-2 py-1.5 text-right font-semibold">Disc Amt</th>
              <th className="px-2 py-1.5 text-right font-semibold">Amt Aft Disc</th>
              <th className="px-2 py-1.5 text-left font-semibold min-w-[120px]">Remarks</th>
              <th className="px-2 py-1.5 text-center font-semibold w-8">AI</th>
              <th className="px-2 py-1.5 text-center font-semibold w-20">Action</th>
            </tr>
          </thead>
          <tbody>
            {pageItems.length === 0 ? (
              <tr>
                <td colSpan={15} className="px-2 py-12">
                  <div className="flex flex-col items-center justify-center text-gray-400 gap-2">
                    <Inbox size={32} strokeWidth={1.5} />
                    <span className="text-sm">No line items found</span>
                    <span className="text-xs text-gray-400">
                      {search ? 'Try adjusting your search.' : 'Add items using the form above.'}
                    </span>
                  </div>
                </td>
              </tr>
            ) : (
              pageItems.map((item) => {
                const status = itemStatus[item.id] ?? 'none';
                const isEditing = editingId === item.id;
                return (
                <tr key={item.id} className={`border-b border-gray-100 transition-colors ${isEditing ? 'bg-blue-50 ring-1 ring-inset ring-blue-300' : 'hover:bg-blue-50/40'}`}>
                  <td className="px-2 py-1.5 text-gray-600">{item.serialNo}</td>
                  <td className="px-2 py-1.5 text-gray-700">{item.impaCode || '-'}</td>
                  <td className="px-2 py-1.5 text-gray-700">{item.partNo || '-'}</td>
                  <td className="px-2 py-1.5 text-gray-800">{item.description}</td>
                  <td className="px-2 py-1.5 text-gray-700">{item.glCode || '-'}</td>
                  <td className="px-2 py-1.5 text-gray-700">{item.uom || '-'}</td>
                  <td className="px-2 py-1.5 text-right text-gray-700">{fmt(item.qty)}</td>
                  <td className="px-2 py-1.5 text-right text-gray-700">{fmt(item.unitPrice)}</td>
                  <td className="px-2 py-1.5 text-right text-gray-700">{fmt(item.amt)}</td>
                  <td className="px-2 py-1.5 text-right text-gray-700">{item.discPct ? `${item.discPct}%` : '-'}</td>
                  <td className="px-2 py-1.5 text-right text-gray-700">{item.discountAmt ? fmt(item.discountAmt) : '-'}</td>
                  <td className="px-2 py-1.5 text-right font-medium text-gray-800">{fmt(item.amtAftDisc)}</td>
                  <td className="px-2 py-1.5 text-gray-600">{item.remarks || '-'}</td>
                  <td className="px-2 py-1.5 text-center">
                    {status === 'ai' && (
                      <span className="inline-flex px-1 py-px rounded text-[9px] font-medium bg-blue-100 text-blue-700 border border-blue-200">AI</span>
                    )}
                    {status === 'modified' && (
                      <span className="inline-flex px-1 py-px rounded text-[9px] font-medium bg-amber-100 text-amber-700 border border-amber-200">Mod</span>
                    )}
                  </td>
                  <td className="px-2 py-1.5 text-center">
                    <div className="inline-flex items-center gap-2">
                      <button
                        onClick={() => onEditItem(item.id)}
                        className="text-blue-500 hover:text-blue-700 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                        title="Edit item"
                        disabled={isEditing}
                      >
                        <Pencil size={13} />
                      </button>
                      <button
                        onClick={() => onDeleteItem(item.id)}
                        className="text-red-500 hover:text-red-700 transition-colors"
                        title="Delete item"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </td>
                </tr>
              );
              })
            )}
          </tbody>
        </table>
      </div>

      <div className="px-3 py-2 border-t border-gray-200 bg-gray-50 flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs text-gray-600">
          Showing {filtered.length === 0 ? 0 : start + 1} - {Math.min(start + pageSize, filtered.length)} of {filtered.length} items
        </span>
        <div className="flex items-center gap-1">
          <Button variant="ghost" size="sm" onClick={() => setPage(1)} disabled={currentPage === 1} className="px-1.5">
            <ChevronsLeft size={14} />
          </Button>
          <Button variant="ghost" size="sm" onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={currentPage === 1} className="px-1.5">
            <ChevronLeft size={14} />
          </Button>
          <span className="text-xs text-gray-600 px-2">
            Page {currentPage} of {totalPages}
          </span>
          <Button variant="ghost" size="sm" onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={currentPage === totalPages} className="px-1.5">
            <ChevronRight size={14} />
          </Button>
          <Button variant="ghost" size="sm" onClick={() => setPage(totalPages)} disabled={currentPage === totalPages} className="px-1.5">
            <ChevronsRight size={14} />
          </Button>
        </div>
      </div>
    </div>
  );
}
