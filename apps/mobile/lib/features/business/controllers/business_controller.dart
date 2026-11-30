import 'package:flutter/foundation.dart';
import '../../../core/network/api_client.dart';
import '../../../core/offline/cache_encryption_service.dart';
import '../../../core/storage/secure_storage_service.dart';
import '../models/business_model.dart';
import '../models/membership_model.dart';

class BusinessController extends ChangeNotifier {
  static final BusinessController _instance = BusinessController._internal();
  factory BusinessController() => _instance;

  final ApiClient _api = ApiClient();
  final SecureStorageService _storage = SecureStorageService();

  List<BusinessModel> _businesses = [];
  BusinessModel? _activeBusiness;
  BusinessMembershipModel? _activeMembership;
  bool _isLoading = false;
  String? _errorMessage;

  BusinessController._internal();

  List<BusinessModel> get businesses => _businesses;
  BusinessModel? get activeBusiness => _activeBusiness;
  BusinessMembershipModel? get activeMembership => _activeMembership;
  bool get isLoading => _isLoading;
  String? get errorMessage => _errorMessage;
  bool get hasBusinesses => _businesses.isNotEmpty;

  void clear() {
    CacheEncryptionService().clearMemoryKey();
    _businesses = [];
    _activeBusiness = null;
    _activeMembership = null;
    _errorMessage = null;
    _api.setActiveBusinessId(null);
    notifyListeners();
  }

  Future<void> loadBusinesses() async {
    _isLoading = true;
    _errorMessage = null;
    notifyListeners();

    try {
      final res = await _api.get('/businesses');
      final data = res['data'] as Map<String, dynamic>? ?? {};
      final items = data['items'] as List<dynamic>? ?? [];

      _businesses = items.map((e) => BusinessModel.fromJson(e as Map<String, dynamic>)).toList();

      if (_businesses.isNotEmpty) {
        final savedBizId = await _storage.read('active_business_id');
        BusinessModel? matched;
        if (savedBizId != null) {
          matched = _businesses.cast<BusinessModel?>().firstWhere(
                (b) => b?.id == savedBizId,
                orElse: () => null,
              );
        }

        _activeBusiness = matched ?? _businesses.first;
        _api.setActiveBusinessId(_activeBusiness!.id);
        await _storage.write('active_business_id', _activeBusiness!.id);

        await _loadActiveMembership(_activeBusiness!.id);
      } else {
        _activeBusiness = null;
        _activeMembership = null;
        _api.setActiveBusinessId(null);
      }

      _isLoading = false;
      notifyListeners();
    } on ApiException catch (e) {
      _isLoading = false;
      _errorMessage = e.message;
      notifyListeners();
    } catch (_) {
      _isLoading = false;
      _errorMessage = 'Could not load business details.';
      notifyListeners();
    }
  }

  Future<void> switchBusiness(BusinessModel business) async {
    CacheEncryptionService().clearMemoryKey();
    _activeBusiness = business;
    _api.setActiveBusinessId(business.id);
    await _storage.write('active_business_id', business.id);
    notifyListeners();

    await _loadActiveMembership(business.id);
  }

  Future<bool> createBusiness({
    required String name,
    required String businessType,
    String? category,
    String? phone,
    String? address,
    String preferredLanguage = 'bn',
  }) async {
    _isLoading = true;
    _errorMessage = null;
    notifyListeners();

    try {
      final res = await _api.post(
        '/businesses',
        body: {
          'name': name.trim(),
          'businessType': businessType.trim(),
          if (category != null && category.isNotEmpty) 'category': category.trim(),
          if (phone != null && phone.isNotEmpty) 'phone': phone.trim(),
          if (address != null && address.isNotEmpty) 'address': address.trim(),
          'currency': 'BDT',
          'timezone': 'Asia/Dhaka',
          'preferredLanguage': preferredLanguage,
        },
      );

      final data = res['data'] as Map<String, dynamic>;
      final bizData = data['business'] as Map<String, dynamic>;
      final memData = data['membership'] as Map<String, dynamic>;

      final newBusiness = BusinessModel.fromJson(bizData);
      final newMembership = BusinessMembershipModel.fromJson(memData);

      _businesses.insert(0, newBusiness);
      _activeBusiness = newBusiness;
      _activeMembership = newMembership;
      _api.setActiveBusinessId(newBusiness.id);
      await _storage.write('active_business_id', newBusiness.id);

      _isLoading = false;
      notifyListeners();
      return true;
    } on ApiException catch (e) {
      _isLoading = false;
      _errorMessage = e.message;
      notifyListeners();
      return false;
    } catch (_) {
      _isLoading = false;
      _errorMessage = 'Failed to create business. Please try again.';
      notifyListeners();
      return false;
    }
  }

  Future<void> _loadActiveMembership(String businessId) async {
    try {
      final res = await _api.get('/businesses/$businessId/members/me');
      final data = res['data'] as Map<String, dynamic>? ?? {};
      _activeMembership = BusinessMembershipModel.fromJson(data);
      notifyListeners();
    } catch (_) {
      // Best-effort membership loading
    }
  }
}
