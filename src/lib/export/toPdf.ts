// Browser print-to-PDF uses Chromium/HarfBuzz so Bengali conjuncts (যুক্তাক্ষর) and SolaimanLipi render sharply.
export function exportToPdf(): void {
  if (typeof window !== "undefined") {
    window.print();
  }
}
