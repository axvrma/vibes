import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:vibes/core/widgets/status_bar_scope.dart';

void main() {
  testWidgets(
    'hides the Android status bar on entry and restores fullscreen after resume',
    (tester) async {
      final methods = <String>[];
      TestDefaultBinaryMessengerBinding.instance.defaultBinaryMessenger
          .setMockMethodCallHandler(const MethodChannel('vibes/display'), (
            call,
          ) async {
            methods.add(call.method);
            return null;
          });
      addTearDown(
        () => TestDefaultBinaryMessengerBinding.instance.defaultBinaryMessenger
            .setMockMethodCallHandler(
              const MethodChannel('vibes/display'),
              null,
            ),
      );
      await tester.pumpWidget(
        const MaterialApp(home: StatusBarScope(child: SizedBox())),
      );
      expect(methods, ['hideStatusBar']);
      tester.binding.handleAppLifecycleStateChanged(AppLifecycleState.paused);
      tester.binding.handleAppLifecycleStateChanged(AppLifecycleState.resumed);
      await tester.pump(const Duration(milliseconds: 1200));
      expect(methods, ['hideStatusBar', 'hideStatusBar']);
      await tester.pumpWidget(const SizedBox());
    },
    variant: TargetPlatformVariant.only(TargetPlatform.android),
  );
}
