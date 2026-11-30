import 'package:flutter/material.dart';
import '../../../core/constants/app_constants.dart';
import '../controllers/cashbox_controller.dart';

class CashActionForms {
  static void showCashInSheet(
    BuildContext context, {
    required bool isBengali,
    required CashboxController controller,
  }) {
    final amountController = TextEditingController();
    final descController = TextEditingController();
    final payerController = TextEditingController();
    final refController = TextEditingController();
    bool loading = false;
    String? error;

    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(20)),
      ),
      builder: (ctx) {
        return StatefulBuilder(
          builder: (context, setModalState) {
            return Padding(
              padding: EdgeInsets.only(
                bottom: MediaQuery.of(context).viewInsets.bottom + 20,
                left: 20,
                right: 20,
                top: 20,
              ),
              child: SingleChildScrollView(
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Text(
                          isBengali ? 'টাকা জমা (ক্যাশ ইন)' : 'Record Cash In',
                          style: const TextStyle(fontSize: 18, fontWeight: FontWeight.bold),
                        ),
                        IconButton(
                          icon: const Icon(Icons.close),
                          onPressed: () => Navigator.of(ctx).pop(),
                        ),
                      ],
                    ),
                    if (error != null) ...[
                      const SizedBox(height: 8),
                      Text(error!, style: const TextStyle(color: Colors.red, fontSize: 12)),
                    ],
                    const SizedBox(height: 16),
                    TextField(
                      controller: amountController,
                      keyboardType: const TextInputType.numberWithOptions(decimal: true),
                      decoration: InputDecoration(
                        labelText: isBengali ? 'টাকার পরিমাণ (৳)*' : 'Amount (BDT)*',
                        border: const OutlineInputBorder(),
                        prefixText: '৳ ',
                      ),
                    ),
                    const SizedBox(height: 12),
                    TextField(
                      controller: descController,
                      decoration: InputDecoration(
                        labelText: isBengali ? 'বিবরণ' : 'Description',
                        border: const OutlineInputBorder(),
                        hintText: isBengali ? 'কাউন্টার ক্যাশ বিক্রি' : 'Cash sale',
                      ),
                    ),
                    const SizedBox(height: 12),
                    TextField(
                      controller: payerController,
                      decoration: InputDecoration(
                        labelText: isBengali ? 'প্রদানকারীর নাম' : 'Payer Name',
                        border: const OutlineInputBorder(),
                      ),
                    ),
                    const SizedBox(height: 12),
                    TextField(
                      controller: refController,
                      decoration: InputDecoration(
                        labelText: isBengali ? 'রসিদ / মেমো নং' : 'Receipt / Memo #',
                        border: const OutlineInputBorder(),
                      ),
                    ),
                    const SizedBox(height: 20),
                    ElevatedButton(
                      style: ElevatedButton.styleFrom(
                        backgroundColor: Colors.green.shade600,
                        foregroundColor: Colors.white,
                        padding: const EdgeInsets.symmetric(vertical: 14),
                        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
                      ),
                      onPressed: loading
                          ? null
                          : () async {
                              final amt = double.tryParse(amountController.text.trim()) ?? 0;
                              if (amt <= 0) {
                                setModalState(() => error = isBengali ? 'সঠিক টাকা লিখুন' : 'Enter valid amount');
                                return;
                              }
                              setModalState(() {
                                loading = true;
                                error = null;
                              });
                              final success = await controller.recordIncome(
                                amountPoisha: (amt * 100).round(),
                                description: descController.text.trim().isNotEmpty
                                    ? descController.text.trim()
                                    : (isBengali ? 'নগদ বিক্রি' : 'Cash Income'),
                                payerName: payerController.text.trim().isNotEmpty ? payerController.text.trim() : null,
                                receiptNumber: refController.text.trim().isNotEmpty ? refController.text.trim() : null,
                              );
                              if (success && ctx.mounted) {
                                Navigator.of(ctx).pop();
                              } else {
                                setModalState(() {
                                  loading = false;
                                  error = controller.errorMessage ?? 'Submission failed';
                                });
                              }
                            },
                      child: Text(
                        loading
                            ? (isBengali ? 'সংরক্ষণ হচ্ছে...' : 'Saving...')
                            : (isBengali ? 'জমা নিশ্চিত করুন' : 'Confirm Cash In'),
                        style: const TextStyle(fontWeight: FontWeight.bold),
                      ),
                    ),
                  ],
                ),
              ),
            );
          },
        );
      },
    );
  }

  static void showCashOutSheet(
    BuildContext context, {
    required bool isBengali,
    required CashboxController controller,
  }) {
    final amountController = TextEditingController();
    final descController = TextEditingController();
    final payeeController = TextEditingController();
    final refController = TextEditingController();
    String selectedCat = 'SNACKS';
    bool loading = false;
    String? error;

    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(20)),
      ),
      builder: (ctx) {
        return StatefulBuilder(
          builder: (context, setModalState) {
            return Padding(
              padding: EdgeInsets.only(
                bottom: MediaQuery.of(context).viewInsets.bottom + 20,
                left: 20,
                right: 20,
                top: 20,
              ),
              child: SingleChildScrollView(
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Text(
                          isBengali ? 'টাকা খরচ (ক্যাশ আউট)' : 'Record Cash Expense',
                          style: const TextStyle(fontSize: 18, fontWeight: FontWeight.bold),
                        ),
                        IconButton(
                          icon: const Icon(Icons.close),
                          onPressed: () => Navigator.of(ctx).pop(),
                        ),
                      ],
                    ),
                    if (error != null) ...[
                      const SizedBox(height: 8),
                      Text(error!, style: const TextStyle(color: Colors.red, fontSize: 12)),
                    ],
                    const SizedBox(height: 16),
                    TextField(
                      controller: amountController,
                      keyboardType: const TextInputType.numberWithOptions(decimal: true),
                      decoration: InputDecoration(
                        labelText: isBengali ? 'টাকার পরিমাণ (৳)*' : 'Amount (BDT)*',
                        border: const OutlineInputBorder(),
                        prefixText: '৳ ',
                      ),
                    ),
                    const SizedBox(height: 12),
                    DropdownButtonFormField<String>(
                      initialValue: selectedCat,
                      decoration: InputDecoration(
                        labelText: isBengali ? 'খরচের খাত' : 'Expense Category',
                        border: const OutlineInputBorder(),
                      ),
                      items: controller.categories.isNotEmpty
                          ? controller.categories
                              .map((c) => DropdownMenuItem(
                                    value: c.code,
                                    child: Text(isBengali ? c.nameBn : c.name),
                                  ))
                              .toList()
                          : const [
                              DropdownMenuItem(value: 'SNACKS', child: Text('নাস্তা ও আপ্যায়ন')),
                              DropdownMenuItem(value: 'RENT', child: Text('দোকান ভাড়া')),
                              DropdownMenuItem(value: 'UTILITIES', child: Text('বিদ্যুৎ ও গ্যাস বিল')),
                              DropdownMenuItem(value: 'SALARY', child: Text('কর্মচারী বেতন')),
                              DropdownMenuItem(value: 'TRANSPORT', child: Text('যাতায়াত ও ভাড়া')),
                              DropdownMenuItem(value: 'SUPPLIES', child: Text('স্টেশনারি ও প্যাকিং')),
                              DropdownMenuItem(value: 'MAINTENANCE', child: Text('মেরামত খরচ')),
                              DropdownMenuItem(value: 'OTHER', child: Text('অন্যান্য খরচ')),
                            ],
                      onChanged: (val) {
                        if (val != null) setModalState(() => selectedCat = val);
                      },
                    ),
                    const SizedBox(height: 12),
                    TextField(
                      controller: descController,
                      decoration: InputDecoration(
                        labelText: isBengali ? 'বিবরণ' : 'Description',
                        border: const OutlineInputBorder(),
                        hintText: isBengali ? 'দোকানের চা-নাস্তা খরচ' : 'Tea and snacks',
                      ),
                    ),
                    const SizedBox(height: 12),
                    TextField(
                      controller: payeeController,
                      decoration: InputDecoration(
                        labelText: isBengali ? 'গ্রহীতার নাম' : 'Payee Name',
                        border: const OutlineInputBorder(),
                      ),
                    ),
                    const SizedBox(height: 12),
                    TextField(
                      controller: refController,
                      decoration: InputDecoration(
                        labelText: isBengali ? 'রসিদ / ভাউচার নং' : 'Voucher / Bill #',
                        border: const OutlineInputBorder(),
                      ),
                    ),
                    const SizedBox(height: 20),
                    ElevatedButton(
                      style: ElevatedButton.styleFrom(
                        backgroundColor: Colors.red.shade600,
                        foregroundColor: Colors.white,
                        padding: const EdgeInsets.symmetric(vertical: 14),
                        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
                      ),
                      onPressed: loading
                          ? null
                          : () async {
                              final amt = double.tryParse(amountController.text.trim()) ?? 0;
                              if (amt <= 0) {
                                setModalState(() => error = isBengali ? 'সঠিক টাকা লিখুন' : 'Enter valid amount');
                                return;
                              }
                              setModalState(() {
                                loading = true;
                                error = null;
                              });
                              final success = await controller.recordExpense(
                                amountPoisha: (amt * 100).round(),
                                categoryCode: selectedCat,
                                description: descController.text.trim().isNotEmpty
                                    ? descController.text.trim()
                                    : (isBengali ? 'নগদ খরচ' : 'Cash Expense'),
                                payeeName: payeeController.text.trim().isNotEmpty ? payeeController.text.trim() : null,
                                receiptNumber: refController.text.trim().isNotEmpty ? refController.text.trim() : null,
                              );
                              if (success && ctx.mounted) {
                                Navigator.of(ctx).pop();
                              } else {
                                setModalState(() {
                                  loading = false;
                                  error = controller.errorMessage ?? 'Submission failed';
                                });
                              }
                            },
                      child: Text(
                        loading
                            ? (isBengali ? 'সংরক্ষণ হচ্ছে...' : 'Saving...')
                            : (isBengali ? 'খরচ নিশ্চিত করুন' : 'Confirm Cash Out'),
                        style: const TextStyle(fontWeight: FontWeight.bold),
                      ),
                    ),
                  ],
                ),
              ),
            );
          },
        );
      },
    );
  }

  static void showSessionSheet(
    BuildContext context, {
    required bool isBengali,
    required CashboxController controller,
  }) {
    final active = controller.summary?.activeSession;
    final isClosing = active != null;
    final amountController = TextEditingController();
    final notesController = TextEditingController();
    final reconController = TextEditingController();
    bool loading = false;
    String? error;

    final currentGlBalance = controller.summary?.currentCashBalancePoisha ?? 0;

    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(20)),
      ),
      builder: (ctx) {
        return StatefulBuilder(
          builder: (context, setModalState) {
            final countedAmt = double.tryParse(amountController.text.trim()) ?? 0;
            final countedPoisha = (countedAmt * 100).round();
            final variancePoisha = amountController.text.trim().isNotEmpty
                ? countedPoisha - currentGlBalance
                : 0;

            return Padding(
              padding: EdgeInsets.only(
                bottom: MediaQuery.of(context).viewInsets.bottom + 20,
                left: 20,
                right: 20,
                top: 20,
              ),
              child: SingleChildScrollView(
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Text(
                          isClosing
                              ? isBengali ? 'দিনের হিসাব বন্ধ (Closing)' : 'Close Day Session'
                              : isBengali ? 'দিনের হিসাব শুরু (Opening)' : 'Open Day Session',
                          style: const TextStyle(fontSize: 18, fontWeight: FontWeight.bold),
                        ),
                        IconButton(
                          icon: const Icon(Icons.close),
                          onPressed: () => Navigator.of(ctx).pop(),
                        ),
                      ],
                    ),
                    const SizedBox(height: 12),
                    Container(
                      padding: const EdgeInsets.all(12),
                      decoration: BoxDecoration(
                        color: Colors.grey.shade100,
                        borderRadius: BorderRadius.circular(10),
                      ),
                      child: Row(
                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                        children: [
                          Text(
                            isBengali ? 'সিস্টেমের লেজার ব্যালেন্স' : 'Ledger Expected Cash',
                            style: TextStyle(color: Colors.grey.shade700, fontSize: 13),
                          ),
                          Text(
                            '৳${(currentGlBalance / 100).toStringAsFixed(2)}',
                            style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 15),
                          ),
                        ],
                      ),
                    ),
                    if (error != null) ...[
                      const SizedBox(height: 8),
                      Text(error!, style: const TextStyle(color: Colors.red, fontSize: 12)),
                    ],
                    const SizedBox(height: 16),
                    TextField(
                      controller: amountController,
                      keyboardType: const TextInputType.numberWithOptions(decimal: true),
                      onChanged: (_) => setModalState(() {}),
                      decoration: InputDecoration(
                        labelText: isClosing
                            ? isBengali ? 'গণনা করা নগদ ক্যাশ (৳)*' : 'Counted Physical Cash (BDT)*'
                            : isBengali ? 'সকালের শুরুর নগদ ক্যাশ (৳)*' : 'Morning Opening Cash (BDT)*',
                        border: const OutlineInputBorder(),
                        prefixText: '৳ ',
                      ),
                    ),
                    if (amountController.text.trim().isNotEmpty) ...[
                      const SizedBox(height: 12),
                      Container(
                        padding: const EdgeInsets.all(10),
                        decoration: BoxDecoration(
                          color: variancePoisha == 0
                              ? Colors.green.shade50
                              : Colors.red.shade50,
                          borderRadius: BorderRadius.circular(8),
                          border: Border.all(
                            color: variancePoisha == 0
                                ? Colors.green.shade200
                                : Colors.red.shade200,
                          ),
                        ),
                        child: Text(
                          variancePoisha == 0
                              ? (isBengali ? '✓ ক্যাশ হিসাব সম্পূর্ণ মিলেছে' : '✓ Count matches Ledger')
                              : variancePoisha < 0
                                  ? (isBengali
                                      ? 'নগদ টাকায় ৳${(variancePoisha.abs() / 100).toStringAsFixed(2)} ঘাটতি'
                                      : 'Cash Shortage: ৳${(variancePoisha.abs() / 100).toStringAsFixed(2)}')
                                  : (isBengali
                                      ? 'নগদ টাকায় ৳${(variancePoisha / 100).toStringAsFixed(2)} উদ্বৃত্ত'
                                      : 'Cash Surplus: ৳${(variancePoisha / 100).toStringAsFixed(2)}'),
                          style: TextStyle(
                            fontWeight: FontWeight.bold,
                            color: variancePoisha == 0
                                ? Colors.green.shade800
                                : Colors.red.shade800,
                          ),
                        ),
                      ),
                    ],
                    const SizedBox(height: 12),
                    TextField(
                      controller: notesController,
                      decoration: InputDecoration(
                        labelText: isBengali ? 'মন্তব্য' : 'Notes',
                        border: const OutlineInputBorder(),
                      ),
                    ),
                    if (isClosing && variancePoisha != 0 && amountController.text.trim().isNotEmpty) ...[
                      const SizedBox(height: 12),
                      TextField(
                        controller: reconController,
                        decoration: InputDecoration(
                          labelText: isBengali ? 'পার্থক্য / ঘাটতির কারণ*' : 'Discrepancy Reason*',
                          border: const OutlineInputBorder(),
                        ),
                      ),
                    ],
                    const SizedBox(height: 20),
                    ElevatedButton(
                      style: ElevatedButton.styleFrom(
                        backgroundColor: isClosing ? Colors.orange.shade700 : AppConstants.primaryColor,
                        foregroundColor: Colors.white,
                        padding: const EdgeInsets.symmetric(vertical: 14),
                        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
                      ),
                      onPressed: loading
                          ? null
                          : () async {
                              final amt = double.tryParse(amountController.text.trim());
                              if (amt == null || amt < 0) {
                                setModalState(() => error = isBengali ? 'সঠিক টাকা লিখুন' : 'Enter valid amount');
                                return;
                              }
                              setModalState(() {
                                loading = true;
                                error = null;
                              });

                              final success = isClosing
                                  ? await controller.closeSession(
                                      sessionId: active.id,
                                      closingCountedPoisha: (amt * 100).round(),
                                      closingNotes: notesController.text.trim().isNotEmpty
                                          ? notesController.text.trim()
                                          : null,
                                      reconciliationNotes: reconController.text.trim().isNotEmpty
                                          ? reconController.text.trim()
                                          : null,
                                    )
                                  : await controller.openSession(
                                      openingCountedPoisha: (amt * 100).round(),
                                      openingNotes: notesController.text.trim().isNotEmpty
                                          ? notesController.text.trim()
                                          : null,
                                    );

                              if (success && ctx.mounted) {
                                Navigator.of(ctx).pop();
                              } else {
                                setModalState(() {
                                  loading = false;
                                  error = controller.errorMessage ?? 'Submission failed';
                                });
                              }
                            },
                      child: Text(
                        loading
                            ? (isBengali ? 'প্রক্রিয়াকরণ হচ্ছে...' : 'Processing...')
                            : isClosing
                                ? (isBengali ? 'হিসাব বন্ধ করুন' : 'Confirm Close')
                                : (isBengali ? 'সেশন শুরু করুন' : 'Confirm Open'),
                        style: const TextStyle(fontWeight: FontWeight.bold),
                      ),
                    ),
                  ],
                ),
              ),
            );
          },
        );
      },
    );
  }
}
