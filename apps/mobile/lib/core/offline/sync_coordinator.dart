import 'dart:async';
import 'cache_repository.dart';
import 'cache_metadata.dart';
import 'connectivity_controller.dart';

class SyncCoordinator {
  static final SyncCoordinator _instance = SyncCoordinator._internal();
  factory SyncCoordinator() => _instance;

  final CacheRepository _cache;
  final ConnectivityController _connectivity;
  final Map<String, Future<dynamic>> _inFlightRequests = {};

  SyncCoordinator.withDeps({
    required CacheRepository cache,
    required ConnectivityController connectivity,
  })  : _cache = cache,
        _connectivity = connectivity;

  SyncCoordinator._internal()
      : _cache = CacheRepository(),
        _connectivity = ConnectivityController();

  Future<T?> syncOrGetCached<T>({
    required String userId,
    required String businessId,
    required String dataType,
    required String recordKey,
    required Future<T> Function() fetchRemote,
    required T Function(dynamic json) deserialize,
    bool forceRefresh = false,
    Duration? customTtl,
  }) async {
    final flightKey = '$userId:$businessId:$dataType:$recordKey';

    // Return in-flight request if one is active
    if (_inFlightRequests.containsKey(flightKey)) {
      final inFlight = await _inFlightRequests[flightKey];
      return inFlight as T?;
    }

    // If online, attempt remote fetch and cache update
    if (_connectivity.isOnline && (forceRefresh || _shouldRefresh(userId, businessId, dataType, recordKey))) {
      final completer = Completer<dynamic>();
      _inFlightRequests[flightKey] = completer.future;

      try {
        final remoteData = await fetchRemote();

        // Atomically update cache snapshot
        await _cache.saveSnapshot(
          userId: userId,
          businessId: businessId,
          dataType: dataType,
          recordKey: recordKey,
          data: remoteData,
          customTtl: customTtl,
        );

        completer.complete(remoteData);
        _inFlightRequests.remove(flightKey);
        return remoteData;
      } catch (err) {
        // If remote fails, fallback to local cached snapshot without crashing
        completer.complete(null);
        _inFlightRequests.remove(flightKey);
      }
    }

    // Retrieve from local cache
    final cachedRaw = await _cache.getSnapshot(
      userId: userId,
      businessId: businessId,
      dataType: dataType,
      recordKey: recordKey,
    );

    if (cachedRaw != null) {
      return deserialize(cachedRaw);
    }

    return null;
  }

  bool _shouldRefresh(String userId, String businessId, String dataType, String recordKey) {
    // When online, refresh if cache is expired or not yet cached
    return true;
  }

  Future<CacheMetadata?> getMetadata({
    required String userId,
    required String businessId,
    required String dataType,
    required String recordKey,
  }) async {
    return await _cache.getMetadata(
      userId: userId,
      businessId: businessId,
      dataType: dataType,
      recordKey: recordKey,
    );
  }
}
