class UserModel {
  final String id;
  final String fullName;
  final String email;
  final String? phone;
  final String preferredLanguage;
  final String status;
  final bool emailVerified;
  final String? createdAt;

  const UserModel({
    required this.id,
    required this.fullName,
    required this.email,
    this.phone,
    required this.preferredLanguage,
    required this.status,
    required this.emailVerified,
    this.createdAt,
  });

  factory UserModel.fromJson(Map<String, dynamic> json) {
    return UserModel(
      id: json['id'] as String? ?? '',
      fullName: json['fullName'] as String? ?? '',
      email: json['email'] as String? ?? '',
      phone: json['phone'] as String?,
      preferredLanguage: json['preferredLanguage'] as String? ?? 'bn',
      status: json['status'] as String? ?? 'active',
      emailVerified: json['emailVerified'] as bool? ?? false,
      createdAt: json['createdAt'] as String?,
    );
  }

  Map<String, dynamic> toJson() => {
        'id': id,
        'fullName': fullName,
        'email': email,
        'phone': phone,
        'preferredLanguage': preferredLanguage,
        'status': status,
        'emailVerified': emailVerified,
        'createdAt': createdAt,
      };
}
