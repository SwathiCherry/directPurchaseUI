export interface LineItem {
  id: string;
  serialNo: number;
  impaCode: string;
  partNo: string;
  description: string;
  glCode: string;
  uom: string;
  qty: number;
  unitPrice: number;
  amt: number;
  discPct: number;
  discountAmt: number;
  amtAftDisc: number;
  remarks: string;
}

export interface DirectPurchaseForm {
  directPurchaseDate: string;
  port: string;
  vessel: string;
  requestedBy: string;
  equipment: string;
  model: string;
  vendor: string;
  vendorPic: string;
  picEmail: string;
  currency: string;
  exRate: string;
  discPct: string;
  gstPct: string;
  remarks: string;
  accountDate: string;
  supplierInvoiceNo: string;
  jobReferenceNo: string;
  supplierInvoiceAmt: string;
  location: string;
  deliveredDate: string;
  supplyBoatCo: string;
  supplyBoat: string;
  contactPic: string;
  additionalInfo: string;
  additionalInfo2: string;
}

export interface DetailEntryForm {
  serialNo: string;
  impaCode: string;
  description: string;
  qty: string;
  uom: string;
  unitPrice: string;
  glCodeDescription: string;
  glCode: string;
  discPct: string;
  amount: string;
  discAmt: string;
  amtAftDisc: string;
  remarks: string;
  mapGlCodeToAll: boolean;
}
