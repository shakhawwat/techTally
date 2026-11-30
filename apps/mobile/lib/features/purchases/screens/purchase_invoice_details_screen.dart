import 'package:flutter/material.dart';
import '../../../core/constants/app_constants.dart';
import '../../../core/localization/locale_controller.dart';
import '../../../core/utils/money_formatter.dart';
import '../../invoices/widgets/invoice_status_badge.dart';
import '../../invoices/widgets/payment_status_badge.dart';
import '../../invoices/widgets/invoice_totals_panel.dart';
import '../../invoices/widgets/printable_invoice_widget.dart';
import '../controllers/purchases_controller.dart';
import '../models/purchases_models.dart';
import 'record_supplier_payment_screen.dart';

class PurchaseInvoiceDetailsScreen extends StatefulWidget {
  final String businessId;
  final String businessName;
  final PurchaseInvoiceModel invoice;

  const PurchaseInvoiceDetailsScreen({
    super.key,
    required this.businessId,
    required this.businessName,
    required this.invoice,
  });

  @override
  State<PurchaseInvoiceDetailsScreen> createState() => _PurchaseInvoiceDetailsScreenState();
}

class _PurchaseInvoiceDetailsScreenState extends State<PurchaseInvoiceDetailsScreen> {
  final PurchasesController _controller = PurchasesController();
  final LocaleController _localeController = LocaleController();

  late PurchaseInvoiceModel _invoice;
  bool _isIssuing = false;
  String? _errorMessage;

  @override
  void initState() {
    super.initState();
    _invoice = widget.invoice;
  }

