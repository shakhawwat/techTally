import 'package:flutter/material.dart';
import '../../../core/constants/app_constants.dart';
import '../../../core/utils/money_formatter.dart';
import '../models/pos_models.dart';

class PosProductCard extends StatelessWidget {
  final PosProductModel product;
  final VoidCallback onAdd;
  final bool isBengali;

  const PosProductCard({
    super.key,
    required this.product,
    required this.onAdd,
    this.isBengali = true,
  });

  @override
  Widget build(BuildContext context) {
    final isOutOfStock =
        product.productType == 'PHYSICAL' && product.availableStock <= 0;

    return InkWell(
      onTap: isOutOfStock ? null : onAdd,
      borderRadius: BorderRadius.circular(12),
      child: Container(
        decoration: BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.circular(12),
          border: Border.all(
            color: isOutOfStock ? Colors.grey.shade300 : AppConstants.borderGray,
          ),
          boxShadow: [
            BoxShadow(
              color: Colors.black.withValues(alpha: 0.03),
              blurRadius: 4,
              offset: const Offset(0, 2),
            ),
          ],
        ),
        padding: const EdgeInsets.all(10),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  isBengali && product.nameBn != null && product.nameBn!.isNotEmpty
                      ? product.nameBn!
                      : product.name,
                  maxLines: 2,
                  overflow: TextOverflow.ellipsis,
                  style: TextStyle(
                    fontWeight: FontWeight.bold,
                    fontSize: 13,
                    color: isOutOfStock ? Colors.grey.shade500 : AppConstants.textPrimary,
                  ),
                ),
                const SizedBox(height: 2),
                Text(
                  'SKU: ${product.sku}',
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: TextStyle(fontSize: 10, color: Colors.grey.shade500),
                ),
              ],
            ),
            Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  MoneyFormatter.formatPoisha(product.sellingPriceMinor, isBengali: isBengali),
                  style: TextStyle(
                    fontWeight: FontWeight.w800,
                    fontSize: 14,
                    color: isOutOfStock ? Colors.grey.shade400 : const Color(0xFF0284C7),
                  ),
                ),
                const SizedBox(height: 4),
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    if (product.productType == 'SERVICE')
                      Text(
                        isBengali ? 'সার্ভিস' : 'Service',
                        style: const TextStyle(
                          fontSize: 10,
                          fontWeight: FontWeight.bold,
                          color: Color(0xFF7C3AED),
                        ),
                      )
                    else if (isOutOfStock)
                      Text(
                        isBengali ? 'স্টক শেষ' : 'Out of stock',
                        style: const TextStyle(
                          fontSize: 10,
                          fontWeight: FontWeight.bold,
                          color: Colors.red,
                        ),
                      )
                    else
                      Text(
                        '${product.availableStock} ${product.unit}',
                        style: TextStyle(
                          fontSize: 10,
                          fontWeight: FontWeight.w600,
                          color: product.isLowStock
                              ? const Color(0xFFD97706)
                              : const Color(0xFF059669),
                        ),
                      ),
                    Container(
                      width: 24,
                      height: 24,
                      decoration: BoxDecoration(
                        color: isOutOfStock
                            ? Colors.grey.shade200
                            : AppConstants.primaryColor.withValues(alpha: 0.12),
                        borderRadius: BorderRadius.circular(6),
                      ),
                      child: Icon(
                        Icons.add,
                        size: 16,
                        color: isOutOfStock
                            ? Colors.grey.shade400
                            : AppConstants.primaryColor,
                      ),
                    ),
                  ],
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }
}
