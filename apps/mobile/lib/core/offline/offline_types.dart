enum DataClassification {
  public,
  operational,
  sensitive,
  credentials,
}

enum CacheValidityStatus {
  valid,
  stale,
  expired,
  locked,
  corrupted,
  notCached,
}

enum OfflineFeatureStatus {
  availableOffline,
  onlineOnly,
  cacheExpired,
  cacheLocked,
  notCached,
}

enum ConnectivityStatus {
  online,
  offline,
  connecting,
  backendUnavailable,
  authRequired,
}