  Future<void> _issueInvoice() async {
    final lang = _localeController.currentLanguageCode;
    final isBn = lang == 'bn';

    setState(() {
      _isIssuing = true;
      _errorMessage = null;
    });

    try {
      final updated = await _controller.issueInvoice(widget.businessId, _invoice.publicId);
      if (mounted) {
        setState(() => _invoice = updated);
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text(isBn ? 'বিল সফলভাবে ইস্যু করা হয়েছে' : 'Bill issued successfully'),
            backgroundColor: AppConstants.successColor,
          ),
        );
      }
    } catch (e) {
      setState(() => _errorMessage = e.toString());
    } finally {
      if (mounted) setState(() => _isIssuing = false);
    }
  }

  void _showPrintDialog() {
    final lang = _localeController.currentLanguageCode;
    showDialog(
      context: context,
      builder: (_) => PrintableInvoiceWidget(
        invoiceNumber: _invoice.invoiceNumber,
        partnerName: _invoice.supplierName ?? (lang == 'bn' ? 'সাধারণ সরবরাহকারী' : 'Standard Supplier'),
        isCustomer: false,
        date: _invoice.purchaseDate.split('T')[0],
        dueDate: _invoice.dueDate.split('T')[0],
        paymentType: _invoice.paymentType,
        invoiceStatus: _invoice.invoiceStatus,
        paymentStatus: _invoice.paymentStatus,
        lineItems: _invoice.lineItems,
        subtotalMinor: _invoice.subtotalMinor,
        discountMinor: _invoice.discountMinor,
        taxMinor: _invoice.taxMinor,
        totalMinor: _invoice.totalMinor,
        paidMinor: _invoice.paidMinor,
        outstandingMinor: _invoice.outstandingMinor,
        notes: _invoice.description,
        businessName: widget.businessName,
        isBengali: lang == 'bn',
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final lang = _localeController.currentLanguageCode;
    final isBn = lang == 'bn';

    return Scaffold(
      backgroundColor: Colors.white,
      appBar: AppBar(
        title: Text(
          '#${_invoice.invoiceNumber}',
          style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 16),
        ),
        backgroundColor: Colors.white,
        foregroundColor: AppConstants.textPrimary,
        elevation: 0.5,
        actions: [
          IconButton(
            icon: const Icon(Icons.print_outlined),
            tooltip: isBn ? 'প্রিন্ট' : 'Print',
            onPressed: _showPrintDialog,
          ),
        ],
      ),
      body: SafeArea(
        child: SingleChildScrollView(
          padding: const EdgeInsets.all(16),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              if (_errorMessage != null)
                Container(
                  margin: const EdgeInsets.only(bottom: 16),
                  padding: const EdgeInsets.all(12),
                  decoration: BoxDecoration(
                    color: const Color(0xFFFEE2E2),
                    borderRadius: BorderRadius.circular(8),
                    border: Border.all(color: const Color(0xFFFECACA)),
                  ),
                  child: Text(
                    _errorMessage!,
                    style: const TextStyle(color: Color(0xFFDC2626), fontSize: 13),
                  ),
                ),

              // Header Status Row
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Row(
                    children: [
                      InvoiceStatusBadge(status: _invoice.invoiceStatus, isBengali: isBn),
                      const SizedBox(width: 8),
                      PaymentStatusBadge(status: _invoice.paymentStatus, isBengali: isBn),
                    ],
                  ),
                  Text(
                    '${isBn ? 'তারিখ: ' : 'Date: '}${_invoice.purchaseDate.split('T')[0]}',
                    style: const TextStyle(fontSize: 12, color: Color(0xFF64748B)),
                  ),
                ],
              ),

              const SizedBox(height: 16),

              // Supplier & Bill Info
              Container(
                padding: const EdgeInsets.all(14),
                decoration: BoxDecoration(
                  color: const Color(0xFFF8FAFC),
                  borderRadius: BorderRadius.circular(10),
                  border: Border.all(color: const Color(0xFFE2E8F0)),
                ),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      isBn ? 'সরবরাহকারী তথ্য' : 'Supplier Info',
                      style: const TextStyle(fontSize: 11, fontWeight: FontWeight.bold, color: Color(0xFF64748B)),
                    ),
                    const SizedBox(height: 4),
                    Text(
                      _invoice.supplierName ?? (isBn ? 'সাধারণ সরবরাহকারী' : 'Standard Supplier'),
                      style: const TextStyle(fontSize: 14, fontWeight: FontWeight.bold, color: Color(0xFF0F172A)),
                    ),
                    if (_invoice.supplierInvoiceReference != null) ...[
                      const SizedBox(height: 4),
                      Text(
                        'Ref: ${_invoice.supplierInvoiceReference}',
                        style: const TextStyle(fontSize: 12, color: Color(0xFF475569)),
                      ),
                    ],
                    const SizedBox(height: 8),
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Text(
                          '${isBn ? 'পেমেন্ট: ' : 'Type: '}${_invoice.paymentType}',
                          style: const TextStyle(fontSize: 12, color: Color(0xFF475569)),
                        ),
                        Text(
                          '${isBn ? 'মেয়াদ: ' : 'Due: '}${_invoice.dueDate.split('T')[0]}',
                          style: const TextStyle(fontSize: 12, color: Color(0xFF475569), fontWeight: FontWeight.w600),
                        ),
                      ],
                    ),
                  ],
                ),
              ),

              const SizedBox(height: 16),

              // Line Items
              Text(
                isBn ? 'ক্রয়কৃত আইটেম' : 'Purchased Items',
                style: const TextStyle(fontSize: 13, fontWeight: FontWeight.bold, color: Color(0xFF334155)),
              ),
              const SizedBox(height: 8),
              Container(
                decoration: BoxDecoration(
                  borderRadius: BorderRadius.circular(10),
                  border: Border.all(color: const Color(0xFFE2E8F0)),
                ),
                child: Column(
                  children: [
                    Container(
                      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
                      decoration: const BoxDecoration(
                        color: Color(0xFFF8FAFC),
                        borderRadius: BorderRadius.vertical(top: Radius.circular(9)),
                      ),
                      child: Row(
                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                        children: [
                          Text(isBn ? 'পণ্য' : 'Item', style: const TextStyle(fontSize: 11, fontWeight: FontWeight.bold, color: Color(0xFF475569))),
                          Text(isBn ? 'মোট' : 'Total', style: const TextStyle(fontSize: 11, fontWeight: FontWeight.bold, color: Color(0xFF475569))),
                        ],
                      ),
                    ),
                    ..._invoice.lineItems.map((item) {
                      return Padding(
                        padding: const EdgeInsets.all(12),
                        child: Row(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Expanded(
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Text(
                                    item.productName,
                                    style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 13, color: Color(0xFF0F172A)),
                                  ),
                                  Text(
                                    '${item.quantity} ${item.unit} × ${MoneyFormatter.formatPoisha(item.unitPriceMinor, isBengali: isBn)}',
                                    style: const TextStyle(fontSize: 11, color: Color(0xFF64748B)),
                                  ),
                                ],
                              ),
                            ),
                            Text(
                              MoneyFormatter.formatPoisha(item.lineTotalMinor, isBengali: isBn),
                              style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 13, color: Color(0xFF0F172A)),
                            ),
                          ],
                        ),
                      );
                    }),
                  ],
                ),
              ),

              const SizedBox(height: 16),

              // Totals Panel
              InvoiceTotalsPanel(
                subtotalMinor: _invoice.subtotalMinor,
                discountMinor: _invoice.discountMinor,
                taxMinor: _invoice.taxMinor,
                totalMinor: _invoice.totalMinor,
                paidMinor: _invoice.paidMinor,
                outstandingMinor: _invoice.outstandingMinor,
                isBengali: isBn,
              ),

              const SizedBox(height: 16),

              // Accounting Audit Trail
              Container(
                padding: const EdgeInsets.all(12),
                decoration: BoxDecoration(
                  color: const Color(0xFFF8FAFC),
                  borderRadius: BorderRadius.circular(10),
                  border: Border.all(color: const Color(0xFFE2E8F0)),
                ),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      isBn ? 'ডাবল এন্ট্রি ও স্টক ট্রেইল' : 'Audit Trail',
                      style: const TextStyle(fontSize: 10, fontWeight: FontWeight.bold, color: Color(0xFF64748B)),
                    ),
                    const SizedBox(height: 6),
                    Text('GL Journal: ${_invoice.journalPublicId ?? 'None'}', style: const TextStyle(fontSize: 11, color: Color(0xFF475569))),
                    if (_invoice.khataTransactionPublicId != null)
                      Text('Khata Ref: ${_invoice.khataTransactionPublicId}', style: const TextStyle(fontSize: 11, color: Color(0xFF475569))),
                    if (_invoice.cashTransactionPublicId != null)
                      Text('Cashbox Ref: ${_invoice.cashTransactionPublicId}', style: const TextStyle(fontSize: 11, color: Color(0xFF475569))),
                  ],
                ),
              ),

              const SizedBox(height: 24),

              // Actions
              if (_invoice.invoiceStatus == 'DRAFT')
                ElevatedButton(
                  onPressed: _isIssuing ? null : _issueInvoice,
                  style: ElevatedButton.styleFrom(
                    backgroundColor: const Color(0xFF059669),
                    foregroundColor: Colors.white,
                    padding: const EdgeInsets.symmetric(vertical: 14),
                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
                  ),
                  child: _isIssuing
                      ? const SizedBox(
                          height: 20,
                          width: 20,
                          child: CircularProgressIndicator(color: Colors.white, strokeWidth: 2),
                        )
                      : Text(
                          isBn ? 'বিল ইস্যু করুন' : 'Issue Bill',
                          style: const TextStyle(fontWeight: FontWeight.bold),
                        ),
                ),

              if (_invoice.invoiceStatus == 'ISSUED' && _invoice.outstandingMinor > 0)
                ElevatedButton(
                  onPressed: () async {
                    final updated = await Navigator.of(context).push<PurchaseInvoiceModel>(
                      MaterialPageRoute(
                        builder: (_) => RecordSupplierPaymentScreen(
                          businessId: widget.businessId,
                          invoice: _invoice,
                        ),
                      ),
                    );
                    if (updated != null && mounted) {
                      setState(() => _invoice = updated);
                    }
                  },
                  style: ElevatedButton.styleFrom(
                    backgroundColor: const Color(0xFF059669),
                    foregroundColor: Colors.white,
                    padding: const EdgeInsets.symmetric(vertical: 14),
                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
                  ),
                  child: Text(
                    isBn ? 'বিল পরিশোধ করুন' : 'Record Payout',
                    style: const TextStyle(fontWeight: FontWeight.bold),
                  ),
                ),
            ],
          ),
        ),
      ),
    );
  }
}
