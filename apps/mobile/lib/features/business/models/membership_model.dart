class BusinessMembershipModel {
  final String businessId;
  final String userId;
  final String role;
  final String status;
  final List<String> permissions;
  final String joinedAt;

  const BusinessMembershipModel({
    required this.businessId,
    required this.userId,
    required this.role,
    required this.status,
    required this.permissions,
    required this.joinedAt,
  });

  factory BusinessMembershipModel.fromJson(Map<String, dynamic> json) {
    final permsRaw = json['permissions'] as List<dynamic>? ?? [];
    return BusinessMembershipModel(
      businessId: json['businessId'] as String? ?? '',
      userId: json['userId'] as String? ?? '',
      role: json['role'] as String? ?? 'VIEWER',
      status: json['status'] as String? ?? 'active',
      permissions: permsRaw.map((e) => e.toString()).toList(),
      joinedAt: json['joinedAt'] as String? ?? '',
    );
  }

  bool hasPermission(String permission) => permissions.contains(permission);
  bool get isOwner => role == 'OWNER';
  bool get isManager => role == 'MANAGER' || role == 'OWNER';
}
