import 'package:flutter/material.dart';
import '../models/inventory_models.dart';

class ProductListTile extends StatelessWidget {
  final ProductModel product;
  final VoidCallback? onAdjustStock;
  final VoidCallback? onViewMovements;

  const ProductListTile({
    super.key,
    required this.product,
    this.onAdjustStock,
    this.onViewMovements,
  });

  String _formatCurrency(int minor) {
    return '৳${(minor / 100.0).toStringAsFixed(2)}';
  }

  @override
  Widget build(BuildContext context) {
    Color stockBadgeBg = const Color(0xFF10B981).withValues(alpha: 0.1);
    Color stockBadgeColor = const Color(0xFF059669);
    String stockBadgeText = 'স্টক: ${product.currentStockQuantity} ${product.unit}';

    if (product.isOutOfStock) {
      stockBadgeBg = const Color(0xFFEF4444).withValues(alpha: 0.1);
      stockBadgeColor = const Color(0xFFDC2626);
      stockBadgeText = 'স্টক শেষ';
    } else if (product.isLowStock) {
      stockBadgeBg = const Color(0xFFF59E0B).withValues(alpha: 0.1);
      stockBadgeColor = const Color(0xFFD97706);
      stockBadgeText = 'কম স্টক (${product.currentStockQuantity} ${product.unit})';
    }

    return Container(
      margin: const EdgeInsets.only(bottom: 10),
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: const Color(0xFFE2E8F0)),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              // Product Avatar
              Container(
                width: 44,
                height: 44,
                decoration: BoxDecoration(
                  color: const Color(0xFFF1F5F9),
                  borderRadius: BorderRadius.circular(10),
                ),
                child: const Center(
                  child: Text('📦', style: TextStyle(fontSize: 22)),
                ),
              ),
              const SizedBox(width: 12),
              // Name and SKU
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      product.displayName,
                      style: const TextStyle(
                        fontSize: 14,
                        fontWeight: FontWeight.w700,
                        color: Color(0xFF0F172A),
                      ),
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                    ),
                    if (product.nameBn != null && product.nameBn!.isNotEmpty && product.name != product.displayName)
                      Text(
                        product.name,
                        style: const TextStyle(
                          fontSize: 12,
                          color: Color(0xFF64748B),
                        ),
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                      ),
                    const SizedBox(height: 2),
                    Row(
                      children: [
                        Text(
                          'SKU: ${product.sku}',
                          style: const TextStyle(
                            fontSize: 11,
                            fontWeight: FontWeight.w500,
                            color: Color(0xFF64748B),
                          ),
                        ),
                        if (product.categoryName != null) ...[
                          const SizedBox(width: 8),
                          Text(
                            '• ${product.categoryName}',
                            style: const TextStyle(
                              fontSize: 11,
                              color: Color(0xFF94A3B8),
                            ),
                          ),
                        ],
                      ],
                    ),
                  ],
                ),
              ),
              // Stock Level Pill
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                decoration: BoxDecoration(
                  color: stockBadgeBg,
                  borderRadius: BorderRadius.circular(6),
                ),
                child: Text(
                  stockBadgeText,
                  style: TextStyle(
                    fontSize: 11,
                    fontWeight: FontWeight.w700,
                    color: stockBadgeColor,
                  ),
                ),
              ),
            ],
          ),
          const SizedBox(height: 10),
          const Divider(height: 1, color: Color(0xFFF1F5F9)),
          const SizedBox(height: 8),
          // Price and Valuation Row + Action Triggers
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    'বিক্রয়: ${_formatCurrency(product.sellingPriceMinor)} / ${product.unit}',
                    style: const TextStyle(
                      fontSize: 12,
                      fontWeight: FontWeight.w600,
                      color: Color(0xFF334155),
                    ),
                  ),
                  Text(
                    'স্টক মূল্য: ${_formatCurrency(product.stockValuationMinor)}',
                    style: const TextStyle(
                      fontSize: 11,
                      color: Color(0xFF64748B),
                    ),
                  ),
                ],
              ),
              Row(
                children: [
                  OutlinedButton(
                    onPressed: onAdjustStock,
                    style: OutlinedButton.styleFrom(
                      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
                      minimumSize: Size.zero,
                      tapTargetSize: MaterialTapTargetSize.shrinkWrap,
                      side: const BorderSide(color: Color(0xFFCBD5E1)),
                      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(8)),
                    ),
                    child: const Text(
                      'সমন্বয়',
                      style: TextStyle(fontSize: 11, fontWeight: FontWeight.w600, color: Color(0xFF334155)),
                    ),
                  ),
                  const SizedBox(width: 6),
                  IconButton(
                    icon: const Icon(Icons.history_rounded, size: 18, color: Color(0xFF64748B)),
                    padding: EdgeInsets.zero,
                    constraints: const BoxConstraints(),
                    onPressed: onViewMovements,
                  ),
                ],
              ),
            ],
          ),
        ],
      ),
    );
  }
}
