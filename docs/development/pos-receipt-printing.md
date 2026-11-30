# POS Receipt & Thermal Printing Guide

## 1. Printing Formats & Standards

techyTally supports two standard receipt printing formats:
1. **80mm Thermal Receipt (ESC/POS compatible standard)**: Optimized for fast point-of-sale receipt printers (Epson, Citizen, Star Micronics, Xprinter, Rongta).
2. **Standard A4 Invoice**: Designed for full-sheet customer invoices, corporate accounts, and wholesale records.

---

## 2. 80mm Thermal Receipt Specifications

### Dimensions & Styling:
- **Paper Width**: 80mm (effective printable width: 72mm / ~280px–300px at 203 DPI).
- **CSS Media Rule**: `@media print` with custom `@page { size: 80mm auto; margin: 0; }`.
- **Font Stack**: System sans-serif with fallback to Unicode Bengali fonts (`Kalpurush`, `SolaimanLipi`, `system-ui`) to guarantee crisp Bengali glyph rendering without character clipping.
- **Color**: Pure Monochrome (`#000000` text on `#FFFFFF` paper) for high-contrast thermal heating.

### Layout Hierarchy:
```
+------------------------------------------+
|          [BUSINESS NAME]                 |
|       খুচরা বিক্রয় রসিদ (Sales Receipt)  |
|         ফোন: 01700-000000                |
+------------------------------------------+
| রসিদ নং: RCP-20261108-001                |
| চালান নং: INV-20261108-001               |
| তারিখ: 2026-11-08 14:32                  |
| ক্যাশিয়ার: কাউন্টার ১                    |
| গ্রাহক: সাধারণ খরিদ্দার (Walk-in)        |
+------------------------------------------+
| পণ্য                সংখ্যা   দর    মোট    |
| ---------------------------------------- |
| মিনিকেট চাল ২৫ কেজি    ২    ১৭৫০  ৩৫০০    |
| সয়াবিন তেল ৫ লিটার    ১     ৮৫০   ৮৫০    |
+------------------------------------------+
| সাবটোটাল:                        ৳ ৪,৩৫০ |
| ছাড়:                              -৳ ১০০ |
| ---------------------------------------- |
| সর্বমোট:                         ৳ ৪,২৫০ |
| পরিশোধিত (ক্যাশ):                 ৳ ৫,০০০ |
| ফেরত (Change Due):                 ৳ ৭৫০ |
+------------------------------------------+
|         ধন্যবাদ! আবার আসবেন।              |
|        techyTally দ্বারা চালিত           |
+------------------------------------------+
```

---

## 3. Web Printing Architecture (`apps/web`)

In `apps/web/src/features/pos/components/ReceiptModal.tsx`:
- Triggering `window.print()` isolates the receipt container and hides navigational chrome, buttons, sidebars, and modals via `@media print`.
- Printable wrapper styles:
  ```css
  @media print {
    body * {
      visibility: hidden;
    }
    #printable-receipt, #printable-receipt * {
      visibility: visible;
    }
    #printable-receipt {
      position: absolute;
      left: 0;
      top: 0;
      width: 80mm;
      margin: 0;
      padding: 4mm;
    }
  }
  ```

---

## 4. Mobile Printing Integration (`apps/mobile`)

In `apps/mobile/lib/features/pos/screens/pos_receipt_screen.dart`:
- Digital receipt renders directly on mobile screen with responsive constraints (max width 420px).
- Integrates with Android and iOS system print dialogs via `Printing.layoutPdf` or standard share intent.
- Receipts include cryptographic/authoritative checkout IDs and invoice numbers for instant warranty verification.
