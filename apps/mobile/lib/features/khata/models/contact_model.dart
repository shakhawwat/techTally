class ContactModel {
  final String id;
  final String businessId;
  final String name;
  final String? phone;
  final String? email;
  final String? address;
  final String contactType; // 'CUSTOMER', 'SUPPLIER', 'BOTH'
  final int receivableDueMinor;
  final int payableDueMinor;
  final int? creditLimitMinor;
  final String? notes;
  final bool isArchived;
  final DateTime createdAt;
  final DateTime updatedAt;

  ContactModel({
    required this.id,
    required this.businessId,
    required this.name,
    this.phone,
    this.email,
    this.address,
    required this.contactType,
    required this.receivableDueMinor,
    required this.payableDueMinor,
    this.creditLimitMinor,
    this.notes,
    required this.isArchived,
    required this.createdAt,
    required this.updatedAt,
  });

  bool get isCustomer => contactType == 'CUSTOMER' || contactType == 'BOTH';
  bool get isSupplier => contactType == 'SUPPLIER' || contactType == 'BOTH';
  bool get isBoth => contactType == 'BOTH';

  factory ContactModel.fromJson(Map<String, dynamic> json) {
    return ContactModel(
      id: json['id'] as String? ?? json['publicId'] as String? ?? '',
      businessId: json['businessId'] as String? ?? '',
      name: json['name'] as String? ?? '',
      phone: json['phone'] as String?,
      email: json['email'] as String?,
      address: json['address'] as String?,
      contactType: json['contactType'] as String? ?? 'CUSTOMER',
      receivableDueMinor: (json['receivableDueMinor'] as num?)?.toInt() ?? 0,
      payableDueMinor: (json['payableDueMinor'] as num?)?.toInt() ?? 0,
      creditLimitMinor: (json['creditLimitMinor'] as num?)?.toInt(),
      notes: json['notes'] as String?,
      isArchived: json['isArchived'] as bool? ?? false,
      createdAt: json['createdAt'] != null
          ? DateTime.tryParse(json['createdAt'].toString()) ?? DateTime.now()
          : DateTime.now(),
      updatedAt: json['updatedAt'] != null
          ? DateTime.tryParse(json['updatedAt'].toString()) ?? DateTime.now()
          : DateTime.now(),
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'id': id,
      'businessId': businessId,
      'name': name,
      'phone': phone,
      'email': email,
      'address': address,
      'contactType': contactType,
      'receivableDueMinor': receivableDueMinor,
      'payableDueMinor': payableDueMinor,
      'creditLimitMinor': creditLimitMinor,
      'notes': notes,
      'isArchived': isArchived,
      'createdAt': createdAt.toIso8601String(),
      'updatedAt': updatedAt.toIso8601String(),
    };
  }
}

class ContactBalanceModel {
  final String contactId;
  final String contactName;
  final String contactType;
  final int receivableDueMinor;
  final int payableDueMinor;
  final int netDueMinor;
  final DateTime asOf;

  ContactBalanceModel({
    required this.contactId,
    required this.contactName,
    required this.contactType,
    required this.receivableDueMinor,
    required this.payableDueMinor,
    required this.netDueMinor,
    required this.asOf,
  });

  factory ContactBalanceModel.fromJson(Map<String, dynamic> json) {
    return ContactBalanceModel(
      contactId: json['contactId'] as String? ?? '',
      contactName: json['contactName'] as String? ?? '',
      contactType: json['contactType'] as String? ?? 'CUSTOMER',
      receivableDueMinor: (json['receivableDueMinor'] as num?)?.toInt() ?? 0,
      payableDueMinor: (json['payableDueMinor'] as num?)?.toInt() ?? 0,
      netDueMinor: (json['netDueMinor'] as num?)?.toInt() ?? 0,
      asOf: json['asOf'] != null
          ? DateTime.tryParse(json['asOf'].toString()) ?? DateTime.now()
          : DateTime.now(),
    );
  }
}
