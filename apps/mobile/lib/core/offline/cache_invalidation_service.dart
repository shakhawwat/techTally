import 'offline_database.dart';
import 'cache_encryption_service.dart';

class CacheInvalidationService {
  final OfflineDatabase _db;
  final CacheEncryptionService _encryptionService;

  CacheInvalidationService({
    OfflineDatabase? db,
    CacheEncryptionService? encryptionService,
  })  : _db = db ?? OfflineDatabase(),
        _encryptionService = encryptionService ?? CacheEncryptionService();

  Future<int> purgeExpired() async {
    final now = DateTime.now().millisecondsSinceEpoch;
    return await _db.deleteExpired(now);
  }

  Future<int> invalidateBusiness({
    required String userId,
    required String businessId,
  }) async {
    return await _db.deleteForBusiness(userId: userId, businessId: businessId);
  }

  Future<int> invalidateUser(String userId) async {
    _encryptionService.clearMemoryKey();
    return await _db.deleteForUser(userId);
  }

  Future<void> purgeAll() async {
    _encryptionService.clearMemoryKey();
    await _db.clearAll();
  }
}
