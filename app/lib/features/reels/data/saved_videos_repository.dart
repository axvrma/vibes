import 'package:hive_flutter/hive_flutter.dart';
import '../../../core/config/settings_repository.dart';
import '../../auth/data/auth_repository.dart';
import '../domain/video_item.dart';
import 'server_video_repository.dart';

/// A per-account bookmark outbox. Save intent survives offline use and restarts.
class SavedVideosRepository {
  final Box _box = Hive.box('videoData');
  final ServerVideoRepository server;
  final AuthRepository _auth;
  String _prefix = '';
  static final Map<String, Future<void>> _writes = {};
  SavedVideosRepository({
    ServerVideoRepository? server,
    AuthRepository? authRepo,
  }) : server = server ?? ServerVideoRepository(),
       _auth = authRepo ?? AuthRepository();

  Future<void> initialize() async {
    final settings = SettingsRepository();
    _prefix = settings.isLocalMode
        ? 'saved_local_'
        : 'saved_${settings.serverUrl}_${await _auth.getUserId()}_';
  }

  bool isSaved(VideoItem video) =>
      (_box.get('$_prefix${video.id}') as Map?)?['saved'] as bool? ??
      video.initialState?.saved ??
      false;

  Set<String> get pendingIds => _box.keys
      .whereType<String>()
      .where(
        (key) =>
            key.startsWith(_prefix) &&
            (_box.get(key) as Map?)?['pending'] == true,
      )
      .map((key) => key.substring(_prefix.length))
      .toSet();

  bool changedSince(String id, DateTime requestedAt) =>
      ((_box.get('$_prefix$id') as Map?)?['changedAt'] as int? ?? 0) >=
      requestedAt.millisecondsSinceEpoch;

  Future<void> reconcile(
    List<VideoItem> videos, {
    Set<String> preserve = const {},
    DateTime? requestedAt,
  }) async {
    for (final video in videos) {
      final key = '$_prefix${video.id}';
      final entry = _box.get(key) as Map?;
      if (SettingsRepository().isLocalMode ||
          entry?['pending'] == true ||
          preserve.contains(video.id) ||
          (requestedAt != null && changedSince(video.id, requestedAt))) {
        continue;
      }
      await _box.put(key, {
        'saved': video.initialState?.saved ?? false,
        'pending': false,
        'video': video.toJson(),
      });
    }
  }

  Future<void> setSaved(VideoItem video, bool saved) async {
    final key = '$_prefix${video.id}';
    await _box.put(key, {
      'saved': saved,
      'pending': !SettingsRepository().isLocalMode,
      'changedAt': DateTime.now().millisecondsSinceEpoch,
      'video': video.toJson(),
    });
    if (!SettingsRepository().isLocalMode) await _sync(key, video.id);
  }

  Future<void> _sync(String key, String id) {
    // Serialize writes per video, so a rapid save/unsave cannot arrive out of order.
    final work = (_writes[key] ?? Future<void>.value())
        .catchError((Object _) {})
        .then((_) async {
          final entry = _box.get(key) as Map?;
          if (entry?['pending'] != true) return;
          final saved = entry!['saved'] as bool;
          await server.setSaved(id, saved);
          final latest = _box.get(key) as Map?;
          if (latest?['saved'] == saved) {
            await _box.put(key, {
              ...Map<String, dynamic>.from(latest!),
              'pending': false,
            });
          }
        });
    _writes[key] = work;
    // Remove completed work without creating an unhandled error future.
    work.then(
      (_) {
        if (identical(_writes[key], work)) _writes.remove(key);
      },
      onError: (Object _) {
        if (identical(_writes[key], work)) _writes.remove(key);
      },
    );
    return work;
  }

  List<VideoItem> cachedSaved({bool pendingOnly = false}) => _box.keys
      .whereType<String>()
      .where((k) => k.startsWith(_prefix))
      .map((k) => _box.get(k) as Map)
      .where(
        (e) =>
            e['saved'] == true &&
            e['video'] is Map &&
            (!pendingOnly || e['pending'] == true),
      )
      .map(
        (e) => VideoItem.fromJson(
          Map<String, dynamic>.from(e['video']),
          SettingsRepository().serverUrl,
        ),
      )
      .toList();

  Future<void> syncPending() async {
    if (SettingsRepository().isLocalMode) return;
    for (final key
        in _box.keys
            .whereType<String>()
            .where((k) => k.startsWith(_prefix))
            .toList()) {
      if ((_box.get(key) as Map?)?['pending'] == true) {
        try {
          await _sync(key, key.substring(_prefix.length));
        } catch (_) {
          /* Retain intent for the next connection. */
        }
      }
    }
  }
}
