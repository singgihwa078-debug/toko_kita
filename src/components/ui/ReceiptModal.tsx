import { Printer } from 'lucide-react';
import Modal from '@/components/ui/Modal';
import Button from '@/components/ui/Button';
import { formatCurrency, formatDateTime, paymentMethodLabel } from '@/lib/format';
import type { Sale, StoreSetting } from '@/types';

interface ReceiptModalProps {
    open: boolean;
    onClose: () => void;
    sale: Sale | null;
    store: StoreSetting | null;
}

export default function ReceiptModal({ open, onClose, sale, store }: ReceiptModalProps) {
    if (!sale) {
        return null;
    }

    const details = sale.details ?? [];

    const printReceipt = async () => {
        const receiptElement = document.getElementById('receipt-print');
        const printWindow = window.open('', '_blank', 'width=440,height=720');

        if (!receiptElement || !printWindow) {
            window.print();
            return;
        }

        const printDocument = printWindow.document;
        printDocument.open();
        printDocument.write('<!doctype html><html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Struk Transaksi</title></head><body></body></html>');
        printDocument.close();
        printDocument.body.innerHTML = receiptElement.outerHTML;

        const stylesheets = Array.from(document.querySelectorAll<HTMLLinkElement>('link[rel="stylesheet"]'));
        const stylesheetLoads = stylesheets.map((stylesheet) => new Promise<void>((resolve) => {
            const link = printDocument.createElement('link');
            link.rel = 'stylesheet';
            link.href = stylesheet.href;
            link.onload = () => resolve();
            link.onerror = () => resolve();
            printDocument.head.append(link);
            window.setTimeout(resolve, 1200);
        }));

        const printStyles = printDocument.createElement('style');
        printStyles.textContent = `
            @page { size: 80mm auto; margin: 0; }
            html, body { width: 80mm; min-width: 80mm; height: auto !important; min-height: 0 !important; margin: 0 !important; padding: 0 !important; overflow: visible !important; background: #fff !important; }
            body { padding: 4mm !important; }
            #receipt-print { position: static !important; inset: auto !important; width: 72mm !important; max-width: 72mm !important; height: auto !important; max-height: none !important; margin: 0 auto !important; padding: 0 !important; overflow: visible !important; }
            #receipt-print, #receipt-print * { visibility: visible !important; }
        `;
        printDocument.head.append(printStyles);

        await Promise.all(stylesheetLoads);
        printWindow.focus();
        printWindow.print();
        printWindow.close();
    };

    return (
        <Modal
            open={open}
            onClose={onClose}
            title="Struk Transaksi"
            subtitle={sale.invoice_number}
            size="sm"
            footer={
                <>
                    <Button variant="secondary" onClick={onClose}>
                        Tutup
                    </Button>
                    <Button onClick={() => void printReceipt()} icon={<Printer className="h-4 w-4" />}>
                        Cetak Struk
                    </Button>
                </>
            }
        >
            <div id="receipt-print" className="mx-auto max-w-[360px] bg-white text-[12px] text-slate-800">
                <div className="border-b border-dashed border-slate-300 pb-3 text-center">
                    <p className="text-base font-extrabold uppercase tracking-wide">{store?.store_name ?? 'NexaStore'}</p>
                    {store?.address && <p className="mt-1 text-[11px] leading-snug text-slate-500">{store.address}</p>}
                    {store?.phone && <p className="text-[11px] text-slate-500">Telp. {store.phone}</p>}
                </div>

                <div className="space-y-1 border-b border-dashed border-slate-300 py-3 text-[11px]">
                    <div className="flex justify-between gap-2">
                        <span className="text-slate-500">No. Invoice</span>
                        <span className="font-semibold">{sale.invoice_number}</span>
                    </div>
                    <div className="flex justify-between gap-2">
                        <span className="text-slate-500">Tanggal</span>
                        <span>{formatDateTime(sale.sale_date)}</span>
                    </div>
                    <div className="flex justify-between gap-2">
                        <span className="text-slate-500">Kasir</span>
                        <span>{sale.user?.name ?? '-'}</span>
                    </div>
                    <div className="flex justify-between gap-2">
                        <span className="text-slate-500">Pelanggan</span>
                        <span>{sale.customer?.name ?? 'Pelanggan Umum'}</span>
                    </div>
                </div>

                <div className="space-y-2 border-b border-dashed border-slate-300 py-3">
                    {details.map((detail) => (
                        <div key={detail.id}>
                            <p className="font-semibold">{detail.product_name ?? 'Produk'}</p>
                            <div className="flex justify-between text-[11px] text-slate-600">
                                <span>
                                    {detail.quantity} x {formatCurrency(detail.unit_price)}
                                </span>
                                <span>{formatCurrency(detail.subtotal)}</span>
                            </div>
                        </div>
                    ))}
                    {details.length === 0 && <p className="text-center text-slate-400">Tidak ada item.</p>}
                </div>

                <div className="space-y-1 border-b border-dashed border-slate-300 py-3">
                    <div className="flex justify-between">
                        <span className="text-slate-500">Subtotal</span>
                        <span>{formatCurrency(sale.subtotal)}</span>
                    </div>
                    {sale.discount > 0 && (
                        <div className="flex justify-between">
                            <span className="text-slate-500">Diskon</span>
                            <span>-{formatCurrency(sale.discount)}</span>
                        </div>
                    )}
                    <div className="flex justify-between">
                        <span className="text-slate-500">Pajak</span>
                        <span>{formatCurrency(sale.tax)}</span>
                    </div>
                    <div className="flex justify-between text-sm font-extrabold">
                        <span>Total</span>
                        <span>{formatCurrency(sale.total)}</span>
                    </div>
                    <div className="flex justify-between">
                        <span className="text-slate-500">Bayar ({paymentMethodLabel(sale.payment_method)})</span>
                        <span>{formatCurrency(sale.paid)}</span>
                    </div>
                    <div className="flex justify-between">
                        <span className="text-slate-500">Kembali</span>
                        <span>{formatCurrency(sale.change)}</span>
                    </div>
                </div>

                <div className="pt-3 text-center text-[10px] leading-relaxed text-slate-500">
                    <p>{store?.receipt_footer ?? 'Terima kasih telah berbelanja.'}</p>
                    <p className="mt-2 font-semibold">NexaStore POS</p>
                </div>
            </div>
        </Modal>
    );
}
