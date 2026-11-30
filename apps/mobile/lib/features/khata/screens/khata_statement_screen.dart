import 'package:flutter/material.dart';
import '../../../core/localization/app_strings.dart';
import '../../../core/localization/locale_controller.dart';
import '../../../core/utils/money_formatter.dart';
import '../models/contact_model.dart';
import '../models/khata_transaction_model.dart';
import '../controllers/khata_controller.dart';

class KhataStatementScreen extends StatefulWidget {
  final ContactModel contact;

  const KhataStatementScreen({super.key, required this.contact});

  @override
  State<KhataStatementScreen> createState() => _KhataStatementScreenState();
}

class _KhataStatementScreenState extends State<KhataStatementScreen> {
  ContactStatementModel? _statement;
  bool _isLoading = true;
  String? _errorMsg;

  @override
  void initState() {
    super.initState();
    _loadStatement();
  }

  Future<void> _loadStatement() async {
    setState(() {
      _isLoading = true;
      _errorMsg = null;
    });

    try {
      final s = await KhataController().getContactStatement(widget.contact.id);
      if (mounted) {
        setState(() {
          _statement = s;
          _isLoading = false;
        });
      }
    } catch (e) {
      if (mounted) {
        setState(() {
          _errorMsg = e.toString().replaceFirst('ApiException: ', '').replaceFirst('Exception: ', '');
          _isLoading = false;
        });
      }
    }
  }

