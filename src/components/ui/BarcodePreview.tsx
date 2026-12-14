import { encodeEan13 } from '@/lib/barcode';
import { Printer } from 'lucide-react';

export default function BarcodePreview({ value }: { value: string }) {
    const modules = encodeEan13(value);

    if (!modules) {
        return null;
    }

    const printBarcode = () => {
        const barcodeSvg = document.querySelector<SVGSVGElement>(`[aria-label="Barcode EAN-13 ${value}"]`);
        const printWindow = window.open('', '_blank', 'width=420,height=260');

        if (!barcodeSvg || !printWindow) {
            return;
        }

        printWindow.document.write(`<!doctype html><html lang="id"><head><title>Barcode ${value}</title><style>@page{margin:12mm}body{font-family:Arial,sans-serif;text-align:center;padding:24px}svg{width:280px;height:124px}p{font-family:monospace;font-size:16px;letter-spacing:4px;margin:4px}</style></head><body>${barcodeSvg.outerHTML}<p>${value}</p></body></html>`);
        printWindow.document.close();
        printWindow.focus();
        window.setTimeout(() => {
            printWindow.print();
            printWindow.close();
        }, 250);
    };

    return (
        <div className="inline-flex max-w-full flex-col items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2">
            <svg
                viewBox="0 0 117 52"
                role="img"
                aria-label={`Barcode EAN-13 ${value}`}
                className="h-[124px] w-[280px] max-w-full"
                preserveAspectRatio="none"
                width="280"
                height="124"
            >
                {modules.map((isBar, index) => isBar && (
                    <rect
                        key={index}
                        x={index + 11}
                        y="1"
                        width="1"
                        height={index < 3 || (index >= 45 && index < 50) || index >= 92 ? 50 : 44}
                        fill="#111827"
                    />
                ))}
            </svg>
            <span className="font-mono text-[11px] tracking-[0.2em] text-slate-700">{value}</span>
            <button
                type="button"
                onClick={printBarcode}
                className="inline-flex items-center gap-1.5 text-[11px] font-bold text-slate-600 hover:text-emerald-700"
            >
                <Printer className="h-3.5 w-3.5" /> Cetak barcode
            </button>
        </div>
    );
}
