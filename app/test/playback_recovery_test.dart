import 'dart:async';
import 'dart:io';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:hive_flutter/hive_flutter.dart';
import 'package:vibes/core/config/settings_repository.dart';
import 'package:vibes/features/reels/data/local_video_repository.dart';
import 'package:vibes/features/reels/domain/video_item.dart';
import 'package:vibes/features/reels/presentation/player/adaptive_video_player.dart';
import 'package:vibes/features/reels/presentation/video_feed_screen.dart';

class OneVideo extends LocalVideoRepository {
  @override
  Future<List<VideoItem>> getVideos() async => [
    VideoItem(
      id: 'v',
      title: 'Test video',
      streamUrl: Uri.parse('file:///test.mp4'),
      thumbnailUrl: Uri(),
      tags: [],
      sizeBytes: 1,
    ),
  ];
}

class FailedPlayer extends ChangeNotifier implements AdaptiveVideoController {
  final Completer<void>? opening;
  bool disposed = false;
  FailedPlayer({this.opening});
  @override
  bool get hasError => true;
  @override
  bool get isPlaying => false;
  @override
  bool get isBuffering => false;
  @override
  String? get errorDescription => 'Test failure';
  @override
  Duration get position => Duration.zero;
  @override
  Duration get duration => Duration.zero;
  @override
  Future<void> initialize(
    Uri url, {
    Object? file,
    Map<String, String>? headers,
  }) async {
    if (opening != null) await opening!.future;
    throw StateError('Failed to open');
  }

  @override
  Future<void> play() async {}
  @override
  Future<void> pause() async {}
  @override
  Future<void> seekTo(Duration position) async {}
  @override
  Future<void> setLooping(bool looping) async {}
  @override
  Future<void> setPlaybackRate(double rate) async {}
  @override
  Future<void> setVolume(double volume) async {}
  @override
  void dispose() {
    disposed = true;
    super.dispose();
  }
}

void main() {
  late Directory dir;
  setUp(() async {
    dir = await Directory.systemTemp.createTemp('vibes-playback');
    Hive.init(dir.path);
    await Hive.openBox('settingsData');
    await Hive.openBox('videoData');
    await SettingsRepository().setLocalMode(true);
    TestDefaultBinaryMessengerBinding.instance.defaultBinaryMessenger
        .setMockMessageHandler(
          'dev.flutter.pigeon.wakelock_plus_platform_interface.WakelockPlusApi.toggle',
          (_) async => const StandardMessageCodec().encodeMessage([null]),
        );
  });
  tearDown(() async {
    await Hive.close();
    await dir.delete(recursive: true);
  });
  testWidgets(
    'caps automatic player recovery and offers a fresh manual retry',
    (tester) async {
      final players = <FailedPlayer>[];
      await tester.pumpWidget(
        MaterialApp(
          home: VideoFeedScreen(
            repository: OneVideo(),
            controllerFactory: () {
              final p = FailedPlayer();
              players.add(p);
              return p;
            },
          ),
        ),
      );
      await tester.pump();
      await tester.pump(const Duration(milliseconds: 800));
      await tester.pump();
      expect(players.length, 2);
      expect(players.first.disposed, isTrue);
      await tester.pump(const Duration(seconds: 3));
      expect(players.length, 2);
      expect(find.text('Retry playback'), findsOneWidget);
      await tester.tap(find.text('Retry playback'));
      await tester.pump();
      expect(players.length, 3);
      await tester.pumpWidget(const SizedBox());
      await tester.pump();
      expect(players.every((p) => p.disposed), isTrue);
      expect(tester.takeException(), isNull);
    },
  );
  testWidgets('ignores a late failure from a replaced controller', (
    tester,
  ) async {
    final gate = Completer<void>();
    final players = <FailedPlayer>[];
    await tester.pumpWidget(
      MaterialApp(
        home: VideoFeedScreen(
          repository: OneVideo(),
          controllerFactory: () {
            final p = FailedPlayer(opening: players.isEmpty ? gate : null);
            players.add(p);
            return p;
          },
        ),
      ),
    );
    await tester.pump();
    await tester.tap(find.byTooltip('Refresh feed'));
    await tester.pump();
    expect(players.length, 2);
    expect(players.first.disposed, isTrue);
    gate.complete();
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 800));
    await tester.pump();
    // Only the current player's own failure can trigger recovery.
    expect(players.length, 3);
    await tester.pump(const Duration(seconds: 3));
    expect(players.length, 3);
    await tester.pumpWidget(const SizedBox());
    await tester.pump();
    expect(tester.takeException(), isNull);
  });
}
