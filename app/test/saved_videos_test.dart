import 'dart:async';
import 'dart:io';
import 'package:flutter_test/flutter_test.dart';
import 'package:hive_flutter/hive_flutter.dart';
import 'package:vibes/core/config/settings_repository.dart';
import 'package:vibes/features/auth/data/auth_repository.dart';
import 'package:vibes/features/reels/data/saved_videos_repository.dart';
import 'package:vibes/features/reels/data/server_video_repository.dart';
import 'package:vibes/features/reels/domain/video_item.dart';
import 'package:vibes/features/reels/domain/video_state.dart';

class UserAuth extends AuthRepository {
  final String id;
  UserAuth(this.id);
  @override
  Future<String?> getUserId() async => id;
}

class BookmarkServer extends ServerVideoRepository {
  bool fail = false;
  final writes = <bool>[];
  Completer<void>? gate;
  final started = Completer<void>();
  @override
  Future<void> setSaved(String id, bool saved) async {
    writes.add(saved);
    if (!started.isCompleted) started.complete();
    await gate?.future;
    if (fail) throw StateError('offline');
  }
}

VideoItem video({bool saved = false}) => VideoItem(
  id: 'v',
  title: 'Quiet morning',
  streamUrl: Uri.parse('https://example.test/api/videos/v/stream'),
  thumbnailUrl: Uri.parse('https://example.test/api/videos/v/thumbnail'),
  tags: [],
  sizeBytes: 10,
  initialState: VideoState(
    videoId: 'v',
    saved: saved,
    updatedAt: DateTime.now(),
  ),
);
void main() {
  TestWidgetsFlutterBinding.ensureInitialized();
  late Directory dir;
  late BookmarkServer server;
  Future<SavedVideosRepository> store(String user) async {
    final repo = SavedVideosRepository(
      server: server,
      authRepo: UserAuth(user),
    );
    await repo.initialize();
    return repo;
  }

  setUp(() async {
    dir = await Directory.systemTemp.createTemp('vibes-saved');
    Hive.init(dir.path);
    await Hive.openBox('settingsData');
    await Hive.openBox('videoData');
    await SettingsRepository().setServerUrl('https://example.test/api');
    await SettingsRepository().setLocalMode(false);
    server = BookmarkServer();
  });
  tearDown(() async {
    await Hive.close();
    await dir.delete(recursive: true);
  });
  test(
    'keeps offline bookmarks across restarts and syncs for the correct account',
    () async {
      server.fail = true;
      final first = await store('alice');
      await expectLater(first.setSaved(video(), true), throwsStateError);
      await Hive.close();
      Hive.init(dir.path);
      await Hive.openBox('settingsData');
      await Hive.openBox('videoData');
      final restarted = await store('alice');
      expect(restarted.isSaved(video()), isTrue);
      expect(restarted.cachedSaved().single.title, 'Quiet morning');
      expect((await store('bob')).isSaved(video()), isFalse);
      server.fail = false;
      await restarted.syncPending();
      expect(restarted.cachedSaved(pendingOnly: true), isEmpty);
      expect(server.writes, [true, true]);
    },
  );
  test(
    'serializes rapid save and unsave and retains the last intent',
    () async {
      final repo = await store('alice');
      server.gate = Completer<void>();
      final save = repo.setSaved(video(), true);
      await server.started.future;
      final unsave = repo.setSaved(video(), false);
      await Future<void>.delayed(Duration.zero);
      server.gate!.complete();
      await Future.wait([save, unsave]);
      expect(server.writes, [true, false]);
      expect(repo.isSaved(video()), isFalse);
      expect(repo.cachedSaved(), isEmpty);
    },
  );
  test('pending unsave wins over an older server manifest', () async {
    final repo = await store('alice');
    await repo.reconcile([video(saved: true)]);
    server.fail = true;
    await expectLater(repo.setSaved(video(), false), throwsStateError);
    await repo.reconcile([video(saved: true)]);
    expect(repo.isSaved(video(saved: true)), isFalse);
    server.fail = false;
    await repo.syncPending();
    expect(server.writes.last, isFalse);
  });
  test('local mode stores bookmarks without server requests', () async {
    await SettingsRepository().setLocalMode(true);
    final repo = await store('alice');
    await repo.setSaved(video(), true);
    await repo.syncPending();
    expect(repo.isSaved(video()), isTrue);
    expect(server.writes, isEmpty);
  });
  test(
    'ignores a stale in-flight manifest after a bookmark is acknowledged',
    () async {
      final repo = await store('alice');
      final requestedAt = DateTime.now();
      await repo.setSaved(video(), true);
      await repo.reconcile([video(saved: false)], requestedAt: requestedAt);
      expect(repo.isSaved(video()), isTrue);
      await SettingsRepository().setServerUrl('https://other.example.test/api');
      expect((await store('alice')).isSaved(video()), isFalse);
    },
  );
}
