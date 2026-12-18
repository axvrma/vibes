import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:vibes/core/widgets/pill_navigation.dart';
import 'package:vibes/core/widgets/autoplay_feedback.dart';

void main() {
  testWidgets(
    'capsule has Watch, Library and Settings without a Saved destination',
    (tester) async {
      int? destination;
      await tester.pumpWidget(
        MaterialApp(
          home: Scaffold(
            bottomNavigationBar: VibesPillNavigation(
              selectedIndex: 1,
              onSelected: (value) => destination = value,
            ),
          ),
        ),
      );
      expect(find.text('Library'), findsOneWidget);
      expect(find.text('Saved'), findsNothing);
      expect(find.text('Explore'), findsNothing);
      expect(find.byIcon(Icons.grid_view_rounded), findsOneWidget);
      await tester.tap(find.text('Settings'));
      expect(destination, 2);
    },
  );
  testWidgets(
    'autoplay feedback fills the screen, announces both states and clears itself',
    (tester) async {
      var completed = 0;
      for (final enabled in [true, false]) {
        await tester.pumpWidget(
          MaterialApp(
            home: Stack(
              children: [
                Positioned.fill(
                  child: AutoplayFeedback(
                    key: ValueKey(enabled),
                    enabled: enabled,
                    onFinished: () => completed++,
                  ),
                ),
              ],
            ),
          ),
        );
        expect(
          find.text(enabled ? 'Autoplay on' : 'Autoplay off'),
          findsOneWidget,
        );
        expect(
          tester.getSize(find.byType(AutoplayFeedback)),
          tester.view.physicalSize / tester.view.devicePixelRatio,
        );
        await tester.pump(const Duration(milliseconds: 1600));
      }
      expect(completed, 2);
    },
  );
  testWidgets('feedback respects reduced motion', (tester) async {
    var completed = false;
    await tester.pumpWidget(
      MaterialApp(
        home: MediaQuery(
          data: const MediaQueryData(disableAnimations: true),
          child: AutoplayFeedback(
            enabled: true,
            onFinished: () => completed = true,
          ),
        ),
      ),
    );
    await tester.pump(const Duration(milliseconds: 1000));
    expect(completed, isTrue);
  });
}
