# POS Cashier Operational Workflow

## 1. Shift Opening (শিফট শুরু)
At the start of each business shift or counter handover:
1. The cashier navigates to **⚡ পয়েন্ট অব সেল (POS)**.
2. If no shift session is currently active, the cashier is prompted to open a shift.
3. The cashier counts the physical currency present in the cash drawer (e.g. ৳500 / 50,000 poisha).
4. The cashier enters the **Opening Float Amount (ড্রয়ারের শুরুর ক্যাশ)** and clicks **Start Shift (শিফট শুরু করুন)**.
5. The system records the opening timestamp, starting cash, and cashier identity in the database.

---

## 2. Fast Retail Checkout (খুচরা বিক্রয় প্রক্রিয়া)

### Step 2.1: Adding Items to Cart
- **Barcode Scanner**: Cashier scans item barcode. The scanner enters the barcode into the search input and automatically appends 1 unit to the cart.
- **Product Catalog Search**: Cashier types product name, SKU, or selects items from the visual catalog grid.
- **Quantity & Discount Adjustments**:
  - Quantity can be adjusted using `+` / `-` steppers.
  - Per-line discounts can be applied directly on high-margin items.
  - An overall order discount can be applied in the cart summary panel.

### Step 2.2: Customer Selection (গ্রাহক নির্বাচন)
- **Walk-in Customer (সাধারণ খরিদ্দার)**: Default mode for retail. No customer record is required for cash or bank payments.
- **Khata Registered Customer (রেজিস্টার্ড গ্রাহক)**: Required for Credit (বাকি) or Partial (নগদ + বাকি) sales. The cashier searches by customer name or mobile number.

### Step 2.3: Completing Payment (মূল্য পরিশোধ)
The cashier clicks **Proceed to Payment (মূল্য পরিশোধ)**:
1. **Cash Sale (নগদ বিক্রয়)**:
   - Cashier enters tendered cash (e.g., received ৳1,000 for a ৳850 bill).
   - System calculates and displays change due (৳150 / ১৫,০০০ poisha) in bold green.
   - Cashier clicks **Confirm Cash Sale (নগদ বিক্রয় নিশ্চিত করুন)**.
2. **Credit Sale (বাকি বিক্রয়)**:
   - System validates that a registered customer has been chosen.
   - Full invoice balance is transferred to Customer Accounts Receivable.
   - Cashier clicks **Confirm Credit Sale (বাকি বিক্রয় সম্পন্ন করুন)**.
3. **Partial Payment (আংশিক পরিশোধ)**:
   - Cashier enters the cash amount received immediately.
   - Remaining balance is recorded as customer credit in digital Khata.
   - Cashier clicks **Confirm Partial Sale**.
4. **Bank / Transfer**:
   - Recorded for internal bookkeeping (GL Account 1010).

---

## 3. Receipt Generation & Printing (রসিদ প্রিন্ট)
Upon checkout confirmation:
1. **Success Modal**: Shows receipt number (e.g. `RCP-20261108-001`), invoice number, and change due to return to customer.
2. **Thermal Print Option**: Clicking **Print Receipt (রসিদ প্রিন্ট)** opens the standard 80mm thermal receipt dialog with one click.
3. **A4 Invoice Option**: For bulk or B2B sales, the cashier can toggle to the complete A4 corporate tax invoice.
4. **Next Sale**: Clicking **New Sale (নতুন বিক্রয়)** clears the cart and resets focus to the barcode scanner for the next customer.

---

## 4. Shift Handover & Closing (শিফট সমাপ্তকরণ)
At the end of the shift:
1. Cashier opens the **Shift Session Modal (ক্যাশিয়ার শিফট সেশন)**.
2. The system displays automated shift totals:
   - Number of transactions registered.
   - Total sales volume.
   - Total cash collected into drawer.
   - Total credit sales booked.
3. Cashier counts physical cash in drawer and enters **Counted Drawer Cash (গণনাকৃত ক্যাশ ড্রয়ার ব্যালেন্স)**.
4. System automatically computes any drawer variance (Shortage / Overage) and logs it for store management review.
5. Cashier clicks **Close Shift (শিফট সমাপ্ত করুন)**.
