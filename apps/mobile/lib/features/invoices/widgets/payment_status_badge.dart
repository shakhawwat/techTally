import 'package:flutter/material.dart';

class PaymentStatusBadge extends StatelessWidget {
  final String status; // 'PAID', 'PARTIALLY_PAID', 'UNPAID'
  final bool isBengali;

  const PaymentStatusBadge({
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
      case 'PAID':
        label = isBengali ? 'পরিশোধিত' : 'PAID';
        bg = const Color(0xFFECFDF5);
        color = const Color(0xFF059669);
        border = const Color(0xFFA7F3D0);
        break;
      case 'PARTIALLY_PAID':
        label = isBengali ? 'আংশিক পরিশোধ' : 'PARTIALLY PAID';
        bg = const Color(0xFFEFF6FF);
        color = const Color(0xFF2563EB);
        border = const Color(0xFFBFDBFE);
        break;
      case 'UNPAID':
        label = isBengali ? 'বকেয়া' : 'UNPAID';
        bg = const Color(0xFFFEF2F2);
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
