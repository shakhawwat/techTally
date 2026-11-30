class BusinessModel {
  final String id;
  final String name;
  final String businessType;
  final String? category;
  final String ownerUserId;
  final String? phone;
  final String? address;
  final String currency;
  final String timezone;
  final String preferredLanguage;
  final String status;
  final String? createdAt;

  const BusinessModel({
    required this.id,
    required this.name,
    required this.businessType,
    this.category,
    required this.ownerUserId,
    this.phone,
    this.address,
    required this.currency,
    required this.timezone,
    required this.preferredLanguage,
    required this.status,
    this.createdAt,
  });

  factory BusinessModel.fromJson(Map<String, dynamic> json) {
    return BusinessModel(
      id: json['id'] as String? ?? '',
      name: json['name'] as String? ?? '',
      businessType: json['businessType'] as String? ?? '',
      category: json['category'] as String?,
      ownerUserId: json['ownerUserId'] as String? ?? '',
      phone: json['phone'] as String?,
      address: json['address'] as String?,
      currency: json['currency'] as String? ?? 'BDT',
      timezone: json['timezone'] as String? ?? 'Asia/Dhaka',
      preferredLanguage: json['preferredLanguage'] as String? ?? 'bn',
      status: json['status'] as String? ?? 'active',
      createdAt: json['createdAt'] as String?,
    );
  }

  Map<String, dynamic> toJson() => {
        'id': id,
        'name': name,
        'businessType': businessType,
        'category': category,
        'ownerUserId': ownerUserId,
        'phone': phone,
        'address': address,
        'currency': currency,
        'timezone': timezone,
        'preferredLanguage': preferredLanguage,
        'status': status,
        'createdAt': createdAt,
      };
}
