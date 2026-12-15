import { useEffect, useRef } from 'react';

// Barcode scanners type the code quickly and press Enter, so a normal input works.
export default function BarcodeInput({ onScan, placeholder = 'Scan barcode / SKU / ISBN and press Enter' }) {
  const ref = useRef(null);
  useEffect(() => { ref.current?.focus(); }, []);
  return (
    <input ref={ref} className="input input-bordered w-full" placeholder={placeholder}
      onKeyDown={(e) => {
        if (e.key !== 'Enter') return;
        const v = e.currentTarget.value.trim();
        if (v) { onScan(v); e.currentTarget.value = ''; }
      }} />
  );
}
