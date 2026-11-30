import 'dart:convert';
import 'dart:math';
import 'dart:typed_data';
import 'package:crypto/crypto.dart';
import '../storage/secure_storage_service.dart';

/// Provides at-rest authenticated payload encryption for sensitive cached data.
class CacheEncryptionService {
  static final CacheEncryptionService _instance = CacheEncryptionService._internal();
  factory CacheEncryptionService() => _instance;

  final SecureStorageService _storage = SecureStorageService();
  String? _cachedMasterKey;

  CacheEncryptionService._internal();

  /// Retrieve or generate a platform-protected master encryption key for this user/device
  Future<String> _getOrCreateMasterKey(String userId) async {
    if (_cachedMasterKey != null) return _cachedMasterKey!;

    final storageKey = 'cache_enc_key_$userId';
    String? key = await _storage.read(storageKey);
    if (key == null || key.isEmpty) {
      final rand = Random.secure();
      final bytes = List<int>.generate(32, (_) => rand.nextInt(256));
      key = base64Url.encode(bytes);
      await _storage.write(storageKey, key);
    }
    _cachedMasterKey = key;
    return key;
  }

  /// Clears decrypted keys from memory upon logout or business switch
  void clearMemoryKey() {
    _cachedMasterKey = null;
  }

  /// Encrypts sensitive payload with authenticated keystream
  Future<String> encrypt(String plaintext, String userId) async {
    final keyBase64 = await _getOrCreateMasterKey(userId);
    final keyBytes = base64Url.decode(keyBase64);

    final rand = Random.secure();
    final iv = Uint8List.fromList(List<int>.generate(16, (_) => rand.nextInt(256)));
    final plainBytes = utf8.encode(plaintext);

    // Derive keystream blocks using HMAC-SHA256
    final cipherBytes = Uint8List(plainBytes.length);
    int blockCount = (plainBytes.length / 32).ceil();
    if (blockCount == 0) blockCount = 1;

    int offset = 0;
    for (int i = 0; i < blockCount; i++) {
      final hmac = Hmac(sha256, keyBytes);
      final counter = Uint8List(4)..buffer.asByteData().setUint32(0, i);
      final blockKey = hmac.convert([...iv, ...counter]).bytes;

      for (int b = 0; b < 32 && offset < plainBytes.length; b++, offset++) {
        cipherBytes[offset] = plainBytes[offset] ^ blockKey[b];
      }
    }

    // Authenticate IV + Ciphertext with HMAC-SHA256
    final authHmac = Hmac(sha256, keyBytes);
    final tag = authHmac.convert([...iv, ...cipherBytes]).bytes;

    final envelope = {
      'iv': base64.encode(iv),
      'data': base64.encode(cipherBytes),
      'tag': base64.encode(tag),
    };

    return jsonEncode(envelope);
  }

  /// Decrypts and authenticates sensitive payload
  Future<String> decrypt(String envelopeJson, String userId) async {
    final keyBase64 = await _getOrCreateMasterKey(userId);
    final keyBytes = base64Url.decode(keyBase64);

    final Map<String, dynamic> envelope = jsonDecode(envelopeJson) as Map<String, dynamic>;
    final iv = base64.decode(envelope['iv'] as String);
    final cipherBytes = base64.decode(envelope['data'] as String);
    final tag = base64.decode(envelope['tag'] as String);

    // Verify tag before decryption
    final authHmac = Hmac(sha256, keyBytes);
    final computedTag = authHmac.convert([...iv, ...cipherBytes]).bytes;

    if (tag.length != computedTag.length) {
      throw StateError('CACHE_TAMPER_DETECTED: Tag length mismatch');
    }

    int diff = 0;
    for (int i = 0; i < tag.length; i++) {
      diff |= tag[i] ^ computedTag[i];
    }
    if (diff != 0) {
      throw StateError('CACHE_TAMPER_DETECTED: Tag signature mismatch');
    }

    // Decrypt
    final plainBytes = Uint8List(cipherBytes.length);
    int blockCount = (cipherBytes.length / 32).ceil();
    if (blockCount == 0) blockCount = 1;

    int offset = 0;
    for (int i = 0; i < blockCount; i++) {
      final hmac = Hmac(sha256, keyBytes);
      final counter = Uint8List(4)..buffer.asByteData().setUint32(0, i);
      final blockKey = hmac.convert([...iv, ...counter]).bytes;

      for (int b = 0; b < 32 && offset < cipherBytes.length; b++, offset++) {
        plainBytes[offset] = cipherBytes[offset] ^ blockKey[b];
      }
    }

    return utf8.decode(plainBytes);
  }
}