  Future<void> _confirmReversal(KhataStatementEntryModel entry) async {
    final loc = LocaleController().currentLanguageCode;
    final reasonController = TextEditingController();

    final confirmed = await showDialog<bool>(
      context: context,
      builder: (ctx) {
        return AlertDialog(
          title: Text(AppStrings.tr('khata_reversal_title', locale: loc), style: const TextStyle(fontWeight: FontWeight.w700)),
          content: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(AppStrings.tr('khata_reversal_confirm', locale: loc), style: const TextStyle(fontSize: 13, color: Color(0xFF475569))),
              const SizedBox(height: 16),
              TextField(
                controller: reasonController,
                decoration: InputDecoration(
                  labelText: AppStrings.tr('khata_reversal_reason', locale: loc),
                  hintText: 'ভুল এন্ট্রি সংশোধন',
                  border: OutlineInputBorder(borderRadius: BorderRadius.circular(8)),
                ),
              ),
            ],
          ),
          actions: [
            TextButton(
              onPressed: () => Navigator.of(ctx).pop(false),
              child: Text(AppStrings.tr('cancel', locale: loc)),
            ),
            ElevatedButton(
              onPressed: () {
                if (reasonController.text.trim().isNotEmpty) {
                  Navigator.of(ctx).pop(true);
                }
              },
              style: ElevatedButton.styleFrom(backgroundColor: const Color(0xFFDC2626), foregroundColor: Colors.white),
              child: Text(AppStrings.tr('khata_reversal_btn', locale: loc)),
            ),
          ],
        );
      },
    );

    if (confirmed == true && reasonController.text.trim().isNotEmpty) {
      try {
        await KhataController().reverseTransaction(
          transactionId: entry.id,
          reason: reasonController.text.trim(),
        );
        await _loadStatement();
        if (mounted) {
          ScaffoldMessenger.of(context).showSnackBar(
            const SnackBar(content: Text('লেনদেনটি সফলভাবে বাতিল করা হয়েছে')),
          );
        }
      } catch (e) {
        if (mounted) {
          ScaffoldMessenger.of(context).showSnackBar(
            SnackBar(content: Text(e.toString().replaceFirst('ApiException: ', ''))),
          );
        }
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    return ListenableBuilder(
      listenable: LocaleController(),
      builder: (context, _) {
        final loc = LocaleController().currentLanguageCode;
        final isBn = loc == 'bn';

        return Scaffold(
          appBar: AppBar(
            title: Text('${widget.contact.name} — ${AppStrings.tr('khata_statement_btn', locale: loc)}'),
            backgroundColor: Colors.white,
            foregroundColor: const Color(0xFF0F172A),
            elevation: 0.5,
            actions: [
              IconButton(
                icon: const Icon(Icons.refresh),
                onPressed: _loadStatement,
              ),
            ],
          ),
          body: _isLoading
              ? const Center(child: CircularProgressIndicator())
              : _errorMsg != null
                  ? Center(child: Text(_errorMsg!, style: const TextStyle(color: Colors.red)))
                  : _statement == null
                      ? Center(child: Text(AppStrings.tr('khata_empty_statement', locale: loc)))
                      : Column(
                          children: [
                            // Header Summary Card
                            Container(
                              padding: const EdgeInsets.all(16),
                              margin: const EdgeInsets.all(16),
                              decoration: BoxDecoration(
                                color: const Color(0xFFF8FAFC),
                                borderRadius: BorderRadius.circular(12),
                                border: Border.all(color: const Color(0xFFE2E8F0)),
                              ),
                              child: Row(
                                mainAxisAlignment: MainAxisAlignment.spaceAround,
                                children: [
                                  _buildSummaryCol(
                                    AppStrings.tr('khata_opening_balance', locale: loc),
                                    _statement!.openingBalanceMinor,
                                    isBn,
                                    const Color(0xFF475569),
                                  ),
                                  _buildSummaryCol(
                                    AppStrings.tr('khata_total_debit', locale: loc),
                                    _statement!.totalDebitsMinor,
                                    isBn,
                                    const Color(0xFFDC2626),
                                  ),
                                  _buildSummaryCol(
                                    AppStrings.tr('khata_total_credit', locale: loc),
                                    _statement!.totalCreditsMinor,
                                    isBn,
                                    const Color(0xFF059669),
                                  ),
                                  _buildSummaryCol(
                                    AppStrings.tr('khata_closing_balance', locale: loc),
                                    _statement!.closingBalanceMinor,
                                    isBn,
                                    const Color(0xFF0284C7),
                                  ),
                                ],
                              ),
                            ),

                            // Transactions Ledger Table / List
                            Expanded(
                              child: _statement!.entries.isEmpty
                                  ? Center(child: Text(AppStrings.tr('khata_empty_statement', locale: loc)))
                                  : ListView.separated(
                                      padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
                                      itemCount: _statement!.entries.length,
                                      separatorBuilder: (_, __) => const Divider(height: 1, color: Color(0xFFF1F5F9)),
                                      itemBuilder: (context, index) {
                                        final entry = _statement!.entries[index];
                                        return _buildLedgerRow(entry, isBn, loc);
                                      },
                                    ),
                            ),
                          ],
                        ),
        );
      },
    );
  }

  Widget _buildSummaryCol(String label, int minor, bool isBn, Color color) {
    return Column(
      children: [
        Text(label, style: const TextStyle(fontSize: 11, color: Color(0xFF64748B), fontWeight: FontWeight.w500)),
        const SizedBox(height: 4),
        Text(
          MoneyFormatter.formatPoisha(minor, isBengali: isBn),
          style: TextStyle(fontSize: 13, fontWeight: FontWeight.w700, color: color),
        ),
      ],
    );
  }

  Widget _buildLedgerRow(KhataStatementEntryModel entry, bool isBn, String loc) {
    final isReversal = entry.isReversed;
    final hasDebit = entry.debitMinor > 0;

    return InkWell(
      onLongPress: entry.isReversed ? null : () => _confirmReversal(entry),
      child: Container(
        padding: const EdgeInsets.symmetric(vertical: 12, horizontal: 8),
        color: isReversal ? const Color(0xFFFEF2F2).withValues(alpha: 0.5) : Colors.transparent,
        child: Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            // Date & Ref
            SizedBox(
              width: 75,
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    '${entry.date.day}/${entry.date.month}',
                    style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w700, color: Color(0xFF0F172A)),
                  ),
                  if (entry.reference.isNotEmpty)
                    Text(
                      entry.reference,
                      style: const TextStyle(fontSize: 10, color: Color(0xFF94A3B8)),
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                    ),
                ],
              ),
            ),

            // Description & Type Badge
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    entry.description.isNotEmpty ? entry.description : entry.transactionType,
                    style: TextStyle(
                      fontSize: 13,
                      fontWeight: FontWeight.w600,
                      decoration: isReversal ? TextDecoration.lineThrough : null,
                      color: isReversal ? const Color(0xFF94A3B8) : const Color(0xFF1E293B),
                    ),
                  ),
                  const SizedBox(height: 2),
                  Row(
                    children: [
                      Container(
                        padding: const EdgeInsets.symmetric(horizontal: 5, vertical: 1),
                        decoration: BoxDecoration(
                          color: const Color(0xFFF1F5F9),
                          borderRadius: BorderRadius.circular(4),
                        ),
                        child: Text(
                          entry.transactionType,
                          style: const TextStyle(fontSize: 9, fontWeight: FontWeight.w600, color: Color(0xFF64748B)),
                        ),
                      ),
                      if (isReversal) ...[
                        const SizedBox(width: 4),
                        Container(
                          padding: const EdgeInsets.symmetric(horizontal: 5, vertical: 1),
                          decoration: BoxDecoration(
                            color: const Color(0xFFFEE2E2),
                            borderRadius: BorderRadius.circular(4),
                          ),
                          child: const Text('বাতিল', style: TextStyle(fontSize: 9, fontWeight: FontWeight.w700, color: Color(0xFFDC2626))),
                        ),
                      ],
                    ],
                  ),
                ],
              ),
            ),

            // Amount Column (Debit or Credit)
            Column(
              crossAxisAlignment: CrossAxisAlignment.end,
              children: [
                if (hasDebit)
                  Text(
                    '+${MoneyFormatter.formatPoisha(entry.debitMinor, isBengali: isBn)}',
                    style: TextStyle(
                      fontSize: 13,
                      fontWeight: FontWeight.w700,
                      color: isReversal ? const Color(0xFF94A3B8) : const Color(0xFFDC2626),
                      decoration: isReversal ? TextDecoration.lineThrough : null,
                    ),
                  )
                else
                  Text(
                    '-${MoneyFormatter.formatPoisha(entry.creditMinor, isBengali: isBn)}',
                    style: TextStyle(
                      fontSize: 13,
                      fontWeight: FontWeight.w700,
                      color: isReversal ? const Color(0xFF94A3B8) : const Color(0xFF059669),
                      decoration: isReversal ? TextDecoration.lineThrough : null,
                    ),
                  ),
                const SizedBox(height: 2),
                Text(
                  '${AppStrings.tr('khata_running_balance', locale: loc)}: ${MoneyFormatter.formatPoisha(entry.runningBalanceMinor, isBengali: isBn)}',
                  style: const TextStyle(fontSize: 11, color: Color(0xFF64748B)),
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }
}
