import 'package:flutter/material.dart';

class InvoiceStatusBadge extends StatelessWidget {
  final String status; // 'DRAFT', 'ISSUED', 'VOID'
  final bool isBengali;

  const InvoiceStatusBadge({
    super.key,
    required this.status,
    this.isBengali = true,
  });

  @override
  Widget build(BuildContext context) {
    Color bg = const Color(0xFFF1F5F9);
    Color color = const Color(0xFF475569);
    Color border = const Color(0xFFCBD5E1);
    String label = status;

    switch (status.toUpperCase()) {
      case 'ISSUED':
        label = isBengali ? 'ইস্যু করা' : 'ISSUED';
        bg = const Color(0xFFECFDF5);
        color = const Color(0xFF059669);
        border = const Color(0xFFA7F3D0);
        break;
      case 'DRAFT':
        label = isBengali ? 'খসড়া' : 'DRAFT';
        bg = const Color(0xFFFEF3C7);
        color = const Color(0xFFD97706);
        border = const Color(0xFFFDE68A);
        break;
      case 'VOID':
        label = isBengali ? 'বাতিল' : 'VOID';
        bg = const Color(0xFFFEE2E2);
        color = const Color(0xFFDC2626);
        border = const Color(0xFFFECACA);
        break;
    }

    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
      decoration: BoxDecoration(
        color: bg,
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: border),
      ),
      child: Text(
        label,
        style: TextStyle(
          color: color,
          fontSize: 10,
          fontWeight: FontWeight.bold,
          letterSpacing: 0.3,
        ),
      ),
    );
  }
}
